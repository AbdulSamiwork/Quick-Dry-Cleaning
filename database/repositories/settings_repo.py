"""
QDC Store Terminal - Settings Repository
Manages store_settings key-value table for receipt configurations, toggles, and terms.
"""
import json
import logging
from typing import Any, Dict

logger = logging.getLogger("qdc.settings")

# ---------------------------------------------------------------------------
# Default receipt settings — applied when no DB row exists yet
# ---------------------------------------------------------------------------
RECEIPT_DEFAULTS: Dict[str, Any] = {
    # --- Printer Configurations (Order & Delivery) ---
    "order_printer_type":          "thermal",  # 'thermal' | 'laser'
    "order_default_printer":       "",         # empty = Windows default printer
    "print_additional_store_copy": False,
    "delivery_printer_type":       "thermal",  # 'thermal' | 'laser'
    "delivery_default_printer":    "",         # empty = Windows default printer
    # --- Receipt Detail Toggles ---
    "print_due_date":         True,
    "print_order_time":       False,
    "print_barcode":          True,
    "print_phone":            True,
    "print_service":          True,
    "print_price_details":    True,
    "print_pieces_row":       False,
    "print_amount":           True,
    "print_tax_amount":       False,
    "print_outline_border":   False,
    "print_signature_box":    False,
    "print_previous_due":     False,
    # --- Terms & Conditions (up to 4) ---
    "terms_enabled":          True,
    "terms_1":                "Bring original slip for garment collection.",
    "terms_2":                "Unclaimed garments will be disposed after 30 days.",
    "terms_3":                "Management is not liable for color bleeding.",
    "terms_4":                "",
    # --- Footer message on receipt ---
    "receipt_footer":         "Thank You for Choosing Quick Dry Cleaning!",
}

# ---------------------------------------------------------------------------
# Default New Order screen settings
# ---------------------------------------------------------------------------
NEW_ORDER_DEFAULTS: Dict[str, Any] = {
    "order_no_prefix":          "",
    "start_order_from":         1001,
    "delivery_date_offset":     3,
    "delivery_time_hour":       "4",
    "delivery_time_ampm":       "PM",
    "default_customer_filter":  "All",
    "workshop_note_type":       "Invoice With Item Detailer",
    "default_quantity":         1,
    "default_service":          "",
    "default_garment":          "",
    "default_discount_type":    "fixed",     # 'fixed' | 'percent'
    "net_amount_mode":          "rounded",   # 'rounded' | 'decimal'
    "urgent_1_label":           "Same Day 100% Extra",
    "urgent_1_rate":            100,
    "urgent_1_offset":          0,
    "urgent_2_label":           "Next Day 50% Extra",
    "urgent_2_rate":            50,
    "urgent_2_offset":          1,
    "disable_defects":          False,
    "freeform_defects":         False,
    "disable_color":            False,
    "freeform_color":           False,
}

# ---------------------------------------------------------------------------
# Default Store Information settings
# ---------------------------------------------------------------------------
STORE_INFO_DEFAULTS: Dict[str, Any] = {
    "store_name":    "QUICK DRY CLEANING SOFTWARE",
    "store_address": "Main Commercial Market, DHA Phase 5, Lahore",
    "store_phone":   "042-35890000",
    "store_mobile":  "0300-8800957",
    "store_email":   "",
    "store_tagline": "Store Terminal • POS Hub",
}


class SettingsRepo:
    """Key-value settings repository backed by SQLite store_settings table."""

    @staticmethod
    def _ensure_table(conn) -> None:
        """Creates store_settings table if it doesn't exist."""
        conn.execute("""
            CREATE TABLE IF NOT EXISTS store_settings (
                key   TEXT PRIMARY KEY,
                value TEXT NOT NULL
            )
        """)
        conn.commit()

    @classmethod
    def _get_group(cls, conn, defaults: Dict[str, Any]) -> Dict[str, Any]:
        """Loads a settings group from store_settings merged with the provided defaults."""
        cls._ensure_table(conn)
        rows = conn.execute("SELECT key, value FROM store_settings").fetchall()
        allowed_keys = set(defaults.keys())
        result = dict(defaults)
        for key, raw_val in rows:
            if key not in allowed_keys:
                continue
            try:
                result[key] = json.loads(raw_val)
            except (json.JSONDecodeError, TypeError):
                result[key] = raw_val
        return result

    @classmethod
    def _save_group(cls, conn, defaults: Dict[str, Any], settings: Dict[str, Any], label: str) -> bool:
        """Upserts known keys for a settings group into store_settings."""
        cls._ensure_table(conn)
        allowed_keys = set(defaults.keys())
        to_upsert = [(k, json.dumps(v)) for k, v in settings.items() if k in allowed_keys]
        if not to_upsert:
            return False
        conn.executemany(
            "INSERT INTO store_settings (key, value) VALUES (?, ?) "
            "ON CONFLICT(key) DO UPDATE SET value=excluded.value",
            to_upsert
        )
        conn.commit()
        logger.info(f"Saved {len(to_upsert)} {label} setting(s).")
        return True

    @classmethod
    def get_receipt_settings(cls, conn) -> Dict[str, Any]:
        """Returns all receipt settings merged with RECEIPT_DEFAULTS."""
        return cls._get_group(conn, RECEIPT_DEFAULTS)

    @classmethod
    def save_receipt_settings(cls, conn, settings: Dict[str, Any]) -> bool:
        """Upserts receipt settings into store_settings."""
        return cls._save_group(conn, RECEIPT_DEFAULTS, settings, "receipt")

    @classmethod
    def get_new_order_settings(cls, conn) -> Dict[str, Any]:
        """Returns all New Order screen settings merged with NEW_ORDER_DEFAULTS."""
        return cls._get_group(conn, NEW_ORDER_DEFAULTS)

    @classmethod
    def save_new_order_settings(cls, conn, settings: Dict[str, Any]) -> bool:
        """Upserts New Order screen settings into store_settings."""
        return cls._save_group(conn, NEW_ORDER_DEFAULTS, settings, "new order")

    @classmethod
    def get_store_info(cls, conn) -> Dict[str, Any]:
        """Returns Store Information merged with STORE_INFO_DEFAULTS."""
        return cls._get_group(conn, STORE_INFO_DEFAULTS)

    @classmethod
    def save_store_info(cls, conn, settings: Dict[str, Any]) -> bool:
        """Upserts Store Information into store_settings."""
        return cls._save_group(conn, STORE_INFO_DEFAULTS, settings, "store info")
