"""Unit tests for Free-Tier Gemini caching, prompt-length guardrails, and rate limits."""

import unittest
from unittest.mock import patch

from fastapi import HTTPException
from starlette.requests import Request

from backend.config import get_settings
from backend.llm import (
    GeminiRateLimitError,
    LLMUsageMeta,
    clear_llm_cache,
    plan_query_with_gemini,
    reset_daily_llm_counter,
)
from backend.main import _RATE_LIMITER, app, ask_ledger, get_single_tenant
from backend.schemas import AskRequest, ClarificationRequest


def _fake_request(ip: str = "203.0.113.10") -> Request:
    scope = {
        "type": "http",
        "method": "POST",
        "path": "/api/ask",
        "headers": [(b"x-forwarded-for", ip.encode("ascii"))],
        "client": (ip, 12345),
    }
    return Request(scope)


class TestCostControls(unittest.TestCase):
    def setUp(self):
        clear_llm_cache()
        reset_daily_llm_counter()
        _RATE_LIMITER.reset()

    def test_exact_match_cache_avoids_second_gemini_call(self):
        calls = {"count": 0}

        def fake_gemini_caller(question, clarification, model, api_key, max_output_tokens):
            calls["count"] += 1
            return (
                ClarificationRequest(
                    question='What do you mean by "best customer"?',
                    options=["Total Revenue", "Order Count", "Repeat Visits"],
                ),
                LLMUsageMeta(
                    model=model,
                    prompt_tokens=210,
                    candidates_tokens=45,
                    total_tokens=255,
                    cache_hit=False,
                ),
            )

        out1, meta1 = plan_query_with_gemini(
            question="Who was the best customer last month?",
            tenant_slug="archival-ledger",
            _caller=fake_gemini_caller,
        )
        # Repeat with different whitespace/casing -> must normalize and hit cache
        out2, meta2 = plan_query_with_gemini(
            question="  who was the   best customer last month? ",
            tenant_slug="archival-ledger",
            _caller=fake_gemini_caller,
        )

        self.assertEqual(calls["count"], 1)
        self.assertFalse(meta1.cache_hit)
        self.assertTrue(meta2.cache_hit)
        self.assertEqual(out1.status, out2.status)
        self.assertEqual(meta2.model, get_settings().gemini_model)

    def test_rejects_short_and_long_prompts_with_http_400(self):
        req = _fake_request("203.0.113.11")

        with self.assertRaises(HTTPException) as short_ctx:
            ask_ledger(AskRequest(question="hi", tenant_slug="archival-ledger"), req)
        self.assertEqual(short_ctx.exception.status_code, 400)

        with self.assertRaises(HTTPException) as long_ctx:
            ask_ledger(AskRequest(question="a" * 301, tenant_slug="archival-ledger"), req)
        self.assertEqual(long_ctx.exception.status_code, 400)

    def test_per_ip_rate_limiter_returns_http_429(self):
        req = _fake_request("203.0.113.12")
        for _ in range(10):
            res = ask_ledger(
                AskRequest(question="Total revenue this quarter", tenant_slug="archival-ledger"),
                req,
            )
            self.assertEqual(res.status, "ready")

        with self.assertRaises(HTTPException) as limit_ctx:
            ask_ledger(
                AskRequest(question="Total revenue this quarter", tenant_slug="archival-ledger"),
                req,
            )
        self.assertEqual(limit_ctx.exception.status_code, 429)

    def test_gemini_429_returns_friendly_http_429(self):
        req = _fake_request("203.0.113.13")
        with patch("backend.main.get_settings") as mock_settings, patch(
            "backend.main.plan_query_with_gemini",
            side_effect=GeminiRateLimitError("429 RESOURCE_EXHAUSTED"),
        ):
            cfg = get_settings().model_copy(
                update={
                    "gemini_api_key": "test-key",
                    "database_url": "postgresql://user:pass@host:6543/postgres",
                }
            )
            mock_settings.return_value = cfg
            with patch(
                "backend.main.get_tenant_by_slug",
                return_value={
                    "tenant_id": "8f1a4b2c-9d3e-4f10-a1b2-3c4d5e6fc402",
                    "slug": "archival-ledger",
                    "name": "LedgerAsk Demo",
                    "logo_url": "/logo.png",
                    "theme_json": {},
                },
            ):
                with self.assertRaises(HTTPException) as ctx:
                    ask_ledger(
                        AskRequest(question="Total revenue this quarter", tenant_slug="archival-ledger"),
                        req,
                    )
                self.assertEqual(ctx.exception.status_code, 429)
                self.assertIn(
                    "Rate limit reached on the demo AI key. Please wait a moment and try again.",
                    ctx.exception.detail,
                )

    def test_public_tenants_enumeration_endpoint_removed(self):
        paths = {route.path for route in app.routes}
        self.assertNotIn("/api/tenants", paths)
        self.assertNotIn("/api/tenants/{slug}", paths)
        self.assertIn("/api/tenant", paths)

        kestrel = get_single_tenant(slug="kestrel-capital")
        self.assertEqual(kestrel.slug, "kestrel-capital")
        self.assertEqual(kestrel.name, "Kestrel Capital")
        self.assertIn("<svg", kestrel.logo_svg or "")
        self.assertFalse(hasattr(kestrel, "tenant_id"))


if __name__ == "__main__":
    unittest.main()
