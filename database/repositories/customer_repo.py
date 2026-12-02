"""
QDC Customer Repository
CRUD and multi-field search operations for customer profiles.
"""
import json
import sqlite3
from typing import List, Dict, Any, Optional

class CustomerRepository:
    def __init__(self, conn: sqlite3.Connection):
        self.conn = conn

    def _format_customer(self, row: sqlite3.Row) -> Dict[str, Any]:
        """Converts an SQLite row to a clean customer dictionary with parsed preferences."""
        d = dict(row)
        if d.get("preferences"):
            try:
                d["preferences"] = json.loads(d["preferences"])
            except Exception:
                d["preferences"] = [p.strip() for p in d["preferences"].split(",") if p.strip()]
        else:
            d["preferences"] = []
        d["phone"] = d.get("mobile", "")
        return d

    def get_all_with_stats(self) -> List[Dict[str, Any]]:
        """Returns all registered customers with aggregated order metrics and balances.
        Excludes system/deleted placeholder entries (e.g. walk-in legacy CUST-100).
        """
        cursor = self.conn.cursor()
        cursor.execute("""
            SELECT 
                c.id, c.name, c.mobile, c.address, c.membership_id, c.preferences, c.created_at,
                COUNT(o.order_no) AS total_orders,
                COALESCE(SUM(CASE WHEN o.balance > 0 AND o.status != 'Cancelled' THEN o.balance ELSE 0 END), 0) AS total_balance,
                COALESCE(SUM(CASE WHEN o.balance > 0 AND o.status != 'Cancelled' THEN o.balance ELSE 0 END), 0) AS amount_due,
                COALESCE(SUM(CASE WHEN o.ready > 0 THEN o.ready ELSE 0 END), 0) AS ready_pcs,
                COALESCE(SUM(CASE WHEN o.under_process > 0 THEN o.under_process ELSE 0 END), 0) AS under_process_pcs,
                MAX(o.order_date) AS last_order_date
            FROM customers c
            LEFT JOIN orders o ON c.id = o.customer_id
            WHERE c.id != 'CUST-100'
              AND c.name NOT LIKE '[DELETED]%'
            GROUP BY c.id
            ORDER BY c.created_at DESC;
        """)
        return [self._format_customer(row) for row in cursor.fetchall()]

    def search(self, query: str) -> List[Dict[str, Any]]:
        """Search customers by name, phone, address, or membership ID.
        Excludes system/deleted placeholder entries (e.g. walk-in legacy CUST-100).
        """
        q = query.strip()
        EXCLUDE_CLAUSE = "AND id != 'CUST-100' AND name NOT LIKE '[DELETED]%'"
        if not q:
            cursor = self.conn.cursor()
            cursor.execute(f"SELECT * FROM customers WHERE 1=1 {EXCLUDE_CLAUSE} ORDER BY created_at DESC LIMIT 20;")
            return [self._format_customer(row) for row in cursor.fetchall()]

        cursor = self.conn.cursor()
        search_term = f"%{q}%"
        cursor.execute(f"""
            SELECT * FROM customers 
            WHERE (name LIKE ? 
               OR mobile LIKE ? 
               OR membership_id LIKE ? 
               OR address LIKE ?)
            {EXCLUDE_CLAUSE}
            ORDER BY name ASC 
            LIMIT 25;
        """, (search_term, search_term, search_term, search_term))
        return [self._format_customer(row) for row in cursor.fetchall()]

    def get_by_id(self, customer_id: str) -> Optional[Dict[str, Any]]:
        cursor = self.conn.cursor()
        cursor.execute("SELECT * FROM customers WHERE id = ?;", (customer_id,))
        row = cursor.fetchone()
        return self._format_customer(row) if row else None

    def get_by_mobile(self, mobile: str) -> Optional[Dict[str, Any]]:
        cursor = self.conn.cursor()
        cursor.execute("SELECT * FROM customers WHERE mobile = ?;", (mobile,))
        row = cursor.fetchone()
        return self._format_customer(row) if row else None

    def create(self, customer_data: Dict[str, Any]) -> Dict[str, Any]:
        """Creates a new customer with auto-generated ID & Membership ID."""
        cursor = self.conn.cursor()
        
        mobile = (customer_data.get("mobile") or customer_data.get("phone") or "").strip()
        if mobile:
            existing = self.get_by_mobile(mobile)
            if existing:
                # Update name if provided and return existing
                new_name = customer_data.get("name", "").strip()
                if new_name and new_name != "New Customer" and new_name != existing.get("name"):
                    cursor.execute("UPDATE customers SET name = ? WHERE id = ?;", (new_name, existing["id"]))
                    self.conn.commit()
                    return self.get_by_id(existing["id"])
                return existing

        # Generate collision-free unique ID and Membership ID
        cursor.execute("SELECT id, membership_id FROM customers;")
        rows = cursor.fetchall()
        existing_ids = {r["id"] for r in rows if r["id"]}
        existing_mems = {r["membership_id"] for r in rows if r["membership_id"]}

        next_cust_num = len(rows) + 101
        while f"CUST-{next_cust_num}" in existing_ids:
            next_cust_num += 1
        cust_id = f"CUST-{next_cust_num}"

        next_mem_num = 9500 + len(rows) + 1
        while f"MEM-{next_mem_num}" in existing_mems:
            next_mem_num += 1
        mem_id = f"MEM-{next_mem_num}"

        prefs = customer_data.get("preferences", [])
        if isinstance(prefs, list):
            prefs_json = json.dumps(prefs)
        else:
            prefs_json = json.dumps([str(prefs)])

        cursor.execute("""
            INSERT INTO customers (
                id, membership_id, name, mobile, email, address, preferences, 
                rating, credit_rating, last_visit, customer_since, notes, amount_due, total_spent
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
        """, (
            cust_id,
            mem_id,
            customer_data.get("name", "New Customer"),
            customer_data.get("mobile", customer_data.get("phone", "")),
            customer_data.get("email", ""),
            customer_data.get("address", ""),
            prefs_json,
            customer_data.get("rating", 5),
            customer_data.get("credit_rating", "A"),
            "Today",
            customer_data.get("customer_since", "2026-10-16"),
            customer_data.get("notes", ""),
            0,
            0
        ))
        self.conn.commit()
        return self.get_by_id(cust_id)

    def update(self, customer_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Updates an existing customer's profile details."""
        cursor = self.conn.cursor()
        existing = self.get_by_id(customer_id)
        if not existing:
            return None

        name = data.get("name", existing.get("name", "")).strip()
        mobile = (data.get("mobile") or data.get("phone") or existing.get("mobile", "")).strip()
        email = data.get("email", existing.get("email", "")).strip()
        address = data.get("address", existing.get("address", "")).strip()
        credit_rating = data.get("credit_rating", existing.get("credit_rating", "A")).strip()
        notes = data.get("notes", existing.get("notes", "")).strip()

        prefs = data.get("preferences", existing.get("preferences", []))
        if isinstance(prefs, list):
            prefs_json = json.dumps(prefs)
        elif isinstance(prefs, str):
            try:
                prefs_json = json.dumps(json.loads(prefs))
            except Exception:
                prefs_json = json.dumps([p.strip() for p in prefs.split(",") if p.strip()])
        else:
            prefs_json = json.dumps([])

        cursor.execute("""
            UPDATE customers 
            SET name = ?, mobile = ?, email = ?, address = ?, credit_rating = ?, preferences = ?, notes = ?
            WHERE id = ?;
        """, (name, mobile, email, address, credit_rating, prefs_json, notes, customer_id))
        self.conn.commit()
        return self.get_by_id(customer_id)
