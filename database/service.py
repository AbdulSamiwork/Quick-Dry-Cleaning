"""
QDC Database Service
Coordinates repositories and provides high-level transaction endpoints for BridgeAPI.
"""
from typing import List, Dict, Any, Optional
from database.db import get_connection, init_db
from database.repositories.customer_repo import CustomerRepository
from database.repositories.order_repo import OrderRepository
from database.repositories.catalog_repo import CatalogRepository
from database.repositories.workshop_repo import WorkshopRepository
from database.repositories.account_repo import AccountRepository
from database.repositories.settings_repo import SettingsRepo

class DatabaseService:
    def __init__(self, db_path: str = None):
        init_db(db_path)
        self.conn = get_connection(db_path)
        self.customers = CustomerRepository(self.conn)
        self.orders = OrderRepository(self.conn)
        self.catalog = CatalogRepository(self.conn)
        self.workshops = WorkshopRepository(self.conn)
        self.accounts = AccountRepository(self.conn)
        self.settings = SettingsRepo

    def search_customers(self, query: str) -> List[Dict[str, Any]]:
        return self.customers.search(query)

    def get_all_customers_with_stats(self) -> List[Dict[str, Any]]:
        return self.customers.get_all_with_stats()

    def search_invoices(self, query: str) -> List[Dict[str, Any]]:
        return self.orders.search_invoices(query)

    def get_customer_orders(self, customer_id: str) -> List[Dict[str, Any]]:
        return self.orders.get_orders_by_customer_id(customer_id)

    def save_customer(self, customer_data: Dict[str, Any]) -> Dict[str, Any]:
        return self.customers.create(customer_data)

    def update_customer(self, customer_data: Dict[str, Any]) -> Dict[str, Any]:
        cust_id = customer_data.get("id")
        return self.customers.update(cust_id, customer_data)

    def create_order(self, order_payload: Dict[str, Any]) -> Dict[str, Any]:
        order_data = order_payload.get("order", {})
        items = order_payload.get("items", [])
        return self.orders.create_order(order_data, items)

    def settle_pickup(self, settlement_data: Dict[str, Any]) -> Dict[str, Any]:
        order_no = settlement_data.get("orderNo") or settlement_data.get("order_no")
        payment_mode = settlement_data.get("paymentMode", "Cash")
        return self.orders.settle_pickup(order_no, payment_mode)

    def update_order_status(self, order_no: str, new_status: str, clear_balance: bool = False, received_amount: Optional[float] = None) -> Dict[str, Any]:
        return self.orders.update_status(order_no, new_status, clear_balance, received_amount)

    def get_workshop_pending_items(self) -> List[Dict[str, Any]]:
        return self.orders.get_workshop_pending_items()

    def get_workshop_sent_items(self) -> List[Dict[str, Any]]:
        return self.orders.get_workshop_sent_items()

    def dispatch_items_to_workshop(self, item_ids: List[int], workshop_name: str, notes: str = "") -> Dict[str, Any]:
        return self.orders.dispatch_items_to_workshop(item_ids, workshop_name, notes)

    def return_items_from_workshop(self, item_ids: List[int]) -> Dict[str, Any]:
        return self.orders.return_items_from_workshop(item_ids)

    def get_orders_report(self, filters: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self.orders.get_orders_report(filters)

    def get_sales_report(self, filters: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self.orders.get_sales_report(filters)

    def get_expense_ledgers(self) -> List[Dict[str, Any]]:
        return self.accounts.get_ledgers()

    def add_expense_ledger(self, name: str) -> Dict[str, Any]:
        return self.accounts.add_ledger(name)

    def get_expenses(self, filters: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self.accounts.get_expenses(filters)

    def save_expense(self, data: Dict[str, Any]) -> Dict[str, Any]:
        return self.accounts.save_expense(data)

    def delete_expense(self, expense_id: int) -> Dict[str, Any]:
        return self.accounts.delete_expense(expense_id)

    def get_cash_book(self, filters: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self.accounts.get_cash_book(filters)

    def get_accounts_receivable(self, filters: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        return self.accounts.get_accounts_receivable(filters)

    def get_services(self) -> List[Dict[str, Any]]:
        return self.catalog.get_services()

    def save_service(self, service_data: Dict[str, Any]) -> Dict[str, Any]:
        return self.catalog.save_service(service_data)

    def delete_service(self, service_id: str) -> Dict[str, Any]:
        return self.catalog.delete_service(service_id)

    def get_garments(self, category: str = None) -> List[Dict[str, Any]]:
        return self.catalog.get_garments(category)

    def save_garment(self, garment_data: Dict[str, Any]) -> Dict[str, Any]:
        return self.catalog.save_garment(garment_data)

    def delete_garment(self, garment_id: str) -> Dict[str, Any]:
        return self.catalog.delete_garment(garment_id)

    def get_workshops(self) -> List[Dict[str, Any]]:
        return self.workshops.get_all()

    def save_workshop(self, workshop_data: Dict[str, Any]) -> Dict[str, Any]:
        return self.workshops.save_workshop(workshop_data)

    def delete_workshop(self, workshop_id: str) -> Dict[str, Any]:
        return self.workshops.delete_workshop(workshop_id)

    def get_live_store_metrics(self) -> Dict[str, Any]:
        """Queries dynamic metrics from SQLite for TopHeader and Dashboard."""
        cursor = self.conn.cursor()
        
        # Ready orders count
        cursor.execute("SELECT COUNT(*) as count, SUM(ready) as ready_pcs FROM orders WHERE status = 'Ready for Pickup' OR ready > 0;")
        ready_row = cursor.fetchone()
        ready_orders = ready_row["count"] or 0
        ready_pcs = ready_row["ready_pcs"] or 0

        # Under process garments
        cursor.execute("SELECT SUM(under_process) as under_process FROM orders WHERE under_process > 0;")
        process_row = cursor.fetchone()
        under_process_pcs = process_row["under_process"] or 0

        # Total amount due across all active orders
        cursor.execute("SELECT SUM(balance) as total_balance FROM orders WHERE balance > 0;")
        balance_row = cursor.fetchone()
        total_balance = balance_row["total_balance"] or 0

        # Total customers
        cursor.execute("SELECT COUNT(*) as cust_count FROM customers;")
        cust_count = cursor.fetchone()["cust_count"] or 0

        return {
            "pendingPickups": ready_orders,
            "readyOrders": ready_orders,
            "readyPcs": ready_pcs,
            "underProcessPcs": under_process_pcs,
            "totalBalance": total_balance,
            "customerCount": cust_count
        }

    def get_dashboard_overview(self, filters: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Returns live operational dashboard data:
        - Urgent orders (due_date <= order_date + 1 day)
        - Active Due / Overdue orders
        - Ready & Order Status for selected status_date
        - Pending for Pressing (Over Due, Today's Due, Future Due) for selected due_date
        - Store Essentials (today's intake, cash collection, ready at counter, receivables, expenses)
        """
        from datetime import date
        f = filters or {}
        today_str = date.today().isoformat()
        status_date = (f.get("status_date") or today_str).strip()
        due_date = (f.get("due_date") or today_str).strip()
        urgent_scope = (f.get("urgent_scope") or "active").strip().lower()

        cursor = self.conn.cursor()

        # 1. Urgent Orders (due on same day as order_date OR 1 day after order_date)
        urgent_where = [
            "o.status != 'Cancelled'",
            "o.order_date IS NOT NULL AND o.order_date != ''",
            "o.due_date IS NOT NULL AND o.due_date != ''",
            "julianday(o.due_date) - julianday(o.order_date) <= 1",
        ]
        if urgent_scope == "active":
            urgent_where.append("o.status != 'Delivered'")

        cursor.execute(f"""
            SELECT
                o.order_no,
                o.customer_id,
                COALESCE(NULLIF(c.name, ''), o.customer_name) AS customer_name,
                COALESCE(NULLIF(c.mobile, ''), o.phone) AS phone,
                o.order_date,
                o.due_date,
                o.total_pcs,
                o.amount,
                o.advance_paid,
                o.balance,
                o.status
            FROM orders o
            LEFT JOIN customers c ON o.customer_id = c.id
            WHERE {' AND '.join(urgent_where)}
            ORDER BY o.due_date ASC, o.order_date DESC, o.order_no DESC
            LIMIT 100;
        """)
        urgent_orders = [dict(r) for r in cursor.fetchall()]

        # 2. Due & Overdue Active Orders (Essentials list)
        cursor.execute("""
            SELECT
                o.order_no,
                o.customer_id,
                COALESCE(NULLIF(c.name, ''), o.customer_name) AS customer_name,
                COALESCE(NULLIF(c.mobile, ''), o.phone) AS phone,
                o.order_date,
                o.due_date,
                o.total_pcs,
                o.amount,
                o.balance,
                o.status
            FROM orders o
            LEFT JOIN customers c ON o.customer_id = c.id
            WHERE o.status NOT IN ('Delivered', 'Cancelled')
              AND o.due_date <= ?
            ORDER BY o.due_date ASC, o.order_no DESC
            LIMIT 100;
        """, (due_date,))
        due_orders = [dict(r) for r in cursor.fetchall()]

        # 3. Ready and Order Status (for status_date)
        cursor.execute("""
            SELECT
                COUNT(*) AS total_orders,
                COALESCE(SUM(CASE WHEN o.status = 'Ready for Pickup' THEN 1 ELSE 0 END), 0) AS ready_orders,
                COALESCE(SUM(CASE WHEN o.status = 'Delivered' THEN 1 ELSE 0 END), 0) AS delivered_orders,
                COALESCE(SUM(CASE WHEN o.status = 'Ready for Pickup' THEN 1 ELSE 0 END), 0) AS ready_pending_orders,
                COALESCE(SUM(CASE WHEN EXISTS (
                    SELECT 1 FROM order_items oi
                    WHERE oi.order_no = o.order_no AND oi.workshop_status = 'sent'
                ) THEN 1 ELSE 0 END), 0) AS workshop_in_orders
            FROM orders o
            WHERE o.status != 'Cancelled' AND o.due_date = ?;
        """, (status_date,))
        st_row = dict(cursor.fetchone())

        # 4. Pending for Pressing / In-Process Due Breakdown (relative to due_date)
        cursor.execute("""
            SELECT
                COALESCE(SUM(CASE WHEN due_date < ? THEN 1 ELSE 0 END), 0) AS over_due_orders,
                COALESCE(SUM(CASE WHEN due_date < ? THEN total_pcs ELSE 0 END), 0) AS over_due_pcs,
                COALESCE(SUM(CASE WHEN due_date = ? THEN 1 ELSE 0 END), 0) AS today_due_orders,
                COALESCE(SUM(CASE WHEN due_date = ? THEN total_pcs ELSE 0 END), 0) AS today_due_pcs,
                COALESCE(SUM(CASE WHEN due_date > ? THEN 1 ELSE 0 END), 0) AS future_due_orders,
                COALESCE(SUM(CASE WHEN due_date > ? THEN total_pcs ELSE 0 END), 0) AS future_due_pcs
            FROM orders
            WHERE status NOT IN ('Delivered', 'Cancelled');
        """, (due_date, due_date, due_date, due_date, due_date, due_date))
        due_row = dict(cursor.fetchone())

        # 5. Store Essentials (Today + Overall Live)
        cursor.execute("""
            SELECT
                COUNT(*) AS today_orders,
                COALESCE(SUM(total_pcs), 0) AS today_pcs,
                COALESCE(SUM(advance_paid), 0) AS today_collection
            FROM orders
            WHERE status != 'Cancelled' AND order_date = ?;
        """, (today_str,))
        today_row = dict(cursor.fetchone())

        cursor.execute("""
            SELECT
                COALESCE(SUM(CASE WHEN status = 'Ready for Pickup' THEN 1 ELSE 0 END), 0) AS ready_orders,
                COALESCE(SUM(CASE WHEN status = 'Ready for Pickup' THEN total_pcs ELSE 0 END), 0) AS ready_pcs,
                COALESCE(SUM(CASE WHEN balance > 0 THEN balance ELSE 0 END), 0) AS total_receivable
            FROM orders
            WHERE status != 'Cancelled';
        """)
        live_row = dict(cursor.fetchone())

        cursor.execute("""
            SELECT COALESCE(SUM(amount), 0) AS today_expenses
            FROM expenses
            WHERE expense_date = ?;
        """, (today_str,))
        exp_row = dict(cursor.fetchone())

        return {
            "success": True,
            "today": today_str,
            "status_date": status_date,
            "due_date": due_date,
            "urgent_orders": urgent_orders,
            "due_orders": due_orders,
            "ready_status": {
                "total": int(st_row.get("total_orders") or 0),
                "workshop_in": int(st_row.get("workshop_in_orders") or 0),
                "ready": int(st_row.get("ready_orders") or 0),
                "delivered": int(st_row.get("delivered_orders") or 0),
                "ready_pending": int(st_row.get("ready_pending_orders") or 0),
            },
            "pressing_pending": {
                "over_due": int(due_row.get("over_due_orders") or 0),
                "over_due_pcs": int(due_row.get("over_due_pcs") or 0),
                "today_due": int(due_row.get("today_due_orders") or 0),
                "today_due_pcs": int(due_row.get("today_due_pcs") or 0),
                "future_due": int(due_row.get("future_due_orders") or 0),
                "future_due_pcs": int(due_row.get("future_due_pcs") or 0),
            },
            "essentials": {
                "today_orders": int(today_row.get("today_orders") or 0),
                "today_pcs": int(today_row.get("today_pcs") or 0),
                "today_collection": float(today_row.get("today_collection") or 0),
                "ready_orders": int(live_row.get("ready_orders") or 0),
                "ready_pcs": int(live_row.get("ready_pcs") or 0),
                "total_receivable": float(live_row.get("total_receivable") or 0),
                "today_expenses": float(exp_row.get("today_expenses") or 0),
            },
        }


    # -------------------------------------------------------------------------
    # Receipt Settings
    # -------------------------------------------------------------------------
    def get_receipt_settings(self) -> dict:
        return self.settings.get_receipt_settings(self.conn)

    def save_receipt_settings(self, settings: dict) -> bool:
        return self.settings.save_receipt_settings(self.conn, settings)

    # -------------------------------------------------------------------------
    # New Order Settings
    # -------------------------------------------------------------------------
    def get_new_order_settings(self) -> dict:
        return self.settings.get_new_order_settings(self.conn)

    def save_new_order_settings(self, settings: dict) -> bool:
        return self.settings.save_new_order_settings(self.conn, settings)

    # -------------------------------------------------------------------------
    # Store Information
    # -------------------------------------------------------------------------
    def get_store_info(self) -> dict:
        return self.settings.get_store_info(self.conn)

    def save_store_info(self, settings: dict) -> bool:
        return self.settings.save_store_info(self.conn, settings)
