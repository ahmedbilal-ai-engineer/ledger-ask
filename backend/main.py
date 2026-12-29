"""LedgerAsk FastAPI application with Free-Tier Gemini guardrails, caching, and rate limiting."""

import datetime
import logging
import threading
import time
from collections import deque
from pathlib import Path
from typing import Union

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from backend.config import get_settings
from backend.db import check_database_health, execute_tenant_query, get_tenant_by_slug
from backend.demo_data import (
    SCHEMA_TABLES,
    build_demo_clarification,
    build_demo_ready_response,
    is_demo_ambiguous,
    normalize_tenant_slug,
)
from backend.llm import (
    DailyLLMCapExceeded,
    GeminiRateLimitError,
    GeminiUnavailableError,
    make_cache_key,
    plan_query_with_gemini,
)
from backend.schemas import (
    AskClarificationResponse,
    AskReadyResponse,
    AskRequest,
    ClarificationRequest,
    PublicTenantResponse,
    SchemaResponse,
)
from backend.sql_guard import SQLGuardError, validate_and_sanitize_sql

logger = logging.getLogger("ledgerask.api")
settings = get_settings()

app = FastAPI(
    title="LedgerAsk API",
    version="1.1.0",
    description="Multi-tenant, white-label AI-to-SQL analytics backend with ambiguity detection, Free-Tier guardrails, and PostgreSQL RLS.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class _PerIPRateLimiter:
    """Thread-safe in-memory per-IP rate limiter (per-minute and per-day caps)."""

    def __init__(self, per_minute: int = 10, per_day: int = 60):
        self.per_minute = per_minute
        self.per_day = per_day
        self._lock = threading.Lock()
        self._minute_hits: dict[str, deque[float]] = {}
        self._daily_hits: dict[str, tuple[str, int]] = {}

    def check(self, client_ip: str) -> None:
        now = time.monotonic()
        today = datetime.date.today().isoformat()
        with self._lock:
            dq = self._minute_hits.setdefault(client_ip, deque())
            cutoff = now - 60.0
            while dq and dq[0] < cutoff:
                dq.popleft()
            if len(dq) >= self.per_minute:
                raise HTTPException(
                    status_code=429,
                    detail="Too many requests. Please wait a minute before asking again.",
                )

            day_str, day_count = self._daily_hits.get(client_ip, (today, 0))
            if day_str != today:
                day_str, day_count = today, 0
            if day_count >= self.per_day:
                raise HTTPException(
                    status_code=429,
                    detail="Daily request limit reached for this IP. Please try again tomorrow.",
                )

            dq.append(now)
            self._daily_hits[client_ip] = (day_str, day_count + 1)

    def reset(self) -> None:
        with self._lock:
            self._minute_hits.clear()
            self._daily_hits.clear()


_RATE_LIMITER = _PerIPRateLimiter(
    per_minute=settings.rate_limit_per_minute,
    per_day=settings.rate_limit_per_day,
)

# Lightweight demo-mode cache key tracker so repeated demo prompts also report cache_hit=True
_DEMO_SEEN_KEYS: set[tuple[str, str, str]] = set()
_DEMO_LOCK = threading.Lock()


def _extract_client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


@app.get("/api/health")
def health_check():
    cfg = get_settings()
    gemini_key_configured = bool(cfg.gemini_api_key)
    database_configured = bool(cfg.active_readonly_db_url)
    database_connected, tenant_count = check_database_health() if database_configured else (False, 0)
    live_ready = gemini_key_configured and database_configured
    return {
        "status": "ok",
        "service": "ledgerask-api",
        "mode": "live" if live_ready else "demo",
        "model": cfg.gemini_model,
        "gemini_key_configured": gemini_key_configured,
        "database_configured": database_configured,
        "database_connected": database_connected,
        "tenant_count": tenant_count if database_connected else 0,
    }


@app.get("/api/tenant", response_model=PublicTenantResponse)
def get_single_tenant(slug: str = Query(default="ledgerask-demo", min_length=1, max_length=60)):
    """Return ONLY the single requested company's public branding (no tenant enumeration, no UUID)."""
    canonical = normalize_tenant_slug(slug)
    try:
        tenant = get_tenant_by_slug(canonical)
    except Exception:
        logger.exception("Failed to fetch tenant branding for slug='%s'", canonical)
        raise HTTPException(
            status_code=503,
            detail="Unable to load workspace branding from the database.",
        )
    if not tenant:
        raise HTTPException(status_code=404, detail="Workspace not found.")
    return PublicTenantResponse(
        slug=tenant["slug"],
        name=tenant["name"],
        tagline=tenant.get("tagline") or tenant.get("theme_json", {}).get("tagline"),
        logo_url=tenant.get("logo_url"),
        logo_svg=tenant.get("logo_svg"),
        theme_json=tenant.get("theme_json", {}),
    )


@app.get("/api/schema", response_model=SchemaResponse)
def get_schema():
    return SchemaResponse(tables=SCHEMA_TABLES)


@app.post("/api/ask", response_model=Union[AskClarificationResponse, AskReadyResponse])
def ask_ledger(payload: AskRequest, request: Request):
    cfg = get_settings()

    # 1. Strict prompt length guardrail (HTTP 400)
    question = (payload.question or "").strip()
    if len(question) < cfg.min_question_chars:
        raise HTTPException(
            status_code=400,
            detail=f"Question must be at least {cfg.min_question_chars} characters long.",
        )
    if len(question) > cfg.max_question_chars:
        raise HTTPException(
            status_code=400,
            detail=f"Question exceeds the {cfg.max_question_chars}-character limit.",
        )

    # 2. Per-IP rate limiting (HTTP 429)
    client_ip = _extract_client_ip(request)
    _RATE_LIMITER.check(client_ip)

    # 3. Resolve tenant
    try:
        tenant = get_tenant_by_slug(payload.tenant_slug)
    except Exception:
        logger.exception("Failed to resolve tenant '%s' from PostgreSQL", payload.tenant_slug)
        raise HTTPException(
            status_code=503,
            detail="Unable to connect to the analytics database. Please verify DATABASE_URL and try again.",
        )
    if not tenant:
        raise HTTPException(status_code=404, detail=f"Tenant '{payload.tenant_slug}' not found.")

    live_ready = bool(cfg.gemini_api_key and cfg.active_readonly_db_url)

    # Graceful demo mode when env vars are unset
    if not live_ready:
        key = make_cache_key(tenant["slug"], question, payload.clarification)
        with _DEMO_LOCK:
            cache_hit = key in _DEMO_SEEN_KEYS
            _DEMO_SEEN_KEYS.add(key)

        if is_demo_ambiguous(question, payload.clarification):
            return AskClarificationResponse(
                **build_demo_clarification(question, tenant["slug"]),
                model=cfg.gemini_model,
                prompt_tokens=0,
                candidates_tokens=0,
                total_tokens=0,
                cache_hit=cache_hit,
            )

        demo_res = build_demo_ready_response(question, payload.clarification, tenant)
        demo_res["sql_query"] = validate_and_sanitize_sql(demo_res["sql_query"])
        return AskReadyResponse(
            **demo_res,
            model=cfg.gemini_model,
            prompt_tokens=0,
            candidates_tokens=0,
            total_tokens=0,
            cache_hit=cache_hit,
        )

    # 4. Live Gemini planning (exact-match TTL cache -> capped 0-retry Gemini call)
    try:
        outcome, usage_meta = plan_query_with_gemini(
            question=question,
            tenant_slug=tenant["slug"],
            clarification=payload.clarification,
        )
    except GeminiRateLimitError as exc:
        raise HTTPException(
            status_code=429,
            detail="Rate limit reached on the demo AI key. Please wait a moment and try again.",
        ) from exc
    except GeminiUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except DailyLLMCapExceeded as exc:
        raise HTTPException(status_code=429, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Gemini planning failed for tenant=%s", tenant["slug"])
        reason = type(exc).__name__
        code = getattr(exc, "code", None) or getattr(exc, "status_code", None)
        api_msg = getattr(exc, "message", None) or ""
        safe_msg = api_msg.split("\n")[0][:120] if isinstance(api_msg, str) and "AIza" not in api_msg else ""
        suffix = f" ({reason}, HTTP {code}: {safe_msg})" if (code and safe_msg) else (f" ({reason}, HTTP {code})" if code else f" ({reason})")
        raise HTTPException(
            status_code=502,
            detail=f"AI query planning failed{suffix}. Please check GEMINI_API_KEY and GEMINI_MODEL.",
        )

    logger.info(
        "ask_ledger tenant=%s status=%s model=%s cache_hit=%s total_tokens=%d",
        tenant["slug"],
        outcome.status,
        usage_meta.model,
        usage_meta.cache_hit,
        usage_meta.total_tokens,
    )

    if isinstance(outcome, ClarificationRequest):
        return AskClarificationResponse(
            status="needs_clarification",
            question=outcome.question,
            options=outcome.options,
            original_question=question,
            tenant_slug=tenant["slug"],
            mode="live",
            model=usage_meta.model,
            prompt_tokens=usage_meta.prompt_tokens,
            candidates_tokens=usage_meta.candidates_tokens,
            total_tokens=usage_meta.total_tokens,
            cache_hit=usage_meta.cache_hit,
        )

    try:
        safe_sql, columns, rows, elapsed_ms = execute_tenant_query(
            tenant_id=tenant["tenant_id"],
            sql_query=outcome.sql_query,
        )
    except SQLGuardError as exc:
        raise HTTPException(status_code=400, detail=f"Blocked by SQL guardrail: {exc}") from exc
    except Exception:
        logger.exception("Database query execution failed for tenant=%s", tenant["slug"])
        raise HTTPException(
            status_code=500,
            detail="Database query execution failed. Please verify the read-only role permissions and try again.",
        )

    return AskReadyResponse(
        status="ready",
        title=outcome.title,
        explanation=outcome.explanation,
        chart_type=outcome.chart_type,
        sql_query=safe_sql,
        columns=columns,
        rows=rows,
        row_count=len(rows),
        execution_time_ms=elapsed_ms,
        tenant_id=tenant["tenant_id"],
        tenant_slug=tenant["slug"],
        tenant_name=tenant["name"],
        mode="live",
        model=usage_meta.model,
        prompt_tokens=usage_meta.prompt_tokens,
        candidates_tokens=usage_meta.candidates_tokens,
        total_tokens=usage_meta.total_tokens,
        cache_hit=usage_meta.cache_hit,
    )


_DIST_DIR = Path(__file__).resolve().parent.parent / "frontend" / "dist"
_ASSETS_DIR = _DIST_DIR / "assets"

if _ASSETS_DIR.is_dir():
    app.mount("/assets", StaticFiles(directory=str(_ASSETS_DIR)), name="assets")


@app.get("/{full_path:path}", include_in_schema=False)
def serve_spa(full_path: str):
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="API endpoint not found.")
    if _DIST_DIR.is_dir():
        candidate = (_DIST_DIR / full_path).resolve()
        if full_path and candidate.is_file() and _DIST_DIR in candidate.parents:
            return FileResponse(str(candidate))
        index_html = _DIST_DIR / "index.html"
        if index_html.is_file():
            return FileResponse(str(index_html))
    raise HTTPException(status_code=404, detail="Frontend build not found.")
