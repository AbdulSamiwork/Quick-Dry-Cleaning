/**
 * QDC Desktop App — Store Operations Dashboard View
 * Tailored for counter drop/pickup workflow (home pickup & home delivery omitted):
 *  - Top Essentials KPI Strip (Today's Intake, Collection, Ready at Counter, Receivables, Expenses)
 *  - Left Column:
 *      1) Urgent Orders Status (due_date within 0–1 day of order_date) + Excel export
 *      2) Due & Overdue Active Orders (Store Essentials) + Excel export
 *  - Right Column (with - [Date] + steppers):
 *      1) Ready and Order Status (Total, Workshop In, Ready, Delivered, Ready but Pending)
 *      2) Pending for Pressing / In-Process Due Breakdown (Over Due, Today's Due, Future Due)
 */

import { showAlertDialog } from '../common/DialogModal.js';
import { openCustomer360ById } from '../common/customer_nav.js';

export async function renderDashboardView(container) {
  const fmtLocalIso = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  const shiftIsoDate = (iso, deltaDays) => {
    const d = new Date(iso + 'T00:00:00');
    d.setDate(d.getDate() + deltaDays);
    return fmtLocalIso(d);
  };
  const todayIso = fmtLocalIso(new Date());

  let statusDate = todayIso;
  let dueDate = todayIso;
  let urgentScope = 'active';
  let lastData = null;

  container.innerHTML = `
    <style>
      .dash-root {
        padding: 1rem 1.25rem;
        display: flex;
        flex-direction: column;
        gap: 0.85rem;
        height: calc(100vh - 60px);
        box-sizing: border-box;
        overflow-y: auto;
      }
      .dash-kpi-strip {
        display: grid;
        grid-template-columns: repeat(5, minmax(155px, 1fr));
        gap: 0.75rem;
        flex-shrink: 0;
      }
      .dash-kpi {
        background: white;
        border: 1px solid var(--slate-200);
        border-radius: 0.625rem;
        padding: 0.7rem 0.9rem;
        box-shadow: var(--shadow-sm);
        border-left: 4px solid var(--primary-500);
      }
      .dash-kpi-label {
        font-size: 0.6875rem;
        font-weight: 800;
        color: var(--slate-500);
        text-transform: uppercase;
      }
      .dash-kpi-val {
        font-size: 1.2rem;
        font-weight: 900;
        color: var(--slate-900);
        margin: 0.18rem 0;
      }
      .dash-kpi-sub {
        font-size: 0.6875rem;
        color: var(--slate-500);
      }
      .dash-main-grid {
        display: grid;
        grid-template-columns: minmax(0, 1.85fr) minmax(290px, 0.9fr);
        gap: 0.85rem;
        align-items: start;
      }
      .dash-col {
        display: flex;
        flex-direction: column;
        gap: 0.85rem;
        min-width: 0;
      }
      .dash-card {
        background: white;
        border: 1px solid var(--slate-200);
        border-radius: 0.625rem;
        box-shadow: var(--shadow-sm);
        overflow: hidden;
      }
      .dash-card-head {
        padding: 0.65rem 0.9rem;
        border-bottom: 1px solid var(--slate-200);
        background: var(--slate-50);
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.5rem;
      }
      .dash-card-title {
        font-size: 0.85rem;
        font-weight: 800;
        color: var(--primary-700);
        margin: 0;
      }
      .dash-table-wrap {
        max-height: 270px;
        overflow: auto;
        width: 100%;
      }
      .dash-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.72rem;
        text-align: left;
      }
      .dash-table thead th {
        position: sticky;
        top: 0;
        z-index: 2;
        background: var(--slate-100);
        border-bottom: 1.5px solid var(--slate-200);
        padding: 0.45rem 0.6rem;
        font-size: 0.65rem;
        font-weight: 800;
        color: var(--slate-600);
        text-transform: uppercase;
        white-space: nowrap;
      }
      .dash-table tbody td {
        padding: 0.45rem 0.6rem;
        border-bottom: 1px solid var(--slate-100);
        color: var(--slate-700);
        vertical-align: middle;
      }
      .dash-table tbody tr:hover {
        background: #f8fafc;
      }
      .dash-stepper {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.4rem;
        padding: 0.6rem 0.75rem;
        border-bottom: 1px solid var(--slate-100);
        background: #ffffff;
      }
      .dash-step-btn {
        width: 28px;
        height: 28px;
        border-radius: 9999px;
        border: none;
        background: var(--primary-600);
        color: white;
        font-size: 1rem;
        font-weight: 900;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        line-height: 1;
      }
      .dash-step-btn:hover {
        background: var(--primary-700);
      }
      .dash-date-input {
        height: 29px;
        padding: 0 0.5rem;
        border: 1.5px solid var(--slate-300);
        border-radius: 0.375rem;
        font-size: 0.75rem;
        font-weight: 700;
        color: var(--slate-800);
        direction: ltr !important;
        text-align: left !important;
      }
      .dash-stat-list {
        display: flex;
        flex-direction: column;
      }
      .dash-stat-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0.55rem 0.9rem;
        border-bottom: 1px solid var(--slate-100);
        font-size: 0.78rem;
      }
      .dash-stat-row:last-child {
        border-bottom: none;
      }
      .dash-stat-label {
        font-weight: 700;
        color: var(--slate-700);
      }
      .dash-stat-val {
        font-weight: 900;
        font-size: 0.85rem;
        color: var(--slate-900);
        background: var(--slate-100);
        padding: 0.15rem 0.55rem;
        border-radius: 9999px;
      }
      @media (max-width: 1150px) {
        .dash-kpi-strip { grid-template-columns: repeat(3, 1fr); }
        .dash-main-grid { grid-template-columns: 1fr; }
      }
      @media (max-width: 650px) {
        .dash-kpi-strip { grid-template-columns: 1fr; }
      }
    </style>

    <div class="dash-root">
      <!-- Top Header -->
      <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem;">
        <div>
          <h2 style="font-size: 1.05rem; font-weight: 800; color: var(--slate-900); margin: 0;">📊 Store Operations Dashboard</h2>
          <p style="font-size: 0.72rem; color: var(--slate-500); margin: 0.1rem 0 0 0;">Urgent same/next-day orders, workshop readiness, due tracker &amp; daily store essentials</p>
        </div>
        <button type="button" id="dash-refresh-btn" class="btn-secondary" style="height: 32px; padding: 0 0.85rem; font-size: 0.75rem; font-weight: 800; cursor: pointer;">
          🔄 Refresh Live Data
        </button>
      </div>

      <!-- Essentials KPI Strip -->
      <div class="dash-kpi-strip" id="dash-kpi-strip"></div>

      <!-- Main 2-Column Layout -->
      <div class="dash-main-grid">
        <!-- Left Column -->
        <div class="dash-col">
          <!-- Urgent Orders Status -->
          <div class="dash-card">
            <div class="dash-card-head">
              <div>
                <h3 class="dash-card-title">🔥 Urgent Order Status</h3>
                <div style="font-size: 0.6875rem; color: var(--slate-500);">Orders due same day or 1 day after registration</div>
              </div>
              <div style="display: flex; align-items: center; gap: 0.45rem;">
                <select id="dash-urgent-scope" class="dash-date-input" dir="ltr" style="height: 30px; font-size: 0.72rem;">
                  <option value="active" selected>Active Urgent Only</option>
                  <option value="all">All Urgent Orders</option>
                </select>
                <button type="button" id="dash-urgent-excel-btn" class="btn-primary" style="height: 30px; padding: 0 0.75rem; font-size: 0.72rem; font-weight: 800; cursor: pointer;">
                  📊 Export to Excel
                </button>
              </div>
            </div>
            <div class="dash-table-wrap">
              <table class="dash-table">
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Customer</th>
                    <th>Mobile</th>
                    <th>Order Date</th>
                    <th>Due Date</th>
                    <th style="text-align: right;">Pcs</th>
                    <th style="text-align: right;">Amount</th>
                    <th style="text-align: right;">Balance</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody id="dash-urgent-tbody">
                  <tr><td colspan="9" style="padding: 1.75rem; text-align: center; color: var(--slate-400);">Loading urgent orders…</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Due & Overdue Active Orders (Store Essentials) -->
          <div class="dash-card">
            <div class="dash-card-head">
              <div>
                <h3 class="dash-card-title">⏰ Due &amp; Overdue Active Orders</h3>
                <div style="font-size: 0.6875rem; color: var(--slate-500);">Pending counter/workshop orders due on or before <strong id="dash-due-label">${todayIso}</strong></div>
              </div>
              <button type="button" id="dash-due-excel-btn" class="btn-primary" style="height: 30px; padding: 0 0.75rem; font-size: 0.72rem; font-weight: 800; cursor: pointer;">
                📊 Export to Excel
              </button>
            </div>
            <div class="dash-table-wrap">
              <table class="dash-table">
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Customer</th>
                    <th>Mobile</th>
                    <th>Order Date</th>
                    <th>Due Date</th>
                    <th style="text-align: right;">Pcs</th>
                    <th style="text-align: right;">Amount</th>
                    <th style="text-align: right;">Balance</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody id="dash-due-tbody">
                  <tr><td colspan="9" style="padding: 1.75rem; text-align: center; color: var(--slate-400);">Loading due orders…</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Right Column (Status Widgets matching reference image) -->
        <div class="dash-col">
          <!-- Ready and Order Status -->
          <div class="dash-card">
            <div class="dash-card-head" style="justify-content: center;">
              <h3 class="dash-card-title" style="color: var(--slate-800);">Ready and Order Status</h3>
            </div>
            <div class="dash-stepper">
              <button type="button" id="dash-st-prev" class="dash-step-btn" title="Previous Day">−</button>
              <input type="date" id="dash-st-date" class="dash-date-input" dir="ltr" value="${statusDate}" />
              <button type="button" id="dash-st-next" class="dash-step-btn" title="Next Day">+</button>
            </div>
            <div class="dash-stat-list" id="dash-ready-stats"></div>
          </div>

          <!-- Pending for Pressing / Due Breakdown -->
          <div class="dash-card">
            <div class="dash-card-head" style="justify-content: center;">
              <h3 class="dash-card-title" style="color: var(--slate-800);">Pending for Pressing</h3>
            </div>
            <div class="dash-stepper">
              <button type="button" id="dash-due-prev" class="dash-step-btn" title="Previous Day">−</button>
              <input type="date" id="dash-due-date" class="dash-date-input" dir="ltr" value="${dueDate}" />
              <button type="button" id="dash-due-next" class="dash-step-btn" title="Next Day">+</button>
            </div>
            <div class="dash-stat-list" id="dash-pressing-stats"></div>
          </div>
        </div>
      </div>
    </div>
  `;

  const kpiStrip        = container.querySelector('#dash-kpi-strip');
  const urgentScopeSel  = container.querySelector('#dash-urgent-scope');
  const urgentTbody     = container.querySelector('#dash-urgent-tbody');
  const dueTbody        = container.querySelector('#dash-due-tbody');
  const dueLabel        = container.querySelector('#dash-due-label');
  const readyStatsDiv   = container.querySelector('#dash-ready-stats');
  const pressingDiv     = container.querySelector('#dash-pressing-stats');
  const stDateInput     = container.querySelector('#dash-st-date');
  const dueDateInput    = container.querySelector('#dash-due-date');

  const fmtMoney = (v) => `Rs. ${Math.round(Number(v) || 0).toLocaleString()}`;
  const fmtNum   = (v) => Math.round(Number(v) || 0).toLocaleString();

  const renderOrderRows = (tbodyEl, rows, emptyText) => {
    if (!rows || !rows.length) {
      tbodyEl.innerHTML = `<tr><td colspan="9" style="padding: 1.5rem; text-align: center; color: var(--slate-400);">${emptyText}</td></tr>`;
      return;
    }
    tbodyEl.innerHTML = rows.map(o => {
      const sameDay = o.order_date && o.due_date && o.order_date === o.due_date;
      const urgentTag = sameDay
        ? `<span style="display:inline-block; margin-left:4px; padding:1px 5px; border-radius:4px; font-size:0.6rem; font-weight:800; background:#fef2f2; color:#be123c; border:1px solid #fecdd3;">SAME DAY</span>`
        : '';
      const balColor = Number(o.balance || 0) > 0 ? '#be123c' : '#15803d';
      return `
        <tr>
          <td style="font-weight: 800; white-space: nowrap;">
            <a href="#" class="dash-cust-link" data-customer-id="${o.customer_id || ''}" data-name="${(o.customer_name || '').replace(/"/g, '&quot;')}" data-phone="${o.phone || ''}" style="color: #1d4ed8; text-decoration: none;" title="Open Customer 360">#${o.order_no}</a>${urgentTag}
          </td>
          <td style="font-weight: 700;">
            <a href="#" class="dash-cust-link" data-customer-id="${o.customer_id || ''}" data-name="${(o.customer_name || '').replace(/"/g, '&quot;')}" data-phone="${o.phone || ''}" style="color: var(--slate-800); text-decoration: none;" title="Open Customer 360">${o.customer_name || '-'}</a>
          </td>
          <td style="white-space: nowrap; color: var(--slate-600);">${o.phone || '-'}</td>
          <td style="white-space: nowrap; color: var(--slate-500);">${o.order_date || '-'}</td>
          <td style="white-space: nowrap; font-weight: 700; color: var(--slate-700);">${o.due_date || '-'}</td>
          <td style="text-align: right; font-weight: 700;">${fmtNum(o.total_pcs)}</td>
          <td style="text-align: right; font-weight: 700; white-space: nowrap;">${fmtMoney(o.amount)}</td>
          <td style="text-align: right; font-weight: 800; color: ${balColor}; white-space: nowrap;">${fmtMoney(o.balance)}</td>
          <td style="white-space: nowrap;">
            <span style="display:inline-block; padding: 2px 7px; border-radius: 9999px; font-size: 0.65rem; font-weight: 700; background: var(--slate-100); color: var(--slate-700);">
              ${o.status}
            </span>
          </td>
        </tr>
      `;
    }).join('');

    tbodyEl.querySelectorAll('.dash-cust-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const custId = link.getAttribute('data-customer-id');
        openCustomer360ById(custId, {
          id: custId,
          name: link.getAttribute('data-name') || 'Customer',
          mobile: link.getAttribute('data-phone') || '',
        });
      });
    });
  };

  const renderData = (data) => {
    lastData = data;
    const e = data.essentials || {};
    kpiStrip.innerHTML = `
      <div class="dash-kpi" style="border-left-color: #10b981;">
        <div class="dash-kpi-label">Today's Intake</div>
        <div class="dash-kpi-val">${fmtNum(e.today_orders)} <span style="font-size:0.75rem; font-weight:700; color:var(--slate-500);">Orders</span></div>
        <div class="dash-kpi-sub">${fmtNum(e.today_pcs)} garments registered today</div>
      </div>
      <div class="dash-kpi" style="border-left-color: #3b82f6;">
        <div class="dash-kpi-label">Today's Collection</div>
        <div class="dash-kpi-val" style="color:#1d4ed8;">${fmtMoney(e.today_collection)}</div>
        <div class="dash-kpi-sub">Advance &amp; counter cash received</div>
      </div>
      <div class="dash-kpi" style="border-left-color: #f59e0b;">
        <div class="dash-kpi-label">Ready at Counter</div>
        <div class="dash-kpi-val" style="color:#b45309;">${fmtNum(e.ready_orders)} <span style="font-size:0.75rem; font-weight:700; color:var(--slate-500);">Orders</span></div>
        <div class="dash-kpi-sub">${fmtNum(e.ready_pcs)} pcs awaiting pickup</div>
      </div>
      <div class="dash-kpi" style="border-left-color: #ef4444;">
        <div class="dash-kpi-label">Total Receivable</div>
        <div class="dash-kpi-val" style="color:#be123c;">${fmtMoney(e.total_receivable)}</div>
        <div class="dash-kpi-sub">Pending customer balances</div>
      </div>
      <div class="dash-kpi" style="border-left-color: #8b5cf6;">
        <div class="dash-kpi-label">Today's Expenses</div>
        <div class="dash-kpi-val" style="color:#6d28d9;">${fmtMoney(e.today_expenses)}</div>
        <div class="dash-kpi-sub">Store payments recorded today</div>
      </div>
    `;

    renderOrderRows(urgentTbody, data.urgent_orders, 'No urgent same-day / next-day orders found.');
    dueLabel.textContent = dueDate;
    renderOrderRows(dueTbody, data.due_orders, 'No due or overdue active orders found.');

    const rs = data.ready_status || {};
    readyStatsDiv.innerHTML = `
      <div class="dash-stat-row"><span class="dash-stat-label">Total</span><span class="dash-stat-val">${fmtNum(rs.total)}</span></div>
      <div class="dash-stat-row"><span class="dash-stat-label">Workshop In</span><span class="dash-stat-val" style="background:#eff6ff; color:#1d4ed8;">${fmtNum(rs.workshop_in)}</span></div>
      <div class="dash-stat-row"><span class="dash-stat-label">Ready</span><span class="dash-stat-val" style="background:#f0fdf4; color:#15803d;">${fmtNum(rs.ready)}</span></div>
      <div class="dash-stat-row"><span class="dash-stat-label">Delivered</span><span class="dash-stat-val" style="background:#ecfdf5; color:#047857;">${fmtNum(rs.delivered)}</span></div>
      <div class="dash-stat-row"><span class="dash-stat-label">Ready but Pending</span><span class="dash-stat-val" style="background:#fffbeb; color:#b45309;">${fmtNum(rs.ready_pending)}</span></div>
    `;

    const pp = data.pressing_pending || {};
    pressingDiv.innerHTML = `
      <div class="dash-stat-row">
        <span class="dash-stat-label">Over Due</span>
        <span class="dash-stat-val" style="background:#fff1f2; color:#be123c;">${fmtNum(pp.over_due)} (${fmtNum(pp.over_due_pcs)} pcs)</span>
      </div>
      <div class="dash-stat-row">
        <span class="dash-stat-label">Today's Due</span>
        <span class="dash-stat-val" style="background:#fffbeb; color:#b45309;">${fmtNum(pp.today_due)} (${fmtNum(pp.today_due_pcs)} pcs)</span>
      </div>
      <div class="dash-stat-row">
        <span class="dash-stat-label">Future Due</span>
        <span class="dash-stat-val" style="background:#eff6ff; color:#1d4ed8;">${fmtNum(pp.future_due)} (${fmtNum(pp.future_due_pcs)} pcs)</span>
      </div>
    `;
  };

  const loadDashboard = async () => {
    try {
      const res = await window.pyApi.get_dashboard_overview(JSON.stringify({
        status_date: statusDate,
        due_date: dueDate,
        urgent_scope: urgentScope,
      }));
      const parsed = typeof res === 'string' ? JSON.parse(res) : res;
      if (parsed && parsed.success) {
        renderData(parsed);
      }
    } catch (err) {
      console.error('loadDashboard error:', err);
    }
  };

  const exportTableToExcel = async (title, prefix, rows) => {
    if (!rows || !rows.length) {
      await showAlertDialog({ title: 'No Records', message: 'No records available to export.', type: 'info' });
      return;
    }
    const payload = {
      title,
      subtitle: `Generated on ${todayIso}`,
      filename_prefix: prefix,
      headers: ['Order #', 'Customer', 'Mobile', 'Order Date', 'Due Date', 'Pcs', 'Amount (Rs.)', 'Balance (Rs.)', 'Status'],
      rows: rows.map(o => [
        `#${o.order_no}`,
        o.customer_name || '',
        o.phone || '',
        o.order_date || '',
        o.due_date || '',
        Math.round(Number(o.total_pcs) || 0),
        Math.round(Number(o.amount) || 0),
        Math.round(Number(o.balance) || 0),
        o.status || '',
      ]),
      totals_row: null,
    };
    const res = await window.pyApi.export_report_excel(JSON.stringify(payload));
    const parsed = typeof res === 'string' ? JSON.parse(res) : res;
    if (parsed && parsed.success && window.showToast) {
      window.showToast(`📊 Excel saved to Downloads: ${parsed.filename}`);
    }
  };

  // Events
  container.querySelector('#dash-refresh-btn').addEventListener('click', loadDashboard);
  urgentScopeSel.addEventListener('change', () => {
    urgentScope = urgentScopeSel.value;
    loadDashboard();
  });

  container.querySelector('#dash-st-prev').addEventListener('click', () => {
    statusDate = shiftIsoDate(statusDate, -1);
    stDateInput.value = statusDate;
    loadDashboard();
  });
  container.querySelector('#dash-st-next').addEventListener('click', () => {
    statusDate = shiftIsoDate(statusDate, 1);
    stDateInput.value = statusDate;
    loadDashboard();
  });
  stDateInput.addEventListener('change', () => {
    if (stDateInput.value) { statusDate = stDateInput.value; loadDashboard(); }
  });

  container.querySelector('#dash-due-prev').addEventListener('click', () => {
    dueDate = shiftIsoDate(dueDate, -1);
    dueDateInput.value = dueDate;
    loadDashboard();
  });
  container.querySelector('#dash-due-next').addEventListener('click', () => {
    dueDate = shiftIsoDate(dueDate, 1);
    dueDateInput.value = dueDate;
    loadDashboard();
  });
  dueDateInput.addEventListener('change', () => {
    if (dueDateInput.value) { dueDate = dueDateInput.value; loadDashboard(); }
  });

  container.querySelector('#dash-urgent-excel-btn').addEventListener('click', () => {
    exportTableToExcel('Urgent Orders Report', 'QDC_Urgent_Orders', lastData && lastData.urgent_orders);
  });
  container.querySelector('#dash-due-excel-btn').addEventListener('click', () => {
    exportTableToExcel('Due & Overdue Active Orders', 'QDC_Due_Orders', lastData && lastData.due_orders);
  });

  await loadDashboard();
}
