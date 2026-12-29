-- =============================================================================
-- LedgerAsk — Multi-Tenant Demo Seed Data (Idempotent)
-- Seeds 3 distinct white-label tenants with relative dates (last 6 months)
-- so "Who was the best customer last month?" yields distinct winners across
-- Total Revenue, Order Count, and Repeat Visits for every tenant.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Seed 3 White-Label Tenants
-- -----------------------------------------------------------------------------
INSERT INTO tenants (tenant_id, slug, name, logo_url, theme_json)
VALUES
(
    '8f1a4b2c-9d3e-4f10-a1b2-3c4d5e6fc402',
    'archival-ledger',
    'LedgerAsk Demo',
    '/logo.png',
    '{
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
      "fontMono": "IBM Plex Mono"
    }'::jsonb
),
(
    '3b9e7c10-5a2d-4c88-b9f1-8e7d6c5b7d18',
    'swiss-blueprint',
    'Northstar Analytics',
    '/logo.png',
    '{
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
      "fontMono": "JetBrains Mono"
    }'::jsonb
),
(
    'a21d8f40-6e3b-4a91-9c44-2f1e0d9c9e54',
    'espresso-brass',
    'Kestrel Capital',
    '/logo.png',
    '{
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
      "fontMono": "Fira Code"
    }'::jsonb
)
ON CONFLICT (slug) DO UPDATE
SET name = EXCLUDED.name,
    logo_url = EXCLUDED.logo_url,
    theme_json = EXCLUDED.theme_json;

-- Clear existing demo rows for these 3 tenants so re-running seed.sql is clean
DELETE FROM visits    WHERE tenant_id IN ('8f1a4b2c-9d3e-4f10-a1b2-3c4d5e6fc402', '3b9e7c10-5a2d-4c88-b9f1-8e7d6c5b7d18', 'a21d8f40-6e3b-4a91-9c44-2f1e0d9c9e54');
DELETE FROM orders    WHERE tenant_id IN ('8f1a4b2c-9d3e-4f10-a1b2-3c4d5e6fc402', '3b9e7c10-5a2d-4c88-b9f1-8e7d6c5b7d18', 'a21d8f40-6e3b-4a91-9c44-2f1e0d9c9e54');
DELETE FROM products  WHERE tenant_id IN ('8f1a4b2c-9d3e-4f10-a1b2-3c4d5e6fc402', '3b9e7c10-5a2d-4c88-b9f1-8e7d6c5b7d18', 'a21d8f40-6e3b-4a91-9c44-2f1e0d9c9e54');
DELETE FROM customers WHERE tenant_id IN ('8f1a4b2c-9d3e-4f10-a1b2-3c4d5e6fc402', '3b9e7c10-5a2d-4c88-b9f1-8e7d6c5b7d18', 'a21d8f40-6e3b-4a91-9c44-2f1e0d9c9e54');

-- -----------------------------------------------------------------------------
-- 2. Procedural Seed Block for All 3 Tenants (Last 6 Months Relative to Today)
-- -----------------------------------------------------------------------------
DO $$
DECLARE
    t1 UUID := '8f1a4b2c-9d3e-4f10-a1b2-3c4d5e6fc402'; -- LedgerAsk Demo (Retail)
    t2 UUID := '3b9e7c10-5a2d-4c88-b9f1-8e7d6c5b7d18'; -- Northstar Analytics (B2B SaaS / Hardware)
    t3 UUID := 'a21d8f40-6e3b-4a91-9c44-2f1e0d9c9e54'; -- Kestrel Capital (Advisory / Research)

    last_month_start TIMESTAMPTZ := DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month');
    this_month_start TIMESTAMPTZ := DATE_TRUNC('month', CURRENT_DATE);

    -- Tenant 1 IDs
    c_maya INT; c_daniel INT; c_sana INT; c_liam INT; c_nadia INT;
    c_omar INT; c_hannah INT; c_elena INT; c_priya INT; c_jonas INT;
    p_coat INT; p_bag INT; p_boots INT; p_scarf INT; p_watch INT;

    -- Tenant 2 IDs
    c2_vanguard INT; c2_meridian INT; c2_cobalt INT; c2_harbor INT; c2_summit INT; c2_apex INT;
    p2_sensor INT; p2_gateway INT; p2_license INT; p2_support INT;

    -- Tenant 3 IDs
    c3_aldgate INT; c3_bayside INT; c3_cairn INT; c3_dover INT; c3_elms INT; c3_falkirk INT;
    p3_brief INT; p3_terminal INT; p3_audit INT; p3_advisory INT;

    i INT;
BEGIN
    -- =========================================================================
    -- TENANT 1: LedgerAsk Demo (Archival Ledger)
    -- Last Month Winners:
    --   Revenue winner: Maya Patel ($12,480 across 6 high-ticket orders)
    --   Order Count winner: Omar Farooq (14 smaller orders totaling $4,900)
    --   Repeat Visits winner: Elena Rostova (28 visits last month)
    -- =========================================================================
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t1, 'Maya Patel',    'maya.patel@example.com',    CURRENT_DATE - INTERVAL '165 days', 'Austin')        RETURNING customer_id INTO c_maya;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t1, 'Daniel Brooks', 'daniel.brooks@example.com', CURRENT_DATE - INTERVAL '142 days', 'Chicago')       RETURNING customer_id INTO c_daniel;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t1, 'Sana Tariq',    'sana.tariq@example.com',    CURRENT_DATE - INTERVAL '120 days', 'Seattle')       RETURNING customer_id INTO c_sana;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t1, 'Liam O''Connor','liam.oconnor@example.com',  CURRENT_DATE - INTERVAL '95 days',  'Boston')        RETURNING customer_id INTO c_liam;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t1, 'Nadia Chen',    'nadia.chen@example.com',    CURRENT_DATE - INTERVAL '78 days',  'Denver')        RETURNING customer_id INTO c_nadia;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t1, 'Omar Farooq',   'omar.farooq@example.com',   CURRENT_DATE - INTERVAL '64 days',  'New York')      RETURNING customer_id INTO c_omar;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t1, 'Hannah Kim',    'hannah.kim@example.com',    CURRENT_DATE - INTERVAL '48 days',  'Portland')      RETURNING customer_id INTO c_hannah;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t1, 'Elena Rostova', 'elena.rostova@example.com', CURRENT_DATE - INTERVAL '32 days',  'San Francisco') RETURNING customer_id INTO c_elena;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t1, 'Priya Nair',    'priya.nair@example.com',    CURRENT_DATE - INTERVAL '18 days',  'Chicago')       RETURNING customer_id INTO c_priya;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t1, 'Jonas Lind',    'jonas.lind@example.com',    CURRENT_DATE - INTERVAL '6 days',   'Seattle')       RETURNING customer_id INTO c_jonas;

    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t1, 'Archival Wool Overcoat', 'Outerwear',     1040.00) RETURNING product_id INTO p_coat;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t1, 'Saddle Leather Brief',   'Leather Goods',  820.00) RETURNING product_id INTO p_bag;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t1, 'Goodyear Chelsea Boot',  'Footwear',       480.00) RETURNING product_id INTO p_boots;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t1, 'Cashmere Ribbed Scarf',  'Accessories',    175.00) RETURNING product_id INTO p_scarf;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t1, 'Field Mechanical Watch', 'Accessories',    640.00) RETURNING product_id INTO p_watch;

    -- Last month orders for Tenant 1
    -- Maya Patel: 6 orders * $2,080 = $12,480 (Revenue #1)
    FOR i IN 1..6 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t1, c_maya, p_coat, 2, 2080.00, last_month_start + (i * INTERVAL '4 days'), 'completed');
    END LOOP;

    -- Daniel Brooks: 5 orders * $1,928 = $9,640
    FOR i IN 1..5 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t1, c_daniel, p_bag, 2, 1928.00, last_month_start + (i * INTERVAL '5 days'), 'completed');
    END LOOP;

    -- Sana Tariq: 6 orders * $1,320 = $7,920
    FOR i IN 1..6 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t1, c_sana, p_watch, 2, 1320.00, last_month_start + (i * INTERVAL '4 days') + INTERVAL '3 hours', 'completed');
    END LOOP;

    -- Omar Farooq: 14 orders * $350 = $4,900 (Order Count #1)
    FOR i IN 1..14 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t1, c_omar, p_scarf, 2, 350.00, last_month_start + (i * INTERVAL '1 day') + INTERVAL '12 hours', 'completed');
    END LOOP;

    -- Hannah Kim: 11 orders * $480 = $5,280 (Order Count #2)
    FOR i IN 1..11 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t1, c_hannah, p_boots, 1, 480.00, last_month_start + (i * INTERVAL '2 days'), 'completed');
    END LOOP;

    -- Liam & Nadia + refunded/cancelled orders
    FOR i IN 1..4 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t1, c_liam, p_bag, 1, 1352.50, last_month_start + (i * INTERVAL '6 days'), 'completed');
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t1, c_nadia, p_coat, 1, 1070.00, last_month_start + (i * INTERVAL '6 days') + INTERVAL '6 hours', 'completed');
    END LOOP;

    INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status) VALUES
        (t1, c_elena, p_coat,  1, 1040.00, last_month_start + INTERVAL '9 days',  'refunded'),
        (t1, c_priya, p_boots, 1,  480.00, last_month_start + INTERVAL '14 days', 'cancelled'),
        -- Current month & prior months for quarterly / trend queries
        (t1, c_maya,   p_coat,  3, 3120.00, this_month_start + INTERVAL '2 days', 'completed'),
        (t1, c_daniel, p_bag,   2, 1640.00, this_month_start + INTERVAL '3 days', 'completed'),
        (t1, c_sana,   p_boots, 2,  960.00, this_month_start + INTERVAL '4 days', 'completed'),
        (t1, c_omar,   p_scarf, 4,  700.00, this_month_start + INTERVAL '5 days', 'completed'),
        (t1, c_priya,  p_watch, 2, 1280.00, last_month_start - INTERVAL '20 days', 'completed'),
        (t1, c_jonas,  p_coat,  2, 2080.00, last_month_start - INTERVAL '45 days', 'completed'),
        (t1, c_maya,   p_bag,   3, 2460.00, last_month_start - INTERVAL '75 days', 'completed'),
        (t1, c_daniel, p_boots, 4, 1920.00, last_month_start - INTERVAL '105 days','completed');

    -- Last month visits for Tenant 1
    -- Elena Rostova: 28 visits (Repeat Visits #1)
    FOR i IN 1..28 LOOP
        INSERT INTO visits (tenant_id, customer_id, visited_at)
        VALUES (t1, c_elena, last_month_start + (i * INTERVAL '22 hours'));
    END LOOP;
    -- Omar Farooq: 23 visits
    FOR i IN 1..23 LOOP
        INSERT INTO visits (tenant_id, customer_id, visited_at)
        VALUES (t1, c_omar, last_month_start + (i * INTERVAL '1 day'));
    END LOOP;
    -- Priya Nair: 19 visits
    FOR i IN 1..19 LOOP
        INSERT INTO visits (tenant_id, customer_id, visited_at)
        VALUES (t1, c_priya, last_month_start + (i * INTERVAL '1 day') + INTERVAL '5 hours');
    END LOOP;
    -- Jonas Lind: 16 visits
    FOR i IN 1..16 LOOP
        INSERT INTO visits (tenant_id, customer_id, visited_at)
        VALUES (t1, c_jonas, last_month_start + (i * INTERVAL '1 day') + INTERVAL '9 hours');
    END LOOP;
    -- Maya Patel: 12 visits
    FOR i IN 1..12 LOOP
        INSERT INTO visits (tenant_id, customer_id, visited_at)
        VALUES (t1, c_maya, last_month_start + (i * INTERVAL '2 days'));
    END LOOP;

    -- =========================================================================
    -- TENANT 2: Northstar Analytics (Swiss Blueprint)
    -- Last Month Winners:
    --   Revenue winner: Vanguard Logistics ($18,600 across 3 orders)
    --   Order Count winner: Cobalt Freight (12 orders totaling $7,200)
    --   Repeat Visits winner: Harbor Maritime (31 visits last month)
    -- =========================================================================
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t2, 'Vanguard Logistics', 'ops@vanguardlog.example',    CURRENT_DATE - INTERVAL '150 days', 'Rotterdam') RETURNING customer_id INTO c2_vanguard;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t2, 'Meridian Supply',    'billing@meridian.example',   CURRENT_DATE - INTERVAL '110 days', 'Hamburg')   RETURNING customer_id INTO c2_meridian;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t2, 'Cobalt Freight',     'dispatch@cobalt.example',    CURRENT_DATE - INTERVAL '85 days',  'Zurich')    RETURNING customer_id INTO c2_cobalt;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t2, 'Harbor Maritime',    'port@harbormaritime.example',CURRENT_DATE - INTERVAL '55 days',  'Antwerp')   RETURNING customer_id INTO c2_harbor;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t2, 'Summit Rail Co.',    'data@summitrail.example',    CURRENT_DATE - INTERVAL '25 days',  'Munich')    RETURNING customer_id INTO c2_summit;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t2, 'Apex Coldchain',     'fleet@apexcold.example',     CURRENT_DATE - INTERVAL '10 days',  'Basel')     RETURNING customer_id INTO c2_apex;

    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t2, 'Telemetry Sensor Pack', 'Hardware',  600.00) RETURNING product_id INTO p2_sensor;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t2, 'Edge Fleet Gateway',    'Hardware', 3100.00) RETURNING product_id INTO p2_gateway;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t2, 'Route Optimization Pro','Software', 1450.00) RETURNING product_id INTO p2_license;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t2, '24/7 SLA Support Tier', 'Services',  850.00) RETURNING product_id INTO p2_support;

    -- Vanguard: 3 orders * $6,200 = $18,600 (Revenue #1)
    FOR i IN 1..3 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t2, c2_vanguard, p2_gateway, 2, 6200.00, last_month_start + (i * INTERVAL '8 days'), 'completed');
    END LOOP;
    -- Meridian: 5 orders * $2,900 = $14,500
    FOR i IN 1..5 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t2, c2_meridian, p2_license, 2, 2900.00, last_month_start + (i * INTERVAL '5 days'), 'completed');
    END LOOP;
    -- Cobalt: 12 orders * $600 = $7,200 (Order Count #1)
    FOR i IN 1..12 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t2, c2_cobalt, p2_sensor, 1, 600.00, last_month_start + (i * INTERVAL '2 days'), 'completed');
    END LOOP;
    -- Summit & Apex + refunded/cancelled + current/prior months
    INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status) VALUES
        (t2, c2_summit,   p2_support, 4, 3400.00, last_month_start + INTERVAL '11 days', 'completed'),
        (t2, c2_apex,     p2_license, 2, 2900.00, last_month_start + INTERVAL '18 days', 'completed'),
        (t2, c2_harbor,   p2_gateway, 1, 3100.00, last_month_start + INTERVAL '15 days', 'cancelled'),
        (t2, c2_vanguard, p2_license, 3, 4350.00, this_month_start + INTERVAL '2 days',  'completed'),
        (t2, c2_meridian, p2_sensor,  5, 3000.00, this_month_start + INTERVAL '4 days',  'completed'),
        (t2, c2_cobalt,   p2_support, 3, 2550.00, last_month_start - INTERVAL '35 days', 'completed');

    -- Harbor Maritime: 31 visits (Repeat Visits #1)
    FOR i IN 1..31 LOOP
        INSERT INTO visits (tenant_id, customer_id, visited_at)
        VALUES (t2, c2_harbor, last_month_start + (i * INTERVAL '20 hours'));
    END LOOP;
    FOR i IN 1..18 LOOP
        INSERT INTO visits (tenant_id, customer_id, visited_at)
        VALUES (t2, c2_cobalt, last_month_start + (i * INTERVAL '1 day'));
    END LOOP;
    FOR i IN 1..14 LOOP
        INSERT INTO visits (tenant_id, customer_id, visited_at)
        VALUES (t2, c2_summit, last_month_start + (i * INTERVAL '2 days'));
    END LOOP;

    -- =========================================================================
    -- TENANT 3: Kestrel Capital (Espresso & Brass)
    -- Last Month Winners:
    --   Revenue winner: Aldgate Partners ($24,000 across 4 orders)
    --   Order Count winner: Cairn Wealth (15 orders totaling $9,750)
    --   Repeat Visits winner: Dover Family Office (26 visits last month)
    -- =========================================================================
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t3, 'Aldgate Partners',    'desk@aldgate.example',   CURRENT_DATE - INTERVAL '170 days', 'London')    RETURNING customer_id INTO c3_aldgate;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t3, 'Bayside Endowment',   'cio@bayside.example',    CURRENT_DATE - INTERVAL '130 days', 'New York')  RETURNING customer_id INTO c3_bayside;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t3, 'Cairn Wealth',        'ops@cairnwealth.example',CURRENT_DATE - INTERVAL '90 days',  'Edinburgh') RETURNING customer_id INTO c3_cairn;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t3, 'Dover Family Office', 'info@doverfo.example',   CURRENT_DATE - INTERVAL '60 days',  'Geneva')    RETURNING customer_id INTO c3_dover;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t3, 'Elms Credit Fund',    'risk@elmscredit.example',CURRENT_DATE - INTERVAL '30 days',  'Singapore') RETURNING customer_id INTO c3_elms;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t3, 'Falkirk Holdings',    'ir@falkirk.example',     CURRENT_DATE - INTERVAL '12 days',  'Toronto')   RETURNING customer_id INTO c3_falkirk;

    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t3, 'Macro Research Brief',    'Research',  650.00) RETURNING product_id INTO p3_brief;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t3, 'Portfolio Risk Terminal', 'Data',     3000.00) RETURNING product_id INTO p3_terminal;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t3, 'Compliance Ledger Audit', 'Advisory', 4500.00) RETURNING product_id INTO p3_audit;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t3, 'Quarterly Strategy Desk', 'Advisory', 6000.00) RETURNING product_id INTO p3_advisory;

    -- Aldgate Partners: 4 orders * $6,000 = $24,000 (Revenue #1)
    FOR i IN 1..4 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t3, c3_aldgate, p3_advisory, 1, 6000.00, last_month_start + (i * INTERVAL '6 days'), 'completed');
    END LOOP;
    -- Bayside Endowment: 4 orders * $4,500 = $18,000
    FOR i IN 1..4 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t3, c3_bayside, p3_audit, 1, 4500.00, last_month_start + (i * INTERVAL '6 days') + INTERVAL '4 hours', 'completed');
    END LOOP;
    -- Cairn Wealth: 15 orders * $650 = $9,750 (Order Count #1)
    FOR i IN 1..15 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t3, c3_cairn, p3_brief, 1, 650.00, last_month_start + (i * INTERVAL '1 day') + INTERVAL '18 hours', 'completed');
    END LOOP;
    -- Additional orders
    INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status) VALUES
        (t3, c3_elms,    p3_terminal, 2, 6000.00, last_month_start + INTERVAL '10 days', 'completed'),
        (t3, c3_falkirk, p3_terminal, 1, 3000.00, last_month_start + INTERVAL '19 days', 'completed'),
        (t3, c3_dover,   p3_audit,    1, 4500.00, last_month_start + INTERVAL '12 days', 'refunded'),
        (t3, c3_aldgate, p3_terminal, 2, 6000.00, this_month_start + INTERVAL '3 days',  'completed'),
        (t3, c3_bayside, p3_brief,    6, 3900.00, this_month_start + INTERVAL '4 days',  'completed'),
        (t3, c3_elms,    p3_advisory, 1, 6000.00, last_month_start - INTERVAL '40 days', 'completed');

    -- Dover Family Office: 26 visits (Repeat Visits #1)
    FOR i IN 1..26 LOOP
        INSERT INTO visits (tenant_id, customer_id, visited_at)
        VALUES (t3, c3_dover, last_month_start + (i * INTERVAL '23 hours'));
    END LOOP;
    FOR i IN 1..19 LOOP
        INSERT INTO visits (tenant_id, customer_id, visited_at)
        VALUES (t3, c3_cairn, last_month_start + (i * INTERVAL '1 day'));
    END LOOP;
    FOR i IN 1..15 LOOP
        INSERT INTO visits (tenant_id, customer_id, visited_at)
        VALUES (t3, c3_elms, last_month_start + (i * INTERVAL '1 day') + INTERVAL '10 hours');
    END LOOP;
END
$$;

COMMIT;
