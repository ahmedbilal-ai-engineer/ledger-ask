"""Vercel Python serverless entrypoint for the LedgerAsk FastAPI application."""

from backend.main import app

__all__ = ["app"]
