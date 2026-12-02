"""
QDC Account Repository
Manages expense ledgers and daily store expense / payment entries.
"""
import sqlite3
from typing import List, Dict, Any, Optional


class AccountRepository:
    def __init__(self, conn: sqlite3.Connection):
        self.conn = conn

    def get_ledgers(self) -> List[Dict[str, Any]]:
        cursor = self.conn.cursor()
        cursor.execute("SELECT id, name FROM expense_ledgers ORDER BY name COLLATE NOCASE ASC;")
        return [dict(r) for r in cursor.fetchall()]

    def add_ledger(self, name: str) -> Dict[str, Any]:
        clean = (name or "").strip()
        if not clean:
            return {"success": False, "error": "Ledger name is required."}
        cursor = self.conn.cursor()
        try:
            cursor.execute("INSERT INTO expense_ledgers (name) VALUES (?);", (clean,))
            self.conn.commit()
            cursor.execute("SELECT id, name FROM expense_ledgers WHERE id = ?;", (cursor.lastrowid,))
            return {"success": True, "ledger": dict(cursor.fetchone())}
        except sqlite3.IntegrityError:
            return {"success": False, "error": f"Ledger '{clean}' already exists."}
        except Exception as e:
            self.conn.rollback()
            return {"success": False, "error": str(e)}

    def get_cash_book(self, filters: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Builds a chronological Detailed Cash Book combining order cash receipts
        (advance_paid) and store expenses, with Opening Balance, Running Balance,
        SubTotal, and Closing Balance.
        """
        f = filters or {}
        date_from = (f.get("date_from") or "").strip()
        date_to = (f.get("date_to") or "").strip()
        user_name = (f.get("user_name") or "Farhan Ali").strip()

        cursor = self.conn.cursor()

        # 1. Opening Balance (everything strictly before date_from)
        opening_balance = 0.0
        if date_from:
            cursor.execute("""
                SELECT COALESCE(SUM(advance_paid), 0) AS total_in
                FROM orders
                WHERE status != 'Cancelled' AND COALESCE(advance_paid, 0) > 0 AND order_date < ?;
            """, (date_from,))
            in_before = float(cursor.fetchone()["total_in"] or 0)

            cursor.execute("""
                SELECT COALESCE(SUM(amount), 0) AS total_out
                FROM expenses
                WHERE expense_date < ?;
            """, (date_from,))
            out_before = float(cursor.fetchone()["total_out"] or 0)
            opening_balance = in_before - out_before

        # 2. Cash Received entries from orders
        ord_where = ["o.status != 'Cancelled'", "COALESCE(o.advance_paid, 0) > 0"]
        ord_params: List[Any] = []
        if date_from:
            ord_where.append("o.order_date >= ?")
            ord_params.append(date_from)
        if date_to:
            ord_where.append("o.order_date <= ?")
            ord_params.append(date_to)

        cursor.execute(f"""
            SELECT
                o.order_date AS entry_date,
                o.order_no,
                COALESCE(NULLIF(c.name, ''), o.customer_name) AS customer_name,
                COALESCE(o.advance_paid, 0) AS received,
                o.created_at
            FROM orders o
            LEFT JOIN customers c ON o.customer_id = c.id
            WHERE {' AND '.join(ord_where)};
        """, ord_params)
        raw_entries: List[Dict[str, Any]] = []
        for r in cursor.fetchall():
            d = dict(r)
            raw_entries.append({
                "entry_date": d.get("entry_date") or "",
                "description": f"Recd. Agt. Invoice# {d.get('order_no')} ({d.get('customer_name') or 'Customer'})",
                "received": float(d.get("received") or 0),
                "payment": 0.0,
                "user": user_name,
                "timestamp": str(d.get("created_at") or d.get("entry_date") or ""),
                "sort_kind": 0,
            })

        # 3. Cash Payment entries from expenses
        exp_where = ["1=1"]
        exp_params: List[Any] = []
        if date_from:
            exp_where.append("expense_date >= ?")
            exp_params.append(date_from)
        if date_to:
            exp_where.append("expense_date <= ?")
            exp_params.append(date_to)

        cursor.execute(f"""
            SELECT id, expense_date, ledger_name, amount, COALESCE(narration, '') AS narration, created_at
            FROM expenses
            WHERE {' AND '.join(exp_where)};
        """, exp_params)
        for r in cursor.fetchall():
            d = dict(r)
            narr = (d.get("narration") or "").strip()
            desc = f"Paid To {d.get('ledger_name')}" + (f" ({narr})" if narr else "")
            raw_entries.append({
                "entry_date": d.get("expense_date") or "",
                "description": desc,
                "received": 0.0,
                "payment": float(d.get("amount") or 0),
                "user": user_name,
                "timestamp": str(d.get("created_at") or d.get("expense_date") or ""),
                "sort_kind": 1,
            })

        # 4. Sort chronologically and compute running balance
        raw_entries.sort(key=lambda x: (x["entry_date"], x["timestamp"], x["sort_kind"]))

        running = opening_balance
        total_received = 0.0
        total_payment = 0.0
        entries = []
        for item in raw_entries:
            rec = item["received"]
            pay = item["payment"]
            total_received += rec
            total_payment += pay
            running += rec - pay
            entries.append({
                "entry_date": item["entry_date"],
                "description": item["description"],
                "received": rec,
                "payment": pay,
                "balance": running,
                "user": item["user"],
                "timestamp": item["timestamp"],
            })

        return {
            "success": True,
            "opening_balance": opening_balance,
            "total_received": total_received,
            "total_payment": total_payment,
            "closing_balance": running,
            "entries": entries,
        }

    def get_accounts_receivable(self, filters: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Aggregates customer-level business volume, pending garments, and pending
        receivable amounts across all non-cancelled orders.
        """
        f = filters or {}
        query = (f.get("query") or "").strip()
        only_pending = bool(f.get("only_pending", False))

        where = ["1=1"]
        params: List[Any] = []
        if query:
            where.append("(c.name LIKE ? OR c.mobile LIKE ? OR COALESCE(c.address, '') LIKE ?)")
            term = f"%{query}%"
            params.extend([term, term, term])

        having_sql = "HAVING balance_amount > 0 OR balance_pcs > 0" if only_pending else ""

        cursor = self.conn.cursor()
        cursor.execute(f"""
            SELECT
                c.id,
                c.name,
                COALESCE(NULLIF(c.address, ''), 'NA') AS address,
                COALESCE(c.mobile, '') AS mobile,
                COALESCE(NULLIF(c.preferences, ''), 'NONE') AS preference,
                COUNT(o.order_no) AS orders_count,
                COALESCE(SUM(o.total_pcs), 0) AS total_pcs,
                COALESCE(SUM(o.amount), 0) AS net_amount,
                COALESCE(SUM(CASE WHEN o.total_pcs > o.delivered THEN o.total_pcs - o.delivered ELSE 0 END), 0) AS balance_pcs,
                COALESCE(SUM(o.balance), 0) AS balance_amount,
                COALESCE(MIN(o.order_date), c.customer_since, '') AS first_visit,
                COALESCE(MAX(o.order_date), '') AS last_visit
            FROM customers c
            LEFT JOIN orders o
                ON c.id = o.customer_id AND o.status != 'Cancelled'
            WHERE {' AND '.join(where)}
            GROUP BY c.id
            {having_sql}
            ORDER BY balance_amount DESC, net_amount DESC, c.name COLLATE NOCASE ASC;
        """, params)

        rows = []
        total_orders = 0
        total_pcs = 0
        total_net_amount = 0.0
        total_balance_pcs = 0
        total_balance_amount = 0.0

        for r in cursor.fetchall():
            d = dict(r)
            addr = d.get("address") or ""
            parts = [p.strip() for p in addr.split(",") if p.strip()]
            d["area_location"] = parts[-2] if len(parts) >= 2 else ""

            d["orders_count"] = int(d.get("orders_count") or 0)
            d["total_pcs"] = int(d.get("total_pcs") or 0)
            d["net_amount"] = float(d.get("net_amount") or 0)
            d["balance_pcs"] = int(d.get("balance_pcs") or 0)
            d["balance_amount"] = float(d.get("balance_amount") or 0)

            total_orders += d["orders_count"]
            total_pcs += d["total_pcs"]
            total_net_amount += d["net_amount"]
            total_balance_pcs += d["balance_pcs"]
            total_balance_amount += d["balance_amount"]
            rows.append(d)

        return {
            "success": True,
            "customers": rows,
            "summary": {
                "total_customers": len(rows),
                "total_orders": total_orders,
                "total_pcs": total_pcs,
                "total_net_amount": total_net_amount,
                "total_balance_pcs": total_balance_pcs,
                "total_balance_amount": total_balance_amount,
            },
        }

    def get_expenses(self, filters: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        f = filters or {}
        date_from = (f.get("date_from") or "").strip()
        date_to = (f.get("date_to") or "").strip()
        ledger_name = (f.get("ledger_name") or "").strip()
        query = (f.get("query") or "").strip()

        where = ["1=1"]
        params: List[Any] = []

        if date_from:
            where.append("expense_date >= ?")
            params.append(date_from)
        if date_to:
            where.append("expense_date <= ?")
            params.append(date_to)
        if ledger_name and ledger_name.lower() != "all":
            where.append("ledger_name = ?")
            params.append(ledger_name)
        if query:
            where.append("(narration LIKE ? OR ledger_name LIKE ? OR CAST(id AS TEXT) LIKE ?)")
            term = f"%{query}%"
            params.extend([term, term, term])

        where_sql = " AND ".join(where)
        cursor = self.conn.cursor()
        cursor.execute(f"""
            SELECT id, expense_date, ledger_name, amount, COALESCE(narration, '') AS narration, created_at
            FROM expenses
            WHERE {where_sql}
            ORDER BY expense_date DESC, id DESC;
        """, params)
        rows = [dict(r) for r in cursor.fetchall()]
        total_amount = sum(float(r.get("amount") or 0) for r in rows)
        return {
            "success": True,
            "expenses": rows,
            "total_amount": total_amount,
            "count": len(rows),
        }

    def save_expense(self, data: Dict[str, Any]) -> Dict[str, Any]:
        exp_id = data.get("id")
        expense_date = (data.get("expense_date") or "").strip()
        ledger_name = (data.get("ledger_name") or "").strip()
        narration = (data.get("narration") or "").strip()
        try:
            amount = float(data.get("amount") or 0)
        except (TypeError, ValueError):
            return {"success": False, "error": "Invalid amount."}

        if not expense_date:
            return {"success": False, "error": "Expense date is required."}
        if not ledger_name:
            return {"success": False, "error": "Please select a Paid To / Ledger."}
        if amount <= 0:
            return {"success": False, "error": "Amount must be greater than 0."}

        cursor = self.conn.cursor()
        try:
            cursor.execute("INSERT OR IGNORE INTO expense_ledgers (name) VALUES (?);", (ledger_name,))
            if exp_id:
                cursor.execute("""
                    UPDATE expenses
                    SET expense_date = ?, ledger_name = ?, amount = ?, narration = ?
                    WHERE id = ?;
                """, (expense_date, ledger_name, amount, narration, int(exp_id)))
                target_id = int(exp_id)
            else:
                cursor.execute("""
                    INSERT INTO expenses (expense_date, ledger_name, amount, narration)
                    VALUES (?, ?, ?, ?);
                """, (expense_date, ledger_name, amount, narration))
                target_id = cursor.lastrowid
            self.conn.commit()
            cursor.execute("SELECT * FROM expenses WHERE id = ?;", (target_id,))
            row = cursor.fetchone()
            return {"success": True, "expense": dict(row) if row else None}
        except Exception as e:
            self.conn.rollback()
            return {"success": False, "error": str(e)}

    def get_cash_book(self, filters: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Builds a chronological Detailed Cash Book combining order cash receipts
        (advance_paid) and store expenses, with Opening Balance, Running Balance,
        SubTotal, and Closing Balance.
        """
        f = filters or {}
        date_from = (f.get("date_from") or "").strip()
        date_to = (f.get("date_to") or "").strip()
        user_name = (f.get("user_name") or "Farhan Ali").strip()

        cursor = self.conn.cursor()

        # 1. Opening Balance (everything strictly before date_from)
        opening_balance = 0.0
        if date_from:
            cursor.execute("""
                SELECT COALESCE(SUM(advance_paid), 0) AS total_in
                FROM orders
                WHERE status != 'Cancelled' AND COALESCE(advance_paid, 0) > 0 AND order_date < ?;
            """, (date_from,))
            in_before = float(cursor.fetchone()["total_in"] or 0)

            cursor.execute("""
                SELECT COALESCE(SUM(amount), 0) AS total_out
                FROM expenses
                WHERE expense_date < ?;
            """, (date_from,))
            out_before = float(cursor.fetchone()["total_out"] or 0)
            opening_balance = in_before - out_before

        # 2. Cash Received entries from orders
        ord_where = ["o.status != 'Cancelled'", "COALESCE(o.advance_paid, 0) > 0"]
        ord_params: List[Any] = []
        if date_from:
            ord_where.append("o.order_date >= ?")
            ord_params.append(date_from)
        if date_to:
            ord_where.append("o.order_date <= ?")
            ord_params.append(date_to)

        cursor.execute(f"""
            SELECT
                o.order_date AS entry_date,
                o.order_no,
                COALESCE(NULLIF(c.name, ''), o.customer_name) AS customer_name,
                COALESCE(o.advance_paid, 0) AS received,
                o.created_at
            FROM orders o
            LEFT JOIN customers c ON o.customer_id = c.id
            WHERE {' AND '.join(ord_where)};
        """, ord_params)
        raw_entries: List[Dict[str, Any]] = []
        for r in cursor.fetchall():
            d = dict(r)
            raw_entries.append({
                "entry_date": d.get("entry_date") or "",
                "description": f"Recd. Agt. Invoice# {d.get('order_no')} ({d.get('customer_name') or 'Customer'})",
                "received": float(d.get("received") or 0),
                "payment": 0.0,
                "user": user_name,
                "timestamp": str(d.get("created_at") or d.get("entry_date") or ""),
                "sort_kind": 0,
            })

        # 3. Cash Payment entries from expenses
        exp_where = ["1=1"]
        exp_params: List[Any] = []
        if date_from:
            exp_where.append("expense_date >= ?")
            exp_params.append(date_from)
        if date_to:
            exp_where.append("expense_date <= ?")
            exp_params.append(date_to)

        cursor.execute(f"""
            SELECT id, expense_date, ledger_name, amount, COALESCE(narration, '') AS narration, created_at
            FROM expenses
            WHERE {' AND '.join(exp_where)};
        """, exp_params)
        for r in cursor.fetchall():
            d = dict(r)
            narr = (d.get("narration") or "").strip()
            desc = f"Paid To {d.get('ledger_name')}" + (f" ({narr})" if narr else "")
            raw_entries.append({
                "entry_date": d.get("expense_date") or "",
                "description": desc,
                "received": 0.0,
                "payment": float(d.get("amount") or 0),
                "user": user_name,
                "timestamp": str(d.get("created_at") or d.get("expense_date") or ""),
                "sort_kind": 1,
            })

        # 4. Sort chronologically and compute running balance
        raw_entries.sort(key=lambda x: (x["entry_date"], x["timestamp"], x["sort_kind"]))

        running = opening_balance
        total_received = 0.0
        total_payment = 0.0
        entries = []
        for item in raw_entries:
            rec = item["received"]
            pay = item["payment"]
            total_received += rec
            total_payment += pay
            running += rec - pay
            entries.append({
                "entry_date": item["entry_date"],
                "description": item["description"],
                "received": rec,
                "payment": pay,
                "balance": running,
                "user": item["user"],
                "timestamp": item["timestamp"],
            })

        return {
            "success": True,
            "opening_balance": opening_balance,
            "total_received": total_received,
            "total_payment": total_payment,
            "closing_balance": running,
            "entries": entries,
        }

    def get_accounts_receivable(self, filters: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Aggregates customer-level business volume, pending garments, and pending
        receivable amounts across all non-cancelled orders.
        """
        f = filters or {}
        query = (f.get("query") or "").strip()
        only_pending = bool(f.get("only_pending", False))

        where = ["1=1"]
        params: List[Any] = []
        if query:
            where.append("(c.name LIKE ? OR c.mobile LIKE ? OR COALESCE(c.address, '') LIKE ?)")
            term = f"%{query}%"
            params.extend([term, term, term])

        having_sql = "HAVING balance_amount > 0 OR balance_pcs > 0" if only_pending else ""

        cursor = self.conn.cursor()
        cursor.execute(f"""
            SELECT
                c.id,
                c.name,
                COALESCE(NULLIF(c.address, ''), 'NA') AS address,
                COALESCE(c.mobile, '') AS mobile,
                COALESCE(NULLIF(c.preferences, ''), 'NONE') AS preference,
                COUNT(o.order_no) AS orders_count,
                COALESCE(SUM(o.total_pcs), 0) AS total_pcs,
                COALESCE(SUM(o.amount), 0) AS net_amount,
                COALESCE(SUM(CASE WHEN o.total_pcs > o.delivered THEN o.total_pcs - o.delivered ELSE 0 END), 0) AS balance_pcs,
                COALESCE(SUM(o.balance), 0) AS balance_amount,
                COALESCE(MIN(o.order_date), c.customer_since, '') AS first_visit,
                COALESCE(MAX(o.order_date), '') AS last_visit
            FROM customers c
            LEFT JOIN orders o
                ON c.id = o.customer_id AND o.status != 'Cancelled'
            WHERE {' AND '.join(where)}
            GROUP BY c.id
            {having_sql}
            ORDER BY balance_amount DESC, net_amount DESC, c.name COLLATE NOCASE ASC;
        """, params)

        rows = []
        total_orders = 0
        total_pcs = 0
        total_net_amount = 0.0
        total_balance_pcs = 0
        total_balance_amount = 0.0

        for r in cursor.fetchall():
            d = dict(r)
            addr = d.get("address") or ""
            parts = [p.strip() for p in addr.split(",") if p.strip()]
            d["area_location"] = parts[-2] if len(parts) >= 2 else ""

            d["orders_count"] = int(d.get("orders_count") or 0)
            d["total_pcs"] = int(d.get("total_pcs") or 0)
            d["net_amount"] = float(d.get("net_amount") or 0)
            d["balance_pcs"] = int(d.get("balance_pcs") or 0)
            d["balance_amount"] = float(d.get("balance_amount") or 0)

            total_orders += d["orders_count"]
            total_pcs += d["total_pcs"]
            total_net_amount += d["net_amount"]
            total_balance_pcs += d["balance_pcs"]
            total_balance_amount += d["balance_amount"]
            rows.append(d)

        return {
            "success": True,
            "customers": rows,
            "summary": {
                "total_customers": len(rows),
                "total_orders": total_orders,
                "total_pcs": total_pcs,
                "total_net_amount": total_net_amount,
                "total_balance_pcs": total_balance_pcs,
                "total_balance_amount": total_balance_amount,
            },
        }

    def delete_expense(self, expense_id: int) -> Dict[str, Any]:
        cursor = self.conn.cursor()
        try:
            cursor.execute("DELETE FROM expenses WHERE id = ?;", (int(expense_id),))
            self.conn.commit()
            return {"success": True}
        except Exception as e:
            self.conn.rollback()
            return {"success": False, "error": str(e)}

    def get_cash_book(self, filters: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Builds a chronological Detailed Cash Book combining order cash receipts
        (advance_paid) and store expenses, with Opening Balance, Running Balance,
        SubTotal, and Closing Balance.
        """
        f = filters or {}
        date_from = (f.get("date_from") or "").strip()
        date_to = (f.get("date_to") or "").strip()
        user_name = (f.get("user_name") or "Farhan Ali").strip()

        cursor = self.conn.cursor()

        # 1. Opening Balance (everything strictly before date_from)
        opening_balance = 0.0
        if date_from:
            cursor.execute("""
                SELECT COALESCE(SUM(advance_paid), 0) AS total_in
                FROM orders
                WHERE status != 'Cancelled' AND COALESCE(advance_paid, 0) > 0 AND order_date < ?;
            """, (date_from,))
            in_before = float(cursor.fetchone()["total_in"] or 0)

            cursor.execute("""
                SELECT COALESCE(SUM(amount), 0) AS total_out
                FROM expenses
                WHERE expense_date < ?;
            """, (date_from,))
            out_before = float(cursor.fetchone()["total_out"] or 0)
            opening_balance = in_before - out_before

        # 2. Cash Received entries from orders
        ord_where = ["o.status != 'Cancelled'", "COALESCE(o.advance_paid, 0) > 0"]
        ord_params: List[Any] = []
        if date_from:
            ord_where.append("o.order_date >= ?")
            ord_params.append(date_from)
        if date_to:
            ord_where.append("o.order_date <= ?")
            ord_params.append(date_to)

        cursor.execute(f"""
            SELECT
                o.order_date AS entry_date,
                o.order_no,
                COALESCE(NULLIF(c.name, ''), o.customer_name) AS customer_name,
                COALESCE(o.advance_paid, 0) AS received,
                o.created_at
            FROM orders o
            LEFT JOIN customers c ON o.customer_id = c.id
            WHERE {' AND '.join(ord_where)};
        """, ord_params)
        raw_entries: List[Dict[str, Any]] = []
        for r in cursor.fetchall():
            d = dict(r)
            raw_entries.append({
                "entry_date": d.get("entry_date") or "",
                "description": f"Recd. Agt. Invoice# {d.get('order_no')} ({d.get('customer_name') or 'Customer'})",
                "received": float(d.get("received") or 0),
                "payment": 0.0,
                "user": user_name,
                "timestamp": str(d.get("created_at") or d.get("entry_date") or ""),
                "sort_kind": 0,
            })

        # 3. Cash Payment entries from expenses
        exp_where = ["1=1"]
        exp_params: List[Any] = []
        if date_from:
            exp_where.append("expense_date >= ?")
            exp_params.append(date_from)
        if date_to:
            exp_where.append("expense_date <= ?")
            exp_params.append(date_to)

        cursor.execute(f"""
            SELECT id, expense_date, ledger_name, amount, COALESCE(narration, '') AS narration, created_at
            FROM expenses
            WHERE {' AND '.join(exp_where)};
        """, exp_params)
        for r in cursor.fetchall():
            d = dict(r)
            narr = (d.get("narration") or "").strip()
            desc = f"Paid To {d.get('ledger_name')}" + (f" ({narr})" if narr else "")
            raw_entries.append({
                "entry_date": d.get("expense_date") or "",
                "description": desc,
                "received": 0.0,
                "payment": float(d.get("amount") or 0),
                "user": user_name,
                "timestamp": str(d.get("created_at") or d.get("expense_date") or ""),
                "sort_kind": 1,
            })

        # 4. Sort chronologically and compute running balance
        raw_entries.sort(key=lambda x: (x["entry_date"], x["timestamp"], x["sort_kind"]))

        running = opening_balance
        total_received = 0.0
        total_payment = 0.0
        entries = []
        for item in raw_entries:
            rec = item["received"]
            pay = item["payment"]
            total_received += rec
            total_payment += pay
            running += rec - pay
            entries.append({
                "entry_date": item["entry_date"],
                "description": item["description"],
                "received": rec,
                "payment": pay,
                "balance": running,
                "user": item["user"],
                "timestamp": item["timestamp"],
            })

        return {
            "success": True,
            "opening_balance": opening_balance,
            "total_received": total_received,
            "total_payment": total_payment,
            "closing_balance": running,
            "entries": entries,
        }

    def get_accounts_receivable(self, filters: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Aggregates customer-level business volume, pending garments, and pending
        receivable amounts across all non-cancelled orders.
        """
        f = filters or {}
        query = (f.get("query") or "").strip()
        only_pending = bool(f.get("only_pending", False))

        where = ["1=1"]
        params: List[Any] = []
        if query:
            where.append("(c.name LIKE ? OR c.mobile LIKE ? OR COALESCE(c.address, '') LIKE ?)")
            term = f"%{query}%"
            params.extend([term, term, term])

        having_sql = "HAVING balance_amount > 0 OR balance_pcs > 0" if only_pending else ""

        cursor = self.conn.cursor()
        cursor.execute(f"""
            SELECT
                c.id,
                c.name,
                COALESCE(NULLIF(c.address, ''), 'NA') AS address,
                COALESCE(c.mobile, '') AS mobile,
                COALESCE(NULLIF(c.preferences, ''), 'NONE') AS preference,
                COUNT(o.order_no) AS orders_count,
                COALESCE(SUM(o.total_pcs), 0) AS total_pcs,
                COALESCE(SUM(o.amount), 0) AS net_amount,
                COALESCE(SUM(CASE WHEN o.total_pcs > o.delivered THEN o.total_pcs - o.delivered ELSE 0 END), 0) AS balance_pcs,
                COALESCE(SUM(o.balance), 0) AS balance_amount,
                COALESCE(MIN(o.order_date), c.customer_since, '') AS first_visit,
                COALESCE(MAX(o.order_date), '') AS last_visit
            FROM customers c
            LEFT JOIN orders o
                ON c.id = o.customer_id AND o.status != 'Cancelled'
            WHERE {' AND '.join(where)}
            GROUP BY c.id
            {having_sql}
            ORDER BY balance_amount DESC, net_amount DESC, c.name COLLATE NOCASE ASC;
        """, params)

        rows = []
        total_orders = 0
        total_pcs = 0
        total_net_amount = 0.0
        total_balance_pcs = 0
        total_balance_amount = 0.0

        for r in cursor.fetchall():
            d = dict(r)
            addr = d.get("address") or ""
            parts = [p.strip() for p in addr.split(",") if p.strip()]
            d["area_location"] = parts[-2] if len(parts) >= 2 else ""

            d["orders_count"] = int(d.get("orders_count") or 0)
            d["total_pcs"] = int(d.get("total_pcs") or 0)
            d["net_amount"] = float(d.get("net_amount") or 0)
            d["balance_pcs"] = int(d.get("balance_pcs") or 0)
            d["balance_amount"] = float(d.get("balance_amount") or 0)

            total_orders += d["orders_count"]
            total_pcs += d["total_pcs"]
            total_net_amount += d["net_amount"]
            total_balance_pcs += d["balance_pcs"]
            total_balance_amount += d["balance_amount"]
            rows.append(d)

        return {
            "success": True,
            "customers": rows,
            "summary": {
                "total_customers": len(rows),
                "total_orders": total_orders,
                "total_pcs": total_pcs,
                "total_net_amount": total_net_amount,
                "total_balance_pcs": total_balance_pcs,
                "total_balance_amount": total_balance_amount,
            },
        }
