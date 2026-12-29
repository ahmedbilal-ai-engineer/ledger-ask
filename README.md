# LedgerAsk

**Multi-tenant, white-label AI-to-SQL analytics platform — clarified before queried.**

LedgerAsk pairs Gemini Structured Outputs (via Pydantic) with a strict `sqlparse` read-only guardrail and PostgreSQL Row-Level Security (RLS). When users ask subjective questions like *"Who was the best customer last month?"*, LedgerAsk pauses to ask for clarification instead of guessing, then executes a verified `SELECT` query isolated to the active tenant.

---

## Architecture

- **`frontend/`**: React + Vite + TypeScript + Tailwind CSS + Framer Motion + Recharts + Lucide icons (`strokeWidth={1.5}`). 100% CSS-variable white-label theming (`?theme=archival-ledger | swiss-blueprint | espresso-brass`).
- **`backend/` & `api/`**: Python 3.12 FastAPI backend with Gemini Structured Outputs (`SQLResult | ClarificationRequest`), `sqlparse` read-only SQL guardrails (`LIMIT 200`), and transaction-local PostgreSQL RLS (`set_config('app.tenant_id', ..., true)`).
- **`db/`**: `schema.sql` (tables, forced RLS policies, `ledgerask_readonly` role) and `seed.sql` (3 isolated demo tenants with relative 6-month data).

---

## Database Setup (Neon or Supabase)

Run these two SQL files once in your PostgreSQL SQL editor (Neon or Supabase):

1. Execute `db/schema.sql`
   - Creates `tenants`, `customers`, `products`, `orders`, `visits`
   - Enables and forces Row-Level Security on all 4 analytics tables
   - Creates the restricted `ledgerask_readonly` role (replace the placeholder password with a strong password in production)
2. Execute `db/seed.sql`
   - Seeds 3 demo tenants (`archival-ledger`, `swiss-blueprint`, `espresso-brass`) with distinct winners for **Total Revenue**, **Order Count**, and **Repeat Visits** last month.

---

## Environment Variables (Vercel & Local)

Set these environment variables in Vercel Project Settings (or `backend/.env` locally):

| Variable | Description |
| --- | --- |
| `GEMINI_API_KEY` | Google Gemini API key |
| `DATABASE_URL` | Pooled PostgreSQL connection string (Neon / Supabase) |

---

## Local Development

```bash
# Backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn backend.main:app --reload --port 8000

# Frontend
cd frontend
npm install
npm run dev
```

Run backend guardrail tests:

```bash
python -m unittest discover -s backend/tests -v
```
