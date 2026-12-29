"""PostgreSQL connection and Row-Level Security (RLS) tenant-isolated query execution."""

import datetime
import decimal
import time
import uuid
from typing import Any, Optional

import psycopg2
from psycopg2.extras import RealDictCursor

from backend.config import get_settings
from backend.demo_data import DEFAULT_TENANTS
from backend.sql_guard import validate_and_sanitize_sql


def _serialize_value(value: Any) -> Any:
    if isinstance(value, decimal.Decimal):
        return float(value)
    if isinstance(value, (datetime.datetime, datetime.date)):
        return value.isoformat()
    if isinstance(value, uuid.UUID):
        return str(value)
    return value


def _get_connection(readonly: bool = True):
    settings = get_settings()
    dsn = settings.active_readonly_db_url if readonly else settings.database_url
    if not dsn:
        return None
    return psycopg2.connect(dsn, connect_timeout=8)


def list_tenants() -> list[dict[str, Any]]:
    """Return all configured tenants from PostgreSQL, or built-in defaults if DB is unset."""
    conn = _get_connection(readonly=False)
    if conn is None:
        return DEFAULT_TENANTS

    try:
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
    finally:
        conn.close()


def get_tenant_by_slug(slug: str) -> Optional[dict[str, Any]]:
    """Resolve a single tenant by slug."""
    conn = _get_connection(readonly=False)
    if conn is None:
        for tenant in DEFAULT_TENANTS:
            if tenant["slug"] == slug:
                return tenant
        return None

    try:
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
    finally:
        conn.close()


def execute_tenant_query(
    tenant_id: str,
    sql_query: str,
) -> tuple[str, list[str], list[list[Any]], float]:
    """
    Validate sql_query via sql_guard and execute it inside a read-only transaction
    with transaction-local PostgreSQL RLS (`set_config('app.tenant_id', ..., true)`).
    """
    settings = get_settings()
    safe_sql = validate_and_sanitize_sql(sql_query, max_rows=settings.sql_max_rows)

    # Validate tenant_id is a well-formed UUID before setting RLS context
    normalized_tenant_id = str(uuid.UUID(tenant_id))

    conn = _get_connection(readonly=True)
    if conn is None:
        raise RuntimeError("DATABASE_URL is not configured.")

    start = time.perf_counter()
    try:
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
    finally:
        conn.close()
