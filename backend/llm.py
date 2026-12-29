"""Cost-controlled Gemini structured-output planner with exact-match TTL caching.

Cost Controls:
- Default model from env (`GEMINI_MODEL=gemini-3.5-flash-lite`); no expensive Pro models.
- No Google Search or Maps grounding tools enabled.
- `max_output_tokens=350`, `temperature=0.0`, `thinking_budget=0` (minimal reasoning spend).
- `attempts=1` (0 retries) so failed calls never loop and burn credits.
- Compact system prompt (< 250 tokens).
- Thread-safe exact-match TTL cache (max 200 entries) keyed by
  `(tenant_slug, normalized_question, normalized_clarification)` -> 0 Gemini calls on repeats.
"""

import dataclasses
import datetime
import json
import logging
import re
import threading
import time
from collections import OrderedDict
from typing import Callable, Literal, Optional

from google import genai
from google.genai import types
from pydantic import BaseModel, Field

from backend.config import get_settings
from backend.schemas import ClarificationRequest, LLMOutcome, SQLResult

logger = logging.getLogger("ledgerask.llm")

# Compact schema + 1-line rules (< 250 tokens) to minimize input token cost on every call
COMPACT_SYSTEM_PROMPT = (
    "LedgerAsk PostgreSQL planner. RLS enforces tenant_id automatically (never filter tenant_id).\n"
    "Tables:\n"
    "customers(customer_id INT PK, tenant_id UUID, full_name VARCHAR, email VARCHAR, signup_date DATE, city VARCHAR)\n"
    "products(product_id INT PK, tenant_id UUID, name VARCHAR, category VARCHAR, unit_price NUMERIC)\n"
    "orders(order_id INT PK, tenant_id UUID, customer_id INT FK, product_id INT FK, quantity INT, total_amount NUMERIC, order_date TIMESTAMPTZ, status VARCHAR[completed|refunded|cancelled])\n"
    "visits(visit_id INT PK, tenant_id UUID, customer_id INT FK, visited_at TIMESTAMPTZ)\n"
    "Rules:\n"
    "1. If question has vague/subjective terms (best, top, most active, biggest, popular, performing) without a metric and no clarification is given: return status='needs_clarification' with concise question + 2-4 schema-grounded options.\n"
    "2. Otherwise return status='ready' with a single read-only PostgreSQL SELECT (LIMIT<=200, filter orders.status='completed' for revenue/sales), chart_type(kpi|bar|line|table), concise title, 1-line explanation."
)


class DailyLLMCapExceeded(RuntimeError):
    """Raised when the global DAILY_LLM_CAP is reached."""


class GeminiRateLimitError(RuntimeError):
    """Raised when the Gemini API returns HTTP 429 or quota exhaustion."""


class GeminiUnavailableError(RuntimeError):
    """Raised when Gemini returns temporary HTTP 503 UNAVAILABLE."""


def _is_unavailable_error(exc: Exception) -> bool:
    code = getattr(exc, "code", None) or getattr(exc, "status_code", None)
    if code == 503:
        return True
    msg = str(exc).lower()
    return "503" in msg or "unavailable" in msg or "high demand" in msg


def _is_rate_limit_error(exc: Exception) -> bool:
    code = getattr(exc, "code", None) or getattr(exc, "status_code", None)
    if code == 429:
        return True
    msg = str(exc).lower()
    return any(tok in msg for tok in ("429", "resource_exhausted", "quota", "rate limit", "too many requests"))


@dataclasses.dataclass
class LLMUsageMeta:
    model: str
    prompt_tokens: int = 0
    candidates_tokens: int = 0
    total_tokens: int = 0
    cache_hit: bool = False


class _GeminiWireSchema(BaseModel):
    """Flat Gemini-compatible structured-output schema (no anyOf/null unions), strictly validated into SQLResult or ClarificationRequest."""

    status: str = Field(description="'ready' or 'needs_clarification'")
    sql_query: str = Field(default="", description="Read-only PostgreSQL SELECT query when status='ready'.")
    chart_type: str = Field(default="table", description="One of: kpi, bar, line, table.")
    title: str = Field(default="", description="Concise editorial title.")
    explanation: str = Field(default="", description="1-line explanation of filter and metric.")
    question: str = Field(default="", description="Clarifying question when status='needs_clarification'.")
    options: list[str] = Field(default_factory=list, description="2 to 4 metric options when status='needs_clarification'.")


class _ExactMatchTTLCache:
    """Bounded LRU+TTL in-memory cache for (tenant_slug, normalized_question, normalized_clarification)."""

    def __init__(self, max_size: int = 200, ttl_seconds: int = 600):
        self.max_size = max_size
        self.ttl_seconds = ttl_seconds
        self._lock = threading.Lock()
        self._store: OrderedDict[tuple[str, str, str], tuple[float, LLMOutcome, LLMUsageMeta]] = OrderedDict()

    def get(self, key: tuple[str, str, str]) -> Optional[tuple[LLMOutcome, LLMUsageMeta]]:
        now = time.monotonic()
        with self._lock:
            entry = self._store.get(key)
            if entry is None:
                return None
            expires_at, outcome, orig_meta = entry
            if now >= expires_at:
                self._store.pop(key, None)
                return None
            self._store.move_to_end(key)
            cached_meta = LLMUsageMeta(
                model=orig_meta.model,
                prompt_tokens=0,
                candidates_tokens=0,
                total_tokens=orig_meta.total_tokens,
                cache_hit=True,
            )
            return outcome, cached_meta

    def set(self, key: tuple[str, str, str], outcome: LLMOutcome, meta: LLMUsageMeta) -> None:
        expires_at = time.monotonic() + self.ttl_seconds
        with self._lock:
            self._store[key] = (expires_at, outcome, meta)
            self._store.move_to_end(key)
            while len(self._store) > self.max_size:
                self._store.popitem(last=False)

    def clear(self) -> None:
        with self._lock:
            self._store.clear()


_PLAN_CACHE = _ExactMatchTTLCache(max_size=200, ttl_seconds=600)

_DAILY_LOCK = threading.Lock()
_DAILY_STATE: dict[str, int | str] = {"date": "", "count": 0}


def normalize_cache_text(text: Optional[str]) -> str:
    if not text:
        return ""
    return re.sub(r"\s+", " ", text.strip().lower())


def make_cache_key(
    tenant_slug: str,
    question: str,
    clarification: Optional[str] = None,
) -> tuple[str, str, str]:
    return (
        tenant_slug.strip().lower(),
        normalize_cache_text(question),
        normalize_cache_text(clarification),
    )


def clear_llm_cache() -> None:
    _PLAN_CACHE.clear()


def reset_daily_llm_counter() -> None:
    with _DAILY_LOCK:
        _DAILY_STATE["date"] = ""
        _DAILY_STATE["count"] = 0


def _consume_daily_llm_quota(cap: int) -> int:
    today = datetime.date.today().isoformat()
    with _DAILY_LOCK:
        if _DAILY_STATE["date"] != today:
            _DAILY_STATE["date"] = today
            _DAILY_STATE["count"] = 0
        current = int(_DAILY_STATE["count"])
        if current >= cap:
            raise DailyLLMCapExceeded(
                "Demo daily AI limit reached. Please try again tomorrow."
            )
        _DAILY_STATE["count"] = current + 1
        return current + 1


def _to_strict_outcome(wire: _GeminiWireSchema) -> LLMOutcome:
    normalized_status = (wire.status or "").strip().lower()
    if normalized_status == "needs_clarification":
        opts = [o.strip() for o in (wire.options or []) if o and o.strip()][:4]
        if len(opts) < 2:
            opts = ["Total Revenue", "Order Count", "Repeat Visits"]
        return ClarificationRequest(
            status="needs_clarification",
            question=wire.question.strip() or "Which metric should we use?",
            options=opts,
        )

    chart = (wire.chart_type or "table").strip().lower()
    if chart not in {"kpi", "bar", "line", "table"}:
        chart = "table"

    return SQLResult(
        status="ready",
        sql_query=wire.sql_query.strip(),
        chart_type=chart,  # type: ignore[arg-type]
        title=wire.title.strip() or "Query Results",
        explanation=wire.explanation.strip() or "Read-only PostgreSQL query executed under tenant RLS.",
    )


FALLBACK_FREE_TIER_MODELS = (
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
)

_RESOLVED_MODEL_LOCK = threading.Lock()
_RESOLVED_WORKING_MODEL: Optional[str] = None


def _is_model_not_found_error(exc: Exception) -> bool:
    code = getattr(exc, "code", None) or getattr(exc, "status_code", None)
    if code == 404:
        return True
    msg = str(exc).lower()
    return "404" in msg or "not_found" in msg or "is not found" in msg


def _is_thinking_config_error(exc: Exception) -> bool:
    msg = str(exc).lower()
    return "thinking" in msg and ("400" in msg or "invalid_argument" in msg or "not supported" in msg)


def _discover_cheapest_flash_model(client: genai.Client) -> Optional[str]:
    """Query free models.list metadata once to find an active Flash-Lite / Flash model on this API key."""
    excluded = ("pro", "imagen", "veo", "embedding", "tts", "audio", "image", "live", "robotics", "computer-use")
    flash_lite: list[str] = []
    flash_other: list[str] = []

    try:
        for m in client.models.list():
            name = (getattr(m, "name", "") or "").replace("models/", "")
            lower = name.lower()
            actions = [str(a).lower() for a in (getattr(m, "supported_actions", None) or [])]
            if actions and not any("generatecontent" in a for a in actions):
                continue
            if "gemini" not in lower or "flash" not in lower:
                continue
            if any(bad in lower for bad in excluded):
                continue
            if "lite" in lower:
                flash_lite.append(name)
            else:
                flash_other.append(name)
    except Exception:
        logger.warning("Failed to list Gemini models during 404 fallback", exc_info=True)
        return None

    # Prefer newest Flash-Lite, then newest Flash
    if flash_lite:
        return sorted(flash_lite, reverse=True)[0]
    if flash_other:
        return sorted(flash_other, reverse=True)[0]
    return None


# Native Gemini OpenAPI schema (no Pydantic "default" or "anyOf" keys that trigger HTTP 400)
_GEMINI_RESPONSE_SCHEMA = types.Schema(
    type=types.Type.OBJECT,
    properties={
        "status": types.Schema(
            type=types.Type.STRING,
            enum=["ready", "needs_clarification"],
        ),
        "sql_query": types.Schema(type=types.Type.STRING),
        "chart_type": types.Schema(
            type=types.Type.STRING,
            enum=["kpi", "bar", "line", "table"],
        ),
        "title": types.Schema(type=types.Type.STRING),
        "explanation": types.Schema(type=types.Type.STRING),
        "question": types.Schema(type=types.Type.STRING),
        "options": types.Schema(
            type=types.Type.ARRAY,
            items=types.Schema(type=types.Type.STRING),
        ),
    },
    required=["status"],
)


def _is_invalid_argument_error(exc: Exception) -> bool:
    code = getattr(exc, "code", None) or getattr(exc, "status_code", None)
    if code == 400:
        msg = str(exc).lower()
        return "api key" not in msg and "api_key" not in msg
    return False


def _call_gemini_api(
    question: str,
    clarification: Optional[str],
    model: str,
    api_key: str,
    max_output_tokens: int,
) -> tuple[LLMOutcome, LLMUsageMeta]:
    """Execute a single non-retried, token-capped Gemini API call with automatic 404/400 recovery."""
    global _RESOLVED_WORKING_MODEL

    clean_api_key = api_key.strip().strip('"').strip("'")
    http_options = types.HttpOptions(
        retry_options=types.HttpRetryOptions(attempts=1),  # 0 transport retries
    )
    client = genai.Client(api_key=clean_api_key, http_options=http_options)

    user_prompt = (
        f"Question: {question}\nClarification: {clarification}\nReturn JSON with status='ready', sql_query, chart_type, title, explanation."
        if clarification
        else f"Question: {question}\nReturn JSON matching status='needs_clarification' (question, options) OR status='ready' (sql_query, chart_type, title, explanation)."
    )

    def _invoke(target_model: str, use_schema: bool):
        config_kwargs: dict = {
            "system_instruction": COMPACT_SYSTEM_PROMPT,
            "temperature": 0.0,
            "max_output_tokens": max_output_tokens,
            "response_mime_type": "application/json",
        }
        if use_schema:
            config_kwargs["response_schema"] = _GEMINI_RESPONSE_SCHEMA
        return client.models.generate_content(
            model=target_model,
            contents=user_prompt,
            config=types.GenerateContentConfig(**config_kwargs),
        )

    def _invoke_with_schema_fallback(target_model: str):
        try:
            return _invoke(target_model, use_schema=True)
        except Exception as exc:
            if _is_rate_limit_error(exc):
                raise GeminiRateLimitError(
                    "Rate limit reached on the demo AI key. Please wait a moment and try again."
                ) from exc
            if _is_invalid_argument_error(exc):
                logger.warning("Model %s returned 400 with response_schema; retrying with JSON mode.", target_model)
                return _invoke(target_model, use_schema=False)
            raise

    with _RESOLVED_MODEL_LOCK:
        cached_model = _RESOLVED_WORKING_MODEL

    candidates: list[str] = []
    for candidate in (cached_model, model, *FALLBACK_FREE_TIER_MODELS):
        if candidate and candidate not in candidates:
            candidates.append(candidate)

    response = None
    active_model = candidates[0]
    last_recoverable_exc: Optional[Exception] = None

    for candidate in candidates:
        active_model = candidate
        try:
            response = _invoke_with_schema_fallback(candidate)
            break
        except Exception as exc:
            if _is_model_not_found_error(exc) or _is_unavailable_error(exc):
                last_recoverable_exc = exc
                logger.warning("Gemini model '%s' returned 404/503; trying next Flash candidate.", candidate)
                continue
            raise

    if response is None:
        discovered = _discover_cheapest_flash_model(client)
        if discovered and discovered not in candidates:
            active_model = discovered
            logger.info("Discovered available Gemini Flash model on this API key: %s", discovered)
            try:
                response = _invoke_with_schema_fallback(discovered)
            except Exception as exc:
                if _is_unavailable_error(exc):
                    raise GeminiUnavailableError(
                        "Gemini is temporarily experiencing high demand. Please try again in a moment."
                    ) from exc
                raise
        elif last_recoverable_exc is not None:
            if _is_unavailable_error(last_recoverable_exc):
                raise GeminiUnavailableError(
                    "Gemini is temporarily experiencing high demand. Please try again in a moment."
                ) from last_recoverable_exc
            raise last_recoverable_exc
        else:
            raise RuntimeError("No compatible Gemini Flash model found for this API key.")

    with _RESOLVED_MODEL_LOCK:
        _RESOLVED_WORKING_MODEL = active_model

    raw_text = (response.text or "").strip()
    if not raw_text:
        raise RuntimeError("Gemini returned an empty response.")

    wire = _GeminiWireSchema.model_validate(json.loads(raw_text))
    outcome = _to_strict_outcome(wire)

    usage = getattr(response, "usage_metadata", None)
    prompt_tokens = int(getattr(usage, "prompt_token_count", 0) or 0)
    candidates_tokens = int(getattr(usage, "candidates_token_count", 0) or 0)
    total_tokens = int(getattr(usage, "total_token_count", 0) or (prompt_tokens + candidates_tokens))

    meta = LLMUsageMeta(
        model=active_model,
        prompt_tokens=prompt_tokens,
        candidates_tokens=candidates_tokens,
        total_tokens=total_tokens,
        cache_hit=False,
    )
    return outcome, meta


def plan_query_with_gemini(
    question: str,
    tenant_slug: str = "archival-ledger",
    clarification: Optional[str] = None,
    _caller: Optional[Callable[..., tuple[LLMOutcome, LLMUsageMeta]]] = None,
) -> tuple[LLMOutcome, LLMUsageMeta]:
    """
    Plan a SQL query or clarification using exact-match TTL cache first,
    then a strictly capped, zero-retry Gemini call guarded by DAILY_LLM_CAP.
    """
    settings = get_settings()
    cache_key = make_cache_key(tenant_slug, question, clarification)

    cached = _PLAN_CACHE.get(cache_key)
    if cached is not None:
        outcome, meta = cached
        logger.info(
            "llm_plan tenant=%s model=%s cache_hit=true prompt_tokens=0 candidates_tokens=0 total_tokens=%d",
            tenant_slug,
            meta.model,
            meta.total_tokens,
        )
        return outcome, meta

    if not settings.gemini_api_key and _caller is None:
        raise RuntimeError("GEMINI_API_KEY is not configured.")

    _consume_daily_llm_quota(settings.daily_llm_cap)

    call_fn = _caller or _call_gemini_api
    outcome, meta = call_fn(
        question=question,
        clarification=clarification,
        model=settings.gemini_model,
        api_key=settings.gemini_api_key or "",
        max_output_tokens=settings.max_output_tokens,
    )

    _PLAN_CACHE.set(cache_key, outcome, meta)

    logger.info(
        "llm_plan tenant=%s model=%s cache_hit=false prompt_tokens=%d candidates_tokens=%d total_tokens=%d",
        tenant_slug,
        meta.model,
        meta.prompt_tokens,
        meta.candidates_tokens,
        meta.total_tokens,
    )
    return outcome, meta
