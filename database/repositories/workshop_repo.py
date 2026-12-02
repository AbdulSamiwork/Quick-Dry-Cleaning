"""
QDC Workshop Repository
Queries and CRUD operations for processing plants and external laundry workshops.
"""
import re
import sqlite3
import uuid
import logging
from typing import List, Dict, Any, Optional

logger = logging.getLogger("qdc.workshop_repo")

class WorkshopRepository:
    def __init__(self, conn: sqlite3.Connection):
        self.conn = conn

    def get_all(self) -> List[Dict[str, Any]]:
        """Returns all registered workshops ordered by default first, then name."""
        cursor = self.conn.cursor()
        cursor.execute("SELECT * FROM workshops ORDER BY is_default DESC, name ASC;")
        return [dict(row) for row in cursor.fetchall()]

    def get_by_id(self, workshop_id: str) -> Optional[Dict[str, Any]]:
        """Returns a single workshop by ID."""
        cursor = self.conn.cursor()
        cursor.execute("SELECT * FROM workshops WHERE id = ?;", (workshop_id,))
        row = cursor.fetchone()
        return dict(row) if row else None

    def save_workshop(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """Creates or updates a workshop record."""
        cursor = self.conn.cursor()
        ws_id = data.get("id") or f"ws_{str(uuid.uuid4())[:8]}"
        name = data.get("name", "").strip()
        phone = data.get("phone", "").strip()
        address = data.get("address", "").strip()
        contact_person = data.get("contact_person", "").strip()
        is_default = 1 if data.get("is_default") else 0
        notes = data.get("notes", "").strip()

        if not name:
            raise ValueError("Workshop Name is required.")
        if not re.fullmatch(r"03\d{9}", phone):
            raise ValueError("Phone number must start with 03 and be exactly 11 digits (e.g. 03001234567).")

        # Check if table is currently empty; if so, make this default
        cursor.execute("SELECT COUNT(*) as count FROM workshops WHERE id != ?;", (ws_id,))
        other_count = cursor.fetchone()["count"]
        if other_count == 0:
            is_default = 1

        # If setting this workshop as default, clear default flag on others
        if is_default == 1:
            cursor.execute("UPDATE workshops SET is_default = 0 WHERE id != ?;", (ws_id,))

        cursor.execute("""
            INSERT INTO workshops (id, name, phone, address, contact_person, is_default, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                name = excluded.name,
                phone = excluded.phone,
                address = excluded.address,
                contact_person = excluded.contact_person,
                is_default = excluded.is_default,
                notes = excluded.notes;
        """, (ws_id, name, phone, address, contact_person, is_default, notes))
        self.conn.commit()

        cursor.execute("SELECT * FROM workshops WHERE id = ?;", (ws_id,))
        return dict(cursor.fetchone())

    def delete_workshop(self, workshop_id: str) -> Dict[str, Any]:
        """Deletes a workshop if more than 1 exist."""
        cursor = self.conn.cursor()
        cursor.execute("SELECT * FROM workshops WHERE id = ?;", (workshop_id,))
        target = cursor.fetchone()
        if not target:
            return {"success": False, "error": "Workshop not found."}

        cursor.execute("SELECT COUNT(*) as count FROM workshops;")
        total = cursor.fetchone()["count"]
        if total <= 1:
            return {"success": False, "error": "Cannot delete the only remaining workshop. At least one workshop must exist."}

        was_default = target["is_default"] == 1

        cursor.execute("DELETE FROM workshops WHERE id = ?;", (workshop_id,))
        self.conn.commit()

        # If deleted was default, promote another workshop as default
        if was_default:
            cursor.execute("UPDATE workshops SET is_default = 1 WHERE id = (SELECT id FROM workshops ORDER BY rowid ASC LIMIT 1);")
            self.conn.commit()

        return {"success": True, "id": workshop_id}
