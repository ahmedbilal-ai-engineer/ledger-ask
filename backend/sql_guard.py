"""Strict read-only SQL validator and row-limit enforcer powered by sqlparse."""

import re

import sqlparse
from sqlparse.sql import Identifier, Token, TokenList
from sqlparse.tokens import Comment, DML, DDL, Keyword, Punctuation, Whitespace


class SQLGuardError(ValueError):
    """Raised when a generated SQL query violates read-only or safety guardrails."""


FORBIDDEN_KEYWORDS = frozenset(
    {
        "INSERT",
        "UPDATE",
        "DELETE",
        "DROP",
        "ALTER",
        "TRUNCATE",
        "GRANT",
        "REVOKE",
        "CREATE",
        "REPLACE",
        "MERGE",
        "EXECUTE",
        "EXEC",
        "CALL",
        "COPY",
        "SET",
        "RESET",
        "DO",
        "LOCK",
        "VACUUM",
        "ANALYZE",
        "CLUSTER",
        "COMMENT",
        "SECURITY",
        "OWNER",
        "REASSIGN",
        "LISTEN",
        "NOTIFY",
        "PREPARE",
        "DEALLOCATE",
        "DISCARD",
        "INTO",
    }
)

FORBIDDEN_FUNCTIONS = frozenset(
    {
        "PG_SLEEP",
        "PG_READ_FILE",
        "PG_READ_BINARY_FILE",
        "PG_LS_DIR",
        "PG_STAT_FILE",
        "PG_TERMINATE_BACKEND",
        "PG_CANCEL_BACKEND",
        "LO_IMPORT",
        "LO_EXPORT",
        "DBLINK",
        "DBLINK_EXEC",
        "SET_CONFIG",
    }
)

DEFAULT_MAX_ROWS = 200

_TRAILING_LIMIT_RE = re.compile(
    r"(?is)\bLIMIT\s+(\d+|ALL)(\s+OFFSET\s+\d+)?\s*$"
)


def _iter_meaningful_tokens(token_list: TokenList):
    """Recursively yield non-whitespace, non-comment leaf tokens."""
    for token in token_list.tokens:
        if token.is_whitespace or token.ttype in Comment:
            continue
        if token.is_group:
            yield from _iter_meaningful_tokens(token)
        else:
            yield token


def _strip_comments(sql: str) -> str:
    return sqlparse.format(sql, strip_comments=True).strip()


def _first_keyword(statement: TokenList) -> str:
    for token in statement.tokens:
        if token.is_whitespace or token.ttype in Comment:
            continue
        return token.normalized.upper()
    return ""


def _enforce_limit(sql: str, max_rows: int = DEFAULT_MAX_ROWS) -> str:
    """Ensure the outer SELECT query has a LIMIT <= max_rows."""
    match = _TRAILING_LIMIT_RE.search(sql)
    if match:
        limit_val = match.group(1).upper()
        offset_part = match.group(2) or ""
        if limit_val == "ALL" or int(limit_val) > max_rows:
            return _TRAILING_LIMIT_RE.sub(f"LIMIT {max_rows}{offset_part}", sql)
        return sql
    return f"{sql}\nLIMIT {max_rows}"


def validate_and_sanitize_sql(raw_sql: str, max_rows: int = DEFAULT_MAX_ROWS) -> str:
    """
    Validate that raw_sql is a single read-only SELECT statement and enforce LIMIT <= max_rows.

    Raises SQLGuardError on any mutation keyword, multi-statement attempt, or unsafe function.
    """
    if not raw_sql or not raw_sql.strip():
        raise SQLGuardError("SQL query is empty.")

    cleaned = _strip_comments(raw_sql)
    if not cleaned:
        raise SQLGuardError("SQL query is empty after removing comments.")

    # Reject multi-statement queries before stripping a single trailing semicolon
    statements = [stmt for stmt in sqlparse.parse(cleaned) if stmt.value.strip()]
    if len(statements) != 1:
        raise SQLGuardError("Only a single SQL statement is permitted.")

    statement = statements[0]
    stripped_no_trailing = cleaned.rstrip(";").strip()

    # Re-parse after removing trailing semicolon to catch embedded semicolons outside string literals
    reparsed = [stmt for stmt in sqlparse.parse(stripped_no_trailing) if stmt.value.strip()]
    if len(reparsed) != 1:
        raise SQLGuardError("Multiple SQL statements are not permitted.")

    stmt = reparsed[0]

    for token in _iter_meaningful_tokens(stmt):
        if token.ttype in Punctuation and token.value == ";":
            raise SQLGuardError("Multiple SQL statements (semicolon) are not permitted.")

    # First keyword must be SELECT or WITH (CTE)
    first_kw = _first_keyword(stmt)
    if first_kw not in {"SELECT", "WITH"}:
        raise SQLGuardError(f"Only SELECT statements are allowed; got '{first_kw}'.")

    # sqlparse statement type must be SELECT
    stmt_type = (stmt.get_type() or "").upper()
    if stmt_type != "SELECT":
        raise SQLGuardError(f"Statement type '{stmt_type}' is not allowed. Only SELECT is permitted.")

    # Scan every meaningful token for forbidden keywords / DML / DDL / dangerous functions
    has_select = False
    for token in _iter_meaningful_tokens(stmt):
        upper_val = token.normalized.upper()

        if token.ttype in (DML, DDL) and upper_val != "SELECT":
            raise SQLGuardError(f"Forbidden SQL operation detected: '{upper_val}'.")

        if token.ttype in Keyword and upper_val in FORBIDDEN_KEYWORDS:
            raise SQLGuardError(f"Forbidden SQL keyword detected: '{upper_val}'.")

        if upper_val == "SELECT" and token.ttype in DML:
            has_select = True

        # Check for dangerous PostgreSQL system/admin functions
        if upper_val in FORBIDDEN_FUNCTIONS:
            raise SQLGuardError(f"Forbidden PostgreSQL function detected: '{upper_val}'.")

    if not has_select:
        raise SQLGuardError("Query must contain a valid SELECT clause.")

    # Enforce safe row limit
    safe_sql = _enforce_limit(stripped_no_trailing, max_rows=max_rows)
    return safe_sql
