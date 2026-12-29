"""Fallback tenant metadata, schema metadata, and demo query results when DB/LLM env vars are unset."""

from typing import Any

from backend.schemas import ColumnSchema, TableSchema

SCHEMA_TABLES: list[TableSchema] = [
    TableSchema(
        name="customers",
        description="Registered customer accounts scoped by tenant_id (RLS enabled).",
        rls_enabled=True,
        columns=[
            ColumnSchema(name="customer_id", type="SERIAL", constraint="PK"),
            ColumnSchema(name="tenant_id", type="UUID", constraint="FK · RLS"),
            ColumnSchema(name="full_name", type="VARCHAR(100)", constraint="NOT NULL"),
            ColumnSchema(name="email", type="VARCHAR(120)", constraint="UNIQUE / TENANT"),
            ColumnSchema(name="signup_date", type="DATE", constraint="NOT NULL"),
            ColumnSchema(name="city", type="VARCHAR(60)", constraint="NULL"),
        ],
    ),
    TableSchema(
        name="products",
        description="Catalog items and services with unit pricing (RLS enabled).",
        rls_enabled=True,
        columns=[
            ColumnSchema(name="product_id", type="SERIAL", constraint="PK"),
            ColumnSchema(name="tenant_id", type="UUID", constraint="FK · RLS"),
            ColumnSchema(name="name", type="VARCHAR(100)", constraint="NOT NULL"),
            ColumnSchema(name="category", type="VARCHAR(60)", constraint="NOT NULL"),
            ColumnSchema(name="unit_price", type="NUMERIC(10,2)", constraint="NOT NULL"),
        ],
    ),
    TableSchema(
        name="orders",
        description="Completed, refunded, and cancelled purchase records (RLS enabled).",
        rls_enabled=True,
        columns=[
            ColumnSchema(name="order_id", type="SERIAL", constraint="PK"),
            ColumnSchema(name="tenant_id", type="UUID", constraint="FK · RLS"),
            ColumnSchema(name="customer_id", type="INT", constraint="FK -> customers"),
            ColumnSchema(name="product_id", type="INT", constraint="FK -> products"),
            ColumnSchema(name="quantity", type="INT", constraint="CHECK > 0"),
            ColumnSchema(name="total_amount", type="NUMERIC(10,2)", constraint="NOT NULL"),
            ColumnSchema(name="order_date", type="TIMESTAMPTZ", constraint="NOT NULL"),
            ColumnSchema(name="status", type="VARCHAR(20)", constraint="completed | refunded | cancelled"),
        ],
    ),
    TableSchema(
        name="visits",
        description="Customer repeat visit sessions used for engagement metrics (RLS enabled).",
        rls_enabled=True,
        columns=[
            ColumnSchema(name="visit_id", type="SERIAL", constraint="PK"),
            ColumnSchema(name="tenant_id", type="UUID", constraint="FK · RLS"),
            ColumnSchema(name="customer_id", type="INT", constraint="FK -> customers"),
            ColumnSchema(name="visited_at", type="TIMESTAMPTZ", constraint="NOT NULL"),
        ],
    ),
    TableSchema(
        name="tenants",
        description="White-label company configuration, branding, and theme tokens.",
        rls_enabled=False,
        columns=[
            ColumnSchema(name="tenant_id", type="UUID", constraint="PK"),
            ColumnSchema(name="slug", type="VARCHAR(50)", constraint="UNIQUE"),
            ColumnSchema(name="name", type="VARCHAR(100)", constraint="NOT NULL"),
            ColumnSchema(name="logo_url", type="TEXT", constraint="NULL"),
            ColumnSchema(name="theme_json", type="JSONB", constraint="NOT NULL"),
        ],
    ),
]

DEFAULT_TENANTS: list[dict[str, Any]] = [
    {
        "tenant_id": "8f1a4b2c-9d3e-4f10-a1b2-3c4d5e6fc402",
        "slug": "archival-ledger",
        "name": "LedgerAsk Demo",
        "logo_url": "/logo.png",
        "theme_json": {
            "id": "archival-ledger",
            "label": "Archival Ledger",
            "brandName": "LedgerAsk Demo",
            "domain": "demo.ledgerask.com",
            "canvas": "#F7F5F0",
            "surface": "#FFFFFF",
            "border": "#E5E0D8",
            "ink": "#1C1917",
            "muted": "#6B655D",
            "accent": "#1F4E46",
            "accentSoft": "rgba(31, 78, 70, 0.08)",
            "clarify": "#C2593F",
            "clarifySoft": "rgba(194, 89, 63, 0.08)",
            "sqlBg": "#181C1A",
            "sqlInk": "#E6EBE8",
            "sqlMuted": "#8B9A93",
            "sqlKw": "#8CC5B6",
            "sqlStr": "#E3A387",
            "fontDisplay": "Instrument Serif",
            "fontBody": "IBM Plex Sans",
            "fontMono": "IBM Plex Mono",
        },
    },
    {
        "tenant_id": "3b9e7c10-5a2d-4c88-b9f1-8e7d6c5b7d18",
        "slug": "swiss-blueprint",
        "name": "Northstar Analytics",
        "logo_url": "/logo.png",
        "theme_json": {
            "id": "swiss-blueprint",
            "label": "Swiss Blueprint",
            "brandName": "Northstar Analytics",
            "domain": "northstar.ledgerask.com",
            "canvas": "#F3F5F7",
            "surface": "#FFFFFF",
            "border": "#D5DCE2",
            "ink": "#111820",
            "muted": "#5A6675",
            "accent": "#1B4D89",
            "accentSoft": "rgba(27, 77, 137, 0.08)",
            "clarify": "#D97706",
            "clarifySoft": "rgba(217, 119, 6, 0.09)",
            "sqlBg": "#0F172A",
            "sqlInk": "#E2E8F0",
            "sqlMuted": "#94A3B8",
            "sqlKw": "#7DD3FC",
            "sqlStr": "#FBBF24",
            "fontDisplay": "Space Grotesk",
            "fontBody": "Plus Jakarta Sans",
            "fontMono": "JetBrains Mono",
        },
    },
    {
        "tenant_id": "a21d8f40-6e3b-4a91-9c44-2f1e0d9c9e54",
        "slug": "espresso-brass",
        "name": "Kestrel Capital",
        "logo_url": "/logo.png",
        "theme_json": {
            "id": "espresso-brass",
            "label": "Espresso & Brass",
            "brandName": "Kestrel Capital",
            "domain": "kestrel.ledgerask.com",
            "canvas": "#141210",
            "surface": "#1E1B18",
            "border": "#302B26",
            "ink": "#F2ECE4",
            "muted": "#9E9488",
            "accent": "#C89D66",
            "accentSoft": "rgba(200, 157, 102, 0.14)",
            "clarify": "#7B9E89",
            "clarifySoft": "rgba(123, 158, 137, 0.14)",
            "sqlBg": "#0E0D0B",
            "sqlInk": "#F2ECE4",
            "sqlMuted": "#9E9488",
            "sqlKw": "#C89D66",
            "sqlStr": "#7B9E89",
            "fontDisplay": "Newsreader",
            "fontBody": "IBM Plex Sans",
            "fontMono": "Fira Code",
        },
    },
]

VAGUE_TRIGGERS = (
    "best",
    "top",
    "most active",
    "biggest",
    "popular",
    "performing",
    "valuable",
    "loyal",
)

EXPLICIT_METRIC_HINTS = (
    "revenue",
    "spend",
    "spent",
    "amount",
    "order count",
    "orders",
    "visits",
    "visit",
    "quantity",
    "units",
    "average order",
    "aov",
    "signup",
    "signed up",
)


def is_demo_ambiguous(question: str, clarification: str | None) -> bool:
    if clarification:
        return False
    lower = question.lower()
    has_vague = any(term in lower for term in VAGUE_TRIGGERS)
    has_explicit = any(hint in lower for hint in EXPLICIT_METRIC_HINTS)
    return has_vague and not has_explicit


def build_demo_clarification(question: str, tenant_slug: str) -> dict[str, Any]:
    lower = question.lower()
    if "product" in lower or "item" in lower or "category" in lower:
        return {
            "status": "needs_clarification",
            "question": 'How should we rank the "best" product?',
            "options": ["Total Revenue", "Units Sold", "Order Count"],
            "original_question": question,
            "tenant_slug": tenant_slug,
            "mode": "demo",
        }
    return {
        "status": "needs_clarification",
        "question": 'What do you mean by "best customer"?',
        "options": ["Total Revenue", "Order Count", "Repeat Visits"],
        "original_question": question,
        "tenant_slug": tenant_slug,
        "mode": "demo",
    }


TENANT_DEMO_ROWS: dict[str, dict[str, dict[str, Any]]] = {
    "archival-ledger": {
        "revenue": {
            "title": "Top Customers by Total Revenue",
            "explanation": "Last calendar month · Completed orders ranked by total revenue.",
            "chart_type": "bar",
            "columns": ["customer", "city", "orders", "total_revenue"],
            "rows": [
                ["Maya Patel", "Austin", 6, 12480.00],
                ["Daniel Brooks", "Chicago", 5, 9640.00],
                ["Sana Tariq", "Seattle", 6, 7920.00],
                ["Liam O'Connor", "Boston", 4, 5410.00],
                ["Hannah Kim", "Portland", 11, 5280.00],
            ],
        },
        "orders": {
            "title": "Top Customers by Order Count",
            "explanation": "Last calendar month · Completed orders ranked by frequency.",
            "chart_type": "bar",
            "columns": ["customer", "city", "order_count", "total_revenue"],
            "rows": [
                ["Omar Farooq", "New York", 14, 4900.00],
                ["Hannah Kim", "Portland", 11, 5280.00],
                ["Maya Patel", "Austin", 6, 12480.00],
                ["Sana Tariq", "Seattle", 6, 7920.00],
                ["Daniel Brooks", "Chicago", 5, 9640.00],
            ],
        },
        "visits": {
            "title": "Top Customers by Repeat Visits",
            "explanation": "Last calendar month · Distinct sessions logged per customer.",
            "chart_type": "bar",
            "columns": ["customer", "city", "repeat_visits"],
            "rows": [
                ["Elena Rostova", "San Francisco", 28],
                ["Omar Farooq", "New York", 23],
                ["Priya Nair", "Chicago", 19],
                ["Jonas Lind", "Seattle", 16],
                ["Maya Patel", "Austin", 12],
            ],
        },
        "quarter": {
            "title": "Total Revenue This Quarter",
            "explanation": "Completed orders grouped by product category this quarter.",
            "chart_type": "bar",
            "columns": ["category", "orders", "units_sold", "revenue"],
            "rows": [
                ["Outerwear", 18, 34, 21960.00],
                ["Leather Goods", 14, 25, 19150.00],
                ["Accessories", 22, 46, 14800.00],
                ["Footwear", 16, 22, 8160.00],
            ],
        },
        "signups": {
            "title": "Customer Signups by Month",
            "explanation": "New customer accounts registered over the last 6 months.",
            "chart_type": "line",
            "columns": ["month", "new_signups"],
            "rows": [
                ["Month -5", 14],
                ["Month -4", 19],
                ["Month -3", 23],
                ["Month -2", 27],
                ["Month -1", 31],
                ["Current", 36],
            ],
        },
    },
    "swiss-blueprint": {
        "revenue": {
            "title": "Top Accounts by Total Revenue",
            "explanation": "Last calendar month · Completed orders ranked by total revenue.",
            "chart_type": "bar",
            "columns": ["customer", "city", "orders", "total_revenue"],
            "rows": [
                ["Vanguard Logistics", "Rotterdam", 3, 18600.00],
                ["Meridian Supply", "Hamburg", 5, 14500.00],
                ["Cobalt Freight", "Zurich", 12, 7200.00],
                ["Summit Rail Co.", "Munich", 1, 3400.00],
                ["Apex Coldchain", "Basel", 1, 2900.00],
            ],
        },
        "orders": {
            "title": "Top Accounts by Order Count",
            "explanation": "Last calendar month · Completed orders ranked by purchase volume.",
            "chart_type": "bar",
            "columns": ["customer", "city", "order_count", "total_revenue"],
            "rows": [
                ["Cobalt Freight", "Zurich", 12, 7200.00],
                ["Meridian Supply", "Hamburg", 5, 14500.00],
                ["Vanguard Logistics", "Rotterdam", 3, 18600.00],
                ["Summit Rail Co.", "Munich", 1, 3400.00],
                ["Apex Coldchain", "Basel", 1, 2900.00],
            ],
        },
        "visits": {
            "title": "Top Accounts by Repeat Visits",
            "explanation": "Last calendar month · Distinct telemetry portal sessions logged.",
            "chart_type": "bar",
            "columns": ["customer", "city", "repeat_visits"],
            "rows": [
                ["Harbor Maritime", "Antwerp", 31],
                ["Cobalt Freight", "Zurich", 18],
                ["Summit Rail Co.", "Munich", 14],
                ["Vanguard Logistics", "Rotterdam", 9],
                ["Meridian Supply", "Hamburg", 7],
            ],
        },
        "quarter": {
            "title": "Total Revenue This Quarter",
            "explanation": "Completed orders grouped by product category this quarter.",
            "chart_type": "bar",
            "columns": ["category", "orders", "units_sold", "revenue"],
            "rows": [
                ["Hardware", 20, 31, 28800.00],
                ["Software", 9, 15, 21750.00],
                ["Services", 4, 7, 5950.00],
            ],
        },
        "signups": {
            "title": "Account Signups by Month",
            "explanation": "New enterprise accounts onboarded over the last 6 months.",
            "chart_type": "line",
            "columns": ["month", "new_signups"],
            "rows": [
                ["Month -5", 6],
                ["Month -4", 9],
                ["Month -3", 11],
                ["Month -2", 14],
                ["Month -1", 17],
                ["Current", 21],
            ],
        },
    },
    "espresso-brass": {
        "revenue": {
            "title": "Top Clients by Total Revenue",
            "explanation": "Last calendar month · Completed advisory and data billings.",
            "chart_type": "bar",
            "columns": ["customer", "city", "orders", "total_revenue"],
            "rows": [
                ["Aldgate Partners", "London", 4, 24000.00],
                ["Bayside Endowment", "New York", 4, 18000.00],
                ["Cairn Wealth", "Edinburgh", 15, 9750.00],
                ["Elms Credit Fund", "Singapore", 1, 6000.00],
                ["Falkirk Holdings", "Toronto", 1, 3000.00],
            ],
        },
        "orders": {
            "title": "Top Clients by Order Count",
            "explanation": "Last calendar month · Completed engagements ranked by count.",
            "chart_type": "bar",
            "columns": ["customer", "city", "order_count", "total_revenue"],
            "rows": [
                ["Cairn Wealth", "Edinburgh", 15, 9750.00],
                ["Aldgate Partners", "London", 4, 24000.00],
                ["Bayside Endowment", "New York", 4, 18000.00],
                ["Elms Credit Fund", "Singapore", 1, 6000.00],
                ["Falkirk Holdings", "Toronto", 1, 3000.00],
            ],
        },
        "visits": {
            "title": "Top Clients by Repeat Visits",
            "explanation": "Last calendar month · Research desk sessions logged per client.",
            "chart_type": "bar",
            "columns": ["customer", "city", "repeat_visits"],
            "rows": [
                ["Dover Family Office", "Geneva", 26],
                ["Cairn Wealth", "Edinburgh", 19],
                ["Elms Credit Fund", "Singapore", 15],
                ["Aldgate Partners", "London", 11],
                ["Bayside Endowment", "New York", 8],
            ],
        },
        "quarter": {
            "title": "Total Revenue This Quarter",
            "explanation": "Completed client billings grouped by service category.",
            "chart_type": "bar",
            "columns": ["category", "orders", "units_sold", "revenue"],
            "rows": [
                ["Advisory", 9, 9, 48000.00],
                ["Data", 4, 5, 15000.00],
                ["Research", 21, 21, 13650.00],
            ],
        },
        "signups": {
            "title": "Client Onboarding by Month",
            "explanation": "New institutional accounts onboarded over the last 6 months.",
            "chart_type": "line",
            "columns": ["month", "new_signups"],
            "rows": [
                ["Month -5", 4],
                ["Month -4", 5],
                ["Month -3", 7],
                ["Month -2", 8],
                ["Month -1", 11],
                ["Current", 13],
            ],
        },
    },
}

DEMO_SQL_BY_KIND = {
    "revenue": """SELECT
  c.full_name AS customer,
  c.city,
  COUNT(o.order_id) AS orders,
  SUM(o.total_amount) AS total_revenue
FROM customers c
JOIN orders o ON o.customer_id = c.customer_id
WHERE o.status = 'completed'
  AND o.order_date >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month')
  AND o.order_date <  DATE_TRUNC('month', CURRENT_DATE)
GROUP BY c.customer_id, c.full_name, c.city
ORDER BY total_revenue DESC
LIMIT 5""",
    "orders": """SELECT
  c.full_name AS customer,
  c.city,
  COUNT(o.order_id) AS order_count,
  SUM(o.total_amount) AS total_revenue
FROM customers c
JOIN orders o ON o.customer_id = c.customer_id
WHERE o.status = 'completed'
  AND o.order_date >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month')
  AND o.order_date <  DATE_TRUNC('month', CURRENT_DATE)
GROUP BY c.customer_id, c.full_name, c.city
ORDER BY order_count DESC
LIMIT 5""",
    "visits": """SELECT
  c.full_name AS customer,
  c.city,
  COUNT(v.visit_id) AS repeat_visits
FROM customers c
JOIN visits v ON v.customer_id = c.customer_id
WHERE v.visited_at >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month')
  AND v.visited_at <  DATE_TRUNC('month', CURRENT_DATE)
GROUP BY c.customer_id, c.full_name, c.city
ORDER BY repeat_visits DESC
LIMIT 5""",
    "quarter": """SELECT
  p.category,
  COUNT(o.order_id) AS orders,
  SUM(o.quantity) AS units_sold,
  SUM(o.total_amount) AS revenue
FROM orders o
JOIN products p ON p.product_id = o.product_id
WHERE o.status = 'completed'
  AND o.order_date >= DATE_TRUNC('quarter', CURRENT_DATE)
GROUP BY p.category
ORDER BY revenue DESC
LIMIT 200""",
    "signups": """SELECT
  TO_CHAR(DATE_TRUNC('month', signup_date), 'Mon YYYY') AS month,
  COUNT(*) AS new_signups
FROM customers
WHERE signup_date >= CURRENT_DATE - INTERVAL '6 months'
GROUP BY DATE_TRUNC('month', signup_date)
ORDER BY DATE_TRUNC('month', signup_date) ASC
LIMIT 200""",
}


def build_demo_ready_response(
    question: str,
    clarification: str | None,
    tenant: dict[str, Any],
) -> dict[str, Any]:
    slug = tenant["slug"]
    dataset_map = TENANT_DEMO_ROWS.get(slug, TENANT_DEMO_ROWS["archival-ledger"])
    combined = f"{question} {clarification or ''}".lower()

    if "visit" in combined:
        kind = "visits"
    elif "order count" in combined or "most order" in combined or "frequent" in combined:
        kind = "orders"
    elif "sign" in combined or "new customer" in combined:
        kind = "signups"
    elif "quarter" in combined or "category" in combined:
        kind = "quarter"
    else:
        kind = "revenue"

    entry = dataset_map[kind]
    return {
        "status": "ready",
        "title": entry["title"],
        "explanation": entry["explanation"],
        "chart_type": entry["chart_type"],
        "sql_query": DEMO_SQL_BY_KIND[kind],
        "columns": entry["columns"],
        "rows": entry["rows"],
        "row_count": len(entry["rows"]),
        "execution_time_ms": 11.4,
        "tenant_id": tenant["tenant_id"],
        "tenant_slug": tenant["slug"],
        "tenant_name": tenant["name"],
        "mode": "demo",
    }
