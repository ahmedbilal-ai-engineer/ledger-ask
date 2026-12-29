"""Pydantic schemas for Gemini structured outputs and FastAPI API contracts."""

from typing import Any, Literal, Optional, Union

from pydantic import BaseModel, Field, field_validator


class SQLResult(BaseModel):
    """Structured output returned by Gemini when the user's question is unambiguous."""

    status: Literal["ready"] = "ready"
    sql_query: str = Field(..., min_length=6, description="Read-only PostgreSQL SELECT query.")
    chart_type: Literal["kpi", "bar", "line", "table"] = Field(
        ...,
        description="Recommended visualization type for the result set.",
    )
    title: str = Field(..., min_length=2, max_length=140)
    explanation: str = Field(..., min_length=4, max_length=400)


class ClarificationRequest(BaseModel):
    """Structured output returned by Gemini when a question contains subjective or vague terms."""

    status: Literal["needs_clarification"] = "needs_clarification"
    question: str = Field(
        ...,
        min_length=5,
        max_length=240,
        description="Concise clarifying question for the user.",
    )
    options: list[str] = Field(
        ...,
        min_length=2,
        max_length=4,
        description="2 to 4 distinct schema-grounded metric interpretations.",
    )

    @field_validator("options")
    @classmethod
    def validate_options(cls, value: list[str]) -> list[str]:
        cleaned = [item.strip() for item in value if item and item.strip()]
        if not (2 <= len(cleaned) <= 4):
            raise ValueError("ClarificationRequest must provide between 2 and 4 non-empty options.")
        return cleaned


LLMOutcome = Union[SQLResult, ClarificationRequest]


class AskRequest(BaseModel):
    # Length is validated explicitly in /api/ask so out-of-bounds prompts return HTTP 400.
    question: str
    tenant_slug: str = Field(default="ledgerask-demo", min_length=1, max_length=60)
    clarification: Optional[str] = Field(default=None, max_length=200)


class PublicTenantResponse(BaseModel):
    """Single-company public branding payload — never exposes other tenants or internal UUIDs."""

    slug: str
    name: str
    tagline: Optional[str] = None
    logo_url: Optional[str] = None
    logo_svg: Optional[str] = None
    theme_json: dict[str, Any]


class ColumnSchema(BaseModel):
    name: str
    type: str
    constraint: str


class TableSchema(BaseModel):
    name: str
    description: str
    rls_enabled: bool
    columns: list[ColumnSchema]


class SchemaResponse(BaseModel):
    tables: list[TableSchema]
    readonly_role: str = "ledgerask_readonly"
    rls_policy: str = "tenant_id = current_setting('app.tenant_id', true)::uuid"


class AskClarificationResponse(BaseModel):
    status: Literal["needs_clarification"] = "needs_clarification"
    question: str
    options: list[str]
    original_question: str
    tenant_slug: str
    mode: Literal["live", "demo"] = "live"
    model: str = "gemini-3.5-flash-lite"
    prompt_tokens: int = 0
    candidates_tokens: int = 0
    total_tokens: int = 0
    cache_hit: bool = False


class AskReadyResponse(BaseModel):
    status: Literal["ready"] = "ready"
    title: str
    explanation: str
    chart_type: Literal["kpi", "bar", "line", "table"]
    sql_query: str
    columns: list[str]
    rows: list[list[Any]]
    row_count: int
    execution_time_ms: float
    tenant_id: str
    tenant_slug: str
    tenant_name: str
    mode: Literal["live", "demo"] = "live"
    model: str = "gemini-3.5-flash-lite"
    prompt_tokens: int = 0
    candidates_tokens: int = 0
    total_tokens: int = 0
    cache_hit: bool = False
