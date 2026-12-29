"""LedgerAsk FastAPI application."""

from pathlib import Path
from typing import Union

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from backend.config import get_settings
from backend.db import execute_tenant_query, get_tenant_by_slug, list_tenants
from backend.demo_data import (
    SCHEMA_TABLES,
    build_demo_clarification,
    build_demo_ready_response,
    is_demo_ambiguous,
)
from backend.llm import plan_query_with_gemini
from backend.schemas import (
    AskClarificationResponse,
    AskReadyResponse,
    AskRequest,
    ClarificationRequest,
    SchemaResponse,
    TenantResponse,
)
from backend.sql_guard import SQLGuardError, validate_and_sanitize_sql

settings = get_settings()

app = FastAPI(
    title="LedgerAsk API",
    version="1.0.0",
    description="Multi-tenant, white-label AI-to-SQL analytics backend with ambiguity detection and PostgreSQL RLS.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check():
    live_ready = bool(settings.gemini_api_key and settings.active_readonly_db_url)
    return {
        "status": "ok",
        "service": "ledgerask-api",
        "mode": "live" if live_ready else "demo",
        "gemini_configured": bool(settings.gemini_api_key),
        "database_configured": bool(settings.active_readonly_db_url),
    }


@app.get("/api/tenants", response_model=list[TenantResponse])
def get_tenants():
    return list_tenants()


@app.get("/api/tenants/{slug}", response_model=TenantResponse)
def get_tenant(slug: str):
    tenant = get_tenant_by_slug(slug)
    if not tenant:
        raise HTTPException(status_code=404, detail=f"Tenant '{slug}' not found.")
    return tenant


@app.get("/api/schema", response_model=SchemaResponse)
def get_schema():
    return SchemaResponse(tables=SCHEMA_TABLES)


@app.post("/api/ask", response_model=Union[AskClarificationResponse, AskReadyResponse])
def ask_ledger(payload: AskRequest):
    tenant = get_tenant_by_slug(payload.tenant_slug)
    if not tenant:
        raise HTTPException(status_code=404, detail=f"Tenant '{payload.tenant_slug}' not found.")

    live_ready = bool(settings.gemini_api_key and settings.active_readonly_db_url)

    # Graceful demo fallback when GEMINI_API_KEY or DATABASE_URL is not yet configured
    if not live_ready:
        if is_demo_ambiguous(payload.question, payload.clarification):
            return AskClarificationResponse(
                **build_demo_clarification(payload.question, tenant["slug"])
            )
        demo_res = build_demo_ready_response(payload.question, payload.clarification, tenant)
        # Validate even demo SQL through sql_guard for consistency
        demo_res["sql_query"] = validate_and_sanitize_sql(demo_res["sql_query"])
        return AskReadyResponse(**demo_res)

    try:
        outcome = plan_query_with_gemini(
            question=payload.question,
            clarification=payload.clarification,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"LLM planning failed: {exc}") from exc

    if isinstance(outcome, ClarificationRequest):
        return AskClarificationResponse(
            status="needs_clarification",
            question=outcome.question,
            options=outcome.options,
            original_question=payload.question,
            tenant_slug=tenant["slug"],
            mode="live",
        )

    try:
        safe_sql, columns, rows, elapsed_ms = execute_tenant_query(
            tenant_id=tenant["tenant_id"],
            sql_query=outcome.sql_query,
        )
    except SQLGuardError as exc:
        raise HTTPException(status_code=400, detail=f"Blocked by SQL guardrail: {exc}") from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Database execution failed: {exc}") from exc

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
