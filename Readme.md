# Quick Dry Cleaning

Desktop point-of-sale and store management for dry-cleaning and laundry operations.

![Offline-first](https://img.shields.io/badge/Offline--first-Yes-087f68)
![Python](https://img.shields.io/badge/Python-Backend-3776AB)
![SQLite](https://img.shields.io/badge/Database-SQLite-003B57)
![UI](https://img.shields.io/badge/UI-HTML%20%7C%20CSS%20%7C%20JavaScript-E34F26)

## Project Overview

Quick Dry Cleaning (QDC) is a desktop store terminal designed to help dry-cleaning businesses manage customer records, garment bookings, orders, workshop processing, payments, receipts, and operational reports from one interface.

The application uses a browser-based user interface, a Python bridge for desktop functionality, and an SQLite database for local data storage. The repository includes dedicated UI, API, database, service, and data directories.

## Features

- **Dashboard:** Store overview and operational counters, including pending pickups and ready orders.
- **Customer management:** Search and maintain customer profiles, contact details, preferences, and account information.
- **Order booking / POS:** Create cleaning orders, add garment line items, select services, and record payments.
- **Order tracking:** Track order progress, ready items, delivery, and outstanding balances.
- **Workshop management:** Manage workshop processing and challan-related workflows.
- **Accounts and reports:** Access account views and exportable operational reports.
- **Receipts and printing:** Generate receipts and send jobs to a thermal receipt printer.
- **Store setup and support:** Dedicated settings and help/support sections.
- **Local database:** SQLite-backed records for customers, orders, garments, services, and workshops.

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | HTML5, CSS3, JavaScript ES modules |
| Desktop integration | Python desktop bridge through `pywebview` |
| Backend | Python |
| Database | SQLite |
| Printing | Python print service for thermal receipt output |

> **Note:** Confirm supported operating systems, dependency versions, and packaging details from the project's runtime and deployment configuration.

## Project Structure

```text
Quick-Dry-Cleaning/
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
        └── components/        # UI modules and views
```

## Getting Started

This repository is structured as a desktop application rather than a standalone static website. Open `ui/index.html` to inspect the frontend, but full functionality requires the Python desktop runtime and its bridge to be running.

1. Clone or download this repository.
2. Set up a supported Python environment and install the project's required packages.
3. Configure the local SQLite database and any required store settings.
4. Launch the application using the project's desktop entry point.

```bash
git clone https://github.com/AbdulSamiwork/Quick-Dry-Cleaning.git
cd Quick-Dry-Cleaning
```

> A definitive install and launch command is not included because a dependency manifest and desktop entry-point script were not present in the inspected repository root.

## Data and Privacy

The project contains a local SQLite database and operational data folders. Treat files in `data/` as potentially sensitive business information.

Before publishing or sharing the repository, review database files, logs, receipts, customer details, backups, and desktop session data. Keep production customer information and credentials out of public commits.

## Development Notes

- Keep UI components in `ui/js/components/` and shared styles in `ui/css/`.
- Keep database schema changes in `database/schema.sql` and maintain corresponding database operations.
- Keep desktop integration methods in the API bridge and business-specific integrations in `services/`.
- Test booking, payment, pickup, printing, and backup workflows before releasing changes.

## License

No license file was identified in the repository root at the time this documentation was written. All rights remain with the respective copyright holder unless a license is added.

---

**Quick Dry Cleaning · Project documentation**

[View repository on GitHub](https://github.com/AbdulSamiwork/Quick-Dry-Cleaning)
