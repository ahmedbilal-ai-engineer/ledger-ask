"""PostgreSQL connection and Row-Level Security (RLS) tenant-isolated query execution.

Configured specifically for Supabase Transaction Pooler (Supavisor) on port 6543:
- Passes DATABASE_URL verbatim to psycopg2.connect() (never decodes/unquotes credentials).
- Enforces sslmode=require for non-local connections via connect kwarg (unless set in DSN).
- Maintains a minimal per-warm-serverless-instance pool (1 connection) with safe reconnect.
- Uses psycopg2 simple query protocol (no server-side prepared statements, required for Supavisor).
- Wraps every AI-generated SELECT in an explicit transaction with transaction-local
  `set_config('app.tenant_id', %s, true)` so tenant context never leaks across pooled sessions.
"""

import datetime
import decimal
import logging
import threading
import time
import uuid
from typing import Any, Optional

import psycopg2
from psycopg2.extras import RealDictCursor

from backend.config import get_settings
from backend.demo_data import DEFAULT_TENANTS
from backend.sql_guard import validate_and_sanitize_sql

logger = logging.getLogger("ledgerask.db")

_CONN_LOCK = threading.Lock()
_WARM_CONN: Optional[psycopg2.extensions.connection] = None
_WARM_DSN: Optional[str] = None


def _serialize_value(value: Any) -> Any:
    if isinstance(value, decimal.Decimal):
        return float(value)
    if isinstance(value, (datetime.datetime, datetime.date)):
        return value.isoformat()
    if isinstance(value, uuid.UUID):
        return str(value)
    return value


def _is_local_dsn(dsn: str) -> bool:
    lower = dsn.lower()
    return "@localhost" in lower or "@127.0.0.1" in lower or "@[::1]" in lower


def _acquire_connection(dsn: str) -> psycopg2.extensions.connection:
    """Reuse a single warm connection per serverless instance (max 1 connection)."""
    global _WARM_CONN, _WARM_DSN

    with _CONN_LOCK:
        if _WARM_CONN is not None and _WARM_DSN == dsn and _WARM_CONN.closed == 0:
            try:
                if _WARM_CONN.status != psycopg2.extensions.STATUS_READY:
                    _WARM_CONN.rollback()
                return _WARM_CONN
            except psycopg2.Error:
                try:
                    _WARM_CONN.close()
                except Exception:
                    pass
                _WARM_CONN = None

        connect_kwargs: dict[str, Any] = {
            "connect_timeout": 8,
            "keepalives": 1,
            "keepalives_idle": 30,
            "keepalives_interval": 10,
            "keepalives_count": 3,
        }
        if not _is_local_dsn(dsn) and "sslmode=" not in dsn.lower():
            connect_kwargs["sslmode"] = "require"

        # Pass dsn verbatim without decoding/unquoting credentials
        conn = psycopg2.connect(dsn, **connect_kwargs)
        conn.autocommit = False
        _WARM_CONN = conn
        _WARM_DSN = dsn
        return conn


def _reset_warm_connection() -> None:
    global _WARM_CONN
    with _CONN_LOCK:
        if _WARM_CONN is not None:
            try:
                _WARM_CONN.close()
            except Exception:
                pass
            _WARM_CONN = None


def check_database_health() -> tuple[bool, int]:
    """Return (database_connected, tenant_count) without exposing secrets or raw errors."""
    dsn = get_settings().active_readonly_db_url
    if not dsn:
        return False, 0

    try:
        conn = _acquire_connection(dsn)
        with conn:
            with conn.cursor() as cur:
                cur.execute("SELECT COUNT(*) FROM tenants;")
                row = cur.fetchone()
                count = int(row[0]) if row else 0
        return True, count
    except Exception:
        logger.exception("Database health check failed")
        _reset_warm_connection()
        return False, 0


def list_tenants() -> list[dict[str, Any]]:
    """Return all configured tenants from PostgreSQL, or built-in defaults if DB is unset."""
    dsn = get_settings().active_readonly_db_url
    if not dsn:
        return DEFAULT_TENANTS

    try:
        conn = _acquire_connection(dsn)
        with conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    """
                    SELECT tenant_id::text AS tenant_id, slug, name, logo_url, theme_json
                    FROM tenants
                    ORDER BY created_at ASC, slug ASC
                    """
                )
                rows = [dict(row) for row in cur.fetchall()]
                return rows or DEFAULT_TENANTS
    except psycopg2.OperationalError:
        _reset_warm_connection()
        raise


def get_tenant_by_slug(slug: str) -> Optional[dict[str, Any]]:
    """Resolve a single tenant by slug."""
    dsn = get_settings().active_readonly_db_url
    if not dsn:
        return next((t for t in DEFAULT_TENANTS if t["slug"] == slug), None)

    try:
        conn = _acquire_connection(dsn)
        with conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cur:
                cur.execute(
                    """
                    SELECT tenant_id::text AS tenant_id, slug, name, logo_url, theme_json
                    FROM tenants
                    WHERE slug = %s
                    LIMIT 1
                    """,
                    (slug,),
                )
                row = cur.fetchone()
                return dict(row) if row else None
    except psycopg2.OperationalError:
        _reset_warm_connection()
        raise


def execute_tenant_query(
    tenant_id: str,
    sql_query: str,
) -> tuple[str, list[str], list[list[Any]], float]:
    """
    Validate sql_query via sql_guard and execute it inside an explicit read-only transaction
    with transaction-local PostgreSQL RLS (`set_config('app.tenant_id', %s, true)`).
    """
    settings = get_settings()
    safe_sql = validate_and_sanitize_sql(sql_query, max_rows=settings.sql_max_rows)
    normalized_tenant_id = str(uuid.UUID(tenant_id))

    dsn = settings.active_readonly_db_url
    if not dsn:
        raise RuntimeError("DATABASE_URL is not configured.")

    start = time.perf_counter()
    try:
        conn = _acquire_connection(dsn)
        with conn:
            with conn.cursor() as cur:
                cur.execute("SET LOCAL TRANSACTION READ ONLY;")
                cur.execute("SET LOCAL statement_timeout = %s;", (str(settings.sql_timeout_ms),))
                cur.execute("SELECT set_config('app.tenant_id', %s, true);", (normalized_tenant_id,))
                cur.execute(safe_sql)

                columns = [desc[0] for desc in (cur.description or [])]
                raw_rows = cur.fetchall() if cur.description else []
                rows = [[_serialize_value(cell) for cell in row] for row in raw_rows]

        elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
        return safe_sql, columns, rows, elapsed_ms
    except psycopg2.OperationalError:
        _reset_warm_connection()
        raise
