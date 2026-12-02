"""
QDC Store Terminal - SQLite Database Manager & Seeding Engine
Provides thread-safe connections, schema initialization, and authentic initial seeding.
"""
import os
import sqlite3
import json
import logging
from typing import Generator
import config

logger = logging.getLogger("qdc.db")

SCHEMA_FILE = getattr(config, "SCHEMA_PATH", os.path.join(os.path.dirname(__file__), "schema.sql"))
if not os.path.exists(SCHEMA_FILE):
    SCHEMA_FILE = os.path.join(os.path.dirname(__file__), "schema.sql")

def get_connection(db_path: str = None) -> sqlite3.Connection:
    """Returns an SQLite connection configured with Row factory."""
    target_path = db_path or config.DATABASE_PATH
    os.makedirs(os.path.dirname(target_path), exist_ok=True)
    conn = sqlite3.connect(target_path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

def init_db(db_path: str = None):
    """Initializes schema and runs seeding if database is newly created."""
    conn = get_connection(db_path)
    try:
        with open(SCHEMA_FILE, "r", encoding="utf-8") as f:
            schema_sql = f.read()
        conn.executescript(schema_sql)
        conn.commit()
        logger.info("Database schema applied successfully.")

        # Column migrations for existing databases
        for col, col_def in [
            ("discount", "REAL DEFAULT 0"),
            ("gross_amount", "REAL DEFAULT 0")
        ]:
            try:
                conn.execute(f"ALTER TABLE orders ADD COLUMN {col} {col_def};")
                conn.commit()
            except Exception:
                pass

        # Workshop columns for order_items
        for col, col_def in [
            ("workshop_status", "TEXT DEFAULT 'pending'"),
            ("workshop_name", "TEXT"),
            ("workshop_sent_at", "TIMESTAMP"),
            ("workshop_returned_at", "TIMESTAMP"),
            ("workshop_challan_no", "TEXT")
        ]:
            try:
                conn.execute(f"ALTER TABLE order_items ADD COLUMN {col} {col_def};")
                conn.commit()
            except Exception:
                pass

        try:
            conn.execute("CREATE INDEX IF NOT EXISTS idx_order_items_workshop_status ON order_items(workshop_status);")
            conn.commit()
        except Exception:
            pass

        # Workshop Challans Table
        conn.execute("""
            CREATE TABLE IF NOT EXISTS workshop_challans (
                challan_no TEXT PRIMARY KEY,
                workshop_name TEXT NOT NULL,
                total_items INTEGER NOT NULL DEFAULT 0,
                total_pcs INTEGER NOT NULL DEFAULT 0,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                status TEXT DEFAULT 'Dispatched'
            );
        """)
        conn.commit()

        # Workshops Master Table
        conn.execute("""
            CREATE TABLE IF NOT EXISTS workshops (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL UNIQUE,
                phone TEXT,
                address TEXT,
                contact_person TEXT,
                is_default INTEGER DEFAULT 0,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        """)
        conn.commit()

        # Seed default workshops if table is empty
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) as count FROM workshops;")
        ws_count = cursor.fetchone()["count"]
        if ws_count == 0:
            default_workshops = [
                ('ws_main', 'Main Plant / Central Workshop', '042-35889900', 'Plot 45, Industrial Area, Kot Lakhpat, Lahore', 'Muhammad Akram (Plant Head)', 1, 'Central dry cleaning & heavy washing plant'),
                ('ws_dha', 'Workshop 1 (DHA Phase 5)', '0321-4567890', 'Plaza 12, Sector CCA, DHA Phase 5, Lahore', 'Rashid Minhas', 0, 'Gentle wash and urgent pressing unit'),
                ('ws_gulberg', 'Workshop 2 (Gulberg Express)', '0333-8899112', 'Main Market, Gulberg II, Lahore', 'Tariq Mehmood', 0, 'Express same-day service facility'),
                ('ws_leather', 'Specialist Leather & Suede Care', '0300-7766554', 'Saddar Bazar, Cantt, Lahore', 'Master Rafiq', 0, 'Specialist leather, suede and carpet cleaning')
            ]
            cursor.executemany("""
                INSERT OR IGNORE INTO workshops (id, name, phone, address, contact_person, is_default, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?);
            """, default_workshops)
            conn.commit()

        # Check if database needs seeding
        # Expense Ledgers & Expenses Tables (Accounts Module)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS expense_ledgers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL UNIQUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS expenses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                expense_date TEXT NOT NULL,
                ledger_name TEXT NOT NULL,
                amount REAL NOT NULL DEFAULT 0,
                narration TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        """)
        conn.commit()

        cursor.execute("SELECT COUNT(*) as count FROM expense_ledgers;")
        if cursor.fetchone()["count"] == 0:
            default_ledgers = [
                ("Staff Refreshments",),
                ("Staff Salary",),
                ("Office Expense",),
                ("Electricity & Utilities",),
                ("Detergent & Chemicals",),
                ("Packaging & Hangers",),
                ("Rent & Maintenance",),
                ("Transport / Delivery",),
            ]
            cursor.executemany("INSERT OR IGNORE INTO expense_ledgers (name) VALUES (?);", default_ledgers)
            conn.commit()

        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) as count FROM services;")
        count = cursor.fetchone()["count"]
        if count == 0:
            logger.info("Fresh database detected. Seeding master catalog data...")
            seed_default_data(conn)
    finally:
        conn.close()

def seed_default_data(conn: sqlite3.Connection):
    """Seeds master dry-cleaning services and garment catalog (no dummy customers or orders)."""
    cursor = conn.cursor()

    # 1. Master Services
    services = [
        ('dc', 'Dry Clean', 'DC', 1.0, 'Special chemical solvent clean & press', 'emerald'),
        ('wi', 'Wash & Iron', 'WI', 0.6, 'Hygienic water wash & crisp press', 'teal'),
        ('si', 'Steam Iron', 'SI', 0.35, 'High-temperature steam press only', 'teal')
    ]
    cursor.executemany("""
        INSERT OR IGNORE INTO services (id, name, code, multiplier, description, color)
        VALUES (?, ?, ?, ?, ?, ?);
    """, services)

    # 2. Master Garments Catalog (with piece ratios)
    garments = [
        ('it_1', 'MENS SHIRT', 'Men', 200, '👕', 1),
        ('it_2', 'SUIT (2 PC)', 'Men', 500, '👔', 2),
        ('it_3', 'SUIT (3 PC)', 'Men', 750, '👔', 3),
        ('it_4', 'TROUSERS / PENT', 'Men', 200, '👖', 1),
        ('it_5', 'SHALWAR KAMEEZ', 'Men', 350, '👘', 2),
        ('it_6', 'COAT / BLAZER', 'Men', 400, '🧥', 1),
        ('it_7', 'PRINCE COAT', 'Men', 600, '🧥', 1),
        ('it_8', 'SHERWANI', 'Men', 1200, '👑', 1),
        ('it_9', 'WAISTCOAT', 'Men', 300, '🦺', 1),
        ('it_10', 'KURTA', 'Men', 250, '👘', 1),
        ('it_11', 'LADIES SUIT (2 PC)', 'Women', 350, '👗', 2),
        ('it_12', 'LADIES SUIT (3 PC)', 'Women', 450, '👗', 3),
        ('it_13', 'SILK DRESS / FROCK', 'Women', 550, '👗', 1),
        ('it_14', 'ABAYA / HIJAB', 'Women', 400, '🧕', 1),
        ('it_15', 'LEHENGA / BRIDAL', 'Women', 1500, '✨', 1),
        ('it_16', 'SAREE / SARI', 'Women', 600, '🥻', 1),
        ('it_17', 'DUPATTA / SHAWL', 'Women', 200, '🧣', 1),
        ('it_18', 'BLANKET (SINGLE)', 'Household', 600, '🛏️', 1),
        ('it_19', 'BLANKET (DOUBLE)', 'Household', 900, '🛌', 1),
        ('it_20', 'DUVET / QUILT', 'Household', 800, '🛌', 1),
        ('it_21', 'CURTAIN PANEL', 'Household', 300, '🪟', 1),
        ('it_22', 'BED SHEET', 'Household', 250, '🛏️', 1),
        ('it_23', 'LEATHER JACKET', 'Special', 1000, '🧥', 1)
    ]
    cursor.executemany("""
        INSERT OR IGNORE INTO garments (id, name, category, base_price, icon, pcs_per_unit)
        VALUES (?, ?, ?, ?, ?, ?);
    """, garments)

    conn.commit()
    logger.info("Master catalog data seeded successfully (clean store, 0 dummy orders/customers).")
