<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="Quick Dry Cleaning - an offline-first desktop point-of-sale and store management application for dry-cleaning and laundry businesses.">
  <title>Quick Dry Cleaning | Project Documentation</title>
  <style>
    :root { color-scheme: light; --ink:#172033; --muted:#586579; --brand:#087f68; --line:#dce5e8; --surface:#f4f8f7; }
    * { box-sizing: border-box; }
    body { margin:0; background:#f7faf9; color:var(--ink); font:16px/1.65 system-ui,-apple-system,"Segoe UI",sans-serif; }
    main { max-width:960px; margin:40px auto; padding:0 22px 56px; }
    header { padding:38px; border-radius:18px; color:white; background:linear-gradient(135deg,#075e54,#0b9b78); }
    header h1 { margin:0 0 8px; font-size:clamp(2rem,5vw,3rem); line-height:1.1; }
    header p { margin:0; color:#e0fff5; }
    section { margin-top:28px; padding:26px; background:white; border:1px solid var(--line); border-radius:14px; }
    h2 { margin:0 0 12px; font-size:1.35rem; }
    h3 { margin:20px 0 8px; font-size:1.05rem; }
    p { margin:8px 0 14px; }
    ul,ol { padding-left:24px; }
    li { margin:5px 0; }
    code,pre { font-family:ui-monospace,SFMono-Regular,Consolas,monospace; }
    code { padding:2px 6px; border-radius:5px; background:var(--surface); }
    pre { overflow-x:auto; padding:16px; border-radius:10px; background:#14221f; color:#e7fff5; }
    a { color:var(--brand); }
    .muted { color:var(--muted); }
    .pill { display:inline-block; margin:6px 6px 0 0; padding:4px 10px; border-radius:99px; background:#e8f5f1; color:#08634f; font-size:.85rem; }
    footer { margin-top:28px; text-align:center; color:var(--muted); font-size:.9rem; }
  </style>
</head>
<body>
<main>
  <header>
    <h1>Quick Dry Cleaning</h1>
    <p>Desktop point-of-sale and store management for dry-cleaning and laundry operations.</p>
    <span class="pill">Offline-first</span><span class="pill">Python</span><span class="pill">SQLite</span><span class="pill">HTML · CSS · JavaScript</span>
  </header>

  <section id="overview">
    <h2>Project Overview</h2>
    <p>Quick Dry Cleaning (QDC) is a desktop store terminal designed to help a dry-cleaning business manage customer records, garment bookings, orders, workshop processing, payments, receipts and operational reports from one interface.</p>
    <p>The application uses a browser-based user interface, a Python bridge for desktop functionality, and an SQLite database for local data storage. The repository includes dedicated UI, API, database, service and data directories.</p>
  </section>

  <section id="features">
    <h2>Features</h2>
    <ul>
      <li><strong>Dashboard:</strong> Store overview and operational counters, including pending pickups and ready orders.</li>
      <li><strong>Customer management:</strong> Search and maintain customer profiles, contact details, preferences and account information.</li>
      <li><strong>Order booking / POS:</strong> Create cleaning orders, add garment line items, select services and record payments.</li>
      <li><strong>Order tracking:</strong> Track order progress, ready items, delivery and outstanding balances.</li>
      <li><strong>Workshop management:</strong> Manage workshop processing and challan-related workflows.</li>
      <li><strong>Accounts and reports:</strong> Access account views and exportable operational reports.</li>
      <li><strong>Receipts and printing:</strong> Generate receipts and send jobs to a thermal receipt printer.</li>
      <li><strong>Store setup and support:</strong> Dedicated settings and help/support sections.</li>
      <li><strong>Local database:</strong> SQLite-backed records for customers, orders, garments, services and workshops.</li>
    </ul>
  </section>

  <section id="technology">
    <h2>Technology Stack</h2>
    <ul>
      <li><strong>Frontend:</strong> HTML5, CSS3 and JavaScript ES modules.</li>
      <li><strong>Desktop integration:</strong> Python desktop bridge exposed to the UI through <code>pywebview</code>.</li>
      <li><strong>Backend:</strong> Python.</li>
      <li><strong>Database:</strong> SQLite.</li>
      <li><strong>Printing:</strong> Python print service for thermal receipt output.</li>
    </ul>
    <p class="muted">The exact supported operating systems, dependency versions and packaging process should be confirmed from the project's runtime and deployment configuration.</p>
  </section>

  <section id="structure">
    <h2>Project Structure</h2>
    <pre><code>Quick-Dry-Cleaning/
├── api/
│   └── bridge.py              # Python-to-UI API methods
├── assets/                    # Shared project assets
├── data/
│   ├── backup_settings.json   # Backup configuration
│   ├── receipts/              # Receipt output
│   └── reports/               # Report output
├── database/
│   ├── db.py                  # Database access
│   ├── schema.sql             # SQLite schema
│   ├── service.py             # Database operations
│   └── repositories/          # Data repositories
├── services/
│   ├── backup_service.py
│   ├── print_service.py
│   ├── report_export_service.py
│   └── whatsapp_service.py
└── ui/
    ├── index.html             # UI entry page
    ├── css/                   # Application and print styles
    └── js/
        ├── app.js             # Application bootstrap and navigation
        ├── store.js           # Shared UI state
        └── components/        # UI modules and views</code></pre>
  </section>

  <section id="setup">
    <h2>Getting Started</h2>
    <p>This repository is structured as a desktop application rather than a standalone static website. Open <code>ui/index.html</code> to inspect the frontend, but full functionality requires the Python desktop runtime and its bridge to be running.</p>
    <ol>
      <li>Clone or download this repository.</li>
      <li>Use a supported Python environment with the project's required packages installed.</li>
      <li>Configure the local SQLite database and any required store settings.</li>
      <li>Launch the application using the project's desktop entry point.</li>
    </ol>
    <pre><code>git clone https://github.com/AbdulSamiwork/Quick-Dry-Cleaning.git
cd Quick-Dry-Cleaning</code></pre>
    <p class="muted">A definitive install command and launch command are not listed here because a dependency manifest and desktop entry-point script were not present in the inspected repository root.</p>
  </section>

  <section id="data">
    <h2>Data and Privacy</h2>
    <p>The project contains a local SQLite database and operational data folders. Treat files in <code>data/</code> as potentially sensitive business information. Before publishing or sharing the repository, review database files, logs, receipts, customer details, backups and desktop session data. Keep production customer information and credentials out of public commits.</p>
  </section>

  <section id="contributing">
    <h2>Development Notes</h2>
    <ul>
      <li>Keep UI components in <code>ui/js/components/</code> and shared styles in <code>ui/css/</code>.</li>
      <li>Keep database schema changes in <code>database/schema.sql</code> and maintain corresponding database operations.</li>
      <li>Keep desktop integration methods in the API bridge and business-specific integrations in <code>services/</code>.</li>
      <li>Test booking, payment, pickup, printing and backup workflows before releasing changes.</li>
    </ul>
  </section>

  <section id="license">
    <h2>License</h2>
    <p>No license file was identified in the repository root at the time this documentation was written. All rights remain with the respective copyright holder unless a license is added.</p>
  </section>

  <footer>
    <p>Quick Dry Cleaning · Project documentation</p>
    <p><a href="https://github.com/AbdulSamiwork/Quick-Dry-Cleaning">View repository on GitHub</a></p>
  </footer>
</main>
</body>
</html>
