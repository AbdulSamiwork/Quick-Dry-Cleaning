"""
QDC Python-to-UI Bridge (API Layer)
Exposes native Python methods & SQLite queries to JavaScript UI via PySide6 QWebChannel.
"""
import json
import logging
from PySide6.QtCore import QObject, Slot, Signal

from services.print_service import PrintService

logger = logging.getLogger("qdc.bridge")

class BridgeAPI(QObject):
    notificationReceived = Signal(str)
    orderUpdated = Signal(str)

    def __init__(self, db_service=None, parent=None):
        super().__init__(parent)
        self.db = db_service

    @Slot(result=str)
    def ping(self) -> str:
        """Simple health check endpoint."""
        return json.dumps({"status": "ok", "app": "QDC Desktop POS", "version": "1.0.0"})

    @Slot(result=str)
    def get_initial_state(self) -> str:
        """Loads store configuration, active operator, and dashboard counters."""
        metrics = self.db.get_live_store_metrics() if self.db else {
            "pendingPickups": 94,
            "readyOrders": 12,
            "readyPcs": 8,
            "underProcessPcs": 6,
            "totalBalance": 3790,
            "customerCount": 6
        }

        state = {
            "operator": {
                "name": "Farhan Ali (Store Manager)",
                "role": "Admin",
                "store": "QDC Main Branch"
            },
            "systemStatus": {
                "dbConnected": True,
                **metrics
            }
        }
        return json.dumps(state)

    @Slot(result=str)
    def get_live_store_metrics(self) -> str:
        """Fetches dynamic real-time metrics directly from SQLite."""
        if not self.db:
            return json.dumps({"pendingPickups": 94, "readyOrders": 12})
        return json.dumps(self.db.get_live_store_metrics())

    @Slot(str, result=str)
    def search_customers(self, query: str) -> str:
        """Search customers by name, phone, address, or membership ID."""
        if not self.db:
            return json.dumps([])
        results = self.db.search_customers(query)
        return json.dumps(results)

    @Slot(str, result=str)
    def search_invoices(self, query: str) -> str:
        """Search orders/invoices by Order ID or phone."""
        if not self.db:
            return json.dumps([])
        results = self.db.search_invoices(query)
        return json.dumps(results)

    @Slot(str, result=str)
    def get_customer_orders(self, customer_id: str) -> str:
        """Fetch all orders for a specific customer."""
        if not self.db:
            return json.dumps([])
        results = self.db.get_customer_orders(customer_id)
        return json.dumps(results)

    @Slot(result=str)
    def get_services(self) -> str:
        """Fetch all services with multipliers and colors."""
        if not self.db:
            return json.dumps([])
        results = self.db.get_services()
        return json.dumps(results)

    @Slot(str, result=str)
    def get_garments(self, category: str) -> str:
        """Fetch garments catalog by category."""
        if not self.db:
            return json.dumps([])
        results = self.db.get_garments(category if category != "All" else None)
        return json.dumps(results)

    @Slot(str, result=str)
    def save_customer(self, customer_json: str) -> str:
        """Create or update a customer record."""
        if not self.db:
            return json.dumps({"success": False, "message": "Database not initialized"})
        try:
            data = json.loads(customer_json)
            result = self.db.save_customer(data)
            return json.dumps({"success": True, "customer": result})
        except Exception as e:
            return json.dumps({"success": False, "message": str(e)})

    @Slot(str, result=str)
    def create_order(self, order_json: str) -> str:
        """Commit a newly created order and item list into SQLite."""
        if not self.db:
            return json.dumps({"success": False, "message": "Database not initialized"})
        try:
            data = json.loads(order_json)
            result = self.db.create_order(data)
            return json.dumps({"success": True, "order": result})
        except Exception as e:
            return json.dumps({"success": False, "message": str(e)})

    @Slot(str, result=str)
    def settle_pickup(self, settlement_json: str) -> str:
        """Mark garments delivered and settle remaining balance."""
        if not self.db:
            return json.dumps({"success": False, "message": "Database not initialized"})
        try:
            data = json.loads(settlement_json)
            result = self.db.settle_pickup(data)
            return json.dumps(result)
        except Exception as e:
            return json.dumps({"success": False, "message": str(e)})

    @Slot(str, result=str)
    def print_thermal_receipt(self, order_json: str) -> str:
        """Direct 80mm silent thermal receipt spooling or fallback confirmation."""
        try:
            order_data = json.loads(order_json)
            result = PrintService.spool_receipt(order_data)
            return json.dumps(result)
        except Exception as e:
            logger.error(f"Failed to spool receipt: {e}")
            return json.dumps({"success": False, "message": str(e)})
