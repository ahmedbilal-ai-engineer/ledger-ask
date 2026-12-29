"""Unit tests for LedgerAsk SQL guardrails and Pydantic structured schemas."""

import unittest

from backend.schemas import ClarificationRequest, SQLResult
from backend.sql_guard import SQLGuardError, validate_and_sanitize_sql


class TestSQLGuard(unittest.TestCase):
    def test_valid_select_passes_and_appends_limit(self):
        sql = "SELECT full_name, city FROM customers ORDER BY signup_date DESC"
        safe = validate_and_sanitize_sql(sql)
        self.assertIn("SELECT full_name, city FROM customers", safe)
        self.assertTrue(safe.endswith("LIMIT 200"))

    def test_valid_select_with_smaller_limit_preserved(self):
        sql = "SELECT full_name FROM customers LIMIT 5;"
        safe = validate_and_sanitize_sql(sql)
        self.assertTrue(safe.endswith("LIMIT 5"))

    def test_valid_select_with_excessive_limit_clamped(self):
        sql = "SELECT full_name FROM customers LIMIT 5000"
        safe = validate_and_sanitize_sql(sql)
        self.assertTrue(safe.endswith("LIMIT 200"))

    def test_valid_cte_select_passes(self):
        sql = """
        WITH monthly AS (
            SELECT customer_id, SUM(total_amount) AS rev
            FROM orders
            WHERE status = 'completed'
            GROUP BY customer_id
        )
        SELECT c.full_name, m.rev
        FROM monthly m
        JOIN customers c ON c.customer_id = m.customer_id
        ORDER BY m.rev DESC
        LIMIT 10
        """
        safe = validate_and_sanitize_sql(sql)
        self.assertIn("WITH monthly AS", safe)
        self.assertTrue(safe.endswith("LIMIT 10"))

    def test_blocks_drop_table(self):
        with self.assertRaises(SQLGuardError):
            validate_and_sanitize_sql("DROP TABLE orders;")

    def test_blocks_delete(self):
        with self.assertRaises(SQLGuardError):
            validate_and_sanitize_sql("DELETE FROM customers WHERE customer_id = 1;")

    def test_blocks_insert_update_alter_truncate_grant_create(self):
        dangerous_queries = [
            "INSERT INTO customers (full_name) VALUES ('Mallory')",
            "UPDATE orders SET total_amount = 0",
            "ALTER TABLE customers ADD COLUMN hacked TEXT",
            "TRUNCATE TABLE visits",
            "GRANT ALL ON orders TO public",
            "CREATE TABLE evil (id INT)",
        ]
        for query in dangerous_queries:
            with self.subTest(query=query):
                with self.assertRaises(SQLGuardError):
                    validate_and_sanitize_sql(query)

    def test_blocks_multi_statement_injection(self):
        with self.assertRaises(SQLGuardError):
            validate_and_sanitize_sql("SELECT * FROM customers; DROP TABLE orders;")

    def test_blocks_select_into_and_dangerous_functions(self):
        with self.assertRaises(SQLGuardError):
            validate_and_sanitize_sql("SELECT * INTO temp_leak FROM customers")
        with self.assertRaises(SQLGuardError):
            validate_and_sanitize_sql("SELECT pg_sleep(10)")
        with self.assertRaises(SQLGuardError):
            validate_and_sanitize_sql("SELECT set_config('app.tenant_id', '00000000-0000-0000-0000-000000000000', true)")


class TestSchemas(unittest.TestCase):
    def test_sql_result_schema(self):
        res = SQLResult(
            sql_query="SELECT COUNT(*) FROM customers",
            chart_type="kpi",
            title="Total Customers",
            explanation="Counts all customers visible under tenant RLS.",
        )
        self.assertEqual(res.status, "ready")

    def test_clarification_request_schema(self):
        req = ClarificationRequest(
            question='What do you mean by "best customer"?',
            options=["Total Revenue", "Order Count", "Repeat Visits"],
        )
        self.assertEqual(req.status, "needs_clarification")
        self.assertEqual(len(req.options), 3)


if __name__ == "__main__":
    unittest.main()
