-- =============================================================================
-- LedgerAsk — Multi-Tenant PostgreSQL Schema & Row-Level Security (RLS)
-- Compatible with Neon, Supabase, and standard PostgreSQL 15+
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Tenants Table (White-Label Brand & Theme Configuration)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tenants (
    tenant_id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug        VARCHAR(50)  NOT NULL UNIQUE,
    name        VARCHAR(100) NOT NULL,
    tagline     TEXT,
    logo_url    TEXT,
    logo_svg    TEXT,
    theme_json  JSONB        NOT NULL DEFAULT '{}'::jsonb,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Safe idempotent upgrade for existing databases
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS tagline TEXT;
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS logo_svg TEXT;

-- -----------------------------------------------------------------------------
-- 2. Shared Multi-Tenant Analytics Tables
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS customers (
    customer_id SERIAL PRIMARY KEY,
    tenant_id   UUID         NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
    full_name   VARCHAR(100) NOT NULL,
    email       VARCHAR(120) NOT NULL,
    signup_date DATE         NOT NULL,
    city        VARCHAR(60),
    CONSTRAINT uq_customers_tenant_email UNIQUE (tenant_id, email)
);

CREATE TABLE IF NOT EXISTS products (
    product_id  SERIAL PRIMARY KEY,
    tenant_id   UUID           NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
    name        VARCHAR(100)   NOT NULL,
    category    VARCHAR(60)    NOT NULL,
    unit_price  NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0)
);

CREATE TABLE IF NOT EXISTS orders (
    order_id     SERIAL PRIMARY KEY,
    tenant_id    UUID           NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
    customer_id  INT            NOT NULL REFERENCES customers(customer_id) ON DELETE CASCADE,
    product_id   INT            NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
    quantity     INT            NOT NULL CHECK (quantity > 0),
    total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
    order_date   TIMESTAMPTZ    NOT NULL,
    status       VARCHAR(20)    NOT NULL DEFAULT 'completed'
                 CHECK (status IN ('completed', 'refunded', 'cancelled'))
);

CREATE TABLE IF NOT EXISTS visits (
    visit_id    SERIAL PRIMARY KEY,
    tenant_id   UUID        NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
    customer_id INT         NOT NULL REFERENCES customers(customer_id) ON DELETE CASCADE,
    visited_at  TIMESTAMPTZ NOT NULL
);

-- -----------------------------------------------------------------------------
-- 3. Performance Indexes (Tenant-First Composite Indexes)
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_customers_tenant_signup ON customers (tenant_id, signup_date);
CREATE INDEX IF NOT EXISTS idx_products_tenant_category ON products (tenant_id, category);
CREATE INDEX IF NOT EXISTS idx_orders_tenant_date_status ON orders (tenant_id, order_date, status);
CREATE INDEX IF NOT EXISTS idx_orders_tenant_customer ON orders (tenant_id, customer_id);
CREATE INDEX IF NOT EXISTS idx_visits_tenant_customer_time ON visits (tenant_id, customer_id, visited_at);

-- -----------------------------------------------------------------------------
-- 4. Row-Level Security (RLS) — Enabled & Forced on All 4 Data Tables
-- -----------------------------------------------------------------------------
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers FORCE ROW LEVEL SECURITY;

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE products FORCE ROW LEVEL SECURITY;

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders FORCE ROW LEVEL SECURITY;

ALTER TABLE visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE visits FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_isolation_customers ON customers;
CREATE POLICY tenant_isolation_customers ON customers
    FOR SELECT
    USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

DROP POLICY IF EXISTS tenant_isolation_products ON products;
CREATE POLICY tenant_isolation_products ON products
    FOR SELECT
    USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

DROP POLICY IF EXISTS tenant_isolation_orders ON orders;
CREATE POLICY tenant_isolation_orders ON orders
    FOR SELECT
    USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

DROP POLICY IF EXISTS tenant_isolation_visits ON visits;
CREATE POLICY tenant_isolation_visits ON visits
    FOR SELECT
    USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

-- -----------------------------------------------------------------------------
-- 5. Restricted Non-Superuser Read-Only Role (ledgerask_readonly)
--    CRITICAL: Do NOT use Supabase's built-in `postgres` or
--    `supabase_read_only_user` roles for AI-generated SQL — both bypass RLS.
--    `ledgerask_readonly` has NOBYPASSRLS and SELECT-only grants on the 5 tables.
--    Replace CHANGE_ME_STRONG_PASSWORD with a strong password before production.
-- -----------------------------------------------------------------------------
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ledgerask_readonly') THEN
        CREATE ROLE ledgerask_readonly
            LOGIN
            NOSUPERUSER
            NOCREATEDB
            NOCREATEROLE
            NOREPLICATION
            NOBYPASSRLS
            PASSWORD 'CHANGE_ME_STRONG_PASSWORD';
    END IF;
END
$$;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM ledgerask_readonly;
GRANT USAGE ON SCHEMA public TO ledgerask_readonly;
GRANT SELECT ON TABLE tenants, customers, products, orders, visits TO ledgerask_readonly;

-- Ensure future tables do not accidentally grant write privileges
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLES FROM ledgerask_readonly;
