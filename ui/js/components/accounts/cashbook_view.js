/**
 * QDC Desktop App — Detail Cash Book View
 * Shows chronological cash flow: Opening Balance → Orders (Cash Received) + Expenses (Payment) → Closing Balance
 * Columns: Date | Description | Received | Payment | Balance | Time Stamp
 * Actions: Print PDF, Export Excel
 */

import { showAlertDialog } from '../common/DialogModal.js';

export async function renderCashBookView(container) {
  const fmtLocalIso = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const today = new Date();
  const todayIso = fmtLocalIso(today);
  const firstOfMonth = fmtLocalIso(new Date(today.getFullYear(), today.getMonth(), 1));

  container.innerHTML = `
    <style>
      .cb-root {
        padding: 1rem 1.25rem;
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        height: calc(100vh - 60px);
        box-sizing: border-box;
        overflow: hidden;
      }
      .cb-filter-card {
        background: white;
        border: 1px solid var(--slate-200);
        border-radius: 0.625rem;
        padding: 0.65rem 1rem;
        display: flex;
        flex-wrap: wrap;
        gap: 0.45rem;
        align-items: center;
        box-shadow: var(--shadow-sm);
        flex-shrink: 0;
      }
      .cb-input, .cb-select {
        height: 33px;
        padding: 0 0.6rem;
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
      .cb-input:focus, .cb-select:focus {
        border-color: var(--primary-500);
        box-shadow: 0 0 0 2px rgba(16,185,129,0.15);
      }
      .cb-table-card {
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
      .cb-table-scroll {
        flex: 1 1 0px;
        min-height: 0;
        overflow: auto;
        width: 100%;
      }
      .cb-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.75rem;
        text-align: left;
      }
      .cb-table thead th {
        position: sticky;
        top: 0;
        z-index: 2;
        background: var(--slate-50);
        border-bottom: 1.5px solid var(--slate-200);
        padding: 0.55rem 0.75rem;
        font-size: 0.6875rem;
        font-weight: 800;
        color: var(--slate-600);
        text-transform: uppercase;
        white-space: nowrap;
      }
      .cb-table tbody td {
        padding: 0.5rem 0.75rem;
        border-bottom: 1px solid var(--slate-100);
        color: var(--slate-700);
        vertical-align: middle;
      }
      .cb-table tbody tr:hover {
        background: #f8fafc;
      }
      .cb-row-opening td {
        background: #eff6ff !important;
        font-weight: 800 !important;
        color: var(--slate-800) !important;
        border-top: 1.5px solid #bfdbfe;
        border-bottom: 1.5px solid #bfdbfe;
      }
      .cb-row-received td {
        background: #f0fdf4 !important;
      }
      .cb-row-payment td {
        background: #fff1f2 !important;
      }
      .cb-row-subtotal td {
        background: #fefce8 !important;
        font-weight: 900 !important;
        color: var(--slate-900) !important;
        border-top: 2px solid #fde047;
        border-bottom: 2px solid #fde047;
        font-size: 0.8rem;
      }
      .cb-row-closing td {
        background: #ecfdf5 !important;
        font-weight: 900 !important;
        color: var(--slate-900) !important;
        border-top: 2px solid var(--primary-300);
        font-size: 0.8125rem;
      }
      .cb-footer {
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
      .cb-pill {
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
        .cb-root { height: auto; overflow-y: auto; }
      }
    </style>

    <div class="cb-root">

      <!-- Filter Bar -->
      <div class="cb-filter-card">
        <span style="font-size: 0.75rem; font-weight: 800; color: var(--slate-700); white-space: nowrap; margin-right: 0.25rem;">📒 Cash Book Filter:</span>

        <div>
          <select id="cb-preset" class="cb-select" dir="ltr" style="width: 160px;" title="Quick Date Range">
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="this_week">This Week (7 Days)</option>
            <option value="last_30">Last 30 Days</option>
            <option value="this_month" selected>This Month</option>
            <option value="last_month">Last Month</option>
            <option value="custom">Custom Range</option>
          </select>
        </div>

        <div style="display: flex; align-items: center; gap: 0.25rem;">
          <span style="font-size: 0.6875rem; font-weight: 700; color: var(--slate-500);">From:</span>
          <input type="date" id="cb-from" class="cb-input" dir="ltr" style="width: 128px;" value="${firstOfMonth}" />
        </div>
        <div style="display: flex; align-items: center; gap: 0.25rem;">
          <span style="font-size: 0.6875rem; font-weight: 700; color: var(--slate-500);">To:</span>
          <input type="date" id="cb-to" class="cb-input" dir="ltr" style="width: 128px;" value="${todayIso}" />
        </div>

        <button type="button" id="cb-search-btn" class="btn-primary" style="height: 33px; padding: 0 1rem; font-size: 0.75rem; font-weight: 800; cursor: pointer; white-space: nowrap;">
          🔍 Show
        </button>
        <button type="button" id="cb-reset-btn" class="btn-secondary" style="height: 33px; padding: 0 0.75rem; font-size: 0.75rem; font-weight: 700; cursor: pointer;">
          🔄 Reset
        </button>
      </div>

      <!-- Table Card -->
      <div class="cb-table-card">
        <div class="cb-table-scroll">
          <table class="cb-table">
            <thead>
              <tr>
                <th style="width: 100px;">Date</th>
                <th>Description</th>
                <th style="width: 140px; text-align: right;">Received (Rs.)</th>
                <th style="width: 140px; text-align: right;">Payment (Rs.)</th>
                <th style="width: 160px; text-align: right;">Balance (Rs.)</th>
                <th style="width: 165px;">Time Stamp</th>
              </tr>
            </thead>
            <tbody id="cb-tbody">
              <tr><td colspan="6" style="padding:3rem; text-align:center; color:var(--slate-400);">Select a date range and click Show to load Cash Book…</td></tr>
            </tbody>
          </table>
        </div>

        <!-- Footer -->
        <div class="cb-footer">
          <div id="cb-summary" style="display:flex; gap:0.5rem; flex-wrap:wrap;"></div>
          <div style="display: flex; gap: 0.5rem;">
            <button type="button" id="cb-print-btn" class="btn-secondary" style="padding: 0.45rem 0.9rem; font-size: 0.75rem; font-weight: 700; cursor: pointer; white-space: nowrap;">
              🖨️ Print Report
            </button>
            <button type="button" id="cb-excel-btn" class="btn-primary" style="padding: 0.45rem 0.9rem; font-size: 0.75rem; font-weight: 800; cursor: pointer; white-space: nowrap;">
              📊 Export to Excel (.xlsx)
            </button>
          </div>
        </div>
      </div>

    </div>
  `;

  // ── DOM refs ──────────────────────────────────────────────────────────────
  const presetSel  = container.querySelector('#cb-preset');
  const fromInput  = container.querySelector('#cb-from');
  const toInput    = container.querySelector('#cb-to');
  const searchBtn  = container.querySelector('#cb-search-btn');
  const resetBtn   = container.querySelector('#cb-reset-btn');
  const tbody      = container.querySelector('#cb-tbody');
  const summary    = container.querySelector('#cb-summary');
  const printBtn   = container.querySelector('#cb-print-btn');
  const excelBtn   = container.querySelector('#cb-excel-btn');

  // ── State ─────────────────────────────────────────────────────────────────
  let lastData = null;

  // ── Helpers ───────────────────────────────────────────────────────────────
  const fmtMoney = (val) => `Rs. ${Math.round(Number(val) || 0).toLocaleString()}`;
  const fmtMoneyRaw = (val) => Math.round(Number(val) || 0);

  const applyPreset = (preset) => {
    const now = new Date();
    const todayD = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let from = '';
    let to   = '';
    if (preset === 'today') {
      from = to = fmtLocalIso(todayD);
    } else if (preset === 'yesterday') {
      const y = new Date(todayD); y.setDate(y.getDate() - 1);
      from = to = fmtLocalIso(y);
    } else if (preset === 'this_week') {
      const s = new Date(todayD); s.setDate(s.getDate() - 6);
      from = fmtLocalIso(s); to = fmtLocalIso(todayD);
    } else if (preset === 'last_30') {
      const s = new Date(todayD); s.setDate(s.getDate() - 29);
      from = fmtLocalIso(s); to = fmtLocalIso(todayD);
    } else if (preset === 'this_month') {
      from = fmtLocalIso(new Date(todayD.getFullYear(), todayD.getMonth(), 1));
      to   = fmtLocalIso(todayD);
    } else if (preset === 'last_month') {
      from = fmtLocalIso(new Date(todayD.getFullYear(), todayD.getMonth() - 1, 1));
      to   = fmtLocalIso(new Date(todayD.getFullYear(), todayD.getMonth(), 0));
    } else {
      return; // custom — don't auto-change dates
    }
    fromInput.value = from;
    toInput.value   = to;
  };

  // ── Render table ──────────────────────────────────────────────────────────
  const renderTable = (data) => {
    lastData = data;
    const entries = data.entries || [];

    if (!entries.length && !data.opening_balance) {
      tbody.innerHTML = `<tr><td colspan="6" style="padding:3rem; text-align:center; color:var(--slate-400);">No cash book entries found for this date range.</td></tr>`;
      summary.innerHTML = '';
      return;
    }

    const rows = [];

    // Opening Balance row
    rows.push(`
      <tr class="cb-row-opening">
        <td></td>
        <td><strong>Opening Balance</strong></td>
        <td style="text-align:right;"></td>
        <td style="text-align:right;"></td>
        <td style="text-align:right; color:#1d4ed8; font-size:0.825rem;">${fmtMoney(data.opening_balance)}</td>
        <td style="color:var(--slate-400); font-size:0.6875rem;"></td>
      </tr>
    `);

    // Entry rows
    for (const e of entries) {
      const isReceived = Number(e.received || 0) > 0;
      const rowClass = isReceived ? 'cb-row-received' : 'cb-row-payment';
      const receivedCell = isReceived
        ? `<span style="color:#15803d; font-weight:800;">${fmtMoney(e.received)}</span>`
        : `<span style="color:var(--slate-300);">—</span>`;
      const paymentCell = !isReceived
        ? `<span style="color:#be123c; font-weight:800;">${fmtMoney(e.payment)}</span>`
        : `<span style="color:var(--slate-300);">—</span>`;
      const balColor = Number(e.balance) >= 0 ? '#15803d' : '#be123c';

      rows.push(`
        <tr class="${rowClass}">
          <td style="white-space:nowrap; color:var(--slate-600);">${e.entry_date || ''}</td>
          <td style="font-weight:600; color:var(--slate-800);">${e.description || ''}</td>
          <td style="text-align:right;">${receivedCell}</td>
          <td style="text-align:right;">${paymentCell}</td>
          <td style="text-align:right; color:${balColor}; font-weight:800;">${fmtMoney(e.balance)}</td>
          <td style="font-size:0.6875rem; color:var(--slate-500); white-space:nowrap;">${e.timestamp || ''}</td>
        </tr>
      `);
    }

    // SubTotal row
    rows.push(`
      <tr class="cb-row-subtotal">
        <td></td>
        <td><strong>SubTotal</strong></td>
        <td style="text-align:right; color:#15803d;">${fmtMoney(data.total_received)}</td>
        <td style="text-align:right; color:#be123c;">${fmtMoney(data.total_payment)}</td>
        <td></td>
        <td></td>
      </tr>
    `);

    // Closing Balance row
    const closingColor = Number(data.closing_balance) >= 0 ? '#15803d' : '#be123c';
    rows.push(`
      <tr class="cb-row-closing">
        <td></td>
        <td colspan="3"><strong>Closing Balance</strong></td>
        <td style="text-align:right; color:${closingColor}; font-size:0.875rem;">${fmtMoney(data.closing_balance)}</td>
        <td></td>
      </tr>
    `);

    tbody.innerHTML = rows.join('');

    // Summary pills
    summary.innerHTML = `
      <span class="cb-pill">📋 ${entries.length} Entries</span>
      <span class="cb-pill" style="background:#f0fdf4; border-color:#bbf7d0; color:#15803d;">💚 Received: ${fmtMoney(data.total_received)}</span>
      <span class="cb-pill" style="background:#fff1f2; border-color:#fecdd3; color:#be123c;">❤️ Payment: ${fmtMoney(data.total_payment)}</span>
      <span class="cb-pill" style="background:#eff6ff; border-color:#bfdbfe; color:#1d4ed8;">🏦 Closing: ${fmtMoney(data.closing_balance)}</span>
    `;
  };

  // ── Load data ─────────────────────────────────────────────────────────────
  const loadCashBook = async () => {
    tbody.innerHTML = `<tr><td colspan="6" style="padding:3rem; text-align:center; color:var(--slate-400);">Loading Cash Book…</td></tr>`;
    summary.innerHTML = '';
    try {
      const filters = {
        date_from: fromInput.value || '',
        date_to:   toInput.value   || '',
      };
      const res    = await window.pyApi.get_cash_book(JSON.stringify(filters));
      const parsed = typeof res === 'string' ? JSON.parse(res) : res;
      if (parsed && parsed.success) {
        renderTable(parsed);
      } else {
        const msg = (parsed && parsed.error) || 'Failed to load Cash Book.';
        tbody.innerHTML = `<tr><td colspan="6" style="padding:3rem; text-align:center; color:#be123c;">${msg}</td></tr>`;
        await showAlertDialog({ title: 'Cash Book Error', message: msg, type: 'warning' });
      }
    } catch (err) {
      console.error('Cash Book load error:', err);
      tbody.innerHTML = `<tr><td colspan="6" style="padding:3rem; text-align:center; color:#be123c;">Error loading Cash Book: ${err.message}</td></tr>`;
    }
  };

  // ── Build export payload from last loaded data ─────────────────────────────
  const buildExportPayload = () => {
    if (!lastData) return null;
    const dateRange = `${fromInput.value || '—'} to ${toInput.value || '—'}`;
    const entries   = lastData.entries || [];

    const rows = [
      ['', 'Opening Balance', '', '', fmtMoneyRaw(lastData.opening_balance), ''],
      ...entries.map(e => [
        e.entry_date || '',
        e.description || '',
        fmtMoneyRaw(e.received),
        fmtMoneyRaw(e.payment),
        fmtMoneyRaw(e.balance),
        e.timestamp || '',
      ]),
      ['', 'SubTotal', fmtMoneyRaw(lastData.total_received), fmtMoneyRaw(lastData.total_payment), '', ''],
      ['', 'Closing Balance', '', '', fmtMoneyRaw(lastData.closing_balance), ''],
    ];

    return {
      title: 'Detail Cash Book',
      subtitle: dateRange,
      filename_prefix: 'QDC_CashBook',
      headers: ['Date', 'Description', 'Received (Rs.)', 'Payment (Rs.)', 'Balance (Rs.)', 'Time Stamp'],
      rows,
      totals_row: null,
    };
  };

  // ── Events ────────────────────────────────────────────────────────────────
  presetSel.addEventListener('change', () => {
    applyPreset(presetSel.value);
  });

  fromInput.addEventListener('change', () => { presetSel.value = 'custom'; });
  toInput.addEventListener('change',   () => { presetSel.value = 'custom'; });

  searchBtn.addEventListener('click', loadCashBook);

  resetBtn.addEventListener('click', () => {
    presetSel.value  = 'this_month';
    fromInput.value  = firstOfMonth;
    toInput.value    = todayIso;
    lastData         = null;
    tbody.innerHTML  = `<tr><td colspan="6" style="padding:3rem; text-align:center; color:var(--slate-400);">Select a date range and click Show to load Cash Book…</td></tr>`;
    summary.innerHTML = '';
  });

  printBtn.addEventListener('click', async () => {
    const payload = buildExportPayload();
    if (!payload) {
      await showAlertDialog({ title: 'No Data', message: 'Please load the Cash Book first.', type: 'warning' });
      return;
    }
    const res    = await window.pyApi.print_report_pdf(JSON.stringify(payload));
    const parsed = typeof res === 'string' ? JSON.parse(res) : res;
    if (parsed && parsed.success && window.showToast) {
      window.showToast(`🖨️ Cash Book PDF opened: ${parsed.filename}`);
    }
  });

  excelBtn.addEventListener('click', async () => {
    const payload = buildExportPayload();
    if (!payload) {
      await showAlertDialog({ title: 'No Data', message: 'Please load the Cash Book first.', type: 'warning' });
      return;
    }
    const res    = await window.pyApi.export_report_excel(JSON.stringify(payload));
    const parsed = typeof res === 'string' ? JSON.parse(res) : res;
    if (parsed && parsed.success && window.showToast) {
      window.showToast(`📊 Cash Book Excel saved to Downloads: ${parsed.filename}`);
    }
  });

  // ── Auto-load on mount (this month) ───────────────────────────────────────
  await loadCashBook();
}
