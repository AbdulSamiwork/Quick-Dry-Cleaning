/**
 * QDC Desktop App - Accounts View Component
 * Tab 1: Expenses — Payment / Expense Entry, Ledger management, history table, PDF/Excel export.
 * Tab 2: Cash Book — Detail cash flow with Opening Balance, entries, Closing Balance.
 * Tab 3: Accounts Receivable — Customer business volume, pending amount & pcs, compare & reminders.
 */

import { showConfirmDialog, showAlertDialog } from '../common/DialogModal.js';
import { renderCashBookView } from './cashbook_view.js';
import { renderReceivableView } from './receivable_view.js';

export async function renderAccountsView(container) {
  const fmtLocalIso = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  const todayIso = fmtLocalIso(new Date());

  // ── Tab shell (wraps both Expenses & Cash Book) ────────────────────────
  container.innerHTML = `
    <style>
      .acc-tab-bar {
        display: inline-flex;
        background: var(--slate-100);
        padding: 0.25rem;
        border-radius: 0.5rem;
        gap: 0.15rem;
      }
      .acc-tab-btn {
        padding: 0.4rem 1rem;
        border-radius: 0.375rem;
        font-size: 0.75rem;
        font-weight: 800;
        border: none;
        cursor: pointer;
        background: transparent;
        color: var(--slate-500);
        transition: background 0.15s, color 0.15s;
        white-space: nowrap;
      }
      .acc-tab-btn.active {
        background: var(--primary-600);
        color: #ffffff;
      }
      .acc-tab-btn:not(.active):hover {
        background: var(--slate-200);
        color: var(--slate-700);
      }
    </style>

    <!-- Tab header bar (always visible) -->
    <div style="padding: 0.75rem 1.25rem 0 1.25rem; display: flex; align-items: center; flex-wrap: wrap; gap: 0.75rem 1rem; background: transparent;">
      <div style="display: flex; align-items: center; gap: 0.6rem;">
        <div style="width: 2.25rem; height: 2.25rem; border-radius: 0.5rem; background: var(--primary-50); border: 1px solid var(--primary-200); display: flex; align-items: center; justify-content: center; font-size: 1.125rem;">💳</div>
        <div>
          <div style="font-size: 1rem; font-weight: 800; color: var(--slate-900);">Accounts</div>
          <div style="font-size: 0.72rem; color: var(--slate-500); margin-top: 0.1rem;">Expense management, detailed cash book &amp; accounts receivable</div>
        </div>
      </div>
      <div class="acc-tab-bar" style="margin-left: auto; flex-wrap: wrap;">
        <button class="acc-tab-btn active" data-tab="expenses" id="acc-tab-expenses">💸 Expenses</button>
        <button class="acc-tab-btn" data-tab="cashbook" id="acc-tab-cashbook">📒 Cash Book</button>
        <button class="acc-tab-btn" data-tab="receivable" id="acc-tab-receivable">📌 Accounts Receivable</button>
      </div>
    </div>

    <!-- Tab content panels -->
    <div id="acc-panel-expenses" style="min-width:0;"></div>
    <div id="acc-panel-cashbook" style="display:none; min-width:0;"></div>
    <div id="acc-panel-receivable" style="display:none; min-width:0;"></div>
  `;

  const tabExpensesBtn    = container.querySelector('#acc-tab-expenses');
  const tabCashBookBtn    = container.querySelector('#acc-tab-cashbook');
  const tabReceivableBtn  = container.querySelector('#acc-tab-receivable');
  const panelExpenses     = container.querySelector('#acc-panel-expenses');
  const panelCashBook     = container.querySelector('#acc-panel-cashbook');
  const panelReceivable   = container.querySelector('#acc-panel-receivable');

  let cashBookLoaded = false;
  let receivableLoaded = false;

  const switchTab = async (tab) => {
    tabExpensesBtn.classList.toggle('active', tab === 'expenses');
    tabCashBookBtn.classList.toggle('active', tab === 'cashbook');
    tabReceivableBtn.classList.toggle('active', tab === 'receivable');

    panelExpenses.style.display = tab === 'expenses' ? '' : 'none';
    panelCashBook.style.display = tab === 'cashbook' ? '' : 'none';
    panelReceivable.style.display = tab === 'receivable' ? '' : 'none';

    if (tab === 'cashbook' && !cashBookLoaded) {
      cashBookLoaded = true;
      await renderCashBookView(panelCashBook);
    } else if (tab === 'receivable' && !receivableLoaded) {
      receivableLoaded = true;
      await renderReceivableView(panelReceivable);
    }
  };

  tabExpensesBtn.addEventListener('click', () => switchTab('expenses'));
  tabCashBookBtn.addEventListener('click', () => switchTab('cashbook'));
  tabReceivableBtn.addEventListener('click', () => switchTab('receivable'));

  // ── Now render Expenses tab content into its panel ─────────────────────
  const expContainer = panelExpenses;
  expContainer.innerHTML = `
    <style>
      .acc-root {
        padding: 0.5rem 1.25rem 1rem 1.25rem;
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        height: calc(100vh - 120px);
        box-sizing: border-box;
        overflow: hidden;
      }
      .acc-header-card {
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
      .acc-entry-card {
        background: white;
        border: 1px solid var(--slate-200);
        border-radius: 0.625rem;
        padding: 0.85rem 1rem;
        box-shadow: var(--shadow-sm);
        flex-shrink: 0;
      }
      .acc-entry-grid {
        display: grid;
        grid-template-columns: 150px minmax(220px, 1.3fr) 150px minmax(200px, 1.4fr) auto;
        gap: 0.65rem;
        align-items: end;
      }
      .acc-filter-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 0.45rem;
        align-items: center;
        padding: 0.65rem 0.9rem;
        background: var(--slate-50);
        border-bottom: 1px solid var(--slate-200);
        flex-shrink: 0;
      }
      .acc-input, .acc-select {
        height: 33px;
        width: 100%;
        box-sizing: border-box;
        padding: 0 0.6rem;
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
      .acc-input:focus, .acc-select:focus {
        border-color: var(--primary-500);
        box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.15);
      }
      .acc-table-card {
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
      .acc-table-scroll {
        flex: 1 1 0px;
        width: 100%;
        min-height: 0;
        overflow: auto;
      }
      .acc-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.75rem;
        text-align: left;
      }
      .acc-table thead th {
        position: sticky;
        top: 0;
        z-index: 2;
        background: var(--slate-50);
        border-bottom: 1.5px solid var(--slate-200);
        padding: 0.55rem 0.65rem;
        font-size: 0.6875rem;
        font-weight: 800;
        color: var(--slate-600);
        text-transform: uppercase;
        white-space: nowrap;
      }
      .acc-table tbody td {
        padding: 0.5rem 0.65rem;
        border-bottom: 1px solid var(--slate-100);
        color: var(--slate-700);
        vertical-align: middle;
      }
      .acc-table tbody tr:hover {
        background: #f8fafc;
      }
      .acc-table tfoot td {
        position: sticky;
        bottom: 0;
        z-index: 2;
        background: #ecfdf5;
        border-top: 2px solid var(--primary-300);
        padding: 0.6rem 0.65rem;
        font-size: 0.8125rem;
        font-weight: 900;
        color: var(--slate-900);
        white-space: nowrap;
      }
      .acc-footer-actions {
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
      @media (max-width: 1100px) {
        .acc-entry-grid {
          grid-template-columns: repeat(2, 1fr);
        }
      }
      @media (max-width: 750px) {
        .acc-root {
          height: auto;
          overflow-y: auto;
        }
        .acc-entry-grid {
          grid-template-columns: 1fr;
        }
      }
    </style>

    <div class="acc-root">

      <!-- Payment / Expense Entry Form Card -->
      <div class="acc-entry-card">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.6rem;">
          <span id="acc-form-mode-label" style="font-size: 0.8125rem; font-weight: 800; color: var(--slate-800);">
            New Expense / Payment Entry
          </span>
          <input type="hidden" id="acc-exp-id" value="" />
        </div>
        <form id="acc-expense-form" class="acc-entry-grid">
          <div>
            <label for="acc-exp-date" style="display: block; font-size: 0.6875rem; font-weight: 800; color: var(--slate-600); margin-bottom: 0.25rem;">Date</label>
            <input type="date" id="acc-exp-date" class="acc-input" dir="ltr" value="${todayIso}" required />
          </div>
          <div>
            <label for="acc-exp-ledger" style="display: block; font-size: 0.6875rem; font-weight: 800; color: var(--slate-600); margin-bottom: 0.25rem;">Paid To (Ledger)</label>
            <div style="display: flex; gap: 0.35rem;">
              <select id="acc-exp-ledger" class="acc-select" dir="ltr" required></select>
              <button type="button" id="acc-add-ledger-btn" class="btn-secondary" style="height: 33px; padding: 0 0.65rem; font-size: 0.72rem; font-weight: 800; white-space: nowrap; cursor: pointer;" title="Add a new expense ledger category">
                + New Ledger
              </button>
            </div>
          </div>
          <div>
            <label for="acc-exp-amount" style="display: block; font-size: 0.6875rem; font-weight: 800; color: var(--slate-600); margin-bottom: 0.25rem;">Amount (Rs.)</label>
            <input type="number" id="acc-exp-amount" class="acc-input" dir="ltr" min="1" step="any" placeholder="e.g. 500" required />
          </div>
          <div>
            <label for="acc-exp-narration" style="display: block; font-size: 0.6875rem; font-weight: 800; color: var(--slate-600); margin-bottom: 0.25rem;">Narration / Details</label>
            <input type="text" id="acc-exp-narration" class="acc-input" dir="ltr" placeholder="e.g. Tea & snacks, electricity bill, detergent..." />
          </div>
          <div style="display: flex; gap: 0.4rem;">
            <button type="submit" id="acc-save-btn" class="btn-primary" style="height: 33px; padding: 0 1rem; font-size: 0.75rem; font-weight: 800; white-space: nowrap; cursor: pointer;">
              💾 Save
            </button>
            <button type="button" id="acc-form-reset-btn" class="btn-secondary" style="height: 33px; padding: 0 0.75rem; font-size: 0.75rem; font-weight: 700; white-space: nowrap; cursor: pointer;">
              Reset
            </button>
          </div>
        </form>
      </div>

      <!-- Search & Expense History Table Card -->
      <div class="acc-table-card">
        <div class="acc-filter-bar">
          <span style="font-size: 0.75rem; font-weight: 800; color: var(--slate-700); margin-right: 0.25rem;">Search Entries:</span>
          <div style="min-width: 145px;">
            <select id="acc-filter-preset" class="acc-select" dir="ltr" title="Quick Date Range">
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
          <div style="display: flex; align-items: center; gap: 0.25rem;">
            <span style="font-size: 0.6875rem; font-weight: 700; color: var(--slate-500);">From:</span>
            <input type="date" id="acc-filter-from" class="acc-input" dir="ltr" style="width: 124px;" />
          </div>
          <div style="display: flex; align-items: center; gap: 0.25rem;">
            <span style="font-size: 0.6875rem; font-weight: 700; color: var(--slate-500);">To:</span>
            <input type="date" id="acc-filter-to" class="acc-input" dir="ltr" style="width: 124px;" />
          </div>
          <div style="min-width: 165px;">
            <select id="acc-filter-ledger" class="acc-select" dir="ltr" title="Filter by Ledger Name">
              <option value="all">Ledger: All</option>
            </select>
          </div>
          <div style="flex: 1 1 150px; min-width: 140px;">
            <input type="text" id="acc-filter-query" class="acc-input" dir="ltr" placeholder="Search narration..." />
          </div>
          <button type="button" id="acc-filter-reset-btn" class="btn-secondary" style="height: 33px; padding: 0 0.75rem; font-size: 0.75rem; font-weight: 700; cursor: pointer;">
            🔄 Reset
          </button>
        </div>

        <div class="acc-table-scroll">
          <table class="acc-table">
            <thead>
              <tr>
                <th style="width: 120px;">Actions</th>
                <th style="width: 80px;">Trans ID</th>
                <th style="width: 110px;">Date</th>
                <th>Narration</th>
                <th style="width: 200px;">Paid To (Ledger)</th>
                <th style="width: 130px; text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody id="acc-expenses-tbody">
              <tr>
                <td colspan="6" style="padding: 2.5rem; text-align: center; color: var(--slate-400);">Loading expenses...</td>
              </tr>
            </tbody>
            <tfoot id="acc-expenses-tfoot"></tfoot>
          </table>
        </div>

        <div class="acc-footer-actions">
          <div id="acc-summary-pill" style="font-size: 0.75rem; font-weight: 700; color: var(--slate-600);">
            Showing 0 entries
          </div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <button type="button" id="acc-print-btn" class="btn-secondary" style="padding: 0.45rem 0.9rem; font-size: 0.75rem; font-weight: 700; cursor: pointer;">
              🖨️ Print Report
            </button>
            <button type="button" id="acc-export-excel-btn" class="btn-primary" style="padding: 0.45rem 0.9rem; font-size: 0.75rem; font-weight: 800; cursor: pointer;">
              📊 Export to Excel (.xlsx)
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  const expIdInput = expContainer.querySelector('#acc-exp-id');
  const expDateInput = expContainer.querySelector('#acc-exp-date');
  const expLedgerSelect = expContainer.querySelector('#acc-exp-ledger');
  const expAmountInput = expContainer.querySelector('#acc-exp-amount');
  const expNarrationInput = expContainer.querySelector('#acc-exp-narration');
  const formModeLabel = expContainer.querySelector('#acc-form-mode-label');
  const saveBtn = expContainer.querySelector('#acc-save-btn');
  const formResetBtn = expContainer.querySelector('#acc-form-reset-btn');
  const addLedgerBtn = expContainer.querySelector('#acc-add-ledger-btn');
  const expenseForm = expContainer.querySelector('#acc-expense-form');

  const filterPresetSelect = expContainer.querySelector('#acc-filter-preset');
  const filterFromInput = expContainer.querySelector('#acc-filter-from');
  const filterToInput = expContainer.querySelector('#acc-filter-to');
  const filterLedgerSelect = expContainer.querySelector('#acc-filter-ledger');
  const filterQueryInput = expContainer.querySelector('#acc-filter-query');
  const filterResetBtn = expContainer.querySelector('#acc-filter-reset-btn');
  const tbody = expContainer.querySelector('#acc-expenses-tbody');
  const tfoot = expContainer.querySelector('#acc-expenses-tfoot');
  const summaryPill = expContainer.querySelector('#acc-summary-pill');
  const printBtn = expContainer.querySelector('#acc-print-btn');
  const excelBtn = expContainer.querySelector('#acc-export-excel-btn');

  let currentExpenses = [];
  let currentTotalAmount = 0;
  let debounceTimer = null;

  const fmtMoney = (val) => `Rs. ${Math.round(Number(val) || 0).toLocaleString()}`;

  const resetForm = () => {
    expIdInput.value = '';
    expDateInput.value = todayIso;
    expAmountInput.value = '';
    expNarrationInput.value = '';
    formModeLabel.textContent = 'New Expense / Payment Entry';
    saveBtn.innerHTML = '💾 Save';
  };

  const loadLedgers = async (selectedName = null) => {
    try {
      const res = await window.pyApi.get_expense_ledgers();
      const parsed = typeof res === 'string' ? JSON.parse(res) : res;
      const ledgers = (parsed && parsed.ledgers) || [];

      const prevEntryVal = selectedName || expLedgerSelect.value;
      const prevFilterVal = filterLedgerSelect.value || 'all';

      expLedgerSelect.innerHTML = ledgers.map(l => `<option value="${l.name}">${l.name}</option>`).join('');
      if (prevEntryVal && ledgers.some(l => l.name === prevEntryVal)) {
        expLedgerSelect.value = prevEntryVal;
      }

      filterLedgerSelect.innerHTML = `<option value="all">Ledger: All</option>` +
        ledgers.map(l => `<option value="${l.name}">${l.name}</option>`).join('');
      if (prevFilterVal && (prevFilterVal === 'all' || ledgers.some(l => l.name === prevFilterVal))) {
        filterLedgerSelect.value = prevFilterVal;
      }
    } catch (err) {
      console.error('loadLedgers error:', err);
    }
  };

  const renderTable = () => {
    if (!currentExpenses.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="padding: 3rem; text-align: center; color: var(--slate-400);">No expense entries found for the selected filters.</td></tr>`;
      tfoot.innerHTML = `
        <tr>
          <td>Total Entries</td><td>0</td><td colspan="3"></td>
          <td style="text-align: right;">Rs. 0</td>
        </tr>`;
      summaryPill.textContent = 'Showing 0 entries • Total: Rs. 0';
      return;
    }

    tbody.innerHTML = currentExpenses.map(exp => `
      <tr>
        <td style="white-space: nowrap;">
          <div style="display: inline-flex; gap: 0.3rem;">
            <button type="button" class="btn-acc-edit btn-secondary" data-id="${exp.id}" style="padding: 0.2rem 0.5rem; font-size: 0.6875rem; font-weight: 700; cursor: pointer;">✏️ Edit</button>
            <button type="button" class="btn-acc-del" data-id="${exp.id}" style="padding: 0.2rem 0.45rem; font-size: 0.6875rem; font-weight: 700; border-radius: 0.375rem; border: 1px solid var(--rose-200); background: var(--rose-50); color: var(--rose-700); cursor: pointer;">🗑️</button>
          </div>
        </td>
        <td style="font-weight: 800; color: var(--slate-600);">#${exp.id}</td>
        <td style="white-space: nowrap; color: var(--slate-600);">${exp.expense_date || '-'}</td>
        <td style="color: var(--slate-800); font-weight: 600;">${exp.narration || '-'}</td>
        <td>
          <span style="display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 0.6875rem; font-weight: 700; background: var(--primary-50); color: var(--primary-700); border: 1px solid var(--primary-200);">
            ${exp.ledger_name}
          </span>
        </td>
        <td style="text-align: right; font-weight: 800; color: var(--rose-600); white-space: nowrap;">${fmtMoney(exp.amount)}</td>
      </tr>
    `).join('');

    tfoot.innerHTML = `
      <tr>
        <td>Total Entries</td>
        <td>${currentExpenses.length}</td>
        <td colspan="3" style="color: var(--slate-500); font-size: 0.72rem; font-weight: 700;">Total Store Expenses</td>
        <td style="text-align: right; color: var(--rose-600);">${fmtMoney(currentTotalAmount)}</td>
      </tr>
    `;

    summaryPill.textContent = `Showing ${currentExpenses.length} expense(s) • Total: ${fmtMoney(currentTotalAmount)}`;

    tbody.querySelectorAll('.btn-acc-edit').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const target = currentExpenses.find(e => String(e.id) === String(id));
        if (!target) return;
        expIdInput.value = target.id;
        expDateInput.value = target.expense_date || todayIso;
        expLedgerSelect.value = target.ledger_name;
        expAmountInput.value = Math.round(Number(target.amount) || 0);
        expNarrationInput.value = target.narration || '';
        formModeLabel.textContent = `Editing Transaction #${target.id}`;
        saveBtn.innerHTML = '💾 Update';
        expAmountInput.focus();
      });
    });

    tbody.querySelectorAll('.btn-acc-del').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        const ok = await showConfirmDialog({
          title: 'Delete Expense Entry',
          message: `Are you sure you want to delete Expense Transaction <strong>#${id}</strong>?`,
          confirmText: 'Delete',
          type: 'danger'
        });
        if (!ok) return;
        const res = await window.pyApi.delete_expense(Number(id));
        const parsed = typeof res === 'string' ? JSON.parse(res) : res;
        if (parsed && parsed.success) {
          if (window.showToast) window.showToast(`🗑️ Expense #${id} deleted.`);
          if (String(expIdInput.value) === String(id)) resetForm();
          await loadExpenses();
        }
      });
    });
  };

  const loadExpenses = async () => {
    try {
      const res = await window.pyApi.get_expenses(JSON.stringify({
        date_from: filterFromInput.value,
        date_to: filterToInput.value,
        ledger_name: filterLedgerSelect.value,
        query: filterQueryInput.value.trim(),
      }));
      const parsed = typeof res === 'string' ? JSON.parse(res) : res;
      if (parsed && parsed.success) {
        currentExpenses = parsed.expenses || [];
        currentTotalAmount = Number(parsed.total_amount || 0);
        renderTable();
      }
    } catch (err) {
      console.error('loadExpenses error:', err);
    }
  };

  const applyFilterPreset = (preset) => {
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
      from = fmtLocalIso(new Date(today.getFullYear(), today.getMonth() - 1, 1));
      to = fmtLocalIso(new Date(today.getFullYear(), today.getMonth(), 0));
    } else if (preset !== 'all') {
      return;
    }
    filterFromInput.value = from;
    filterToInput.value = to;
    loadExpenses();
  };

  // Add New Ledger Modal (no native prompt)
  const openNewLedgerModal = () => {
    const existing = document.getElementById('new-ledger-modal');
    if (existing) existing.remove();
    const backdrop = document.createElement('div');
    backdrop.id = 'new-ledger-modal';
    backdrop.className = 'modal-backdrop';
    backdrop.style.zIndex = '10000';
    backdrop.innerHTML = `
      <div class="modal-dialog" style="max-width: 400px; width: 95%; padding: 1.25rem; background: white; border-radius: 0.75rem; box-shadow: var(--shadow-lg); border: 1px solid var(--slate-200);">
        <h3 style="font-size: 1rem; font-weight: 800; color: var(--slate-900); margin: 0 0 0.75rem 0;">Add New Expense Ledger</h3>
        <input type="text" id="new-ledger-name-input" class="acc-input" dir="ltr" placeholder="e.g. Generator Fuel, Staff Bonus..." style="margin-bottom: 1rem;" />
        <div style="display: flex; justify-content: flex-end; gap: 0.5rem;">
          <button type="button" id="btn-cancel-ledger" class="btn-secondary" style="padding: 0.45rem 0.9rem; font-size: 0.8125rem; cursor: pointer;">Cancel</button>
          <button type="button" id="btn-save-ledger" class="btn-primary" style="padding: 0.45rem 1rem; font-size: 0.8125rem; font-weight: 800; cursor: pointer;">Save Ledger</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    const input = backdrop.querySelector('#new-ledger-name-input');
    setTimeout(() => input.focus(), 40);

    const submitLedger = async () => {
      const name = input.value.trim();
      if (!name) return;
      const res = await window.pyApi.add_expense_ledger(JSON.stringify({ name }));
      const parsed = typeof res === 'string' ? JSON.parse(res) : res;
      if (parsed && parsed.success) {
        backdrop.remove();
        await loadLedgers(name);
        if (window.showToast) window.showToast(`✅ Ledger "${name}" added!`);
      } else {
        await showAlertDialog({
          title: 'Ledger Error',
          message: (parsed && parsed.error) || 'Could not add ledger.',
          type: 'warning'
        });
      }
    };

    backdrop.querySelector('#btn-save-ledger').onclick = submitLedger;
    input.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); submitLedger(); } };
    backdrop.querySelector('#btn-cancel-ledger').onclick = () => backdrop.remove();
    backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.remove(); };
  };

  addLedgerBtn.addEventListener('click', openNewLedgerModal);
  formResetBtn.addEventListener('click', resetForm);

  expenseForm.onsubmit = async (e) => {
    e.preventDefault();
    const payload = {
      id: expIdInput.value ? Number(expIdInput.value) : undefined,
      expense_date: expDateInput.value,
      ledger_name: expLedgerSelect.value,
      amount: parseFloat(expAmountInput.value || 0),
      narration: expNarrationInput.value.trim(),
    };
    const res = await window.pyApi.save_expense(JSON.stringify(payload));
    const parsed = typeof res === 'string' ? JSON.parse(res) : res;
    if (parsed && parsed.success) {
      if (window.showToast) window.showToast(payload.id ? '✅ Expense updated!' : '✅ Expense saved!');
      resetForm();
      await loadExpenses();
    } else {
      await showAlertDialog({
        title: 'Save Failed',
        message: (parsed && parsed.error) || 'Could not save expense.',
        type: 'warning'
      });
    }
  };

  filterPresetSelect.addEventListener('change', () => applyFilterPreset(filterPresetSelect.value));
  filterFromInput.addEventListener('change', () => { filterPresetSelect.value = 'custom'; loadExpenses(); });
  filterToInput.addEventListener('change', () => { filterPresetSelect.value = 'custom'; loadExpenses(); });
  filterLedgerSelect.addEventListener('change', loadExpenses);
  filterQueryInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(loadExpenses, 180);
  });
  filterResetBtn.addEventListener('click', () => {
    filterPresetSelect.value = 'all';
    filterFromInput.value = '';
    filterToInput.value = '';
    filterLedgerSelect.value = 'all';
    filterQueryInput.value = '';
    loadExpenses();
  });

  const buildExportPayload = () => ({
    title: 'Store Expenses Report',
    subtitle: `Ledger: ${filterLedgerSelect.value === 'all' ? 'All Ledgers' : filterLedgerSelect.value}`,
    filename_prefix: 'QDC_Expenses_Report',
    headers: ['Trans ID', 'Date', 'Paid To (Ledger)', 'Narration', 'Amount (Rs.)'],
    rows: currentExpenses.map(e => [
      `#${e.id}`,
      e.expense_date || '',
      e.ledger_name || '',
      e.narration || '',
      Math.round(Number(e.amount) || 0),
    ]),
    totals_row: ['Total Entries', currentExpenses.length, '', 'Total Expenses', Math.round(currentTotalAmount)],
  });

  printBtn.addEventListener('click', async () => {
    if (!currentExpenses.length) return;
    const res = await window.pyApi.print_report_pdf(JSON.stringify(buildExportPayload()));
    const parsed = typeof res === 'string' ? JSON.parse(res) : res;
    if (parsed && parsed.success && window.showToast) {
      window.showToast(`🖨️ Expense PDF opened: ${parsed.filename}`);
    }
  });

  excelBtn.addEventListener('click', async () => {
    if (!currentExpenses.length) return;
    const res = await window.pyApi.export_report_excel(JSON.stringify(buildExportPayload()));
    const parsed = typeof res === 'string' ? JSON.parse(res) : res;
    if (parsed && parsed.success && window.showToast) {
      window.showToast(`📊 Excel saved to Downloads: ${parsed.filename}`);
    }
  });

  await loadLedgers();
  await loadExpenses();
}
