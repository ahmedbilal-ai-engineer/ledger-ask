"""Gemini structured-output client for ambiguity detection and PostgreSQL SELECT generation."""

import json
from typing import Literal, Optional

from google import genai
from google.genai import types
from pydantic import BaseModel, Field

from backend.config import get_settings
from backend.schemas import ClarificationRequest, LLMOutcome, SQLResult

SYSTEM_PROMPT = """You are LedgerAsk, a strict PostgreSQL analytics query planner with human-in-the-loop ambiguity detection.

DATABASE SCHEMA (PostgreSQL, Row-Level Security is enforced automatically via app.tenant_id):
1. customers
   - customer_id (SERIAL PRIMARY KEY)
   - tenant_id (UUID NOT NULL)
   - full_name (VARCHAR(100) NOT NULL)
   - email (VARCHAR(120) NOT NULL)
   - signup_date (DATE NOT NULL)
   - city (VARCHAR(60))

2. products
   - product_id (SERIAL PRIMARY KEY)
   - tenant_id (UUID NOT NULL)
   - name (VARCHAR(100) NOT NULL)
   - category (VARCHAR(60) NOT NULL)
   - unit_price (NUMERIC(10,2) NOT NULL)

3. orders
   - order_id (SERIAL PRIMARY KEY)
   - tenant_id (UUID NOT NULL)
   - customer_id (INT FK -> customers.customer_id)
   - product_id (INT FK -> products.product_id)
   - quantity (INT NOT NULL)
   - total_amount (NUMERIC(10,2) NOT NULL)
   - order_date (TIMESTAMPTZ NOT NULL)
   - status (VARCHAR(20) NOT NULL; allowed values: 'completed', 'refunded', 'cancelled')

4. visits
   - visit_id (SERIAL PRIMARY KEY)
   - tenant_id (UUID NOT NULL)
   - customer_id (INT FK -> customers.customer_id)
   - visited_at (TIMESTAMPTZ NOT NULL)

CRITICAL RULES:
1. AMBIGUITY DETECTION (DO NOT GUESS):
   - If the user's question uses subjective or vague terms such as "best", "top", "most active", "biggest", "popular", "performing", "valuable", or "loyal" WITHOUT specifying a concrete metric (e.g., revenue, order count, visits, units sold) AND no clarification has been provided yet:
     You MUST return status = "needs_clarification" with:
     - question: a brief, direct clarifying question (max 15 words)
     - options: 2 to 4 concise, schema-grounded metric options (e.g., ["Total Revenue", "Order Count", "Repeat Visits"])
   - If a clarification IS provided by the user, NEVER ask for clarification again. Generate the SQL query immediately.

2. SQL GENERATION (WHEN UNAMBIGUOUS OR CLARIFIED):
   - Return status = "ready" with:
     - sql_query: a single, valid, read-only PostgreSQL SELECT statement (no INSERT/UPDATE/DELETE/DDL/semicolons).
     - chart_type: choose "kpi" for a single aggregate number, "bar" for ranked/categorical comparisons, "line" for time series, or "table" for multi-column detail listings.
     - title: concise editorial title (e.g. "Top Customers by Total Revenue").
     - explanation: 1 concise sentence explaining the filter, date window, and metric.
   - For revenue or purchase metrics, filter `orders.status = 'completed'` unless the user asks about refunded or cancelled orders.
   - Do NOT add manual `tenant_id = ...` filters; PostgreSQL Row-Level Security isolates the tenant automatically.
   - Use standard PostgreSQL date functions like `DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month')`.
   - Include a reasonable `LIMIT` (<= 200).
"""


class _GeminiWireSchema(BaseModel):
    """Unified structured-output wire schema validated into SQLResult or ClarificationRequest."""

    status: Literal["ready", "needs_clarification"]
    sql_query: Optional[str] = Field(default=None)
    chart_type: Optional[Literal["kpi", "bar", "line", "table"]] = Field(default=None)
    title: Optional[str] = Field(default=None)
    explanation: Optional[str] = Field(default=None)
    question: Optional[str] = Field(default=None)
    options: Optional[list[str]] = Field(default=None)


def _to_strict_outcome(wire: _GeminiWireSchema) -> LLMOutcome:
    if wire.status == "needs_clarification":
        return ClarificationRequest(
            status="needs_clarification",
            question=wire.question or "Which metric should we use to evaluate this question?",
            options=wire.options or ["Total Revenue", "Order Count", "Repeat Visits"],
        )

    return SQLResult(
        status="ready",
        sql_query=wire.sql_query or "",
        chart_type=wire.chart_type or "table",
        title=wire.title or "Query Results",
        explanation=wire.explanation or "Read-only PostgreSQL query executed under tenant RLS.",
    )


def plan_query_with_gemini(
    question: str,
    clarification: Optional[str] = None,
) -> LLMOutcome:
    """Call Gemini with structured outputs and return either SQLResult or ClarificationRequest."""
    settings = get_settings()
    if not settings.gemini_api_key:
        raise RuntimeError("GEMINI_API_KEY is not configured.")

    client = genai.Client(api_key=settings.gemini_api_key)

    if clarification:
        user_prompt = (
            f"Original question: {question}\n"
            f"User clarification (chosen metric/interpretation): {clarification}\n"
            "Now return status='ready' with the exact read-only PostgreSQL SELECT query."
        )
    else:
        user_prompt = f"User question: {question}"

    response = client.models.generate_content(
        model=settings.gemini_model,
        contents=user_prompt,
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            temperature=0.0,
            response_mime_type="application/json",
            response_schema=_GeminiWireSchema,
        ),
    )

    raw_text = (response.text or "").strip()
    if not raw_text:
        raise RuntimeError("Gemini returned an empty response.")

    parsed_dict = json.loads(raw_text)
    wire = _GeminiWireSchema.model_validate(parsed_dict)
    return _to_strict_outcome(wire)
