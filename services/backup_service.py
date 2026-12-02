"""
QDC Store Terminal - Online Database Backup Engine (MySQL / MariaDB)
Supports:
  - Testing MySQL / MariaDB connection
  - Saving and loading credentials & backup schedule settings (in settings.json / SQLite)
  - Full schema and data sync from local SQLite to remote MySQL
  - Background periodic scheduler (every X hours / daily)
  - Manual on-demand backup trigger with detailed status reporting
"""
import os
import json
import logging
import threading
import time
from datetime import datetime
import sqlite3
import pymysql
import config

logger = logging.getLogger("qdc.backup")

SETTINGS_FILE = os.path.join(config.DATA_DIR, "backup_settings.json")

DEFAULT_SETTINGS = {
    "enabled": False,
    "host": "",
    "port": 3306,
    "user": "",
    "password": "",
    "database": "",
    "interval_hours": 6,  # 1, 3, 6, 12, 24
    "last_backup_time": None,
    "last_backup_status": None,  # "success" | "error"
    "last_backup_message": None,
    "auto_create_tables": True
}


class OnlineBackupService:
    _instance = None
    _lock = threading.Lock()

    def __init__(self, db_path: str = None):
        self.db_path = db_path or config.DATABASE_PATH
        self.settings = self.load_settings()
        self._scheduler_thread = None
        self._stop_event = threading.Event()
        self._is_running_backup = False
        self.start_scheduler()

    @classmethod
    def get_instance(cls, db_path: str = None):
        with cls._lock:
            if cls._instance is None:
                cls._instance = cls(db_path)
            return cls._instance

    def load_settings(self) -> dict:
        try:
            if os.path.exists(SETTINGS_FILE):
                with open(SETTINGS_FILE, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    merged = DEFAULT_SETTINGS.copy()
                    merged.update(data)
                    return merged
        except Exception as e:
            logger.error(f"Error loading backup settings: {e}")
        return DEFAULT_SETTINGS.copy()

    def save_settings(self, new_settings: dict) -> dict:
        with self._lock:
            self.settings.update(new_settings)
            try:
                os.makedirs(os.path.dirname(SETTINGS_FILE), exist_ok=True)
                with open(SETTINGS_FILE, "w", encoding="utf-8") as f:
                    json.dump(self.settings, f, indent=2)
                logger.info("Backup settings saved successfully.")
            except Exception as e:
                logger.error(f"Error saving backup settings: {e}")
                return {"success": False, "error": str(e)}

        # Restart or adjust scheduler
        self.start_scheduler()
        # Return sanitized settings (without raw password in response if needed, or masked)
        safe = self.get_public_settings()
        return {"success": True, "settings": safe}

    def get_public_settings(self) -> dict:
        s = self.settings.copy()
        # mask password for UI display
        if s.get("password"):
            s["has_password"] = True
            s["masked_password"] = "••••••••"
        else:
            s["has_password"] = False
            s["masked_password"] = ""
        return s

    def test_connection(self, config_dict: dict = None) -> dict:
        cfg = config_dict if config_dict else self.settings
        host = cfg.get("host", "").strip()
        port = int(cfg.get("port") or 3306)
        user = cfg.get("user", "").strip()
        password = cfg.get("password", "")
        # If password is empty in cfg but present in stored settings, use stored
        if not password and cfg.get("has_password") and self.settings.get("password"):
            password = self.settings.get("password")
        database = cfg.get("database", "").strip()

        if not host or not user or not database:
            return {
                "success": False,
                "error": "Host, User, and Database name are required fields."
            }

        try:
            conn = pymysql.connect(
                host=host,
                port=port,
                user=user,
                password=password,
                database=database,
                connect_timeout=8,
                charset='utf8mb4',
                cursorclass=pymysql.cursors.DictCursor
            )
            with conn.cursor() as cursor:
                cursor.execute("SELECT VERSION() as v, DATABASE() as db;")
                res = cursor.fetchone()
                version = res["v"] if res else "Unknown"
            conn.close()
            return {
                "success": True,
                "message": f"Connected successfully to MySQL/MariaDB ({version}) on '{database}'!",
                "version": version
            }
        except Exception as e:
            logger.error(f"MySQL connection test failed: {e}")
            return {
                "success": False,
                "error": str(e)
            }

    def run_backup(self) -> dict:
        """Runs full synchronization of SQLite tables to MySQL."""
        if self._is_running_backup:
            return {"success": False, "error": "A backup is already in progress."}

        self._is_running_backup = True
        try:
            cfg = self.settings
            host = cfg.get("host", "").strip()
            port = int(cfg.get("port") or 3306)
            user = cfg.get("user", "").strip()
            password = cfg.get("password", "")
            database = cfg.get("database", "").strip()

            if not host or not user or not database:
                res = {"success": False, "error": "Missing MySQL credentials. Configure connection first."}
                self._record_backup_result(False, res["error"])
                return res

            start_time = time.time()
            # 1. Connect to MySQL
            mysql_conn = pymysql.connect(
                host=host,
                port=port,
                user=user,
                password=password,
                database=database,
                connect_timeout=15,
                charset='utf8mb4',
                cursorclass=pymysql.cursors.DictCursor,
                autocommit=False
            )

            # 2. Connect to local SQLite
            sqlite_conn = sqlite3.connect(self.db_path)
            sqlite_conn.row_factory = sqlite3.Row

            stats = {"services": 0, "garments": 0, "customers": 0, "orders": 0, "order_items": 0}

            try:
                with mysql_conn.cursor() as cur:
                    # Create remote tables if they don't exist
                    self._ensure_mysql_schema(cur)

                    # Sync Services
                    cur.execute("SELECT id FROM services;")
                    s_rows = sqlite_conn.execute("SELECT * FROM services;").fetchall()
                    for r in s_rows:
                        cur.execute("""
                            INSERT INTO services (id, name, code, multiplier, description, color)
                            VALUES (%s, %s, %s, %s, %s, %s)
                            ON DUPLICATE KEY UPDATE 
                                name=VALUES(name), code=VALUES(code), multiplier=VALUES(multiplier), 
                                description=VALUES(description), color=VALUES(color);
                        """, (r['id'], r['name'], r['code'], r['multiplier'], r['description'], r['color']))
                    stats["services"] = len(s_rows)

                    # Sync Garments
                    g_rows = sqlite_conn.execute("SELECT * FROM garments;").fetchall()
                    for r in g_rows:
                        cur.execute("""
                            INSERT INTO garments (id, name, category, base_price, icon, pcs_per_unit)
                            VALUES (%s, %s, %s, %s, %s, %s)
                            ON DUPLICATE KEY UPDATE 
                                name=VALUES(name), category=VALUES(category), base_price=VALUES(base_price), 
                                icon=VALUES(icon), pcs_per_unit=VALUES(pcs_per_unit);
                        """, (r['id'], r['name'], r['category'], r['base_price'], r['icon'], r['pcs_per_unit']))
                    stats["garments"] = len(g_rows)

                    # Sync Customers
                    c_rows = sqlite_conn.execute("SELECT * FROM customers;").fetchall()
                    for r in c_rows:
                        cur.execute("""
                            INSERT INTO customers (
                                id, membership_id, name, mobile, email, address, preferences, 
                                rating, credit_rating, last_visit, customer_since, notes, amount_due, total_spent
                            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                            ON DUPLICATE KEY UPDATE 
                                membership_id=VALUES(membership_id), name=VALUES(name), mobile=VALUES(mobile), 
                                email=VALUES(email), address=VALUES(address), preferences=VALUES(preferences), 
                                rating=VALUES(rating), credit_rating=VALUES(credit_rating), last_visit=VALUES(last_visit), 
                                notes=VALUES(notes), amount_due=VALUES(amount_due), total_spent=VALUES(total_spent);
                        """, (
                            r['id'], r['membership_id'], r['name'], r['mobile'], r['email'], r['address'], 
                            r['preferences'], r['rating'], r['credit_rating'], r['last_visit'], r['customer_since'], 
                            r['notes'], r['amount_due'], r['total_spent']
                        ))
                    stats["customers"] = len(c_rows)

                    # Sync Orders
                    o_rows = sqlite_conn.execute("SELECT * FROM orders;").fetchall()
                    for r in o_rows:
                        r_dict = dict(r)
                        gross_amt = r_dict.get('gross_amount', r_dict.get('amount', 0))
                        disc_amt = r_dict.get('discount', 0)
                        cur.execute("""
                            INSERT INTO orders (
                                order_no, customer_id, customer_name, phone, order_date, due_date,
                                total_pcs, under_process, delivered, ready, amount, gross_amount, discount, advance_paid, balance,
                                status, payment_status, notes
                            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                            ON DUPLICATE KEY UPDATE 
                                customer_name=VALUES(customer_name), phone=VALUES(phone), due_date=VALUES(due_date),
                                total_pcs=VALUES(total_pcs), under_process=VALUES(under_process), delivered=VALUES(delivered),
                                ready=VALUES(ready), amount=VALUES(amount), gross_amount=VALUES(gross_amount), discount=VALUES(discount),
                                advance_paid=VALUES(advance_paid), balance=VALUES(balance),
                                status=VALUES(status), payment_status=VALUES(payment_status), notes=VALUES(notes);
                        """, (
                            r['order_no'], r['customer_id'], r['customer_name'], r['phone'], r['order_date'], r['due_date'],
                            r['total_pcs'], r['under_process'], r['delivered'], r['ready'], r['amount'], gross_amt, disc_amt,
                            r['advance_paid'], r['balance'], r['status'], r['payment_status'], r['notes']
                        ))
                    stats["orders"] = len(o_rows)

                    # Sync Order Items (Clear and repopulate or upsert by composite key)
                    oi_rows = sqlite_conn.execute("SELECT * FROM order_items;").fetchall()
                    # To keep it exact, we can wipe and rebuild order_items for existing orders or upsert
                    for r in oi_rows:
                        cur.execute("""
                            INSERT INTO order_items (
                                id, order_no, item_name, category, service_name, qty, pcs, unit_price, total_price, remarks, color
                            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                            ON DUPLICATE KEY UPDATE
                                order_no=VALUES(order_no), item_name=VALUES(item_name), category=VALUES(category),
                                service_name=VALUES(service_name), qty=VALUES(qty), pcs=VALUES(pcs),
                                unit_price=VALUES(unit_price), total_price=VALUES(total_price),
                                remarks=VALUES(remarks), color=VALUES(color);
                        """, (
                            r['id'], r['order_no'], r['item_name'], r['category'], r['service_name'],
                            r['qty'], r['pcs'], r['unit_price'], r['total_price'], r['remarks'], r['color']
                        ))
                    stats["order_items"] = len(oi_rows)

                    # Record metadata log in remote MySQL
                    cur.execute("""
                        CREATE TABLE IF NOT EXISTS qdc_backup_logs (
                            id INT AUTO_INCREMENT PRIMARY KEY,
                            backup_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                            orders_count INT,
                            customers_count INT,
                            duration_seconds REAL,
                            status VARCHAR(50),
                            details TEXT
                        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
                    """)
                    duration = round(time.time() - start_time, 2)
                    cur.execute("""
                        INSERT INTO qdc_backup_logs (orders_count, customers_count, duration_seconds, status, details)
                        VALUES (%s, %s, %s, %s, %s);
                    """, (stats["orders"], stats["customers"], duration, "SUCCESS", json.dumps(stats)))

                    mysql_conn.commit()

                elapsed = round(time.time() - start_time, 2)
                msg = f"Backup completed in {elapsed}s. Synced {stats['orders']} orders, {stats['customers']} customers, {stats['order_items']} items."
                logger.info(msg)
                self._record_backup_result(True, msg)
                return {"success": True, "message": msg, "stats": stats, "duration": elapsed}

            finally:
                mysql_conn.close()
                sqlite_conn.close()

        except Exception as e:
            logger.error(f"Backup operation failed: {e}")
            msg = f"Backup failed: {str(e)}"
            self._record_backup_result(False, msg)
            return {"success": False, "error": str(e)}
        finally:
            self._is_running_backup = False

    def _ensure_mysql_schema(self, cursor):
        """Creates the mirror schema in MySQL if tables do not exist."""
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS services (
                id VARCHAR(50) PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                code VARCHAR(20) NOT NULL UNIQUE,
                multiplier DOUBLE NOT NULL DEFAULT 1.0,
                description TEXT,
                color VARCHAR(50) DEFAULT 'emerald'
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS garments (
                id VARCHAR(50) PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                category VARCHAR(50) NOT NULL,
                base_price DOUBLE NOT NULL,
                icon VARCHAR(50) NOT NULL,
                pcs_per_unit INT DEFAULT 1
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS customers (
                id VARCHAR(50) PRIMARY KEY,
                membership_id VARCHAR(50) UNIQUE,
                name VARCHAR(150) NOT NULL,
                mobile VARCHAR(50) NOT NULL,
                email VARCHAR(150),
                address TEXT,
                preferences TEXT,
                rating INT DEFAULT 5,
                credit_rating VARCHAR(10) DEFAULT 'A+',
                last_visit VARCHAR(50),
                customer_since VARCHAR(50),
                notes TEXT,
                amount_due DOUBLE DEFAULT 0,
                total_spent DOUBLE DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_cust_mobile (mobile),
                INDEX idx_cust_name (name)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS orders (
                order_no VARCHAR(50) PRIMARY KEY,
                customer_id VARCHAR(50) NOT NULL,
                customer_name VARCHAR(150) NOT NULL,
                phone VARCHAR(50) NOT NULL,
                order_date VARCHAR(50) NOT NULL,
                due_date VARCHAR(50) NOT NULL,
                total_pcs INT NOT NULL DEFAULT 1,
                under_process INT NOT NULL DEFAULT 0,
                delivered INT NOT NULL DEFAULT 0,
                ready INT NOT NULL DEFAULT 0,
                amount DOUBLE NOT NULL DEFAULT 0,
                gross_amount DOUBLE NOT NULL DEFAULT 0,
                discount DOUBLE NOT NULL DEFAULT 0,
                advance_paid DOUBLE NOT NULL DEFAULT 0,
                balance DOUBLE NOT NULL DEFAULT 0,
                status VARCHAR(50) NOT NULL,
                payment_status VARCHAR(50) NOT NULL,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_ord_cust (customer_id),
                INDEX idx_ord_status (status)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS order_items (
                id INT PRIMARY KEY,
                order_no VARCHAR(50) NOT NULL,
                item_name VARCHAR(150) NOT NULL,
                category VARCHAR(50),
                service_name VARCHAR(50) NOT NULL,
                qty INT NOT NULL DEFAULT 1,
                pcs INT NOT NULL DEFAULT 1,
                unit_price DOUBLE NOT NULL,
                total_price DOUBLE NOT NULL,
                remarks TEXT,
                color VARCHAR(50),
                INDEX idx_oi_ord (order_no)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        """)

    def _record_backup_result(self, success: bool, message: str):
        now_str = datetime.now().strftime("%Y-%m-%d %I:%M:%S %p")
        self.settings["last_backup_time"] = now_str
        self.settings["last_backup_status"] = "success" if success else "error"
        self.settings["last_backup_message"] = message
        try:
            with open(SETTINGS_FILE, "w", encoding="utf-8") as f:
                json.dump(self.settings, f, indent=2)
        except Exception as e:
            logger.error(f"Error persisting backup log: {e}")

    # ─────────────────────────────────────────────────────────────────────────────
    # Background Periodic Scheduler
    # ─────────────────────────────────────────────────────────────────────────────
    def start_scheduler(self):
        self.stop_scheduler()
        if not self.settings.get("enabled", False):
            logger.info("Automatic online backup is currently disabled.")
            return

        self._stop_event.clear()
        self._scheduler_thread = threading.Thread(target=self._scheduler_worker, daemon=True)
        self._scheduler_thread.start()
        logger.info(f"Background online backup scheduler started (every {self.settings.get('interval_hours', 6)} hours).")

    def stop_scheduler(self):
        if self._scheduler_thread and self._scheduler_thread.is_alive():
            self._stop_event.set()
            self._scheduler_thread = None

    def _scheduler_worker(self):
        while not self._stop_event.is_set():
            # Check interval
            interval_hours = float(self.settings.get("interval_hours", 6))
            interval_seconds = max(60, int(interval_hours * 3600))

            # Sleep in short increments to allow graceful shutdown
            for _ in range(interval_seconds // 5):
                if self._stop_event.is_set():
                    return
                time.sleep(5)

            # Check if enabled
            if self.settings.get("enabled") and not self._is_running_backup:
                logger.info("Triggering scheduled automatic database backup...")
                self.run_backup()
