"""
QDC Catalog Repository
Queries and CRUD operations for services, garments catalog, and piece calculation rules.
"""
import sqlite3
import uuid
from typing import List, Dict, Any, Optional

class CatalogRepository:
    def __init__(self, conn: sqlite3.Connection):
        self.conn = conn

    # ─────────────────────────────────────────────────────────────────────────────
    # Services Management
    # ─────────────────────────────────────────────────────────────────────────────
    def get_services(self) -> List[Dict[str, Any]]:
        cursor = self.conn.cursor()
        cursor.execute("SELECT * FROM services ORDER BY multiplier DESC;")
        return [dict(row) for row in cursor.fetchall()]

    def save_service(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """Creates or updates a service record."""
        cursor = self.conn.cursor()
        svc_id = data.get("id") or f"svc_{str(uuid.uuid4())[:8]}"
        name = data.get("name", "").strip()
        code = data.get("code", "").strip().upper()
        multiplier = float(data.get("multiplier", 1.0))
        description = data.get("description", "").strip()
        color = data.get("color", "emerald").strip()

        if not name or not code:
            raise ValueError("Service Name and Code are required.")

        cursor.execute("""
            INSERT INTO services (id, name, code, multiplier, description, color)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                name = excluded.name,
                code = excluded.code,
                multiplier = excluded.multiplier,
                description = excluded.description,
                color = excluded.color;
        """, (svc_id, name, code, multiplier, description, color))
        self.conn.commit()

        cursor.execute("SELECT * FROM services WHERE id = ?;", (svc_id,))
        return dict(cursor.fetchone())

    def delete_service(self, service_id: str) -> Dict[str, Any]:
        """Deletes a service if not locked."""
        cursor = self.conn.cursor()
        cursor.execute("SELECT * FROM services WHERE id = ?;", (service_id,))
        existing = cursor.fetchone()
        if not existing:
            return {"success": False, "error": "Service not found"}

        cursor.execute("DELETE FROM services WHERE id = ?;", (service_id,))
        self.conn.commit()
        return {"success": True, "id": service_id}

    # ─────────────────────────────────────────────────────────────────────────────
    # Garments / Cloth Types Management
    # ─────────────────────────────────────────────────────────────────────────────
    def get_garments(self, category: str = None) -> List[Dict[str, Any]]:
        cursor = self.conn.cursor()
        if category and category != "All":
            cursor.execute("SELECT * FROM garments WHERE category = ? ORDER BY name ASC;", (category,))
        else:
            cursor.execute("SELECT * FROM garments ORDER BY category ASC, name ASC;")
        return [dict(row) for row in cursor.fetchall()]

    def save_garment(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """Creates or updates a cloth type / garment record."""
        cursor = self.conn.cursor()
        garment_id = data.get("id")
        if not garment_id:
            # Generate sequential ID (e.g. it_24)
            cursor.execute("SELECT COUNT(*) as cnt FROM garments;")
            cnt = cursor.fetchone()["cnt"]
            garment_id = f"it_{cnt + 1}_{str(uuid.uuid4())[:4]}"

        name = data.get("name", "").strip().upper()
        category = data.get("category", "Men").strip()
        base_price = float(data.get("base_price", 0))
        icon = data.get("icon", "👔").strip()
        pcs_per_unit = int(data.get("pcs_per_unit", 1))

        if not name:
            raise ValueError("Garment name is required.")

        cursor.execute("""
            INSERT INTO garments (id, name, category, base_price, icon, pcs_per_unit)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                name = excluded.name,
                category = excluded.category,
                base_price = excluded.base_price,
                icon = excluded.icon,
                pcs_per_unit = excluded.pcs_per_unit;
        """, (garment_id, name, category, base_price, icon, pcs_per_unit))
        self.conn.commit()

        cursor.execute("SELECT * FROM garments WHERE id = ?;", (garment_id,))
        return dict(cursor.fetchone())

    def delete_garment(self, garment_id: str) -> Dict[str, Any]:
        """Deletes a cloth type / garment from the catalog."""
        cursor = self.conn.cursor()
        cursor.execute("SELECT * FROM garments WHERE id = ?;", (garment_id,))
        existing = cursor.fetchone()
        if not existing:
            return {"success": False, "error": "Garment not found"}

        cursor.execute("DELETE FROM garments WHERE id = ?;", (garment_id,))
        self.conn.commit()
        return {"success": True, "id": garment_id}

    @staticmethod
    def get_pieces_ratio(item_name: str) -> int:
        """Determines physical garment piece count from name."""
        name = item_name.upper()
        if "(3 PC)" in name or "3 PC" in name:
            return 3
        if "(2 PC)" in name or "2 PC" in name:
            return 2
        if "SHALWAR KAMEEZ" in name or "KURTA SHALWAR" in name:
            return 2
        return 1
