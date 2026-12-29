"""Fallback single-tenant branding, schema metadata, and distinct industry demo datasets."""

from typing import Any

from backend.schemas import ColumnSchema, TableSchema

TENANT_SLUG_ALIASES: dict[str, str] = {
    "ledgerask-demo": "ledgerask-demo",
    "archival-ledger": "ledgerask-demo",
    "demo": "ledgerask-demo",
    "northstar-analytics": "northstar-analytics",
    "swiss-blueprint": "northstar-analytics",
    "northstar": "northstar-analytics",
    "kestrel-capital": "kestrel-capital",
    "espresso-brass": "kestrel-capital",
    "kestrel": "kestrel-capital",
}


def normalize_tenant_slug(slug: str) -> str:
    cleaned = (slug or "").strip().lower()
    return TENANT_SLUG_ALIASES.get(cleaned, cleaned or "ledgerask-demo")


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
]

NORTHSTAR_LOGO_SVG = (
    '<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Northstar Analytics">'
    '<rect x="2" y="2" width="32" height="32" rx="6" stroke="#1B4D89" stroke-width="1.75"/>'
    '<path d="M18 6L20.8 15.2L30 18L20.8 20.8L18 30L15.2 20.8L6 18L15.2 15.2L18 6Z" stroke="#1B4D89" stroke-width="1.75" stroke-linejoin="miter"/>'
    '<circle cx="18" cy="18" r="2.2" fill="#D97706"/>'
    "</svg>"
)

KESTREL_LOGO_SVG = (
    '<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Kestrel Capital">'
    '<path d="M18 3L31 8.5V18.5C31 25.4 25.4 30.8 18 33C10.6 30.8 5 25.4 5 18.5V8.5L18 3Z" stroke="#C89D66" stroke-width="1.6"/>'
    '<path d="M13 11.5V24.5M13 18.2L22.5 11.5M16.8 15.6L23 24.5" stroke="#C89D66" stroke-width="1.8" stroke-linecap="square"/>'
    '<circle cx="24" cy="11.5" r="1.5" fill="#7B9E89"/>'
    "</svg>"
)

DEFAULT_TENANTS_BY_SLUG: dict[str, dict[str, Any]] = {
    "ledgerask-demo": {
        "tenant_id": "8f1a4b2c-9d3e-4f10-a1b2-3c4d5e6fc402",
        "slug": "ledgerask-demo",
        "name": "LedgerAsk Demo",
        "tagline": "Specialty Goods & Archival Print Ledger",
        "logo_url": "/logo.png",
        "logo_svg": None,
        "theme_json": {
            "slug": "ledgerask-demo",
            "brandName": "LedgerAsk Demo",
            "tagline": "Specialty Goods & Archival Print Ledger",
            "industry": "Specialty Goods & Print",
            "canvas": "#F7F5F0",
            "surface": "#FFFFFF",
            "border": "#E5E0D8",
            "ink": "#1C1917",
            "muted": "#6B655D",
            "accent": "#1F4E46",
            "accentInk": "#FFFFFF",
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
    "northstar-analytics": {
        "tenant_id": "3b9e7c10-5a2d-4c88-b9f1-8e7d6c5b7d18",
        "slug": "northstar-analytics",
        "name": "Northstar Analytics",
        "tagline": "B2B SaaS Telemetry & Revenue Intelligence",
        "logo_url": None,
        "logo_svg": NORTHSTAR_LOGO_SVG,
        "theme_json": {
            "slug": "northstar-analytics",
            "brandName": "Northstar Analytics",
            "tagline": "B2B SaaS Telemetry & Revenue Intelligence",
            "industry": "B2B SaaS",
            "canvas": "#F3F5F7",
            "surface": "#FFFFFF",
            "border": "#D5DCE2",
            "ink": "#111820",
            "muted": "#5A6675",
            "accent": "#1B4D89",
            "accentInk": "#FFFFFF",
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
    "kestrel-capital": {
        "tenant_id": "a21d8f40-6e3b-4a91-9c44-2f1e0d9c9e54",
        "slug": "kestrel-capital",
        "name": "Kestrel Capital",
        "tagline": "Private Wealth & Cross-Border Advisory",
        "logo_url": None,
        "logo_svg": KESTREL_LOGO_SVG,
        "theme_json": {
            "slug": "kestrel-capital",
            "brandName": "Kestrel Capital",
            "tagline": "Private Wealth & Cross-Border Advisory",
            "industry": "Advisory & Wealth",
            "canvas": "#141210",
            "surface": "#1E1B18",
            "border": "#302B26",
            "ink": "#F2ECE4",
            "muted": "#9E9488",
            "accent": "#C89D66",
            "accentInk": "#141210",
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
}

VAGUE_TRIGGERS = ("best", "top", "most active", "biggest", "popular", "performing", "valuable", "loyal")
EXPLICIT_METRIC_HINTS = ("revenue", "spend", "spent", "amount", "order count", "orders", "visits", "visit", "quantity", "units", "average order", "aov", "signup", "signed up")


def is_demo_ambiguous(question: str, clarification: str | None) -> bool:
    if clarification:
        return False
    lower = question.lower()
    return any(t in lower for t in VAGUE_TRIGGERS) and not any(h in lower for h in EXPLICIT_METRIC_HINTS)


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
    "ledgerask-demo": {
        "revenue": {
            "title": "Top Customers by Total Revenue",
            "explanation": "Last calendar month · Completed specialty goods & print orders.",
            "chart_type": "bar",
            "columns": ["customer", "city", "orders", "total_revenue"],
            "rows": [
                ["Zainab Qureshi", "Lahore", 4, 1120.00],
                ["Oliver Grant", "London", 5, 950.00],
                ["Ayesha Malik", "Lahore", 6, 744.00],
                ["Hamza Siddiqui", "Karachi", 13, 494.00],
                ["Bilal Mahmood", "Karachi", 9, 324.00],
            ],
        },
        "orders": {
            "title": "Top Customers by Order Count",
            "explanation": "Last calendar month · Completed orders ranked by purchase frequency.",
            "chart_type": "bar",
            "columns": ["customer", "city", "order_count", "total_revenue"],
            "rows": [
                ["Hamza Siddiqui", "Karachi", 13, 494.00],
                ["Bilal Mahmood", "Karachi", 9, 324.00],
                ["Ayesha Malik", "Lahore", 6, 744.00],
                ["Oliver Grant", "London", 5, 950.00],
                ["Zainab Qureshi", "Lahore", 4, 1120.00],
            ],
        },
        "visits": {
            "title": "Top Customers by Repeat Visits",
            "explanation": "Last calendar month · Distinct storefront sessions logged.",
            "chart_type": "bar",
            "columns": ["customer", "city", "repeat_visits"],
            "rows": [
                ["Clara Whitfield", "London", 27],
                ["Hamza Siddiqui", "Karachi", 20],
                ["Saad Rehman", "Lahore", 15],
                ["Zainab Qureshi", "Lahore", 11],
            ],
        },
        "quarter": {
            "title": "Total Revenue This Quarter",
            "explanation": "Completed orders grouped by print & stationery category.",
            "chart_type": "bar",
            "columns": ["category", "orders", "units_sold", "revenue"],
            "rows": [
                ["Writing Instruments", 15, 29, 1724.00],
                ["Print Editions", 8, 13, 1235.00],
                ["Books", 9, 15, 930.00],
                ["Notebooks", 17, 17, 646.00],
            ],
        },
        "signups": {
            "title": "Customer Signups by Month",
            "explanation": "New collector accounts registered over the last 6 months.",
            "chart_type": "line",
            "columns": ["month", "new_signups"],
            "rows": [["Month -5", 8], ["Month -4", 11], ["Month -3", 14], ["Month -2", 18], ["Month -1", 22], ["Current", 26]],
        },
    },
    "northstar-analytics": {
        "revenue": {
            "title": "Top Accounts by Total Revenue",
            "explanation": "Last calendar month · Completed SaaS subscriptions & audits.",
            "chart_type": "bar",
            "columns": ["customer", "city", "orders", "total_revenue"],
            "rows": [
                ["Krono Systems GmbH", "Berlin", 4, 9600.00],
                ["Rhein Dataworks AG", "Berlin", 6, 4740.00],
                ["Polar Logistics Corp", "Toronto", 8, 2800.00],
                ["Maple Cloud Inc.", "Toronto", 14, 2744.00],
            ],
        },
        "orders": {
            "title": "Top Accounts by Order Count",
            "explanation": "Last calendar month · Completed seat & tier invoices.",
            "chart_type": "bar",
            "columns": ["customer", "city", "order_count", "total_revenue"],
            "rows": [
                ["Maple Cloud Inc.", "Toronto", 14, 2744.00],
                ["Polar Logistics Corp", "Toronto", 8, 2800.00],
                ["Rhein Dataworks AG", "Berlin", 6, 4740.00],
                ["Krono Systems GmbH", "Berlin", 4, 9600.00],
            ],
        },
        "visits": {
            "title": "Top Accounts by Repeat Visits",
            "explanation": "Last calendar month · Telemetry console sessions logged.",
            "chart_type": "bar",
            "columns": ["customer", "city", "repeat_visits"],
            "rows": [
                ["Straits FinTech Pte", "Singapore", 34],
                ["Maple Cloud Inc.", "Toronto", 22],
                ["Marina AI Labs", "Singapore", 16],
                ["Krono Systems GmbH", "Berlin", 11],
            ],
        },
        "quarter": {
            "title": "Total Revenue This Quarter",
            "explanation": "Completed SaaS billings grouped by product tier.",
            "chart_type": "bar",
            "columns": ["category", "orders", "units_sold", "revenue"],
            "rows": [
                ["Enterprise", 5, 5, 12000.00],
                ["API Platform", 9, 11, 7900.00],
                ["Data Infra", 11, 11, 3850.00],
                ["Core SaaS", 14, 56, 2744.00],
            ],
        },
        "signups": {
            "title": "Workspace Signups by Month",
            "explanation": "New B2B accounts onboarded over the last 6 months.",
            "chart_type": "line",
            "columns": ["month", "new_signups"],
            "rows": [["Month -5", 5], ["Month -4", 7], ["Month -3", 10], ["Month -2", 12], ["Month -1", 15], ["Current", 19]],
        },
    },
    "kestrel-capital": {
        "revenue": {
            "title": "Top Clients by Total Revenue",
            "explanation": "Last calendar month · Completed wealth & estate advisory mandates.",
            "chart_type": "bar",
            "columns": ["customer", "city", "orders", "total_revenue"],
            "rows": [
                ["Alpen Trust AG", "Zurich", 3, 54000.00],
                ["Limmat Family Partners", "Zurich", 3, 34500.00],
                ["Al Noor Sovereign Desk", "Dubai", 5, 21000.00],
                ["Mercer Private Office", "New York", 11, 16500.00],
            ],
        },
        "orders": {
            "title": "Top Clients by Order Count",
            "explanation": "Last calendar month · Completed advisory engagements ranked by count.",
            "chart_type": "bar",
            "columns": ["customer", "city", "order_count", "total_revenue"],
            "rows": [
                ["Mercer Private Office", "New York", 11, 16500.00],
                ["Al Noor Sovereign Desk", "Dubai", 5, 21000.00],
                ["Alpen Trust AG", "Zurich", 3, 54000.00],
                ["Limmat Family Partners", "Zurich", 3, 34500.00],
            ],
        },
        "visits": {
            "title": "Top Clients by Repeat Visits",
            "explanation": "Last calendar month · Private client portal sessions logged.",
            "chart_type": "bar",
            "columns": ["customer", "city", "repeat_visits"],
            "rows": [
                ["Crescent Holdings DIFC", "Dubai", 29],
                ["Mercer Private Office", "New York", 19],
                ["Hudson Endowment Group", "New York", 14],
                ["Alpen Trust AG", "Zurich", 9],
            ],
        },
        "quarter": {
            "title": "Total Revenue This Quarter",
            "explanation": "Completed client billings grouped by advisory practice.",
            "chart_type": "bar",
            "columns": ["category", "orders", "units_sold", "revenue"],
            "rows": [
                ["Estate", 4, 4, 72000.00],
                ["Advisory", 5, 5, 57500.00],
                ["Tax", 7, 7, 29400.00],
                ["Portfolio", 11, 11, 16500.00],
            ],
        },
        "signups": {
            "title": "Client Onboarding by Month",
            "explanation": "New family office & institutional mandates over the last 6 months.",
            "chart_type": "line",
            "columns": ["month", "new_signups"],
            "rows": [["Month -5", 3], ["Month -4", 4], ["Month -3", 5], ["Month -2", 7], ["Month -1", 9], ["Current", 11]],
        },
    },
}

DEMO_SQL_BY_KIND = {
    "revenue": "SELECT c.full_name AS customer, c.city, COUNT(o.order_id) AS orders, SUM(o.total_amount) AS total_revenue\nFROM customers c JOIN orders o ON o.customer_id = c.customer_id\nWHERE o.status = 'completed'\n  AND o.order_date >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month')\n  AND o.order_date < DATE_TRUNC('month', CURRENT_DATE)\nGROUP BY c.customer_id, c.full_name, c.city\nORDER BY total_revenue DESC\nLIMIT 5",
    "orders": "SELECT c.full_name AS customer, c.city, COUNT(o.order_id) AS order_count, SUM(o.total_amount) AS total_revenue\nFROM customers c JOIN orders o ON o.customer_id = c.customer_id\nWHERE o.status = 'completed'\n  AND o.order_date >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month')\n  AND o.order_date < DATE_TRUNC('month', CURRENT_DATE)\nGROUP BY c.customer_id, c.full_name, c.city\nORDER BY order_count DESC\nLIMIT 5",
    "visits": "SELECT c.full_name AS customer, c.city, COUNT(v.visit_id) AS repeat_visits\nFROM customers c JOIN visits v ON v.customer_id = c.customer_id\nWHERE v.visited_at >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month')\n  AND v.visited_at < DATE_TRUNC('month', CURRENT_DATE)\nGROUP BY c.customer_id, c.full_name, c.city\nORDER BY repeat_visits DESC\nLIMIT 5",
    "quarter": "SELECT p.category, COUNT(o.order_id) AS orders, SUM(o.quantity) AS units_sold, SUM(o.total_amount) AS revenue\nFROM orders o JOIN products p ON p.product_id = o.product_id\nWHERE o.status = 'completed' AND o.order_date >= DATE_TRUNC('quarter', CURRENT_DATE)\nGROUP BY p.category\nORDER BY revenue DESC\nLIMIT 200",
    "signups": "SELECT TO_CHAR(DATE_TRUNC('month', signup_date), 'Mon YYYY') AS month, COUNT(*) AS new_signups\nFROM customers\nWHERE signup_date >= CURRENT_DATE - INTERVAL '6 months'\nGROUP BY DATE_TRUNC('month', signup_date)\nORDER BY DATE_TRUNC('month', signup_date) ASC\nLIMIT 200",
}


def build_demo_ready_response(question: str, clarification: str | None, tenant: dict[str, Any]) -> dict[str, Any]:
    slug = normalize_tenant_slug(tenant["slug"])
    dataset_map = TENANT_DEMO_ROWS.get(slug, TENANT_DEMO_ROWS["ledgerask-demo"])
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
