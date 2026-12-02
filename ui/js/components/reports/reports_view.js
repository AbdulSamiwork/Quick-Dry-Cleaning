/**
 * QDC Desktop App - Reports & Audits View Component
 * Supports two report tabs:
 *   1. Orders Report (In-Process & filterable orders with Pcs, Gross, Discount, Advance, Balance totals)
 *   2. Sales & Delivery Report (Sales/Delivered breakdown with Gross, Discount, Net, Paid, Balance totals)
 * Both tabs support native PDF Print (via reportlab) and real Excel (.xlsx) Export (via openpyxl).
 */

import { store } from '../../store.js';
import { renderOrderStatusBadge } from '../common/StatusBadge.js';
import { showAlertDialog } from '../common/DialogModal.js';
import { openCustomer360ById } from '../common/customer_nav.js';

export async function renderReportsView(container) {
  container.innerHTML = `
    <style>
      .rep-root {
        padding: 1rem 1.25rem;
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        height: calc(100vh - 60px);
        box-sizing: border-box;
        overflow: hidden;
      }
      .rep-header-card {
        background: white;
        border: 1px solid var(--slate-200);
        border-radius: 0.625rem;
        padding: 0.75rem 1rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.75rem;
        box-shadow: var(--shadow-sm);
        flex-shrink: 0;
      }
      .rep-tab-group {
        display: inline-flex;
        background: var(--slate-100);
        padding: 0.25rem;
        border-radius: 0.5rem;
        gap: 0.25rem;
      }
      .rep-tab-btn {
        padding: 0.4rem 0.9rem;
        border-radius: 0.375rem;
        border: none;
        font-size: 0.75rem;
        font-weight: 800;
        cursor: pointer;
        background: transparent;
        color: var(--slate-600);
        transition: all 0.15s ease;
      }
      .rep-tab-btn.active {
        background: var(--primary-600);
        color: white;
        box-shadow: var(--shadow-sm);
      }
      .rep-filter-bar {
        background: white;
        border: 1px solid var(--slate-200);
        border-radius: 0.625rem;
        padding: 0.55rem 0.75rem;
        display: flex;
        flex-wrap: wrap;
        gap: 0.45rem;
        align-items: center;
        box-shadow: var(--shadow-sm);
        flex-shrink: 0;
      }
      .rep-filter-item {
        flex: 1 1 140px;
        min-width: 130px;
      }
      .rep-filter-date {
        display: flex;
        align-items: center;
        gap: 0.3rem;
        flex: 0 1 auto;
      }
      .rep-input, .rep-select {
        height: 32px;
        width: 100%;
        box-sizing: border-box;
        padding: 0 0.55rem;
        border-radius: 0.375rem;
        border: 1.5px solid var(--slate-300);
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--slate-800);
        background: #ffffff;
        outline: none;
        direction: ltr !important;
        text-align: left !important;
      }
      .rep-input:focus, .rep-select:focus {
        border-color: var(--primary-500);
        box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.15);
      }
      .rep-table-card {
        background: white;
        border: 1px solid var(--slate-200);
        border-radius: 0.625rem;
        box-shadow: var(--shadow-sm);
        display: flex;
        flex-direction: column;
        flex: 1 1 0px;
        min-height: 0;
        overflow: hidden;
      }
      .rep-table-scroll {
        flex: 1 1 0px;
        width: 100%;
        min-height: 0;
        overflow: auto;
      }
      .rep-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.72rem;
        text-align: left;
      }
      .rep-table thead th {
        position: sticky;
        top: 0;
        z-index: 2;
        background: var(--slate-50);
        border-bottom: 1.5px solid var(--slate-200);
        padding: 0.5rem 0.45rem;
        font-size: 0.65rem;
        font-weight: 800;
        line-height: 1.25;
        color: var(--slate-600);
        text-transform: uppercase;
        white-space: normal;
        vertical-align: middle;
      }
      .rep-table tbody td {
        padding: 0.45rem 0.45rem;
        border-bottom: 1px solid var(--slate-100);
        color: var(--slate-700);
        vertical-align: middle;
      }
      .rep-table tbody tr:hover {
        background: #f8fafc;
      }
      .rep-table tfoot td {
        position: sticky;
        bottom: 0;
        z-index: 2;
        background: #ecfdf5;
        border-top: 2px solid var(--primary-300);
        padding: 0.55rem 0.45rem;
        font-size: 0.75rem;
        font-weight: 900;
        color: var(--slate-900);
        white-space: nowrap;
      }
      .rep-footer-actions {
        background: var(--slate-50);
        border-top: 1px solid var(--slate-200);
        padding: 0.6rem 0.9rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.5rem;
        flex-shrink: 0;
      }
      @media (max-width: 750px) {
        .rep-root {
          height: auto;
          overflow-y: auto;
        }
      }
    </style>

    <div class="rep-root">
      <!-- Header & Sub-Tabs -->
      <div class="rep-header-card">
        <div style="display: flex; align-items: center; gap: 0.75rem;">
          <div style="width: 2.25rem; height: 2.25rem; border-radius: 0.5rem; background: var(--primary-50); border: 1px solid var(--primary-200); display: flex; align-items: center; justify-content: center; font-size: 1.125rem;">
            📊
          </div>
          <div>
            <h2 id="rep-title" style="font-size: 1rem; font-weight: 800; color: var(--slate-900); margin: 0;">Reports &amp; Audits — Orders Report</h2>
            <p id="rep-subtitle" style="font-size: 0.75rem; color: var(--slate-500); margin: 0.1rem 0 0 0;">Live breakdown of In-Process orders, garment pieces, gross totals, advance payments, and balance due</p>
          </div>
        </div>
        <div class="rep-tab-group">
          <button type="button" id="tab-rep-orders" class="rep-tab-btn active">📋 Orders</button>
          <button type="button" id="tab-rep-sales" class="rep-tab-btn">💰 Sales &amp; Delivery</button>
        </div>
      </div>

      <!-- Filter Bar -->
      <div class="rep-filter-bar">
        <div class="rep-filter-item" style="max-width: 165px;">
          <input type="text" id="rep-order-query" class="rep-input" dir="ltr" placeholder="Search Order #..." title="Filter by Order Number" />
        </div>
        <div class="rep-filter-item">
          <input type="text" id="rep-customer-query" class="rep-input" dir="ltr" placeholder="Filter by Customer / Phone..." title="Filter by Customer Name or Mobile" />
        </div>
        <div class="rep-filter-item">
          <select id="rep-primary-filter" class="rep-select" dir="ltr"></select>
        </div>
        <div class="rep-filter-item" id="rep-discount-wrap" style="max-width: 165px;">
          <select id="rep-discount-filter" class="rep-select" dir="ltr" title="Filter by Discount">
            <option value="all">Discount: All</option>
            <option value="with_discount">With Discount</option>
            <option value="no_discount">No Discount</option>
          </select>
        </div>
        <div class="rep-filter-item" style="max-width: 155px;">
          <select id="rep-date-preset" class="rep-select" dir="ltr" title="Quick Date Range">
            <option value="all" selected>Date: All</option>
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="this_week">This Week (7 Days)</option>
            <option value="last_30">Last 30 Days</option>
            <option value="this_month">This Month</option>
            <option value="last_month">Last Month</option>
            <option value="custom">Custom Range</option>
          </select>
        </div>
        <div class="rep-filter-date">
          <span style="font-size: 0.6875rem; font-weight: 700; color: var(--slate-500);">From:</span>
          <input type="date" id="rep-date-from" class="rep-input" dir="ltr" style="width: 124px;" />
        </div>
        <div class="rep-filter-date">
          <span style="font-size: 0.6875rem; font-weight: 700; color: var(--slate-500);">To:</span>
          <input type="date" id="rep-date-to" class="rep-input" dir="ltr" style="width: 124px;" />
        </div>
        <button type="button" id="rep-reset-btn" class="btn-secondary" style="height: 32px; padding: 0 0.75rem; font-size: 0.75rem; font-weight: 700; white-space: nowrap; cursor: pointer;">
          🔄 Reset
        </button>
      </div>

      <!-- Report Table Card -->
      <div class="rep-table-card">
        <div class="rep-table-scroll">
          <table class="rep-table">
            <thead id="rep-orders-thead"></thead>
            <tbody id="rep-orders-tbody">
              <tr>
                <td colspan="12" style="padding: 2.5rem; text-align: center; color: var(--slate-400);">Loading report...</td>
              </tr>
            </tbody>
            <tfoot id="rep-orders-tfoot"></tfoot>
          </table>
        </div>

        <div class="rep-footer-actions">
          <div id="rep-summary-pill" style="font-size: 0.75rem; font-weight: 700; color: var(--slate-600);">
            Showing 0 orders
          </div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <button type="button" id="rep-print-btn" class="btn-secondary" style="padding: 0.45rem 0.9rem; font-size: 0.75rem; font-weight: 700; cursor: pointer;">
              🖨️ Print Report
            </button>
            <button type="button" id="rep-export-excel-btn" class="btn-primary" style="padding: 0.45rem 0.9rem; font-size: 0.75rem; font-weight: 800; cursor: pointer;">
              📊 Export to Excel (.xlsx)
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  const titleEl = container.querySelector('#rep-title');
  const subtitleEl = container.querySelector('#rep-subtitle');
  const tabOrdersBtn = container.querySelector('#tab-rep-orders');
  const tabSalesBtn = container.querySelector('#tab-rep-sales');

  const orderInput = container.querySelector('#rep-order-query');
  const customerInput = container.querySelector('#rep-customer-query');
  const primarySelect = container.querySelector('#rep-primary-filter');
  const discountWrap = container.querySelector('#rep-discount-wrap');
  const discountSelect = container.querySelector('#rep-discount-filter');
  const datePresetSelect = container.querySelector('#rep-date-preset');
  const dateFromInput = container.querySelector('#rep-date-from');
  const dateToInput = container.querySelector('#rep-date-to');
  const resetBtn = container.querySelector('#rep-reset-btn');
  const thead = container.querySelector('#rep-orders-thead');
  const tbody = container.querySelector('#rep-orders-tbody');
  const tfoot = container.querySelector('#rep-orders-tfoot');
  const summaryPill = container.querySelector('#rep-summary-pill');
  const printBtn = container.querySelector('#rep-print-btn');
  const excelBtn = container.querySelector('#rep-export-excel-btn');

  let activeTab = 'orders'; // 'orders' | 'sales'
  let currentOrders = [];
  let currentTotals = {};
  let debounceTimer = null;

  const fmtMoney = (val) => `Rs. ${Math.round(Number(val) || 0).toLocaleString()}`;
  const fmtNum = (val) => Math.round(Number(val) || 0);

  const syncTabChrome = () => {
    tabOrdersBtn.classList.toggle('active', activeTab === 'orders');
    tabSalesBtn.classList.toggle('active', activeTab === 'sales');

    if (activeTab === 'orders') {
      titleEl.textContent = 'Reports & Audits — Orders Report';
      subtitleEl.textContent = 'Live breakdown of In-Process orders, garment pieces, gross totals, advance payments, and balance due';
      if (discountWrap) discountWrap.style.display = 'block';
      primarySelect.innerHTML = `
        <option value="in_process" selected>All Active (Shop, Process &amp; Ready)</option>
        <option value="in_shop">In Shop (Pending Workshop)</option>
        <option value="only_process">In Process / In Wash Only</option>
        <option value="ready">Ready for Pickup</option>
        <option value="delivered">Delivered</option>
        <option value="all">All Orders (Excl. Cancelled)</option>
      `;
    } else {
      titleEl.textContent = 'Reports & Audits — Delivery & Sales Report';
      subtitleEl.textContent = 'Sales, collections, discounts, net amounts, paid amounts, and remaining balances across orders';
      if (discountWrap) discountWrap.style.display = 'none';
      primarySelect.innerHTML = `
        <option value="sales" selected>Sales (Paid / Delivered)</option>
        <option value="delivered">Delivered Orders Only</option>
        <option value="all">Delivery &amp; Sales (All)</option>
      `;
    }
  };

  const attachOrderRowLinks = () => {
    tbody.querySelectorAll('.rep-order-link').forEach(link => {
      link.addEventListener('click', async (e) => {
        e.preventDefault();
        const custId = link.getAttribute('data-customer-id');
        if (!custId) return;
        await openCustomer360ById(custId, {
          id: custId,
          name: link.getAttribute('data-name') || 'Customer',
          mobile: link.getAttribute('data-phone') || '',
        });
      });
    });
  };

  const renderTable = () => {
    if (activeTab === 'orders') {
      thead.innerHTML = `
        <tr>
          <th>Order<br>Date</th>
          <th>Order<br>No.</th>
          <th>Customer<br>Details</th>
          <th>Due<br>Date</th>
          <th style="text-align: center;">Status</th>
          <th style="text-align: center;">Pcs.</th>
          <th style="text-align: right;">Gross<br>Amount</th>
          <th style="text-align: right;">Bill<br>Discount</th>
          <th style="text-align: right;">Advance<br>Paid</th>
          <th style="text-align: right;">Balance<br>Due</th>
        </tr>
      `;

      if (!currentOrders.length) {
        tbody.innerHTML = `<tr><td colspan="10" style="padding: 3rem; text-align: center; color: var(--slate-400);">No orders match the selected filters.</td></tr>`;
        tfoot.innerHTML = `
          <tr>
            <td>Total Order</td><td>0</td><td colspan="3"></td>
            <td style="text-align: center;">0</td><td style="text-align: right;">Rs. 0</td>
            <td style="text-align: right;">Rs. 0</td><td style="text-align: right;">Rs. 0</td><td style="text-align: right;">Rs. 0</td>
          </tr>`;
        summaryPill.textContent = 'Showing 0 orders';
        return;
      }

      tbody.innerHTML = currentOrders.map(o => `
        <tr>
          <td style="white-space: nowrap; color: var(--slate-500);">${o.order_date || '-'}</td>
          <td style="font-weight: 800; white-space: nowrap;"><a href="#" class="rep-order-link" data-customer-id="${o.customer_id || ''}" style="color: var(--primary-700); text-decoration: none;">#${o.order_no}</a></td>
          <td style="max-width: 220px;">
            <a href="#" class="rep-order-link" data-customer-id="${o.customer_id || ''}" data-name="${(o.customer_name || 'Customer').replace(/"/g, '&quot;')}" data-phone="${o.phone || ''}" style="font-weight: 700; color: var(--slate-900); text-decoration: none;" title="Open Customer 360">${o.customer_name || 'Customer'}</a>
            <div style="font-size: 0.65rem; color: var(--slate-500); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${(o.address || '').replace(/"/g, '&quot;')}">${o.phone || '-'}${o.address ? ` • ${o.address}` : ''}</div>
          </td>
          <td style="white-space: nowrap; color: var(--slate-600);">${o.due_date || '-'}</td>
          <td style="text-align: center; white-space: nowrap;">${renderOrderStatusBadge(o.status)}</td>
          <td style="text-align: center; font-weight: 800;">${o.total_pcs || 0}</td>
          <td style="text-align: right; font-weight: 700; white-space: nowrap;">${fmtMoney(o.gross_amount)}</td>
          <td style="text-align: right; color: var(--slate-500); white-space: nowrap;">${fmtMoney(o.discount)}</td>
          <td style="text-align: right; font-weight: 700; color: var(--primary-700); white-space: nowrap;">${fmtMoney(o.advance_paid)}</td>
          <td style="text-align: right; font-weight: 800; white-space: nowrap; color: ${Number(o.balance) > 0 ? 'var(--rose-600)' : 'var(--primary-700)'};">${fmtMoney(o.balance)}</td>
        </tr>
      `).join('');

      tfoot.innerHTML = `
        <tr>
          <td>Total Order</td>
          <td>${currentTotals.total_orders || 0}</td>
          <td colspan="3" style="color: var(--slate-500); font-size: 0.7rem; font-weight: 700;">Aggregate Summary</td>
          <td style="text-align: center;">${(currentTotals.total_pcs || 0).toLocaleString()}</td>
          <td style="text-align: right;">${fmtMoney(currentTotals.total_gross)}</td>
          <td style="text-align: right;">${fmtMoney(currentTotals.total_discount)}</td>
          <td style="text-align: right; color: var(--primary-700);">${fmtMoney(currentTotals.total_advance)}</td>
          <td style="text-align: right; color: ${Number(currentTotals.total_balance) > 0 ? 'var(--rose-600)' : 'var(--primary-700)'};">${fmtMoney(currentTotals.total_balance)}</td>
        </tr>
      `;
      summaryPill.textContent = `Showing ${currentOrders.length} order(s) • ${currentTotals.total_pcs || 0} pcs • Balance Due: ${fmtMoney(currentTotals.total_balance)}`;
    } else {
      thead.innerHTML = `
        <tr>
          <th>Order<br>Date</th>
          <th>Due /<br>Pay Date</th>
          <th>Order<br>No.</th>
          <th>Customer<br>Details</th>
          <th style="text-align: right;">Gross<br>Amount</th>
          <th style="text-align: right;">Bill<br>Discount</th>
          <th style="text-align: right;">Net<br>Amount</th>
          <th style="text-align: right;">Paid<br>Amount</th>
          <th style="text-align: right;">Balance<br>Amount</th>
          <th style="text-align: center;">Status</th>
          <th>Time<br>Stamp</th>
        </tr>
      `;

      if (!currentOrders.length) {
        tbody.innerHTML = `<tr><td colspan="11" style="padding: 3rem; text-align: center; color: var(--slate-400);">No sales records match the selected filters.</td></tr>`;
        tfoot.innerHTML = `
          <tr>
            <td>Total Order</td><td>0</td><td></td><td style="color: var(--slate-500);">Total</td>
            <td style="text-align: right;">Rs. 0</td><td style="text-align: right;">Rs. 0</td>
            <td style="text-align: right;">Rs. 0</td><td style="text-align: right;">Rs. 0</td>
            <td style="text-align: right;">Rs. 0</td><td colspan="2"></td>
          </tr>`;
        summaryPill.textContent = 'Showing 0 sales orders';
        return;
      }

      tbody.innerHTML = currentOrders.map(o => {
        const tsParts = String(o.created_at || '-').split(' ');
        const tsHtml = tsParts.length >= 2
          ? `<div>${tsParts[0]}</div><div style="font-size:0.62rem;color:var(--slate-400);">${tsParts.slice(1).join(' ')}</div>`
          : (o.created_at || '-');
        return `
        <tr>
          <td style="white-space: nowrap; color: var(--slate-500);">${o.order_date || '-'}</td>
          <td style="white-space: nowrap; color: var(--slate-500);">${o.due_date || '-'}</td>
          <td style="font-weight: 800; white-space: nowrap;"><a href="#" class="rep-order-link" data-customer-id="${o.customer_id || ''}" style="color: var(--primary-700); text-decoration: none;">#${o.order_no}</a></td>
          <td style="max-width: 190px;">
            <a href="#" class="rep-order-link" data-customer-id="${o.customer_id || ''}" data-name="${(o.customer_name || 'Customer').replace(/"/g, '&quot;')}" data-phone="${o.phone || ''}" style="font-weight: 700; color: var(--slate-900); text-decoration: none;" title="Open Customer 360">${o.customer_name || 'Customer'}</a>
            <div style="font-size: 0.65rem; color: var(--slate-500); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${(o.address || '').replace(/"/g, '&quot;')}">${o.phone || '-'}${o.address ? ` • ${o.address}` : ''}</div>
          </td>
          <td style="text-align: right; font-weight: 700; white-space: nowrap;">${fmtMoney(o.gross_amount)}</td>
          <td style="text-align: right; color: var(--slate-500); white-space: nowrap;">${fmtMoney(o.discount)}</td>
          <td style="text-align: right; font-weight: 700; color: var(--slate-900); white-space: nowrap;">${fmtMoney(o.net_amount)}</td>
          <td style="text-align: right; font-weight: 800; color: var(--primary-700); white-space: nowrap;">${fmtMoney(o.advance_paid)}</td>
          <td style="text-align: right; font-weight: 800; white-space: nowrap; color: ${Number(o.balance) > 0 ? 'var(--rose-600)' : 'var(--primary-700)'};">${fmtMoney(o.balance)}</td>
          <td style="text-align: center; white-space: nowrap;">${renderOrderStatusBadge(o.status)}</td>
          <td style="font-size: 0.65rem; color: var(--slate-500); white-space: nowrap;">${tsHtml}</td>
        </tr>
      `;}).join('');

      tfoot.innerHTML = `
        <tr>
          <td>Total Order</td>
          <td>${currentTotals.total_orders || 0}</td>
          <td></td>
          <td style="color: var(--slate-500); font-size: 0.7rem; font-weight: 700;">Total</td>
          <td style="text-align: right;">${fmtMoney(currentTotals.total_gross)}</td>
          <td style="text-align: right;">${fmtMoney(currentTotals.total_discount)}</td>
          <td style="text-align: right;">${fmtMoney(currentTotals.total_net)}</td>
          <td style="text-align: right; color: var(--primary-700);">${fmtMoney(currentTotals.total_paid)}</td>
          <td style="text-align: right; color: ${Number(currentTotals.total_balance) > 0 ? 'var(--rose-600)' : 'var(--primary-700)'};">${fmtMoney(currentTotals.total_balance)}</td>
          <td colspan="2"></td>
        </tr>
      `;
      summaryPill.textContent = `Showing ${currentOrders.length} order(s) • Total Paid: ${fmtMoney(currentTotals.total_paid)} • Balance: ${fmtMoney(currentTotals.total_balance)}`;
    }

    attachOrderRowLinks();
  };

  const buildExportPayload = () => {
    if (activeTab === 'orders') {
      return {
        title: 'Orders Report',
        subtitle: `Filter: ${primarySelect.options[primarySelect.selectedIndex]?.text || ''}`,
        filename_prefix: 'QDC_Orders_Report',
        headers: ['Order Date', 'Order No', 'Customer Name', 'Address', 'Phone', 'Due Date', 'Status', 'Pcs', 'Gross Amount', 'Discount', 'Advance Paid', 'Balance'],
        rows: currentOrders.map(o => [
          o.order_date || '',
          `#${o.order_no || ''}`,
          o.customer_name || '',
          o.address || '',
          o.phone || '',
          o.due_date || '',
          o.status || '',
          o.total_pcs || 0,
          fmtNum(o.gross_amount),
          fmtNum(o.discount),
          fmtNum(o.advance_paid),
          fmtNum(o.balance),
        ]),
        totals_row: [
          'Total Order',
          currentTotals.total_orders || 0,
          '', '', '', '', '',
          currentTotals.total_pcs || 0,
          fmtNum(currentTotals.total_gross),
          fmtNum(currentTotals.total_discount),
          fmtNum(currentTotals.total_advance),
          fmtNum(currentTotals.total_balance),
        ],
      };
    }

    return {
      title: 'Sales & Delivery Report',
      subtitle: `Mode: ${primarySelect.options[primarySelect.selectedIndex]?.text || ''}`,
      filename_prefix: 'QDC_Sales_Report',
      headers: ['Order Date', 'Due Date', 'Order No', 'Customer', 'Phone', 'Gross Amt', 'Discount', 'Net Amt', 'Paid', 'Bal Amt', 'Status', 'Time Stamp'],
      rows: currentOrders.map(o => [
        o.order_date || '',
        o.due_date || '',
        `#${o.order_no || ''}`,
        o.customer_name || '',
        o.phone || '',
        fmtNum(o.gross_amount),
        fmtNum(o.discount),
        fmtNum(o.net_amount),
        fmtNum(o.advance_paid),
        fmtNum(o.balance),
        o.status || '',
        o.created_at || '',
      ]),
      totals_row: [
        'Total Order',
        currentTotals.total_orders || 0,
        '', 'Total', '',
        fmtNum(currentTotals.total_gross),
        fmtNum(currentTotals.total_discount),
        fmtNum(currentTotals.total_net),
        fmtNum(currentTotals.total_paid),
        fmtNum(currentTotals.total_balance),
        '', '',
      ],
    };
  };

  const loadReport = async () => {
    try {
      let res;
      if (activeTab === 'orders') {
        res = await window.pyApi.get_orders_report(JSON.stringify({
          order_query: orderInput.value.trim(),
          customer_query: customerInput.value.trim(),
          status: primarySelect.value,
          discount_filter: discountSelect.value,
          date_from: dateFromInput.value,
          date_to: dateToInput.value,
        }));
      } else {
        res = await window.pyApi.get_sales_report(JSON.stringify({
          order_query: orderInput.value.trim(),
          customer_query: customerInput.value.trim(),
          mode: primarySelect.value,
          date_from: dateFromInput.value,
          date_to: dateToInput.value,
        }));
      }
      const parsed = typeof res === 'string' ? JSON.parse(res) : res;
      if (parsed && parsed.success) {
        currentOrders = parsed.orders || [];
        currentTotals = parsed.totals || {};
        renderTable();
      } else {
        await showAlertDialog({
          title: 'Report Load Error',
          message: (parsed && parsed.error) || 'Could not load report data.',
          type: 'warning'
        });
      }
    } catch (err) {
      console.error('Report load error:', err);
    }
  };

  const scheduleLoad = () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(loadReport, 180);
  };

  tabOrdersBtn.addEventListener('click', () => {
    if (activeTab === 'orders') return;
    activeTab = 'orders';
    syncTabChrome();
    loadReport();
  });

  tabSalesBtn.addEventListener('click', () => {
    if (activeTab === 'sales') return;
    activeTab = 'sales';
    syncTabChrome();
    loadReport();
  });

  const fmtLocalIso = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const applyDatePreset = (preset) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let from = '';
    let to = '';

    if (preset === 'today') {
      from = to = fmtLocalIso(today);
    } else if (preset === 'yesterday') {
      const yest = new Date(today);
      yest.setDate(yest.getDate() - 1);
      from = to = fmtLocalIso(yest);
    } else if (preset === 'this_week') {
      const start = new Date(today);
      start.setDate(start.getDate() - 6);
      from = fmtLocalIso(start);
      to = fmtLocalIso(today);
    } else if (preset === 'last_30') {
      const start = new Date(today);
      start.setDate(start.getDate() - 29);
      from = fmtLocalIso(start);
      to = fmtLocalIso(today);
    } else if (preset === 'this_month') {
      from = fmtLocalIso(new Date(today.getFullYear(), today.getMonth(), 1));
      to = fmtLocalIso(today);
    } else if (preset === 'last_month') {
      const firstLast = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const lastLast = new Date(today.getFullYear(), today.getMonth(), 0);
      from = fmtLocalIso(firstLast);
      to = fmtLocalIso(lastLast);
    } else if (preset === 'all') {
      from = '';
      to = '';
    } else {
      return;
    }

    dateFromInput.value = from;
    dateToInput.value = to;
    loadReport();
  };

  orderInput.addEventListener('input', scheduleLoad);
  customerInput.addEventListener('input', scheduleLoad);
  primarySelect.addEventListener('change', loadReport);
  discountSelect.addEventListener('change', loadReport);
  if (datePresetSelect) {
    datePresetSelect.addEventListener('change', () => applyDatePreset(datePresetSelect.value));
  }
  dateFromInput.addEventListener('change', () => {
    if (datePresetSelect) datePresetSelect.value = 'custom';
    loadReport();
  });
  dateToInput.addEventListener('change', () => {
    if (datePresetSelect) datePresetSelect.value = 'custom';
    loadReport();
  });

  resetBtn.addEventListener('click', () => {
    orderInput.value = '';
    customerInput.value = '';
    primarySelect.value = activeTab === 'orders' ? 'in_process' : 'sales';
    discountSelect.value = 'all';
    if (datePresetSelect) datePresetSelect.value = 'all';
    dateFromInput.value = '';
    dateToInput.value = '';
    loadReport();
  });

  printBtn.addEventListener('click', async () => {
    if (!currentOrders.length) {
      if (window.showToast) window.showToast('No records to print.');
      return;
    }
    printBtn.disabled = true;
    try {
      const res = await window.pyApi.print_report_pdf(JSON.stringify(buildExportPayload()));
      const parsed = typeof res === 'string' ? JSON.parse(res) : res;
      if (parsed && parsed.success) {
        if (window.showToast) window.showToast(`🖨️ Report PDF opened: ${parsed.filename}`);
      } else {
        await showAlertDialog({
          title: 'Print Error',
          message: (parsed && parsed.error) || 'Could not generate printable PDF.',
          type: 'warning'
        });
      }
    } finally {
      printBtn.disabled = false;
    }
  });

  excelBtn.addEventListener('click', async () => {
    if (!currentOrders.length) {
      if (window.showToast) window.showToast('No records to export.');
      return;
    }
    excelBtn.disabled = true;
    try {
      const res = await window.pyApi.export_report_excel(JSON.stringify(buildExportPayload()));
      const parsed = typeof res === 'string' ? JSON.parse(res) : res;
      if (parsed && parsed.success) {
        if (window.showToast) window.showToast(`📊 Excel saved to Downloads: ${parsed.filename}`);
      } else {
        await showAlertDialog({
          title: 'Excel Export Error',
          message: (parsed && parsed.error) || 'Could not export Excel file.',
          type: 'warning'
        });
      }
    } finally {
      excelBtn.disabled = false;
    }
  });

  syncTabChrome();
  await loadReport();
}
