-- ============================================================================
-- QDC Store Terminal - SQLite Relational Database Schema
-- Master schema for offline-first Dry Cleaning & Laundry POS and Customer Hub
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. Services Master Table (Dry Clean, Wash & Iron, Steam Iron)
CREATE TABLE IF NOT EXISTS services (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    multiplier REAL NOT NULL DEFAULT 1.0,
    description TEXT,
    color TEXT DEFAULT 'emerald'
);

-- 2. Garments Catalog Master Table
CREATE TABLE IF NOT EXISTS garments (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,          -- 'Men', 'Women', 'Household', 'Special'
    base_price REAL NOT NULL,
    icon TEXT NOT NULL,              -- Unicode emoji / SVG token (👔, 👕, 👗)
    pcs_per_unit INTEGER DEFAULT 1   -- 2 for 2-Pc Suit, 3 for 3-Pc Suit, 1 for singles
);

-- 3. Customers Master Table
CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,             -- e.g. 'CUST-100'
    membership_id TEXT UNIQUE,       -- e.g. 'MEM-8800'
    name TEXT NOT NULL,
    mobile TEXT NOT NULL UNIQUE,     -- e.g. '0300-8800957'
    email TEXT,
    address TEXT,
    preferences TEXT,                -- JSON array or comma-separated string e.g. "Medium Starch, Hanger Pack"
    rating INTEGER DEFAULT 5,        -- 1-5 stars
    credit_rating TEXT DEFAULT 'A+', -- 'A+', 'A', 'B+'
    last_visit TEXT,                 -- e.g. '1 Days ago'
    customer_since TEXT,             -- ISO date string e.g. '2015-01-10'
    notes TEXT,
    amount_due REAL DEFAULT 0,
    total_spent REAL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_customers_mobile ON customers(mobile);
CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);
CREATE INDEX IF NOT EXISTS idx_customers_mem_id ON customers(membership_id);

-- 4. Orders Master Table
CREATE TABLE IF NOT EXISTS orders (
    order_no TEXT PRIMARY KEY,       -- e.g. '1001' or 'ORD-1001'
    customer_id TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    order_date TEXT NOT NULL,        -- 'YYYY-MM-DD'
    due_date TEXT NOT NULL,          -- 'YYYY-MM-DD'
    total_pcs INTEGER NOT NULL DEFAULT 1,
    under_process INTEGER NOT NULL DEFAULT 0,
    delivered INTEGER NOT NULL DEFAULT 0,
    ready INTEGER NOT NULL DEFAULT 0,
    amount REAL NOT NULL DEFAULT 0,
    gross_amount REAL DEFAULT 0,
    discount REAL DEFAULT 0,
    advance_paid REAL NOT NULL DEFAULT 0,
    balance REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL,            -- 'In Wash', 'Ready for Pickup', 'Delivered', 'Cancelled'
    payment_status TEXT NOT NULL,    -- 'paid', 'payment_due', 'partial'
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_due_date ON orders(due_date);

-- 5. Order Line Items Table
CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_no TEXT NOT NULL,
    item_name TEXT NOT NULL,
    category TEXT,
    service_name TEXT NOT NULL,      -- 'Dry Clean', 'Wash & Iron', 'Steam Iron'
    qty INTEGER NOT NULL DEFAULT 1,
    pcs INTEGER NOT NULL DEFAULT 1,  -- calculated pieces
    unit_price REAL NOT NULL,
    total_price REAL NOT NULL,
    remarks TEXT,                    -- e.g. 'Medium Starch', 'Stain on collar'
    color TEXT,                      -- e.g. 'White', 'Navy Blue'
    workshop_status TEXT DEFAULT 'pending', -- 'pending', 'sent', 'returned'
    workshop_name TEXT,
    workshop_sent_at TIMESTAMP,
    workshop_returned_at TIMESTAMP,
    workshop_challan_no TEXT,
    FOREIGN KEY (order_no) REFERENCES orders(order_no) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_no ON order_items(order_no);

-- 6. Workshop Challans Table
CREATE TABLE IF NOT EXISTS workshop_challans (
    challan_no TEXT PRIMARY KEY,
    workshop_name TEXT NOT NULL,
    total_items INTEGER NOT NULL DEFAULT 0,
    total_pcs INTEGER NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status TEXT DEFAULT 'Dispatched'
);

-- 7. Workshops Master Table (Processing Plants & Units)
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
