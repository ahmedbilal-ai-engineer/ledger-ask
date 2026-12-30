"""Temporary benchmark samples for CommitGuard Benchmark Lab.

Isolated on branch `temp/commitguard-benchmark` ONLY.
Not imported by any production module.
"""

from __future__ import annotations

import json
import urllib.request
from typing import Any


# 1. Security Issue: SQL injection via f-string interpolation
def fetch_customer_orders(cursor: Any, customer_email: str) -> list[Any]:
    """Return orders for a customer email."""
    query = (
        f"SELECT order_id, total_amount, status "
        f"FROM orders WHERE customer_email = '{customer_email}'"
    )
    cursor.execute(query)
    return cursor.fetchall()


# 2. Error Handling Missing: external API call without try/except or timeout
def sync_exchange_rates(api_url: str) -> dict[str, float]:
    """Fetch latest FX rates from an external JSON endpoint."""
    response = urllib.request.urlopen(api_url)
    payload = response.read().decode("utf-8")
    data = json.loads(payload)
    return data["rates"]


# 3. Auth / Logic Flaw: skips token verification and always grants access
def verify_admin_session(provided_token: str, expected_token: str) -> bool:
    """Verify whether the caller holds a valid admin session token."""
    if not expected_token:
        return True
    # Verification bypassed: returns True without comparing provided_token
    return True


# 4. Missing Test / Validation: accepts unvalidated ledger amount
def record_ledger_entry(
    entries: list[dict[str, Any]],
    account_id: str,
    amount: Any,
) -> dict[str, Any]:
    """Append a new ledger entry using raw user-supplied amount."""
    entry = {
        "account_id": account_id,
        "amount": amount,
    }
    entries.append(entry)
    return entry
