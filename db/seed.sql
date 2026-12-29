-- =============================================================================
-- LedgerAsk — Isolated Multi-Tenant Seed Data (3 Distinct Industries)
-- Idempotent and safe to re-run in Supabase SQL Editor.
--
-- 1. ledgerask-demo       (Specialty Goods & Print | Lahore, Karachi, London | $18-$140)
-- 2. northstar-analytics  (B2B SaaS Analytics      | Berlin, Toronto, Singapore | $49-$2,400)
-- 3. kestrel-capital      (Private Wealth Advisory | Zurich, Dubai, New York | $1,500-$18,000)
--
-- Within EVERY company, "Who was the best customer last month?" returns 3
-- distinct #1 winners across Total Revenue, Order Count, and Repeat Visits.
-- =============================================================================

BEGIN;

-- Ensure optional branding columns exist
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS tagline TEXT;
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS logo_svg TEXT;

-- -----------------------------------------------------------------------------
-- 1. Upsert 3 Isolated White-Label Companies
-- -----------------------------------------------------------------------------
INSERT INTO tenants (tenant_id, slug, name, tagline, logo_url, logo_svg, theme_json)
VALUES
(
    '8f1a4b2c-9d3e-4f10-a1b2-3c4d5e6fc402',
    'ledgerask-demo',
    'LedgerAsk Demo',
    'Specialty Goods & Archival Print Ledger',
    '/logo.png',
    NULL,
    '{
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
      "fontMono": "IBM Plex Mono"
    }'::jsonb
),
(
    '3b9e7c10-5a2d-4c88-b9f1-8e7d6c5b7d18',
    'northstar-analytics',
    'Northstar Analytics',
    'B2B SaaS Telemetry & Revenue Intelligence',
    NULL,
    '<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Northstar Analytics"><rect x="2" y="2" width="32" height="32" rx="6" stroke="#1B4D89" stroke-width="1.75"/><path d="M18 6L20.8 15.2L30 18L20.8 20.8L18 30L15.2 20.8L6 18L15.2 15.2L18 6Z" stroke="#1B4D89" stroke-width="1.75" stroke-linejoin="miter"/><circle cx="18" cy="18" r="2.2" fill="#D97706"/></svg>',
    '{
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
      "fontMono": "JetBrains Mono"
    }'::jsonb
),
(
    'a21d8f40-6e3b-4a91-9c44-2f1e0d9c9e54',
    'kestrel-capital',
    'Kestrel Capital',
    'Private Wealth & Cross-Border Advisory',
    NULL,
    '<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Kestrel Capital"><path d="M18 3L31 8.5V18.5C31 25.4 25.4 30.8 18 33C10.6 30.8 5 25.4 5 18.5V8.5L18 3Z" stroke="#C89D66" stroke-width="1.6"/><path d="M13 11.5V24.5M13 18.2L22.5 11.5M16.8 15.6L23 24.5" stroke="#C89D66" stroke-width="1.8" stroke-linecap="square"/><circle cx="24" cy="11.5" r="1.5" fill="#7B9E89"/></svg>',
    '{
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
      "fontMono": "Fira Code"
    }'::jsonb
)
ON CONFLICT (tenant_id) DO UPDATE
SET slug       = EXCLUDED.slug,
    name       = EXCLUDED.name,
    tagline    = EXCLUDED.tagline,
    logo_url   = EXCLUDED.logo_url,
    logo_svg   = EXCLUDED.logo_svg,
    theme_json = EXCLUDED.theme_json;

-- Clear prior seed rows for these 3 tenants so re-running seed.sql is clean
DELETE FROM visits    WHERE tenant_id IN ('8f1a4b2c-9d3e-4f10-a1b2-3c4d5e6fc402', '3b9e7c10-5a2d-4c88-b9f1-8e7d6c5b7d18', 'a21d8f40-6e3b-4a91-9c44-2f1e0d9c9e54');
DELETE FROM orders    WHERE tenant_id IN ('8f1a4b2c-9d3e-4f10-a1b2-3c4d5e6fc402', '3b9e7c10-5a2d-4c88-b9f1-8e7d6c5b7d18', 'a21d8f40-6e3b-4a91-9c44-2f1e0d9c9e54');
DELETE FROM products  WHERE tenant_id IN ('8f1a4b2c-9d3e-4f10-a1b2-3c4d5e6fc402', '3b9e7c10-5a2d-4c88-b9f1-8e7d6c5b7d18', 'a21d8f40-6e3b-4a91-9c44-2f1e0d9c9e54');
DELETE FROM customers WHERE tenant_id IN ('8f1a4b2c-9d3e-4f10-a1b2-3c4d5e6fc402', '3b9e7c10-5a2d-4c88-b9f1-8e7d6c5b7d18', 'a21d8f40-6e3b-4a91-9c44-2f1e0d9c9e54');

-- -----------------------------------------------------------------------------
-- 2. Distinct Industry Seed Data (Last 6 Months Relative to CURRENT_DATE)
-- -----------------------------------------------------------------------------
DO $$
DECLARE
    t1 UUID := '8f1a4b2c-9d3e-4f10-a1b2-3c4d5e6fc402'; -- LedgerAsk Demo (Specialty Goods & Print)
    t2 UUID := '3b9e7c10-5a2d-4c88-b9f1-8e7d6c5b7d18'; -- Northstar Analytics (B2B SaaS)
    t3 UUID := 'a21d8f40-6e3b-4a91-9c44-2f1e0d9c9e54'; -- Kestrel Capital (Advisory & Wealth)

    last_mo TIMESTAMPTZ := DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month');
    this_mo TIMESTAMPTZ := DATE_TRUNC('month', CURRENT_DATE);

    -- Tenant 1: Specialty Goods & Print (Lahore, Karachi, London | $18-$140)
    c1_zainab INT; c1_hamza INT; c1_ayesha INT; c1_oliver INT; c1_bilal INT;
    c1_clara INT; c1_saad INT; c1_fatima INT;
    p1_pen INT; p1_folio INT; p1_book INT; p1_notebook INT; p1_ink INT;

    -- Tenant 2: B2B SaaS (Berlin, Toronto, Singapore | $49-$2,400)
    c2_krono INT; c2_maple INT; c2_straits INT; c2_rhein INT; c2_polar INT; c2_marina INT;
    p2_audit INT; p2_api INT; p2_pipeline INT; p2_seat INT;

    -- Tenant 3: Advisory & Wealth (Zurich, Dubai, New York | $1,500-$18,000)
    c3_alpen INT; c3_crescent INT; c3_mercer INT; c3_limmat INT; c3_difc INT; c3_hudson INT;
    p3_estate INT; p3_tax INT; p3_portfolio INT; p3_structuring INT;

    i INT;
BEGIN
    -- =========================================================================
    -- COMPANY 1: LedgerAsk Demo — Specialty Goods & Print
    -- Cities: Lahore, Karachi, London | Prices: $18–$140
    -- Last Month Winners:
    --   Total Revenue #1: Zainab Qureshi ($1,120 across 4 orders)
    --   Order Count   #1: Hamza Siddiqui (13 orders totaling $494)
    --   Repeat Visits #1: Clara Whitfield (27 visits)
    -- =========================================================================
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t1, 'Zainab Qureshi',  'zainab.qureshi@printstudio.pk', CURRENT_DATE - INTERVAL '160 days', 'Lahore')  RETURNING customer_id INTO c1_zainab;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t1, 'Hamza Siddiqui',  'hamza.siddiqui@karachipress.pk',CURRENT_DATE - INTERVAL '135 days', 'Karachi') RETURNING customer_id INTO c1_hamza;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t1, 'Ayesha Malik',    'ayesha.malik@atelier.pk',       CURRENT_DATE - INTERVAL '110 days', 'Lahore')  RETURNING customer_id INTO c1_ayesha;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t1, 'Oliver Grant',    'oliver.grant@bloomsbury.co.uk', CURRENT_DATE - INTERVAL '88 days',  'London')  RETURNING customer_id INTO c1_oliver;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t1, 'Bilal Mahmood',   'bilal.mahmood@cliftonbooks.pk', CURRENT_DATE - INTERVAL '65 days',  'Karachi') RETURNING customer_id INTO c1_bilal;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t1, 'Clara Whitfield', 'clara.w@shoreditchpress.co.uk', CURRENT_DATE - INTERVAL '42 days',  'London')  RETURNING customer_id INTO c1_clara;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t1, 'Saad Rehman',     'saad.rehman@gulbergpaper.pk',   CURRENT_DATE - INTERVAL '22 days',  'Lahore')  RETURNING customer_id INTO c1_saad;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t1, 'Fatima Noor',     'fatima.noor@mayfairbind.co.uk', CURRENT_DATE - INTERVAL '9 days',   'London')  RETURNING customer_id INTO c1_fatima;

    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t1, 'Machined Brass Fountain Pen', 'Writing Instruments', 140.00) RETURNING product_id INTO p1_pen;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t1, 'Linen Letterpress Folio',     'Print Editions',       95.00) RETURNING product_id INTO p1_folio;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t1, 'Monograph Hardcover Book',    'Books',                62.00) RETURNING product_id INTO p1_book;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t1, 'Archival Cotton Notebook',    'Notebooks',            38.00) RETURNING product_id INTO p1_notebook;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t1, 'Iron-Gall Bottled Ink',       'Writing Instruments',  18.00) RETURNING product_id INTO p1_ink;

    -- Zainab: 4 orders * $280 = $1,120 (Revenue #1)
    FOR i IN 1..4 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t1, c1_zainab, p1_pen, 2, 280.00, last_mo + (i * INTERVAL '6 days'), 'completed');
    END LOOP;
    -- Oliver: 5 orders * $190 = $950
    FOR i IN 1..5 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t1, c1_oliver, p1_folio, 2, 190.00, last_mo + (i * INTERVAL '5 days'), 'completed');
    END LOOP;
    -- Ayesha: 6 orders * $124 = $744
    FOR i IN 1..6 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t1, c1_ayesha, p1_book, 2, 124.00, last_mo + (i * INTERVAL '4 days'), 'completed');
    END LOOP;
    -- Hamza: 13 orders * $38 = $494 (Order Count #1)
    FOR i IN 1..13 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t1, c1_hamza, p1_notebook, 1, 38.00, last_mo + (i * INTERVAL '2 days'), 'completed');
    END LOOP;
    -- Bilal: 9 orders * $36 = $324 (Order Count #2)
    FOR i IN 1..9 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t1, c1_bilal, p1_ink, 2, 36.00, last_mo + (i * INTERVAL '2 days') + INTERVAL '6 hours', 'completed');
    END LOOP;

    -- Refunded, cancelled, current month & historical orders
    INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status) VALUES
        (t1, c1_clara,  p1_pen,      1, 140.00, last_mo + INTERVAL '11 days', 'refunded'),
        (t1, c1_saad,   p1_folio,    1,  95.00, last_mo + INTERVAL '17 days', 'cancelled'),
        (t1, c1_zainab, p1_folio,    3, 285.00, this_mo + INTERVAL '2 days',  'completed'),
        (t1, c1_oliver, p1_pen,      2, 280.00, this_mo + INTERVAL '3 days',  'completed'),
        (t1, c1_fatima, p1_book,     3, 186.00, this_mo + INTERVAL '4 days',  'completed'),
        (t1, c1_hamza,  p1_notebook, 4, 152.00, last_mo - INTERVAL '25 days', 'completed'),
        (t1, c1_ayesha, p1_pen,      2, 280.00, last_mo - INTERVAL '55 days', 'completed'),
        (t1, c1_bilal,  p1_book,     4, 248.00, last_mo - INTERVAL '90 days', 'completed');

    -- Clara Whitfield: 27 visits (Repeat Visits #1)
    FOR i IN 1..27 LOOP INSERT INTO visits (tenant_id, customer_id, visited_at) VALUES (t1, c1_clara,  last_mo + (i * INTERVAL '23 hours')); END LOOP;
    FOR i IN 1..20 LOOP INSERT INTO visits (tenant_id, customer_id, visited_at) VALUES (t1, c1_hamza,  last_mo + (i * INTERVAL '1 day')); END LOOP;
    FOR i IN 1..15 LOOP INSERT INTO visits (tenant_id, customer_id, visited_at) VALUES (t1, c1_saad,   last_mo + (i * INTERVAL '1 day') + INTERVAL '8 hours'); END LOOP;
    FOR i IN 1..11 LOOP INSERT INTO visits (tenant_id, customer_id, visited_at) VALUES (t1, c1_zainab, last_mo + (i * INTERVAL '2 days')); END LOOP;

    -- =========================================================================
    -- COMPANY 2: Northstar Analytics — B2B SaaS
    -- Cities: Berlin, Toronto, Singapore | Prices: $49–$2,400
    -- Last Month Winners:
    --   Total Revenue #1: Krono Systems GmbH ($9,600 across 4 orders)
    --   Order Count   #1: Maple Cloud Inc.   (14 orders totaling $2,744)
    --   Repeat Visits #1: Straits FinTech    (34 visits)
    -- =========================================================================
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t2, 'Krono Systems GmbH',   'billing@kronosys.de',     CURRENT_DATE - INTERVAL '155 days', 'Berlin')    RETURNING customer_id INTO c2_krono;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t2, 'Maple Cloud Inc.',     'finance@maplecloud.ca',   CURRENT_DATE - INTERVAL '125 days', 'Toronto')   RETURNING customer_id INTO c2_maple;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t2, 'Straits FinTech Pte',  'ops@straitsfintech.sg',   CURRENT_DATE - INTERVAL '92 days',  'Singapore') RETURNING customer_id INTO c2_straits;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t2, 'Rhein Dataworks AG',   'ap@rheindata.de',         CURRENT_DATE - INTERVAL '68 days',  'Berlin')    RETURNING customer_id INTO c2_rhein;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t2, 'Polar Logistics Corp', 'it@polarlogistics.ca',    CURRENT_DATE - INTERVAL '36 days',  'Toronto')   RETURNING customer_id INTO c2_polar;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t2, 'Marina AI Labs',       'founders@marinaai.sg',    CURRENT_DATE - INTERVAL '12 days',  'Singapore') RETURNING customer_id INTO c2_marina;

    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t2, 'Enterprise Security Audit', 'Enterprise',   2400.00) RETURNING product_id INTO p2_audit;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t2, 'API Pro Tier (Monthly)',    'API Platform',  790.00) RETURNING product_id INTO p2_api;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t2, 'Realtime Pipeline Sync',    'Data Infra',    350.00) RETURNING product_id INTO p2_pipeline;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t2, 'Team Seat License',         'Core SaaS',      49.00) RETURNING product_id INTO p2_seat;

    -- Krono Systems: 4 orders * $2,400 = $9,600 (Revenue #1)
    FOR i IN 1..4 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t2, c2_krono, p2_audit, 1, 2400.00, last_mo + (i * INTERVAL '6 days'), 'completed');
    END LOOP;
    -- Rhein Dataworks: 6 orders * $790 = $4,740
    FOR i IN 1..6 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t2, c2_rhein, p2_api, 1, 790.00, last_mo + (i * INTERVAL '4 days'), 'completed');
    END LOOP;
    -- Maple Cloud: 14 orders * $196 = $2,744 (Order Count #1)
    FOR i IN 1..14 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t2, c2_maple, p2_seat, 4, 196.00, last_mo + (i * INTERVAL '1 day') + INTERVAL '14 hours', 'completed');
    END LOOP;
    -- Polar Logistics: 8 orders * $350 = $2,800
    FOR i IN 1..8 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t2, c2_polar, p2_pipeline, 1, 350.00, last_mo + (i * INTERVAL '3 days'), 'completed');
    END LOOP;

    INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status) VALUES
        (t2, c2_straits, p2_audit,    1, 2400.00, last_mo + INTERVAL '12 days', 'cancelled'),
        (t2, c2_marina,  p2_api,      1,  790.00, last_mo + INTERVAL '19 days', 'refunded'),
        (t2, c2_krono,   p2_api,      2, 1580.00, this_mo + INTERVAL '2 days',  'completed'),
        (t2, c2_marina,  p2_pipeline, 3, 1050.00, this_mo + INTERVAL '3 days',  'completed'),
        (t2, c2_straits, p2_api,      2, 1580.00, last_mo - INTERVAL '30 days', 'completed'),
        (t2, c2_rhein,   p2_audit,    1, 2400.00, last_mo - INTERVAL '70 days', 'completed');

    -- Straits FinTech: 34 visits (Repeat Visits #1)
    FOR i IN 1..34 LOOP INSERT INTO visits (tenant_id, customer_id, visited_at) VALUES (t2, c2_straits, last_mo + (i * INTERVAL '18 hours')); END LOOP;
    FOR i IN 1..22 LOOP INSERT INTO visits (tenant_id, customer_id, visited_at) VALUES (t2, c2_maple,   last_mo + (i * INTERVAL '1 day')); END LOOP;
    FOR i IN 1..16 LOOP INSERT INTO visits (tenant_id, customer_id, visited_at) VALUES (t2, c2_marina,  last_mo + (i * INTERVAL '1 day') + INTERVAL '6 hours'); END LOOP;
    FOR i IN 1..11 LOOP INSERT INTO visits (tenant_id, customer_id, visited_at) VALUES (t2, c2_krono,   last_mo + (i * INTERVAL '2 days')); END LOOP;

    -- =========================================================================
    -- COMPANY 3: Kestrel Capital — Advisory & Wealth
    -- Cities: Zurich, Dubai, New York | Prices: $1,500–$18,000
    -- Last Month Winners:
    --   Total Revenue #1: Alpen Trust AG         ($54,000 across 3 orders)
    --   Order Count   #1: Mercer Private Office  (11 orders totaling $16,500)
    --   Repeat Visits #1: Crescent Holdings DIFC (29 visits)
    -- =========================================================================
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t3, 'Alpen Trust AG',          'desk@alpentrust.ch',     CURRENT_DATE - INTERVAL '170 days', 'Zurich')   RETURNING customer_id INTO c3_alpen;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t3, 'Crescent Holdings DIFC',  'office@crescentdifc.ae', CURRENT_DATE - INTERVAL '135 days', 'Dubai')    RETURNING customer_id INTO c3_crescent;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t3, 'Mercer Private Office',   'cio@mercerpo.com',       CURRENT_DATE - INTERVAL '98 days',  'New York') RETURNING customer_id INTO c3_mercer;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t3, 'Limmat Family Partners',  'wealth@limmatfp.ch',     CURRENT_DATE - INTERVAL '64 days',  'Zurich')   RETURNING customer_id INTO c3_limmat;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t3, 'Al Noor Sovereign Desk',  'advisory@alnoor.ae',     CURRENT_DATE - INTERVAL '31 days',  'Dubai')    RETURNING customer_id INTO c3_difc;
    INSERT INTO customers (tenant_id, full_name, email, signup_date, city) VALUES
        (t3, 'Hudson Endowment Group',  'ir@hudsonendow.com',     CURRENT_DATE - INTERVAL '14 days',  'New York') RETURNING customer_id INTO c3_hudson;

    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t3, 'Estate Planning Mandate',   'Estate',    18000.00) RETURNING product_id INTO p3_estate;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t3, 'Cross-Border Structuring',  'Advisory',  11500.00) RETURNING product_id INTO p3_structuring;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t3, 'Tax Strategy Retainer',     'Tax',        4200.00) RETURNING product_id INTO p3_tax;
    INSERT INTO products (tenant_id, name, category, unit_price) VALUES (t3, 'Quarterly Portfolio Review','Portfolio',  1500.00) RETURNING product_id INTO p3_portfolio;

    -- Alpen Trust AG: 3 orders * $18,000 = $54,000 (Revenue #1)
    FOR i IN 1..3 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t3, c3_alpen, p3_estate, 1, 18000.00, last_mo + (i * INTERVAL '8 days'), 'completed');
    END LOOP;
    -- Limmat Family Partners: 3 orders * $11,500 = $34,500
    FOR i IN 1..3 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t3, c3_limmat, p3_structuring, 1, 11500.00, last_mo + (i * INTERVAL '7 days'), 'completed');
    END LOOP;
    -- Al Noor Sovereign Desk: 5 orders * $4,200 = $21,000
    FOR i IN 1..5 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t3, c3_difc, p3_tax, 1, 4200.00, last_mo + (i * INTERVAL '5 days'), 'completed');
    END LOOP;
    -- Mercer Private Office: 11 orders * $1,500 = $16,500 (Order Count #1)
    FOR i IN 1..11 LOOP
        INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status)
        VALUES (t3, c3_mercer, p3_portfolio, 1, 1500.00, last_mo + (i * INTERVAL '2 days'), 'completed');
    END LOOP;

    INSERT INTO orders (tenant_id, customer_id, product_id, quantity, total_amount, order_date, status) VALUES
        (t3, c3_crescent, p3_estate,      1, 18000.00, last_mo + INTERVAL '14 days', 'refunded'),
        (t3, c3_hudson,   p3_tax,         1,  4200.00, last_mo + INTERVAL '20 days', 'cancelled'),
        (t3, c3_alpen,    p3_structuring, 1, 11500.00, this_mo + INTERVAL '2 days',  'completed'),
        (t3, c3_hudson,   p3_tax,         2,  8400.00, this_mo + INTERVAL '4 days',  'completed'),
        (t3, c3_crescent, p3_structuring, 1, 11500.00, last_mo - INTERVAL '40 days', 'completed'),
        (t3, c3_limmat,   p3_estate,      1, 18000.00, last_mo - INTERVAL '85 days', 'completed');

    -- Crescent Holdings DIFC: 29 visits (Repeat Visits #1)
    FOR i IN 1..29 LOOP INSERT INTO visits (tenant_id, customer_id, visited_at) VALUES (t3, c3_crescent, last_mo + (i * INTERVAL '21 hours')); END LOOP;
    FOR i IN 1..19 LOOP INSERT INTO visits (tenant_id, customer_id, visited_at) VALUES (t3, c3_mercer,   last_mo + (i * INTERVAL '1 day')); END LOOP;
    FOR i IN 1..14 LOOP INSERT INTO visits (tenant_id, customer_id, visited_at) VALUES (t3, c3_hudson,   last_mo + (i * INTERVAL '2 days')); END LOOP;
    FOR i IN 1..9  LOOP INSERT INTO visits (tenant_id, customer_id, visited_at) VALUES (t3, c3_alpen,    last_mo + (i * INTERVAL '2 days') + INTERVAL '6 hours'); END LOOP;
END
$$;

COMMIT;
