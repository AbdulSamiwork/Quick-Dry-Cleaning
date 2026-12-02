"""
QDC Order Repository
Atomic transactions for multi-item bookings, order queries, and pickup settlements.
"""
import sqlite3
from typing import List, Dict, Any, Optional

class OrderRepository:
    def __init__(self, conn: sqlite3.Connection):
        self.conn = conn

    def _get_items_for_order(self, order_no: str) -> List[Dict[str, Any]]:
        cursor = self.conn.cursor()
        cursor.execute("SELECT * FROM order_items WHERE order_no = ? ORDER BY id ASC;", (order_no,))
        return [dict(row) for row in cursor.fetchall()]

    def get_by_order_no(self, order_no: str) -> Optional[Dict[str, Any]]:
        cursor = self.conn.cursor()
        cursor.execute("SELECT * FROM orders WHERE order_no = ?;", (order_no,))
        row = cursor.fetchone()
        if not row:
            return None
        order = dict(row)
        order["items"] = self._get_items_for_order(order_no)
        return order

    def search_invoices(self, query: str) -> List[Dict[str, Any]]:
        """Search orders by Order Number, Customer Name, or Phone."""
        q = query.strip()
        cursor = self.conn.cursor()
        if not q:
            cursor.execute("SELECT * FROM orders ORDER BY created_at DESC LIMIT 25;")
        else:
            term = f"%{q}%"
            cursor.execute("""
                SELECT * FROM orders 
                WHERE order_no LIKE ? 
                   OR customer_name LIKE ? 
                   OR phone LIKE ?
                ORDER BY created_at DESC 
                LIMIT 25;
            """, (term, term, term))
        
        orders = [dict(row) for row in cursor.fetchall()]
        for o in orders:
            o["items"] = self._get_items_for_order(o["order_no"])
        return orders

    def get_orders_by_customer_id(self, customer_id: str) -> List[Dict[str, Any]]:
        """Fetch all orders for a specific customer."""
        cursor = self.conn.cursor()
        cursor.execute("""
            SELECT * FROM orders 
            WHERE customer_id = ? 
            ORDER BY created_at DESC;
        """, (customer_id,))
        orders = [dict(row) for row in cursor.fetchall()]
        for o in orders:
            o["items"] = self._get_items_for_order(o["order_no"])
        return orders

    def create_order(self, order_data: Dict[str, Any], items: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Creates an order and line items inside an atomic transaction."""
        cursor = self.conn.cursor()

        # Generate unique order number respecting New Order settings
        from database.repositories.settings_repo import SettingsRepo
        no_cfg = SettingsRepo.get_new_order_settings(self.conn)
        prefix = str(no_cfg.get("order_no_prefix") or "").strip()
        try:
            start_from = int(no_cfg.get("start_order_from") or 1001)
        except (TypeError, ValueError):
            start_from = 1001

        cursor.execute("SELECT order_no FROM orders;")
        existing_nos = {str(r["order_no"]) for r in cursor.fetchall()}
        max_num = start_from - 1
        for eno in existing_nos:
            stripped = eno[len(prefix):] if (prefix and eno.startswith(prefix)) else eno
            if stripped.isdigit():
                max_num = max(max_num, int(stripped))
        next_num = max_num + 1
        order_no = f"{prefix}{next_num}"
        while order_no in existing_nos:
            next_num += 1
            order_no = f"{prefix}{next_num}"

        gross_amount = float(order_data.get("gross_amount", order_data.get("amount", 0)))
        discount = float(order_data.get("discount", 0))
        amount = float(order_data.get("amount", max(0.0, gross_amount - discount)))
        advance_paid = float(order_data.get("advance_paid", 0))
        balance = max(0.0, amount - advance_paid)
        payment_status = "paid" if balance <= 0 else ("partial" if advance_paid > 0 else "payment_due")

        total_pcs = sum(item.get("pcs", item.get("qty", 1)) for item in items) if items else 1

        try:
            # 1. Insert Order
            cursor.execute("""
                INSERT INTO orders (
                    order_no, customer_id, customer_name, phone, order_date, due_date,
                    total_pcs, under_process, delivered, ready, amount, gross_amount, discount, advance_paid, balance,
                    status, payment_status, notes
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
            """, (
                order_no,
                order_data.get("customer_id", "CUST-100"),
                order_data.get("customer_name", "Customer"),
                order_data.get("phone", ""),
                order_data.get("order_date", "2026-10-16"),
                order_data.get("due_date", "2026-10-19"),
                total_pcs,
                total_pcs,  # all start under_process
                0,
                0,
                amount,
                gross_amount,
                discount,
                advance_paid,
                balance,
                "In Shop",
                payment_status,
                order_data.get("notes", "")
            ))

            # 2. Insert Line Items
            for it in items:
                cursor.execute("""
                    INSERT INTO order_items (
                        order_no, item_name, category, service_name, qty, pcs, 
                        unit_price, total_price, remarks, color
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
                """, (
                    order_no,
                    it.get("name", "Garment"),
                    it.get("category", "Men"),
                    it.get("service", "Dry Clean"),
                    it.get("qty", 1),
                    it.get("pcs", 1),
                    it.get("unit_price", 0),
                    it.get("total_price", 0),
                    it.get("remarks", ""),
                    it.get("color", "Default")
                ))

            # 3. Update Customer's total spent & amount due
            cust_id = order_data.get("customer_id")
            if cust_id:
                cursor.execute("""
                    UPDATE customers 
                    SET amount_due = amount_due + ?,
                        total_spent = total_spent + ?,
                        last_visit = 'Today'
                    WHERE id = ?;
                """, (balance, amount, cust_id))

            self.conn.commit()
            return self.get_by_order_no(order_no)
        except Exception as e:
            self.conn.rollback()
            raise e

    def settle_pickup(self, order_no: str, payment_mode: str = "Cash") -> Dict[str, Any]:
        """Settles pickup for ready garments, marks delivered, and clears balance."""
        cursor = self.conn.cursor()
        order = self.get_by_order_no(order_no)
        if not order:
            return {"success": False, "message": "Order not found"}

        current_balance = order["balance"]
        cust_id = order["customer_id"]

        try:
            cursor.execute("""
                UPDATE orders
                SET status = 'Delivered',
                    payment_status = 'paid',
                    delivered = total_pcs,
                    ready = 0,
                    under_process = 0,
                    advance_paid = amount,
                    balance = 0
                WHERE order_no = ?;
            """, (order_no,))

            if cust_id and current_balance > 0:
                cursor.execute("""
                    UPDATE customers
                    SET amount_due = MAX(0, amount_due - ?)
                    WHERE id = ?;
                """, (current_balance, cust_id))

            self.conn.commit()
            return {"success": True, "order": self.get_by_order_no(order_no)}
        except Exception as e:
            self.conn.rollback()
            return {"success": False, "message": str(e)}

    def update_status(self, order_no: str, new_status: str, clear_balance: bool = False, received_amount: Optional[float] = None) -> Dict[str, Any]:
        """
        Updates order status with piece transitions and optional payment collection.
        Allows marking Delivered with full, partial, or zero payment while updating customer balance.
        """
        cursor = self.conn.cursor()
        order = self.get_by_order_no(order_no)
        if not order:
            return {"success": False, "error": f"Order #{order_no} not found"}

        total_pcs = order.get("total_pcs", 1)
        current_balance = float(order.get("balance", 0))
        current_advance = float(order.get("advance_paid", 0))
        cust_id = order.get("customer_id")

        try:
            if new_status == "In Wash":
                cursor.execute("""
                    UPDATE orders
                    SET status = 'In Wash',
                        under_process = total_pcs,
                        ready = 0,
                        delivered = 0
                    WHERE order_no = ?;
                """, (order_no,))

            elif new_status == "Ready for Pickup":
                cursor.execute("""
                    UPDATE orders
                    SET status = 'Ready for Pickup',
                        ready = total_pcs,
                        under_process = 0,
                        delivered = 0
                    WHERE order_no = ?;
                """, (order_no,))

            elif new_status == "Delivered":
                if received_amount is not None:
                    pay_now = max(0.0, min(float(received_amount), current_balance))
                elif clear_balance:
                    pay_now = current_balance
                else:
                    pay_now = 0.0

                new_advance = current_advance + pay_now
                new_balance = max(0.0, current_balance - pay_now)
                new_payment_status = "paid" if new_balance <= 0 else ("partial" if new_advance > 0 else "payment_due")

                cursor.execute("""
                    UPDATE orders
                    SET status = 'Delivered',
                        delivered = total_pcs,
                        ready = 0,
                        under_process = 0,
                        advance_paid = ?,
                        balance = ?,
                        payment_status = ?
                    WHERE order_no = ?;
                """, (new_advance, new_balance, new_payment_status, order_no))

                if cust_id and pay_now > 0:
                    cursor.execute("""
                        UPDATE customers
                        SET amount_due = MAX(0, amount_due - ?)
                        WHERE id = ?;
                    """, (pay_now, cust_id))
            else:
                cursor.execute("UPDATE orders SET status = ? WHERE order_no = ?;", (new_status, order_no))

            self.conn.commit()
            updated = self.get_by_order_no(order_no)
            return {"success": True, "order": updated}
        except Exception as e:
            self.conn.rollback()
            return {"success": False, "error": str(e)}

    # ─────────────────────────────────────────────────────────────────────────
    # Workshop Dispatch & Receiving Operations
    # ─────────────────────────────────────────────────────────────────────────
    def get_workshop_pending_items(self) -> List[Dict[str, Any]]:
        """
        Retrieves all individual garment pieces from active orders that are
        pending to be dispatched to the workshop.
        Expands each piece unit with unique tag codes (e.g. *1001-1-1*).
        """
        cursor = self.conn.cursor()
        cursor.execute("""
            SELECT 
                oi.id as item_id,
                oi.order_no,
                oi.item_name,
                oi.category,
                oi.service_name,
                oi.qty,
                oi.pcs,
                oi.color,
                oi.remarks,
                oi.workshop_status,
                oi.workshop_name,
                o.customer_name,
                o.phone,
                o.order_date,
                o.due_date,
                o.status as order_status,
                COALESCE(s.code, 'DC') as service_code
            FROM order_items oi
            JOIN orders o ON oi.order_no = o.order_no
            LEFT JOIN services s ON LOWER(oi.service_name) = LOWER(s.name)
            WHERE o.status NOT IN ('Delivered', 'Cancelled')
              AND (oi.workshop_status IS NULL OR oi.workshop_status = 'pending')
            ORDER BY o.order_date ASC, oi.order_no ASC, oi.id ASC;
        """)
        rows = [dict(r) for r in cursor.fetchall()]

        expanded_pieces = []
        for row in rows:
            pcs_count = max(1, int(row.get("pcs") or row.get("qty") or 1))
            for p in range(1, pcs_count + 1):
                piece_key = f"{row['item_id']}_{p}"
                tag_code = f"*{row['order_no']}-{row['item_id']}-{p}*"
                expanded_pieces.append({
                    "piece_key": piece_key,
                    "item_id": row["item_id"],
                    "order_no": row["order_no"],
                    "order_date": row["order_date"],
                    "due_date": row.get("due_date") or "",
                    "tag_code": tag_code,
                    "customer_name": row["customer_name"],
                    "customer_phone": row["phone"],
                    "item_name": row["item_name"],
                    "category": row["category"],
                    "service_name": row["service_name"],
                    "service_code": row["service_code"] or "DC",
                    "color": row["color"] or "Default",
                    "remarks": row["remarks"] or "",
                    "piece_index": p,
                    "total_pcs": pcs_count,
                    "order_status": row["order_status"],
                    "workshop_status": row.get("workshop_status") or "pending"
                })
        return expanded_pieces

    def get_workshop_sent_items(self) -> List[Dict[str, Any]]:
        """
        Retrieves all garment pieces currently at the workshop ('sent').
        Used for the 'Return Cloth' / Receive from Workshop workflow.
        """
        cursor = self.conn.cursor()
        cursor.execute("""
            SELECT 
                oi.id as item_id,
                oi.order_no,
                oi.item_name,
                oi.category,
                oi.service_name,
                oi.qty,
                oi.pcs,
                oi.color,
                oi.remarks,
                oi.workshop_status,
                oi.workshop_name,
                oi.workshop_sent_at,
                oi.workshop_challan_no,
                o.customer_name,
                o.phone,
                o.order_date,
                o.due_date,
                o.status as order_status,
                COALESCE(s.code, 'DC') as service_code
            FROM order_items oi
            JOIN orders o ON oi.order_no = o.order_no
            LEFT JOIN services s ON LOWER(oi.service_name) = LOWER(s.name)
            WHERE oi.workshop_status = 'sent'
            ORDER BY oi.workshop_sent_at DESC, oi.order_no ASC, oi.id ASC;
        """)
        rows = [dict(r) for r in cursor.fetchall()]

        expanded = []
        for row in rows:
            pcs_count = max(1, int(row.get("pcs") or row.get("qty") or 1))
            for p in range(1, pcs_count + 1):
                piece_key = f"{row['item_id']}_{p}"
                tag_code = f"*{row['order_no']}-{row['item_id']}-{p}*"
                expanded.append({
                    "piece_key": piece_key,
                    "item_id": row["item_id"],
                    "order_no": row["order_no"],
                    "order_date": row["order_date"],
                    "due_date": row.get("due_date") or "",
                    "tag_code": tag_code,
                    "customer_name": row["customer_name"],
                    "customer_phone": row["phone"],
                    "item_name": row["item_name"],
                    "category": row["category"],
                    "service_name": row["service_name"],
                    "service_code": row["service_code"] or "DC",
                    "color": row["color"] or "Default",
                    "remarks": row["remarks"] or "",
                    "workshop_name": row.get("workshop_name") or "Main Plant",
                    "workshop_sent_at": row.get("workshop_sent_at") or "",
                    "workshop_challan_no": row.get("workshop_challan_no") or "",
                    "piece_index": p,
                    "total_pcs": pcs_count,
                    "workshop_status": "sent"
                })
        return expanded

    def dispatch_items_to_workshop(self, item_ids: List[int], workshop_name: str, notes: str = "") -> Dict[str, Any]:
        """
        Dispatches selected items to the workshop, creates a Delivery Challan,
        and updates item and order statuses.
        """
        if not item_ids:
            return {"success": False, "error": "No items selected for dispatch"}

        cursor = self.conn.cursor()
        try:
            # Generate Challan Number
            cursor.execute("SELECT COUNT(*) as count FROM workshop_challans;")
            challan_count = (cursor.fetchone()["count"] or 0) + 1
            from datetime import datetime
            today_str = datetime.now().strftime("%Y%m%d")
            challan_no = f"WS-{today_str}-{challan_count:03d}"
            now_ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

            unique_item_ids = list(set(int(x) for x in item_ids))
            placeholders = ",".join("?" for _ in unique_item_ids)

            # Update order items
            cursor.execute(f"""
                UPDATE order_items
                SET workshop_status = 'sent',
                    workshop_name = ?,
                    workshop_sent_at = ?,
                    workshop_challan_no = ?
                WHERE id IN ({placeholders});
            """, [workshop_name, now_ts, challan_no] + unique_item_ids)

            # Count total pcs dispatched
            cursor.execute(f"""
                SELECT SUM(pcs) as total_pcs, COUNT(*) as total_items, GROUP_CONCAT(DISTINCT order_no) as affected_orders
                FROM order_items
                WHERE id IN ({placeholders});
            """, unique_item_ids)
            stats = cursor.fetchone()
            total_pcs = stats["total_pcs"] or len(unique_item_ids)
            total_items = stats["total_items"] or len(unique_item_ids)
            affected_orders = (stats["affected_orders"] or "").split(",")

            # Insert Challan Record
            cursor.execute("""
                INSERT INTO workshop_challans (
                    challan_no, workshop_name, total_items, total_pcs, notes, created_at, status
                ) VALUES (?, ?, ?, ?, ?, ?, 'Dispatched');
            """, (challan_no, workshop_name, total_items, total_pcs, notes, now_ts))

            # Update parent orders to 'In Process' when dispatched to workshop
            for ord_no in affected_orders:
                if ord_no:
                    cursor.execute("""
                        UPDATE orders
                        SET status = 'In Process'
                        WHERE order_no = ? AND status NOT IN ('Delivered', 'Cancelled');
                    """, (ord_no.strip(),))

            self.conn.commit()

            return {
                "success": True,
                "challan_no": challan_no,
                "workshop_name": workshop_name,
                "dispatched_at": now_ts,
                "total_items": total_items,
                "total_pcs": total_pcs,
                "dispatched_ids": unique_item_ids
            }
        except Exception as e:
            self.conn.rollback()
            return {"success": False, "error": str(e)}

    def return_items_from_workshop(self, item_ids: List[int]) -> Dict[str, Any]:
        """
        Receives items back from the workshop, updating their status to 'returned'
        and updating the order's ready/under_process piece count.
        """
        if not item_ids:
            return {"success": False, "error": "No items selected to return"}

        cursor = self.conn.cursor()
        try:
            from datetime import datetime
            now_ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            unique_item_ids = list(set(int(x) for x in item_ids))
            placeholders = ",".join("?" for _ in unique_item_ids)

            # Update items
            cursor.execute(f"""
                UPDATE order_items
                SET workshop_status = 'returned',
                    workshop_returned_at = ?
                WHERE id IN ({placeholders});
            """, [now_ts] + unique_item_ids)

            # Find affected orders
            cursor.execute(f"""
                SELECT DISTINCT order_no FROM order_items WHERE id IN ({placeholders});
            """, unique_item_ids)
            affected_orders = [r["order_no"] for r in cursor.fetchall()]

            # Recalculate status for affected orders
            for ord_no in affected_orders:
                cursor.execute("""
                    SELECT 
                        COUNT(*) as total_items,
                        SUM(CASE WHEN workshop_status = 'returned' THEN 1 ELSE 0 END) as returned_items,
                        SUM(pcs) as total_pcs,
                        SUM(CASE WHEN workshop_status = 'returned' THEN pcs ELSE 0 END) as ready_pcs
                    FROM order_items
                    WHERE order_no = ?;
                """, (ord_no,))
                st = cursor.fetchone()
                total_items = st["total_items"] or 0
                returned_items = st["returned_items"] or 0
                ready_pcs = st["ready_pcs"] or 0
                total_pcs = st["total_pcs"] or 0
                under_process = max(0, total_pcs - ready_pcs)

                if total_items > 0 and total_items == returned_items:
                    # All items returned -> Order is Ready for Pickup
                    cursor.execute("""
                        UPDATE orders
                        SET status = 'Ready for Pickup',
                            ready = total_pcs,
                            under_process = 0
                        WHERE order_no = ?;
                    """, (ord_no,))
                else:
                    cursor.execute("""
                        UPDATE orders
                        SET ready = ?,
                            under_process = ?
                        WHERE order_no = ?;
                    """, (ready_pcs, under_process, ord_no))

            self.conn.commit()

            # Collect affected customer profiles & their orders for optional WhatsApp alerts
            ready_customers_map: Dict[str, Dict[str, Any]] = {}
            if affected_orders:
                ord_placeholders = ",".join("?" for _ in affected_orders)
                cursor.execute(f"""
                    SELECT DISTINCT
                        o.order_no,
                        o.customer_id,
                        COALESCE(NULLIF(c.name, ''), o.customer_name) AS name,
                        COALESCE(NULLIF(c.mobile, ''), o.phone) AS mobile,
                        COALESCE(c.amount_due, 0) AS amount_due,
                        o.status,
                        o.ready,
                        o.under_process,
                        o.total_pcs,
                        o.balance
                    FROM orders o
                    LEFT JOIN customers c ON o.customer_id = c.id
                    WHERE o.order_no IN ({ord_placeholders});
                """, affected_orders)
                for r in cursor.fetchall():
                    row_d = dict(r)
                    cust_key = str(row_d.get("customer_id") or row_d.get("mobile") or row_d.get("name") or "")
                    if not cust_key:
                        continue
                    if cust_key not in ready_customers_map:
                        ready_customers_map[cust_key] = {
                            "customer": {
                                "id": row_d.get("customer_id"),
                                "name": row_d.get("name") or "Valued Customer",
                                "mobile": row_d.get("mobile") or "",
                                "phone": row_d.get("mobile") or "",
                                "amount_due": float(row_d.get("amount_due") or 0),
                            },
                            "orders": []
                        }
                    ready_customers_map[cust_key]["orders"].append({
                        "order_no": row_d.get("order_no"),
                        "status": row_d.get("status"),
                        "ready": row_d.get("ready") or 0,
                        "under_process": row_d.get("under_process") or 0,
                        "total_pcs": row_d.get("total_pcs") or 0,
                        "balance": float(row_d.get("balance") or 0),
                    })

            return {
                "success": True,
                "returned_count": len(unique_item_ids),
                "returned_at": now_ts,
                "ready_customers": list(ready_customers_map.values())
            }
        except Exception as e:
            self.conn.rollback()
            return {"success": False, "error": str(e)}

    def get_orders_report(self, filters: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Fetches orders for the Reports -> Orders section with optional filters and aggregate totals.
        Defaults to active/in-process orders (not Delivered/Cancelled).
        """
        f = filters or {}
        status_filter = (f.get("status") or "in_process").strip().lower()
        order_query = (f.get("order_query") or "").strip()
        customer_query = (f.get("customer_query") or "").strip()
        date_from = (f.get("date_from") or "").strip()
        date_to = (f.get("date_to") or "").strip()
        discount_filter = (f.get("discount_filter") or "all").strip().lower()

        where_clauses = ["o.status != 'Cancelled'"]
        params: List[Any] = []

        if status_filter == "in_process":
            where_clauses.append("o.status != 'Delivered'")
        elif status_filter == "in_shop":
            where_clauses.append("o.status = 'In Shop'")
        elif status_filter == "only_process":
            where_clauses.append("o.status IN ('In Process', 'In Wash')")
        elif status_filter == "ready":
            where_clauses.append("o.status = 'Ready for Pickup'")
        elif status_filter == "delivered":
            where_clauses.append("o.status = 'Delivered'")

        if order_query:
            where_clauses.append("o.order_no LIKE ?")
            params.append(f"%{order_query}%")

        if customer_query:
            where_clauses.append("(COALESCE(NULLIF(c.name, ''), o.customer_name) LIKE ? OR COALESCE(NULLIF(c.mobile, ''), o.phone) LIKE ?)")
            term = f"%{customer_query}%"
            params.extend([term, term])

        if date_from:
            where_clauses.append("o.order_date >= ?")
            params.append(date_from)

        if date_to:
            where_clauses.append("o.order_date <= ?")
            params.append(date_to)

        if discount_filter == "with_discount":
            where_clauses.append("COALESCE(o.discount, 0) > 0")
        elif discount_filter == "no_discount":
            where_clauses.append("COALESCE(o.discount, 0) = 0")

        where_sql = " AND ".join(where_clauses)
        cursor = self.conn.cursor()
        cursor.execute(f"""
            SELECT
                o.order_no,
                o.customer_id,
                COALESCE(NULLIF(c.name, ''), o.customer_name) AS customer_name,
                COALESCE(NULLIF(c.address, ''), '') AS address,
                COALESCE(NULLIF(c.mobile, ''), o.phone) AS phone,
                o.order_date,
                o.due_date,
                o.created_at,
                o.total_pcs,
                COALESCE(o.gross_amount, o.amount, 0) AS gross_amount,
                COALESCE(o.discount, 0) AS discount,
                COALESCE(o.amount, 0) AS net_amount,
                COALESCE(o.advance_paid, 0) AS advance_paid,
                COALESCE(o.balance, 0) AS balance,
                o.status,
                o.payment_status
            FROM orders o
            LEFT JOIN customers c ON o.customer_id = c.id
            WHERE {where_sql}
            ORDER BY o.created_at DESC, o.order_no DESC;
        """, params)

        orders = [dict(r) for r in cursor.fetchall()]

        totals = {
            "total_orders": len(orders),
            "total_pcs": sum(int(o.get("total_pcs") or 0) for o in orders),
            "total_gross": sum(float(o.get("gross_amount") or 0) for o in orders),
            "total_discount": sum(float(o.get("discount") or 0) for o in orders),
            "total_net": sum(float(o.get("net_amount") or 0) for o in orders),
            "total_advance": sum(float(o.get("advance_paid") or 0) for o in orders),
            "total_balance": sum(float(o.get("balance") or 0) for o in orders),
        }

        return {"success": True, "orders": orders, "totals": totals}

    def get_sales_report(self, filters: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Fetches Sales & Delivery report rows with Gross, Discount, Net, Paid, and Balance totals.
        """
        f = filters or {}
        mode = (f.get("mode") or "sales").strip().lower()
        order_query = (f.get("order_query") or "").strip()
        customer_query = (f.get("customer_query") or "").strip()
        date_from = (f.get("date_from") or "").strip()
        date_to = (f.get("date_to") or "").strip()

        where_clauses = ["o.status != 'Cancelled'"]
        params: List[Any] = []

        if mode == "sales":
            where_clauses.append("(o.status = 'Delivered' OR COALESCE(o.advance_paid, 0) > 0)")
        elif mode == "delivered":
            where_clauses.append("o.status = 'Delivered'")

        if order_query:
            where_clauses.append("o.order_no LIKE ?")
            params.append(f"%{order_query}%")

        if customer_query:
            where_clauses.append("(COALESCE(NULLIF(c.name, ''), o.customer_name) LIKE ? OR COALESCE(NULLIF(c.mobile, ''), o.phone) LIKE ?)")
            term = f"%{customer_query}%"
            params.extend([term, term])

        if date_from:
            where_clauses.append("o.order_date >= ?")
            params.append(date_from)

        if date_to:
            where_clauses.append("o.order_date <= ?")
            params.append(date_to)

        where_sql = " AND ".join(where_clauses)
        cursor = self.conn.cursor()
        cursor.execute(f"""
            SELECT
                o.order_no,
                o.customer_id,
                COALESCE(NULLIF(c.name, ''), o.customer_name) AS customer_name,
                COALESCE(NULLIF(c.address, ''), '') AS address,
                COALESCE(NULLIF(c.mobile, ''), o.phone) AS phone,
                o.order_date,
                o.due_date,
                o.created_at,
                o.total_pcs,
                COALESCE(o.gross_amount, o.amount, 0) AS gross_amount,
                COALESCE(o.discount, 0) AS discount,
                COALESCE(o.amount, 0) AS net_amount,
                COALESCE(o.advance_paid, 0) AS advance_paid,
                COALESCE(o.balance, 0) AS balance,
                o.status,
                o.payment_status
            FROM orders o
            LEFT JOIN customers c ON o.customer_id = c.id
            WHERE {where_sql}
            ORDER BY o.created_at DESC, o.order_no DESC;
        """, params)

        rows = [dict(r) for r in cursor.fetchall()]
        totals = {
            "total_orders": len(rows),
            "total_pcs": sum(int(o.get("total_pcs") or 0) for o in rows),
            "total_gross": sum(float(o.get("gross_amount") or 0) for o in rows),
            "total_discount": sum(float(o.get("discount") or 0) for o in rows),
            "total_net": sum(float(o.get("net_amount") or 0) for o in rows),
            "total_paid": sum(float(o.get("advance_paid") or 0) for o in rows),
            "total_balance": sum(float(o.get("balance") or 0) for o in rows),
        }
        return {"success": True, "orders": rows, "totals": totals}
