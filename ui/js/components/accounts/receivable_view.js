/**
 * QDC Desktop App — Accounts Receivable View
 * Displays Total Receivables, Customer Business Volume, Total Pending Amount & Quantity,
 * Compare Customers modal, WhatsApp Send Reminder, Print PDF, and Export to Excel (.xlsx).
 */

import { showConfirmDialog, showAlertDialog } from '../common/DialogModal.js';
import { openCustomer360ById } from '../common/customer_nav.js';

export async function renderReceivableView(container) {
  container.innerHTML = `
    <style>
      .ar-root {
        padding: 0.5rem 1.25rem 1rem 1.25rem;
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        height: calc(100vh - 120px);
        width: 100%;
        min-width: 0;
        box-sizing: border-box;
        overflow: hidden;
      }
      .ar-toolbar-card {
        background: white;
        border: 1px solid var(--slate-200);
        border-radius: 0.625rem;
        padding: 0.65rem 1rem;
        display: flex;
        flex-wrap: wrap;
        gap: 0.55rem;
        align-items: center;
        box-shadow: var(--shadow-sm);
        flex-shrink: 0;
        min-width: 0;
      }
      .ar-input, .ar-select {
        height: 33px;
        padding: 0 0.65rem;
        border-radius: 0.375rem;
        border: 1.5px solid var(--slate-300);
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--slate-800);
        background: #ffffff;
        outline: none;
        box-sizing: border-box;
        direction: ltr !important;
        text-align: left !important;
      }
      .ar-input:focus, .ar-select:focus {
        border-color: var(--primary-500);
        box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.15);
      }
      .ar-table-card {
        background: white;
        border: 1px solid var(--slate-200);
        border-radius: 0.625rem;
        box-shadow: var(--shadow-sm);
        display: flex;
        flex-direction: column;
        flex: 1 1 0px;
        min-height: 0;
        min-width: 0;
        overflow: hidden;
      }
      .ar-table-scroll {
        flex: 1 1 0px;
        min-height: 0;
        overflow-x: auto;
        overflow-y: auto;
        width: 100%;
      }
      .ar-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.6875rem;
        text-align: left;
      }
      .ar-table thead th {
        position: sticky;
        top: 0;
        z-index: 2;
        background: var(--slate-50);
        border-bottom: 1.5px solid var(--slate-200);
        padding: 0.45rem 0.4rem;
        font-size: 0.625rem;
        font-weight: 800;
        color: var(--slate-600);
        text-transform: uppercase;
        white-space: nowrap;
        line-height: 1.2;
      }
      .ar-table tbody td {
        padding: 0.42rem 0.4rem;
        border-bottom: 1px solid var(--slate-100);
        color: var(--slate-700);
        vertical-align: middle;
      }
      .ar-ellipsis {
        max-width: 130px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ar-table tbody tr:hover {
        background: #f8fafc;
      }
      .ar-table tbody tr.ar-row-selected {
        background: #ecfdf5;
      }
      .ar-table tfoot td {
        position: sticky;
        bottom: 0;
        z-index: 2;
        background: #ecfdf5;
        border-top: 2px solid var(--primary-300);
        padding: 0.5rem 0.4rem;
        font-size: 0.72rem;
        font-weight: 900;
        color: var(--slate-900);
        white-space: nowrap;
      }
      .ar-footer {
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
      .ar-pill {
        display: inline-flex;
        align-items: center;
        gap: 0.3rem;
        padding: 0.25rem 0.65rem;
        border-radius: 9999px;
        font-size: 0.72rem;
        font-weight: 700;
        border: 1px solid var(--primary-200);
        background: var(--primary-50);
        color: var(--primary-700);
      }
      @media (max-width: 750px) {
        .ar-root { height: auto; overflow-y: auto; }
      }
    </style>

    <div class="ar-root">
      <!-- Toolbar -->
      <div class="ar-toolbar-card">
        <div style="display: flex; align-items: center; gap: 0.4rem; flex: 1 1 240px; min-width: 210px;">
          <span style="font-size: 0.95rem;" title="Customer Search">👤</span>
          <input type="text" id="ar-search-input" class="ar-input" dir="ltr" style="width: 100%;" placeholder="Filter by customer Name, Mobile or Address..." />
        </div>

        <div>
          <select id="ar-pending-filter" class="ar-select" dir="ltr" title="Balance Filter">
            <option value="all" selected>Show: All Customers</option>
            <option value="pending">Show: Pending Balance Only</option>
          </select>
        </div>

        <button type="button" id="ar-compare-btn" class="btn-secondary" style="height: 33px; padding: 0 0.85rem; font-size: 0.75rem; font-weight: 800; cursor: pointer; white-space: nowrap;">
          📊 Compare Selected
        </button>

        <button type="button" id="ar-reminder-btn" class="btn-primary" style="height: 33px; padding: 0 0.9rem; font-size: 0.75rem; font-weight: 800; cursor: pointer; white-space: nowrap;">
          📩 Send Reminder
        </button>
      </div>

      <!-- Table Card -->
      <div class="ar-table-card">
        <div class="ar-table-scroll">
          <table class="ar-table">
            <thead>
              <tr>
                <th style="width: 30px; text-align: center;">
                  <input type="checkbox" id="ar-select-all" title="Select / Deselect All" style="cursor: pointer;" />
                </th>
                <th>Name</th>
                <th>Address</th>
                <th>Mobile</th>
                <th>Area<br/>Location</th>
                <th>Preference</th>
                <th style="text-align: right;">Orders</th>
                <th style="text-align: right;">Pcs</th>
                <th style="text-align: right;">Net<br/>Amount</th>
                <th style="text-align: right;">Balance<br/>Pcs</th>
                <th style="text-align: right;">Balance<br/>Amount</th>
                <th>First<br/>Visit</th>
                <th>Last<br/>Visit</th>
              </tr>
            </thead>
            <tbody id="ar-tbody">
              <tr><td colspan="13" style="padding: 3rem; text-align: center; color: var(--slate-400);">Loading Accounts Receivable…</td></tr>
            </tbody>
            <tfoot id="ar-tfoot"></tfoot>
          </table>
        </div>

        <!-- Footer -->
        <div class="ar-footer">
          <div id="ar-summary" style="display: flex; gap: 0.45rem; flex-wrap: wrap;"></div>
          <div style="display: flex; gap: 0.5rem;">
            <button type="button" id="ar-print-btn" class="btn-secondary" style="padding: 0.45rem 0.9rem; font-size: 0.75rem; font-weight: 700; cursor: pointer; white-space: nowrap;">
              🖨️ Print Report
            </button>
            <button type="button" id="ar-excel-btn" class="btn-primary" style="padding: 0.45rem 0.9rem; font-size: 0.75rem; font-weight: 800; cursor: pointer; white-space: nowrap;">
              📊 Export to Excel (.xlsx)
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  const searchInput   = container.querySelector('#ar-search-input');
  const pendingFilter = container.querySelector('#ar-pending-filter');
  const compareBtn    = container.querySelector('#ar-compare-btn');
  const reminderBtn   = container.querySelector('#ar-reminder-btn');
  const selectAllChk  = container.querySelector('#ar-select-all');
  const tbody         = container.querySelector('#ar-tbody');
  const tfoot         = container.querySelector('#ar-tfoot');
  const summaryDiv    = container.querySelector('#ar-summary');
  const printBtn      = container.querySelector('#ar-print-btn');
  const excelBtn      = container.querySelector('#ar-excel-btn');

  let currentRows = [];
  let currentSummary = {};
  const selectedIds = new Set();
  let debounceTimer = null;

  const fmtMoney = (val) => `Rs. ${Math.round(Number(val) || 0).toLocaleString()}`;
  const fmtNum   = (val) => Math.round(Number(val) || 0).toLocaleString();
  const fmtDate  = (iso) => {
    if (!iso || iso.length < 8) return '-';
    const d = new Date(iso + (iso.length === 10 ? 'T00:00:00' : ''));
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' });
  };
  const fmtPref = (raw) => {
    if (!raw) return 'NONE';
    const s = String(raw).trim();
    if (!s || s === '[]' || s.toUpperCase() === 'NONE') return 'NONE';
    if (s.startsWith('[')) {
      try {
        const arr = JSON.parse(s);
        if (Array.isArray(arr)) return arr.length ? arr.join(', ') : 'NONE';
      } catch { /* fallback */ }
    }
    return s;
  };

  const getSelectedCustomers = () => currentRows.filter(c => selectedIds.has(String(c.id)));

  const renderTable = () => {
    if (!currentRows.length) {
      tbody.innerHTML = `<tr><td colspan="13" style="padding: 3rem; text-align: center; color: var(--slate-400);">No customer records found.</td></tr>`;
      tfoot.innerHTML = '';
      summaryDiv.innerHTML = `<span class="ar-pill">0 Customers</span>`;
      selectAllChk.checked = false;
      return;
    }

    tbody.innerHTML = currentRows.map(c => {
      const isSel = selectedIds.has(String(c.id));
      const hasBal = Number(c.balance_amount || 0) > 0;
      const balColor = hasBal ? '#be123c' : '#15803d';
      const balPcsColor = Number(c.balance_pcs || 0) > 0 ? '#b45309' : 'var(--slate-500)';
      const addrText = c.address || 'NA';
      const prefText = fmtPref(c.preference);
      const areaText = c.area_location || '-';

      return `
        <tr class="${isSel ? 'ar-row-selected' : ''}" data-id="${c.id}">
          <td style="text-align: center;">
            <input type="checkbox" class="ar-row-chk" data-id="${c.id}" ${isSel ? 'checked' : ''} style="cursor: pointer;" />
          </td>
          <td style="font-weight: 800; max-width: 140px;" class="ar-ellipsis">
            <a href="#" class="ar-cust-link" data-id="${c.id}" data-name="${(c.name || '').replace(/"/g, '&quot;')}" data-mobile="${c.mobile || ''}" style="color: #1d4ed8; text-decoration: none;" title="${(c.name || '-').replace(/"/g, '&quot;')}">${c.name || '-'}</a>
          </td>
          <td class="ar-ellipsis" style="max-width: 125px; color: var(--slate-600);" title="${addrText.replace(/"/g, '&quot;')}">${addrText}</td>
          <td style="white-space: nowrap; font-weight: 600; color: var(--slate-700);">${c.mobile || '-'}</td>
          <td class="ar-ellipsis" style="max-width: 90px; color: var(--slate-500);" title="${areaText.replace(/"/g, '&quot;')}">${areaText}</td>
          <td class="ar-ellipsis" style="max-width: 115px; color: var(--slate-600);" title="${prefText.replace(/"/g, '&quot;')}">${prefText}</td>
          <td style="text-align: right; font-weight: 700; white-space: nowrap;">${fmtNum(c.orders_count)}</td>
          <td style="text-align: right; font-weight: 700; white-space: nowrap;">${fmtNum(c.total_pcs)}</td>
          <td style="text-align: right; font-weight: 800; color: var(--slate-800); white-space: nowrap;">${fmtMoney(c.net_amount)}</td>
          <td style="text-align: right; font-weight: 800; color: ${balPcsColor}; white-space: nowrap;">${fmtNum(c.balance_pcs)}</td>
          <td style="text-align: right; font-weight: 900; color: ${balColor}; white-space: nowrap;">${fmtMoney(c.balance_amount)}</td>
          <td style="white-space: nowrap; color: var(--slate-500);">${fmtDate(c.first_visit)}</td>
          <td style="white-space: nowrap; color: var(--slate-500);">${fmtDate(c.last_visit)}</td>
        </tr>
      `;
    }).join('');

    const s = currentSummary || {};
    tfoot.innerHTML = `
      <tr>
        <td></td>
        <td>Total (${fmtNum(s.total_customers)})</td>
        <td colspan="4" style="color: var(--slate-500); font-size: 0.7rem;">Aggregate Receivables &amp; Business Volume</td>
        <td style="text-align: right;">${fmtNum(s.total_orders)}</td>
        <td style="text-align: right;">${fmtNum(s.total_pcs)}</td>
        <td style="text-align: right;">${fmtMoney(s.total_net_amount)}</td>
        <td style="text-align: right; color: #b45309;">${fmtNum(s.total_balance_pcs)}</td>
        <td style="text-align: right; color: #be123c;">${fmtMoney(s.total_balance_amount)}</td>
        <td colspan="2"></td>
      </tr>
    `;

    summaryDiv.innerHTML = `
      <span class="ar-pill">👥 ${fmtNum(s.total_customers)} Customers</span>
      <span class="ar-pill" style="background:#f0fdf4; border-color:#bbf7d0; color:#15803d;">💰 Net Volume: ${fmtMoney(s.total_net_amount)}</span>
      <span class="ar-pill" style="background:#fffbeb; border-color:#fde68a; color:#b45309;">👕 Pending Pcs: ${fmtNum(s.total_balance_pcs)}</span>
      <span class="ar-pill" style="background:#fff1f2; border-color:#fecdd3; color:#be123c;">📌 Total Receivable: ${fmtMoney(s.total_balance_amount)}</span>
    `;

    selectAllChk.checked = currentRows.length > 0 && currentRows.every(c => selectedIds.has(String(c.id)));

    tbody.querySelectorAll('.ar-row-chk').forEach(chk => {
      chk.addEventListener('change', () => {
        const id = String(chk.getAttribute('data-id'));
        if (chk.checked) selectedIds.add(id);
        else selectedIds.delete(id);
        const tr = chk.closest('tr');
        if (tr) tr.classList.toggle('ar-row-selected', chk.checked);
        selectAllChk.checked = currentRows.length > 0 && currentRows.every(c => selectedIds.has(String(c.id)));
      });
    });

    tbody.querySelectorAll('.ar-cust-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const id = link.getAttribute('data-id');
        openCustomer360ById(id, {
          id,
          name: link.getAttribute('data-name') || 'Customer',
          mobile: link.getAttribute('data-mobile') || '',
        });
      });
    });
  };

  const loadReceivables = async () => {
    try {
      const res = await window.pyApi.get_accounts_receivable(JSON.stringify({
        query: searchInput.value.trim(),
        only_pending: pendingFilter.value === 'pending',
      }));
      const parsed = typeof res === 'string' ? JSON.parse(res) : res;
      if (parsed && parsed.success) {
        currentRows = parsed.customers || [];
        currentSummary = parsed.summary || {};
        renderTable();
      } else {
        const msg = (parsed && parsed.error) || 'Failed to load Accounts Receivable.';
        tbody.innerHTML = `<tr><td colspan="13" style="padding: 3rem; text-align: center; color: #be123c;">${msg}</td></tr>`;
      }
    } catch (err) {
      console.error('loadReceivables error:', err);
      tbody.innerHTML = `<tr><td colspan="13" style="padding: 3rem; text-align: center; color: #be123c;">Error: ${err.message}</td></tr>`;
    }
  };

  // Compare Selected Modal
  const openCompareModal = async () => {
    const selected = getSelectedCustomers();
    if (selected.length < 2) {
      await showAlertDialog({
        title: 'Compare Customers',
        message: 'Please select at least <strong>2 customers</strong> using the checkboxes to compare them.',
        type: 'warning',
      });
      return;
    }

    const existing = document.getElementById('ar-compare-modal');
    if (existing) existing.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'ar-compare-modal';
    backdrop.className = 'modal-backdrop';
    backdrop.style.zIndex = '10000';

    const metrics = [
      { label: 'Mobile', fn: c => c.mobile || '-' },
      { label: 'Preference', fn: c => fmtPref(c.preference) },
      { label: 'Total Orders', fn: c => fmtNum(c.orders_count) },
      { label: 'Total Pcs', fn: c => fmtNum(c.total_pcs) },
      { label: 'Net Amount', fn: c => fmtMoney(c.net_amount) },
      { label: 'Balance Pcs', fn: c => fmtNum(c.balance_pcs) },
      { label: 'Balance Amount', fn: c => `<strong style="color:${Number(c.balance_amount) > 0 ? '#be123c' : '#15803d'};">${fmtMoney(c.balance_amount)}</strong>` },
      { label: 'First Visit', fn: c => fmtDate(c.first_visit) },
      { label: 'Last Visit', fn: c => fmtDate(c.last_visit) },
    ];

    backdrop.innerHTML = `
      <div class="modal-dialog" style="max-width: 860px; width: 95%; max-height: 85vh; display: flex; flex-direction: column; padding: 1.25rem; background: white; border-radius: 0.75rem; box-shadow: var(--shadow-lg); border: 1px solid var(--slate-200);">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.85rem;">
          <div>
            <h3 style="font-size: 1rem; font-weight: 800; color: var(--slate-900); margin: 0;">📊 Customer Comparison (${selected.length} Selected)</h3>
            <p style="font-size: 0.72rem; color: var(--slate-500); margin: 0.15rem 0 0 0;">Side-by-side business volume &amp; pending receivable comparison</p>
          </div>
          <button type="button" id="ar-cmp-close" class="btn-secondary" style="padding: 0.35rem 0.75rem; font-size: 0.75rem; font-weight: 700; cursor: pointer;">✕ Close</button>
        </div>
        <div style="overflow: auto; flex: 1; border: 1px solid var(--slate-200); border-radius: 0.5rem;">
          <table class="ar-table" style="width: 100%;">
            <thead>
              <tr>
                <th style="min-width: 130px;">Metric</th>
                ${selected.map(c => `<th style="min-width: 140px; color: #1d4ed8;">${c.name}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${metrics.map(m => `
                <tr>
                  <td style="font-weight: 800; color: var(--slate-700); background: var(--slate-50);">${m.label}</td>
                  ${selected.map(c => `<td>${m.fn(c)}</td>`).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    backdrop.querySelector('#ar-cmp-close').onclick = () => backdrop.remove();
    backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.remove(); };
  };

  // Send Reminder
  const handleSendReminder = async () => {
    const selected = getSelectedCustomers();
    if (!selected.length) {
      await showAlertDialog({
        title: 'Send Reminder',
        message: 'Please select at least <strong>1 customer</strong> from the list to send a payment/pickup reminder.',
        type: 'warning',
      });
      return;
    }
    const withBalance = selected.filter(c => Number(c.balance_amount || 0) > 0 && (c.mobile || '').trim());
    if (!withBalance.length) {
      await showAlertDialog({
        title: 'No Pending Balance',
        message: 'None of the selected customers have both a mobile number and a pending balance greater than Rs. 0.',
        type: 'info',
      });
      return;
    }

    const totalDue = withBalance.reduce((acc, c) => acc + Number(c.balance_amount || 0), 0);
    const ok = await showConfirmDialog({
      title: 'Send WhatsApp Reminders',
      message: `Send WhatsApp balance reminder to <strong>${withBalance.length}</strong> selected customer(s) for a total receivable of <strong>${fmtMoney(totalDue)}</strong>?`,
      confirmText: 'Send Reminders',
      type: 'primary',
    });
    if (!ok) return;

    const res = await window.pyApi.send_receivable_reminders(JSON.stringify({ customers: withBalance }));
    const parsed = typeof res === 'string' ? JSON.parse(res) : res;
    if (parsed && parsed.success) {
      if (window.showToast) {
        window.showToast(`📩 Queued ${parsed.sent_count} WhatsApp reminder(s)!`);
      }
      if (parsed.needs_qr) {
        await showAlertDialog({
          title: 'WhatsApp Web Login',
          message: 'Edge WhatsApp Web window will open. Please scan the QR code if not already signed in so reminders can be delivered.',
          type: 'info',
        });
      }
    } else {
      await showAlertDialog({
        title: 'Reminder Failed',
        message: (parsed && parsed.error) || 'Could not send reminders.',
        type: 'warning',
      });
    }
  };

  // Export / Print payload
  const buildExportPayload = () => {
    const s = currentSummary || {};
    return {
      title: 'Accounts Receivable Report',
      subtitle: pendingFilter.value === 'pending' ? 'Pending Balance Only' : 'All Customers',
      filename_prefix: 'QDC_Accounts_Receivable',
      headers: [
        'Name', 'Address', 'Mobile', 'Area Location', 'Preference',
        'Orders', 'Pcs', 'Net Amount', 'Balance Pcs', 'Balance Amount',
        'First Visit', 'Last Visit',
      ],
      rows: currentRows.map(c => [
        c.name || '',
        c.address || 'NA',
        c.mobile || '',
        c.area_location || '',
        fmtPref(c.preference),
        Math.round(Number(c.orders_count) || 0),
        Math.round(Number(c.total_pcs) || 0),
        Math.round(Number(c.net_amount) || 0),
        Math.round(Number(c.balance_pcs) || 0),
        Math.round(Number(c.balance_amount) || 0),
        fmtDate(c.first_visit),
        fmtDate(c.last_visit),
      ]),
      totals_row: [
        `Total (${fmtNum(s.total_customers)})`, '', '', '', '',
        Math.round(Number(s.total_orders) || 0),
        Math.round(Number(s.total_pcs) || 0),
        Math.round(Number(s.total_net_amount) || 0),
        Math.round(Number(s.total_balance_pcs) || 0),
        Math.round(Number(s.total_balance_amount) || 0),
        '', '',
      ],
    };
  };

  // Events
  selectAllChk.addEventListener('change', () => {
    if (selectAllChk.checked) {
      currentRows.forEach(c => selectedIds.add(String(c.id)));
    } else {
      currentRows.forEach(c => selectedIds.delete(String(c.id)));
    }
    renderTable();
  });

  searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(loadReceivables, 180);
  });

  pendingFilter.addEventListener('change', loadReceivables);
  compareBtn.addEventListener('click', openCompareModal);
  reminderBtn.addEventListener('click', handleSendReminder);

  printBtn.addEventListener('click', async () => {
    if (!currentRows.length) return;
    const res = await window.pyApi.print_report_pdf(JSON.stringify(buildExportPayload()));
    const parsed = typeof res === 'string' ? JSON.parse(res) : res;
    if (parsed && parsed.success && window.showToast) {
      window.showToast(`🖨️ Receivable PDF opened: ${parsed.filename}`);
    }
  });

  excelBtn.addEventListener('click', async () => {
    if (!currentRows.length) return;
    const res = await window.pyApi.export_report_excel(JSON.stringify(buildExportPayload()));
    const parsed = typeof res === 'string' ? JSON.parse(res) : res;
    if (parsed && parsed.success && window.showToast) {
      window.showToast(`📊 Excel saved to Downloads: ${parsed.filename}`);
    }
  });

  await loadReceivables();
}
