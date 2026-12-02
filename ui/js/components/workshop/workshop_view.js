/**
 * QDC Desktop App - Send to Workshop View Component
 * Provides authentic dual-table transfer layout for dispatching individual garments to workshop plants,
 * managing workshop challans, and receiving processed garments back to the store.
 */

import { Icons } from '../icons.js';
import { store } from '../../store.js';
import { showConfirmDialog, showAlertDialog } from '../common/DialogModal.js';

export async function renderWorkshopView(container) {
  container.innerHTML = `
    <style>
      .ws-root-container {
        padding: 0.75rem 1rem;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        height: calc(100vh - 60px);
        box-sizing: border-box;
        overflow: hidden;
      }
      .ws-filter-bar {
        background: white;
        border: 1px solid var(--slate-200);
        border-radius: 0.5rem;
        padding: 0.45rem 0.75rem;
        display: grid;
        grid-template-columns: minmax(190px, 1.35fr) minmax(140px, 0.9fr) minmax(180px, 1.35fr) auto;
        gap: 0.5rem;
        align-items: center;
        box-shadow: var(--shadow-sm);
        flex-shrink: 0;
      }
      .ws-filter-input, .ws-filter-select {
        height: 32px;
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
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
        direction: ltr !important;
        text-align: left !important;
      }
      .ws-filter-input:focus, .ws-filter-select:focus {
        border-color: var(--primary-500);
        box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.15);
      }
      .ws-dual-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 52px minmax(0, 1fr);
        gap: 0.625rem;
        flex: 1 1 0px;
        min-height: 0;
        align-items: stretch;
        overflow: hidden;
      }
      .ws-move-controls {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 0.375rem;
        padding: 0.25rem 0;
      }
      .ws-move-spacer {
        height: 0.5rem;
      }
      @media (max-width: 1100px) {
        .ws-filter-bar {
          grid-template-columns: 1fr 1fr;
        }
      }
      @media (max-width: 900px) {
        .ws-root-container {
          height: auto;
          min-height: calc(100vh - 60px);
          overflow-y: auto;
        }
        .ws-dual-grid {
          grid-template-columns: 1fr;
          grid-template-rows: minmax(260px, 1fr) auto minmax(240px, 1fr);
          overflow: visible;
        }
        .ws-move-controls {
          flex-direction: row;
          flex-wrap: wrap;
          justify-content: center;
          padding: 0.25rem 0;
        }
        .ws-move-spacer {
          width: 0.75rem;
          height: 0;
        }
      }
      @media (max-width: 600px) {
        .ws-filter-bar {
          grid-template-columns: 1fr;
        }
      }
    </style>

    <div class="ws-root-container">
      
      <!-- Filter & Quick-Queue Bar -->
      <div class="ws-filter-bar">
        <!-- 1. Order / Barcode Search & Quick-Queue -->
        <div style="display: flex; align-items: center; gap: 0.3rem; min-width: 0;">
          <div style="position: relative; flex: 1; min-width: 0;">
            <input
              type="text"
              id="ws-filter-order"
              class="ws-filter-input"
              dir="ltr"
              placeholder="Order # / Barcode (Enter to Queue)"
              title="Search by Order # or Tag/Barcode ID, press Enter to add matching garments to queue"
              style="padding-right: 1.6rem;"
            />
            <button
              id="ws-clear-order"
              type="button"
              title="Clear Order / Barcode filter"
              style="display: none; position: absolute; right: 0.35rem; top: 50%; transform: translateY(-50%); background: none; border: none; color: var(--slate-400); cursor: pointer; font-size: 0.75rem; font-weight: 800; padding: 0 0.2rem;"
            >&times;</button>
          </div>
          <button
            id="btn-quick-queue-order"
            type="button"
            title="Add matching Order / Barcode garments to queue"
            style="height: 26px; padding: 0 0.45rem; border-radius: 0.3rem; border: 1px solid var(--primary-600); background: var(--primary-600); color: white; font-size: 0.625rem; font-weight: 800; cursor: pointer; white-space: nowrap; flex-shrink: 0; transition: background 0.15s ease;"
          >+ Queue</button>
        </div>

        <!-- 2. Services Filter Dropdown -->
        <div style="min-width: 0;">
          <select id="ws-filter-service" class="ws-filter-select" dir="ltr" title="Filter garments by service type">
            <option value="">All - Services</option>
          </select>
        </div>

        <!-- 3. Customer Name / Phone Search -->
        <div style="position: relative; min-width: 0;">
          <input
            type="text"
            id="ws-filter-customer"
            class="ws-filter-input"
            dir="ltr"
            placeholder="Filter clothes of a Customer..."
            title="Filter garments by customer name or phone"
            style="padding-right: 1.6rem;"
          />
          <button
            id="ws-clear-customer"
            type="button"
            title="Clear Customer filter"
            style="display: none; position: absolute; right: 0.35rem; top: 50%; transform: translateY(-50%); background: none; border: none; color: var(--slate-400); cursor: pointer; font-size: 0.75rem; font-weight: 800; padding: 0 0.2rem;"
          >&times;</button>
        </div>

        <!-- 4. Due Date Filter + Reset -->
        <div style="display: flex; align-items: center; gap: 0.3rem; flex-wrap: nowrap;">
          <span style="font-size: 0.6875rem; font-weight: 700; color: var(--slate-600); white-space: nowrap;">Due:</span>
          <input
            type="date"
            id="ws-filter-due-date"
            class="ws-filter-input"
            dir="ltr"
            title="Filter garments by Due Date"
            style="width: 132px; padding: 0 0.4rem;"
          />
          <button
            id="ws-reset-all-filters"
            type="button"
            title="Reset all filters"
            style="display: none; height: 32px; padding: 0 0.55rem; border-radius: 0.375rem; border: 1.5px solid #fecdd3; background: #fff1f2; color: #be123c; font-size: 0.6875rem; font-weight: 800; cursor: pointer; white-space: nowrap; flex-shrink: 0;"
          >Reset</button>
        </div>
      </div>

      <!-- Top Actions Bar -->
      <div style="background: white; border: 1px solid var(--slate-200); border-radius: 0.5rem; padding: 0.5rem 0.875rem; display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; box-shadow: var(--shadow-sm); flex-shrink: 0;">
        
        <!-- Left: Return Cloth Control -->
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <label style="display: flex; align-items: center; gap: 0.35rem; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); cursor: pointer; user-select: none;">
            <input type="checkbox" id="chk-return-mode" style="cursor: pointer; accent-color: #ef4444;" />
            <span>Return Cloth</span>
          </label>
          <button id="btn-return-cloth" type="button" style="background: #f87171; border: 1px solid #ef4444; color: white; padding: 0.25rem 0.75rem; border-radius: 0.375rem; font-size: 0.75rem; font-weight: 800; cursor: pointer; display: flex; align-items: center; gap: 0.25rem; transition: background 0.15s ease;" title="Receive selected processed garments back from workshop">
            <span>Return</span>
          </button>
          <button id="btn-return-and-whatsapp" type="button" style="display: none; background: #25D366; border: 1px solid #1ebe5d; color: white; padding: 0.25rem 0.75rem; border-radius: 0.375rem; font-size: 0.75rem; font-weight: 800; cursor: pointer; align-items: center; gap: 0.3rem; box-shadow: 0 2px 4px rgba(37,211,102,0.25); transition: background 0.15s ease;" title="Receive garments, mark ready, and automatically send WhatsApp ready alert to customers">
            <span>💬 Receive, Mark Ready &amp; WhatsApp Alert</span>
          </button>
        </div>

        <!-- Middle: Printing Options & Workshop Selector (Send mode only) -->
        <div id="ws-send-only-middle" style="display: flex; align-items: center; gap: 0.875rem; flex-wrap: wrap;">
          <label style="display: flex; align-items: center; gap: 0.35rem; font-size: 0.75rem; font-weight: 600; color: var(--slate-700); cursor: pointer; user-select: none;">
            <input type="checkbox" id="chk-print-sticker" style="cursor: pointer; accent-color: var(--primary-600);" />
            <span>Print Sticker</span>
          </label>
          <label style="display: flex; align-items: center; gap: 0.35rem; font-size: 0.75rem; font-weight: 600; color: var(--slate-700); cursor: pointer; user-select: none;">
            <input type="checkbox" id="chk-print-workshop-note" checked style="cursor: pointer; accent-color: var(--primary-600);" />
            <span>Print Workshop Note</span>
          </label>

          <div style="display: flex; align-items: center; gap: 0.35rem;">
            <span style="font-size: 0.75rem; font-weight: 700; color: var(--slate-600); white-space: nowrap;">Select Workshop:</span>
            <select id="select-workshop" style="height: 30px; padding: 0 0.5rem; border-radius: 0.375rem; border: 1.5px solid var(--slate-300); font-size: 0.75rem; font-weight: 700; color: var(--slate-800); background: white; outline: none; cursor: pointer; max-width: 250px;">
              <option value="Main Plant / Central Workshop">Loading workshops...</option>
            </select>
          </div>
        </div>

        <!-- Right: Send Actions (Send mode only) -->
        <div id="ws-send-only-actions" style="display: flex; align-items: center; gap: 0.5rem;">
          <button id="btn-send-and-print" type="button" style="background: #475569; border: 1px solid #334155; color: white; padding: 0.35rem 0.875rem; border-radius: 0.375rem; font-size: 0.75rem; font-weight: 800; cursor: pointer; display: flex; align-items: center; gap: 0.375rem; box-shadow: var(--shadow-sm); transition: background 0.15s ease;">
            <span>🖨️ Send &amp; Print</span>
          </button>
          <button id="btn-send-only" type="button" style="background: #64748b; border: 1px solid #475569; color: white; padding: 0.35rem 0.875rem; border-radius: 0.375rem; font-size: 0.75rem; font-weight: 800; cursor: pointer; display: flex; align-items: center; gap: 0.375rem; box-shadow: var(--shadow-sm); transition: background 0.15s ease;">
            <span>📤 Send</span>
          </button>
        </div>
      </div>

      <!-- Counter Badges & Grey Header Banner -->
      <div style="display: grid; grid-template-columns: 60px 1fr 60px; gap: 0.625rem; align-items: center; flex-shrink: 0;">
        <!-- Left Count Badge -->
        <div id="badge-left-count" style="height: 38px; background: #94a3b8; border: 2px solid #64748b; border-radius: 0.375rem; display: flex; align-items: center; justify-content: center; font-size: 1.0625rem; font-weight: 900; color: white; box-shadow: inset 0 1px 2px rgba(0,0,0,0.2);">
          --
        </div>

        <!-- Center Banner -->
        <div id="banner-workshop-title" style="height: 38px; background: #64748b; border-radius: 0.375rem; display: flex; align-items: center; justify-content: space-between; padding: 0 1rem; color: white; font-weight: 800; font-size: 0.8125rem; letter-spacing: 0.03em;">
          <span id="banner-text-left">📦 CLOTH PENDING TO BE SENT TO WORKSHOP</span>
          <span id="banner-text-right" style="font-size: 0.6875rem; font-weight: 600; opacity: 0.9;">Select garments and click Move to queue dispatch</span>
        </div>

        <!-- Right Count Badge -->
        <div id="badge-right-count" style="height: 38px; background: #94a3b8; border: 2px solid #64748b; border-radius: 0.375rem; display: flex; align-items: center; justify-content: center; font-size: 1.0625rem; font-weight: 900; color: white; box-shadow: inset 0 1px 2px rgba(0,0,0,0.2);">
          0
        </div>
      </div>

      <!-- Main Transfer Dual-Table Grid (Fully Fluid & Responsive) -->
      <div class="ws-dual-grid">
        
        <!-- Left Table Container: Pending Available Cloth -->
        <div style="background: white; border: 1.5px solid var(--slate-300); border-radius: 0.5rem; display: flex; flex-direction: column; overflow: hidden; box-shadow: var(--shadow-sm); min-width: 0; height: 100%;">
          <div style="padding: 0.4rem 0.75rem; background: var(--slate-100); border-bottom: 1px solid var(--slate-200); font-size: 0.6875rem; font-weight: 800; color: var(--slate-700); display: flex; align-items: center; justify-content: space-between; flex-shrink: 0;">
            <span id="left-table-header-title">Pending Garments Available</span>
            <span id="left-table-selected-stat" style="font-size: 0.625rem; color: var(--slate-500); font-weight: 700;">0 selected</span>
          </div>
          <div style="flex: 1 1 0px; min-height: 0; overflow-y: auto; overflow-x: auto; background: white;">
            <table style="width: 100%; border-collapse: collapse; font-size: 0.6875rem; text-align: left;">
              <thead>
                <tr style="background: var(--slate-50); border-bottom: 1.5px solid var(--slate-200); position: sticky; top: 0; z-index: 2;">
                  <th style="padding: 0.4rem 0.25rem; width: 26px; text-align: center;">
                    <input type="checkbox" id="chk-select-all-left" style="cursor: pointer; accent-color: var(--primary-600);" />
                  </th>
                  <th style="padding: 0.4rem 0.35rem; font-weight: 800; color: var(--slate-700); width: 48px;">Order #</th>
                  <th style="padding: 0.4rem 0.35rem; font-weight: 800; color: var(--slate-700); width: 62px;">Date</th>
                  <th style="padding: 0.4rem 0.35rem; font-weight: 800; color: var(--slate-700); width: 74px;">Tag ID</th>
                  <th style="padding: 0.4rem 0.4rem; font-weight: 800; color: var(--slate-700);">Customer Name</th>
                  <th style="padding: 0.4rem 0.4rem; font-weight: 800; color: var(--slate-700);">Cloth Item</th>
                  <th style="padding: 0.4rem 0.25rem; font-weight: 800; color: var(--slate-700); width: 38px; text-align: center;">Serv</th>
                </tr>
              </thead>
              <tbody id="left-table-tbody">
                <tr>
                  <td colspan="7" style="padding: 2rem; text-align: center; color: var(--slate-400); font-size: 0.75rem;">
                    Loading pending garments...
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Center Move Controls -->
        <div class="ws-move-controls">
          <span style="font-size: 0.5rem; font-weight: 800; color: var(--slate-500); text-transform: uppercase; text-align: center; line-height: 1;">Move<br/>Sel</span>
          <button id="btn-move-selected-right" type="button" style="width: 38px; height: 28px; background: #0ea5e9; border: 1px solid #0284c7; color: white; border-radius: 0.375rem; font-size: 0.9375rem; font-weight: 900; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-sm); transition: transform 0.1s ease;" title="Move selected to right queue">
            &gt;
          </button>
          <button id="btn-move-selected-left" type="button" style="width: 38px; height: 28px; background: #0ea5e9; border: 1px solid #0284c7; color: white; border-radius: 0.375rem; font-size: 0.9375rem; font-weight: 900; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-sm); transition: transform 0.1s ease;" title="Move selected back to left available">
            &lt;
          </button>

          <div class="ws-move-spacer"></div>

          <span style="font-size: 0.5rem; font-weight: 800; color: var(--slate-500); text-transform: uppercase; text-align: center; line-height: 1;">Move<br/>All</span>
          <button id="btn-move-all-right" type="button" style="width: 38px; height: 28px; background: #0284c7; border: 1px solid #0369a1; color: white; border-radius: 0.375rem; font-size: 0.9375rem; font-weight: 900; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-sm); transition: transform 0.1s ease;" title="Move ALL to right queue">
            &gt;&gt;
          </button>
          <button id="btn-move-all-left" type="button" style="width: 38px; height: 28px; background: #0284c7; border: 1px solid #0369a1; color: white; border-radius: 0.375rem; font-size: 0.9375rem; font-weight: 900; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-sm); transition: transform 0.1s ease;" title="Move ALL back to left available">
            &lt;&lt;
          </button>
        </div>

        <!-- Right Table Container: Selected Cloth to be Sent / Returned -->
        <div style="background: white; border: 1.5px solid var(--slate-300); border-radius: 0.5rem; display: flex; flex-direction: column; overflow: hidden; box-shadow: var(--shadow-sm); min-width: 0; height: 100%;">
          <div style="padding: 0.4rem 0.75rem; background: var(--slate-100); border-bottom: 1px solid var(--slate-200); font-size: 0.6875rem; font-weight: 800; color: var(--slate-700); display: flex; align-items: center; justify-content: space-between; flex-shrink: 0;">
            <span id="right-table-header-title">Queue to Send to Workshop</span>
            <span id="right-table-selected-stat" style="font-size: 0.625rem; color: var(--slate-500); font-weight: 700;">0 queued</span>
          </div>

          <!-- Empty State Cyan Banner (Shown when right queue is 0) -->
          <div id="right-empty-banner" style="background: #0284c7; color: white; padding: 0.45rem 0.75rem; font-size: 0.75rem; font-weight: 800; text-align: center; letter-spacing: 0.02em; flex-shrink: 0;">
            There are no pending cloth to be send to workshop
          </div>

          <div style="flex: 1 1 0px; min-height: 0; overflow-y: auto; overflow-x: auto; background: #f8fafc;" id="right-table-scroll-container">
            <table id="right-table-main" style="width: 100%; border-collapse: collapse; font-size: 0.6875rem; text-align: left; display: none;">
              <thead>
                <tr style="background: var(--slate-50); border-bottom: 1.5px solid var(--slate-200); position: sticky; top: 0; z-index: 2;">
                  <th style="padding: 0.4rem 0.25rem; width: 26px; text-align: center;">
                    <input type="checkbox" id="chk-select-all-right" style="cursor: pointer; accent-color: var(--primary-600);" />
                  </th>
                  <th style="padding: 0.4rem 0.35rem; font-weight: 800; color: var(--slate-700); width: 48px;">Order #</th>
                  <th style="padding: 0.4rem 0.35rem; font-weight: 800; color: var(--slate-700); width: 62px;">Date</th>
                  <th style="padding: 0.4rem 0.35rem; font-weight: 800; color: var(--slate-700); width: 74px;">Tag ID</th>
                  <th style="padding: 0.4rem 0.4rem; font-weight: 800; color: var(--slate-700);">Customer Name</th>
                  <th style="padding: 0.4rem 0.4rem; font-weight: 800; color: var(--slate-700);">Cloth Item</th>
                  <th style="padding: 0.4rem 0.25rem; font-weight: 800; color: var(--slate-700); width: 38px; text-align: center;">Serv</th>
                </tr>
              </thead>
              <tbody id="right-table-tbody"></tbody>
            </table>
          </div>
        </div>

      </div>

      <!-- Bottom Info Bar -->
      <div style="font-size: 0.6875rem; color: var(--slate-500); display: flex; align-items: center; justify-content: space-between; padding: 0.2rem 0.5rem; border-top: 1px solid var(--slate-200); flex-shrink: 0;">
        <span>${(window.__qdcStoreInfo && window.__qdcStoreInfo.store_name) || 'Quick Dry Cleaning'} &bull; Plant Dispatch &amp; Delivery Challan Module</span>
        <span id="footer-summary-text">Ready for dispatch</span>
      </div>

    </div>
  `;

  // ─────────────────────────────────────────────────────────────────────────
  // State & Data Stores
  // ─────────────────────────────────────────────────────────────────────────
  let isReturnMode = false;
  let availableItems = []; // Left list
  let selectedToSendItems = []; // Right list
  const leftCheckedKeys = new Set();
  const rightCheckedKeys = new Set();

  // Filter State
  let filterOrderQuery = '';
  let filterService = '';
  let filterCustomerQuery = '';
  let filterDueDate = '';

  const filterOrderInput = container.querySelector('#ws-filter-order');
  const clearOrderBtn = container.querySelector('#ws-clear-order');
  const btnQuickQueueOrder = container.querySelector('#btn-quick-queue-order');
  const filterServiceSelect = container.querySelector('#ws-filter-service');
  const filterCustomerInput = container.querySelector('#ws-filter-customer');
  const clearCustomerBtn = container.querySelector('#ws-clear-customer');
  const filterDueDateInput = container.querySelector('#ws-filter-due-date');
  const resetAllFiltersBtn = container.querySelector('#ws-reset-all-filters');
  const rightHeaderTitle = container.querySelector('#right-table-header-title');
  const sendOnlyMiddle = container.querySelector('#ws-send-only-middle');
  const sendOnlyActions = container.querySelector('#ws-send-only-actions');

  const leftBadgeEl = container.querySelector('#badge-left-count');
  const rightBadgeEl = container.querySelector('#badge-right-count');
  const leftTbody = container.querySelector('#left-table-tbody');
  const rightTbody = container.querySelector('#right-table-tbody');
  const rightTableMain = container.querySelector('#right-table-main');
  const rightEmptyBanner = container.querySelector('#right-empty-banner');
  const leftSelectedStat = container.querySelector('#left-table-selected-stat');
  const rightSelectedStat = container.querySelector('#right-table-selected-stat');
  const chkSelectAllLeft = container.querySelector('#chk-select-all-left');
  const chkSelectAllRight = container.querySelector('#chk-select-all-right');
  const bannerTitle = container.querySelector('#banner-workshop-title');
  const bannerTextLeft = container.querySelector('#banner-text-left');
  const bannerTextRight = container.querySelector('#banner-text-right');
  const leftHeaderTitle = container.querySelector('#left-table-header-title');
  const selectWorkshop = container.querySelector('#select-workshop');
  const footerSummary = container.querySelector('#footer-summary-text');

  // Format date helper: YYYY-MM-DD -> DD Mon YYYY
  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    } catch {
      return dateStr;
    }
  };

  // Service tag badge styling
  const renderServiceBadge = (code) => {
    const c = (code || 'DC').toUpperCase();
    let bg = '#dcfce7';
    let text = '#15803d';
    if (c === 'WI') {
      bg = '#e0f2fe';
      text = '#0369a1';
    } else if (c === 'SI') {
      bg = '#ffedd5';
      text = '#c2410c';
    }
    return `<span style="font-size: 0.625rem; font-weight: 900; background: ${bg}; color: ${text}; padding: 1px 4px; border-radius: 3px;">${c}</span>`;
  };

  // Filter helper for left table
  const getFilteredAvailableItems = () => {
    const oq = filterOrderQuery.trim().toLowerCase().replace(/\*/g, '');
    const sq = filterService.trim().toLowerCase();
    const cq = filterCustomerQuery.trim().toLowerCase();
    const dq = filterDueDate.trim();

    return availableItems.filter(it => {
      if (oq) {
        const orderNo = String(it.order_no || '').toLowerCase();
        const tagCode = String(it.tag_code || '').toLowerCase().replace(/\*/g, '');
        if (!orderNo.includes(oq) && !tagCode.includes(oq)) return false;
      }
      if (sq) {
        const sCode = String(it.service_code || '').toLowerCase();
        const sName = String(it.service_name || '').toLowerCase();
        if (sCode !== sq && sName !== sq) return false;
      }
      if (cq) {
        const cName = String(it.customer_name || '').toLowerCase();
        const cPhone = String(it.customer_phone || '').toLowerCase();
        if (!cName.includes(cq) && !cPhone.includes(cq)) return false;
      }
      if (dq) {
        const itemDue = String(it.due_date || '').slice(0, 10);
        if (itemDue !== dq) return false;
      }
      return true;
    });
  };

  const syncFilterButtonsVisibility = () => {
    if (clearOrderBtn) clearOrderBtn.style.display = filterOrderQuery ? 'inline-block' : 'none';
    if (clearCustomerBtn) clearCustomerBtn.style.display = filterCustomerQuery ? 'inline-block' : 'none';
    const hasAnyFilter = Boolean(filterOrderQuery || filterService || filterCustomerQuery || filterDueDate);
    if (resetAllFiltersBtn) resetAllFiltersBtn.style.display = hasAnyFilter ? 'inline-flex' : 'none';
  };

  // Render left table rows
  const renderLeftTable = () => {
    syncFilterButtonsVisibility();
    const filteredItems = getFilteredAvailableItems();
    const hasFilter = Boolean(filterOrderQuery || filterService || filterCustomerQuery || filterDueDate);
    const filteredSelectedCount = filteredItems.filter(it => leftCheckedKeys.has(it.piece_key)).length;

    leftBadgeEl.textContent = filteredItems.length;
    leftSelectedStat.textContent = hasFilter
      ? `${filteredItems.length} of ${availableItems.length} shown (${leftCheckedKeys.size} selected)`
      : `${leftCheckedKeys.size} selected`;
    chkSelectAllLeft.checked = filteredItems.length > 0 && filteredSelectedCount === filteredItems.length;

    if (filteredItems.length === 0) {
      leftTbody.innerHTML = `
        <tr>
          <td colspan="7" style="padding: 3rem 1rem; text-align: center; color: var(--slate-400); font-size: 0.75rem;">
            ${hasFilter
              ? 'No garments match the active filters.'
              : (isReturnMode ? 'No garments are currently at the workshop.' : 'No garments pending to be sent to workshop.')}
          </td>
        </tr>
      `;
      return;
    }

    leftTbody.innerHTML = filteredItems.map(it => {
      const isChecked = leftCheckedKeys.has(it.piece_key);
      return `
        <tr class="workshop-row-left" data-key="${it.piece_key}" style="border-bottom: 1px solid var(--slate-200); background: ${isChecked ? '#f0fdf4' : 'white'}; cursor: pointer; transition: background 0.1s ease;">
          <td style="padding: 0.35rem 0.25rem; width: 26px; text-align: center;" onclick="event.stopPropagation();">
            <input type="checkbox" class="chk-row-left" data-key="${it.piece_key}" ${isChecked ? 'checked' : ''} style="cursor: pointer; accent-color: var(--primary-600);" />
          </td>
          <td style="padding: 0.35rem 0.35rem; font-weight: 800; color: var(--slate-900); width: 48px; white-space: nowrap;">
            ${it.order_no}
          </td>
          <td style="padding: 0.35rem 0.35rem; color: var(--slate-600); white-space: nowrap; font-size: 0.625rem; width: 62px;" title="${it.due_date ? `Due: ${formatDate(it.due_date)}` : ''}">
            <div>${formatDate(it.order_date)}</div>
            ${it.due_date ? `<div style="font-size: 0.5625rem; color: var(--primary-700); font-weight: 700;">Due: ${formatDate(it.due_date)}</div>` : ''}
          </td>
          <td style="padding: 0.35rem 0.35rem; font-family: monospace; font-size: 0.625rem; font-weight: 700; color: var(--slate-800); white-space: nowrap; width: 74px;">
            ${it.tag_code}
          </td>
          <td style="padding: 0.35rem 0.4rem; font-weight: 700; color: var(--slate-800); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 105px;" title="${it.customer_name}">
            ${it.customer_name}
          </td>
          <td style="padding: 0.35rem 0.4rem; color: var(--slate-700); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 105px;" title="${it.item_name}">
            ${it.item_name}
          </td>
          <td style="padding: 0.35rem 0.25rem; text-align: center; width: 38px;">
            ${renderServiceBadge(it.service_code)}
          </td>
        </tr>
      `;
    }).join('');

    // Attach listeners
    leftTbody.querySelectorAll('.chk-row-left').forEach(cb => {
      cb.addEventListener('change', (e) => {
        const key = cb.getAttribute('data-key');
        if (cb.checked) leftCheckedKeys.add(key);
        else leftCheckedKeys.delete(key);
        renderLeftTable();
      });
    });

    leftTbody.querySelectorAll('.workshop-row-left').forEach(tr => {
      tr.addEventListener('click', () => {
        const key = tr.getAttribute('data-key');
        if (leftCheckedKeys.has(key)) leftCheckedKeys.delete(key);
        else leftCheckedKeys.add(key);
        renderLeftTable();
      });
    });
  };

  // Render right table rows
  const renderRightTable = () => {
    rightBadgeEl.textContent = selectedToSendItems.length;
    rightSelectedStat.textContent = `${selectedToSendItems.length} queued (${rightCheckedKeys.size} selected)`;
    chkSelectAllRight.checked = selectedToSendItems.length > 0 && rightCheckedKeys.size === selectedToSendItems.length;

    if (selectedToSendItems.length === 0) {
      rightEmptyBanner.style.display = 'block';
      rightTableMain.style.display = 'none';
      footerSummary.textContent = `0 garments selected for dispatch`;
      return;
    }

    rightEmptyBanner.style.display = 'none';
    rightTableMain.style.display = 'table';
    footerSummary.textContent = `${selectedToSendItems.length} garments queued to send to ${selectWorkshop.value}`;

    rightTbody.innerHTML = selectedToSendItems.map(it => {
      const isChecked = rightCheckedKeys.has(it.piece_key);
      return `
        <tr class="workshop-row-right" data-key="${it.piece_key}" style="border-bottom: 1px solid var(--slate-200); background: ${isChecked ? '#f0f9ff' : 'white'}; cursor: pointer; transition: background 0.1s ease;">
          <td style="padding: 0.35rem 0.25rem; width: 26px; text-align: center;" onclick="event.stopPropagation();">
            <input type="checkbox" class="chk-row-right" data-key="${it.piece_key}" ${isChecked ? 'checked' : ''} style="cursor: pointer; accent-color: var(--primary-600);" />
          </td>
          <td style="padding: 0.35rem 0.35rem; font-weight: 800; color: var(--slate-900); width: 48px; white-space: nowrap;">
            ${it.order_no}
          </td>
          <td style="padding: 0.35rem 0.35rem; color: var(--slate-600); white-space: nowrap; font-size: 0.625rem; width: 62px;">
            ${formatDate(it.order_date)}
          </td>
          <td style="padding: 0.35rem 0.35rem; font-family: monospace; font-size: 0.625rem; font-weight: 700; color: var(--slate-800); white-space: nowrap; width: 74px;">
            ${it.tag_code}
          </td>
          <td style="padding: 0.35rem 0.4rem; font-weight: 700; color: var(--slate-800); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 105px;" title="${it.customer_name}">
            ${it.customer_name}
          </td>
          <td style="padding: 0.35rem 0.4rem; color: var(--slate-700); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 105px;" title="${it.item_name}">
            ${it.item_name}
          </td>
          <td style="padding: 0.35rem 0.25rem; text-align: center; width: 38px;">
            ${renderServiceBadge(it.service_code)}
          </td>
        </tr>
      `;
    }).join('');

    // Attach listeners
    rightTbody.querySelectorAll('.chk-row-right').forEach(cb => {
      cb.addEventListener('change', (e) => {
        const key = cb.getAttribute('data-key');
        if (cb.checked) rightCheckedKeys.add(key);
        else rightCheckedKeys.delete(key);
        renderRightTable();
      });
    });

    rightTbody.querySelectorAll('.workshop-row-right').forEach(tr => {
      tr.addEventListener('click', () => {
        const key = tr.getAttribute('data-key');
        if (rightCheckedKeys.has(key)) rightCheckedKeys.delete(key);
        else rightCheckedKeys.add(key);
        renderRightTable();
      });
    });
  };

  // Load items from SQLite via pyApi
  const loadData = async () => {
    try {
      leftTbody.innerHTML = `<tr><td colspan="7" style="padding:2rem;text-align:center;color:var(--slate-400);">Fetching records...</td></tr>`;
      
      let res;
      if (isReturnMode) {
        res = await window.pyApi.get_workshop_sent_items();
      } else {
        res = await window.pyApi.get_workshop_pending_items();
      }

      const parsed = typeof res === 'string' ? JSON.parse(res) : res;
      if (parsed && parsed.success && Array.isArray(parsed.items)) {
        availableItems = parsed.items;
      } else {
        availableItems = [];
      }

      selectedToSendItems = [];
      leftCheckedKeys.clear();
      rightCheckedKeys.clear();

      renderLeftTable();
      renderRightTable();
    } catch (err) {
      console.error('Failed to load workshop items:', err);
      if (window.showToast) window.showToast('Failed to load garments: ' + err.message);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Transfer Control Handlers
  // ─────────────────────────────────────────────────────────────────────────
  // Move selected to right
  const moveSelectedRight = () => {
    if (leftCheckedKeys.size === 0) {
      if (window.showToast) window.showToast('Please select at least one garment from the left list.');
      return;
    }
    const toMove = availableItems.filter(it => leftCheckedKeys.has(it.piece_key));
    availableItems = availableItems.filter(it => !leftCheckedKeys.has(it.piece_key));
    selectedToSendItems.push(...toMove);
    leftCheckedKeys.clear();
    renderLeftTable();
    renderRightTable();
  };

  // Move selected to left
  const moveSelectedLeft = () => {
    if (rightCheckedKeys.size === 0) {
      if (window.showToast) window.showToast('Please select at least one garment from the right queue.');
      return;
    }
    const toMove = selectedToSendItems.filter(it => rightCheckedKeys.has(it.piece_key));
    selectedToSendItems = selectedToSendItems.filter(it => !rightCheckedKeys.has(it.piece_key));
    availableItems.push(...toMove);
    rightCheckedKeys.clear();
    renderLeftTable();
    renderRightTable();
  };

  // Move all (currently filtered) to right
  const moveAllRight = () => {
    const filtered = getFilteredAvailableItems();
    if (filtered.length === 0) return;
    const filteredKeys = new Set(filtered.map(it => it.piece_key));
    availableItems = availableItems.filter(it => !filteredKeys.has(it.piece_key));
    selectedToSendItems.push(...filtered);
    filteredKeys.forEach(k => leftCheckedKeys.delete(k));
    renderLeftTable();
    renderRightTable();
  };

  // Move all to left
  const moveAllLeft = () => {
    if (selectedToSendItems.length === 0) return;
    availableItems.push(...selectedToSendItems);
    selectedToSendItems = [];
    rightCheckedKeys.clear();
    renderLeftTable();
    renderRightTable();
  };

  container.querySelector('#btn-move-selected-right').addEventListener('click', moveSelectedRight);
  container.querySelector('#btn-move-selected-left').addEventListener('click', moveSelectedLeft);
  container.querySelector('#btn-move-all-right').addEventListener('click', moveAllRight);
  container.querySelector('#btn-move-all-left').addEventListener('click', moveAllLeft);

  // Master Checkboxes
  chkSelectAllLeft.addEventListener('change', () => {
    const filtered = getFilteredAvailableItems();
    if (chkSelectAllLeft.checked) {
      filtered.forEach(it => leftCheckedKeys.add(it.piece_key));
    } else {
      filtered.forEach(it => leftCheckedKeys.delete(it.piece_key));
    }
    renderLeftTable();
  });

  chkSelectAllRight.addEventListener('change', () => {
    if (chkSelectAllRight.checked) {
      selectedToSendItems.forEach(it => rightCheckedKeys.add(it.piece_key));
    } else {
      rightCheckedKeys.clear();
    }
    renderRightTable();
  });

  // ─────────────────────────────────────────────────────────────────────────
  // Return Mode Toggle
  // ─────────────────────────────────────────────────────────────────────────
  const chkReturnMode = container.querySelector('#chk-return-mode');
  const btnReturnCloth = container.querySelector('#btn-return-cloth');
  const btnReturnAndWhatsapp = container.querySelector('#btn-return-and-whatsapp');
  chkReturnMode.addEventListener('change', () => {
    isReturnMode = chkReturnMode.checked;
    if (isReturnMode) {
      bannerTitle.style.background = '#dc2626';
      bannerTextLeft.textContent = '🔄 RECEIVE / RETURN CLOTH FROM WORKSHOP';
      bannerTextRight.textContent = 'Move or select processed garments to mark ready for pickup';
      leftHeaderTitle.textContent = 'Garments Currently at Workshop';
      if (rightHeaderTitle) rightHeaderTitle.textContent = 'Queue to Receive from Workshop';
      if (rightEmptyBanner) rightEmptyBanner.textContent = 'Move garments here (or select on left) to receive from workshop';
      if (sendOnlyMiddle) sendOnlyMiddle.style.display = 'none';
      if (sendOnlyActions) sendOnlyActions.style.display = 'none';
      if (btnReturnCloth) {
        btnReturnCloth.style.background = '#16a34a';
        btnReturnCloth.style.borderColor = '#15803d';
        btnReturnCloth.innerHTML = '<span>📥 Receive &amp; Mark Ready</span>';
      }
      if (btnReturnAndWhatsapp) {
        btnReturnAndWhatsapp.style.display = 'inline-flex';
      }
    } else {
      bannerTitle.style.background = '#64748b';
      bannerTextLeft.textContent = '📦 CLOTH PENDING TO BE SENT TO WORKSHOP';
      bannerTextRight.textContent = 'Select garments and click Move to queue dispatch';
      leftHeaderTitle.textContent = 'Pending Garments Available';
      if (rightHeaderTitle) rightHeaderTitle.textContent = 'Queue to Send to Workshop';
      if (rightEmptyBanner) rightEmptyBanner.textContent = 'There are no pending cloth to be send to workshop';
      if (sendOnlyMiddle) sendOnlyMiddle.style.display = 'flex';
      if (sendOnlyActions) sendOnlyActions.style.display = 'flex';
      if (btnReturnCloth) {
        btnReturnCloth.style.background = '#f87171';
        btnReturnCloth.style.borderColor = '#ef4444';
        btnReturnCloth.innerHTML = '<span>Return</span>';
      }
      if (btnReturnAndWhatsapp) {
        btnReturnAndWhatsapp.style.display = 'none';
      }
    }
    loadData();
  });

  // Shared Return / Receive handler (with optional automatic WhatsApp Ready Alert)
  const executeReturnFromWorkshop = async (sendWhatsapp = false) => {
    const targetItems = selectedToSendItems.length > 0
      ? selectedToSendItems
      : (isReturnMode && leftCheckedKeys.size > 0
          ? availableItems.filter(it => leftCheckedKeys.has(it.piece_key))
          : []);
    if (targetItems.length === 0) {
      if (window.showToast) window.showToast('Please select or queue garments to return/receive.');
      return;
    }

    const uniqueItemIds = Array.from(new Set(targetItems.map(it => it.item_id)));
    const confirmed = await showConfirmDialog({
      title: sendWhatsapp ? 'Receive Garments & Send WhatsApp Alert' : 'Receive Garments from Workshop',
      message: sendWhatsapp
        ? `Receive <strong>${targetItems.length}</strong> processed garment piece(s), mark them <strong>Ready for Pickup</strong>, and automatically send WhatsApp alerts to the customers?`
        : `Receive <strong>${targetItems.length}</strong> processed garment piece(s) back from workshop? This will update their status to <strong>Ready for Pickup</strong>.`,
      confirmText: sendWhatsapp ? 'Receive & Send WhatsApp' : 'Receive & Mark Ready',
      type: 'primary',
      icon: sendWhatsapp ? '💬' : '📥'
    });
    if (!confirmed) {
      return;
    }

    if (btnReturnCloth) btnReturnCloth.disabled = true;
    if (btnReturnAndWhatsapp) btnReturnAndWhatsapp.disabled = true;
    try {
      const res = await window.pyApi.return_from_workshop(JSON.stringify({
        item_ids: uniqueItemIds,
        send_whatsapp: sendWhatsapp
      }));
      const parsed = typeof res === 'string' ? JSON.parse(res) : res;
      if (parsed && parsed.success) {
        if (window.showToast) {
          let msg = `✅ ${parsed.returned_count || targetItems.length} Garment(s) marked Ready!`;
          if (sendWhatsapp) {
            const waCount = parsed.whatsapp_sent_count || 0;
            const waSkipped = parsed.whatsapp_skipped_count || 0;
            if (waCount > 0) {
              msg += parsed.whatsapp_needs_qr
                ? ` 💬 Scan WhatsApp QR once in Edge window — sending to ${waCount} customer(s) in background...`
                : ` 💬 Sending WhatsApp alerts to ${waCount} customer(s) in background...`;
            } else {
              msg += ` 💬 No valid customer phones to message`;
            }
            if (waSkipped > 0) msg += ` (${waSkipped} skipped - no phone)`;
          }
          window.showToast(msg);
        }
        if (sendWhatsapp && (parsed.whatsapp_sent_count || 0) > 0 && window.pyApi.get_whatsapp_status) {
          const pollWa = setInterval(async () => {
            try {
              const stRes = await window.pyApi.get_whatsapp_status();
              const st = typeof stRes === 'string' ? JSON.parse(stRes) : stRes;
              if (!st || !st.active) {
                clearInterval(pollWa);
                if (window.showToast && st) {
                  if (st.last_error) {
                    window.showToast(`⚠️ WhatsApp Alert: ${st.last_error}`);
                  } else {
                    window.showToast(`💬 Background WhatsApp complete: ${st.sent || 0}/${st.total || 0} sent${st.failed ? `, ${st.failed} failed` : ''}.`);
                  }
                }
              }
            } catch (_) {
              clearInterval(pollWa);
            }
          }, 2500);
        }
        store.setState({ _viewNonce: Date.now() });
        await loadData();
      } else {
        await showAlertDialog({
          title: 'Workshop Return Error',
          message: parsed ? parsed.error : 'Unknown error occurred during garment return.',
          type: 'warning'
        });
      }
    } catch (e) {
      await showAlertDialog({
        title: 'Return Error',
        message: e.message || 'An unexpected error occurred.',
        type: 'danger'
      });
    } finally {
      if (btnReturnCloth) btnReturnCloth.disabled = false;
      if (btnReturnAndWhatsapp) btnReturnAndWhatsapp.disabled = false;
    }
  };

  if (btnReturnCloth) {
    btnReturnCloth.addEventListener('click', () => executeReturnFromWorkshop(false));
  }
  if (btnReturnAndWhatsapp) {
    btnReturnAndWhatsapp.addEventListener('click', () => executeReturnFromWorkshop(true));
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Send / Dispatch to Workshop Handler
  // ─────────────────────────────────────────────────────────────────────────
  const handleDispatch = async (shouldPrint = false) => {
    if (selectedToSendItems.length === 0) {
      if (window.showToast) window.showToast('Please move garments to the right queue before sending.');
      return;
    }

    const targetWorkshop = selectWorkshop.value;
    const uniqueItemIds = Array.from(new Set(selectedToSendItems.map(it => it.item_id)));
    const totalPcs = selectedToSendItems.length;

    const btnSendAndPrint = container.querySelector('#btn-send-and-print');
    const btnSendOnly = container.querySelector('#btn-send-only');
    btnSendAndPrint.disabled = true;
    btnSendOnly.disabled = true;

    try {
      const payload = {
        item_ids: uniqueItemIds,
        workshop_name: targetWorkshop,
        notes: `Dispatched ${totalPcs} pieces`
      };

      const res = await window.pyApi.dispatch_to_workshop(JSON.stringify(payload));
      const parsed = typeof res === 'string' ? JSON.parse(res) : res;

      if (parsed && parsed.success) {
        const challanNo = parsed.challan_no || 'WS-CHALLAN';
        if (window.showToast) {
          window.showToast(`🧺 ${totalPcs} Garments dispatched to ${targetWorkshop}! (Challan #${challanNo})`);
        }

        const shouldPrintNote = shouldPrint || container.querySelector('#chk-print-workshop-note').checked;
        if (shouldPrintNote) {
          openWorkshopChallanPrintModal({
            challan_no: challanNo,
            workshop_name: targetWorkshop,
            dispatched_at: parsed.dispatched_at || new Date().toLocaleString(),
            items: [...selectedToSendItems],
            total_pcs: totalPcs
          });
        }
        store.setState({ _viewNonce: Date.now() });
        await loadData();
      } else {
        await showAlertDialog({
          title: 'Dispatch Failed',
          message: parsed ? parsed.error : 'Could not dispatch garments to workshop.',
          type: 'warning'
        });
      }
    } catch (err) {
      await showAlertDialog({
        title: 'Dispatch Error',
        message: err.message || 'An unexpected error occurred during dispatch.',
        type: 'danger'
      });
    } finally {
      btnSendAndPrint.disabled = false;
      btnSendOnly.disabled = false;
    }
  };

  container.querySelector('#btn-send-only').addEventListener('click', () => handleDispatch(false));
  container.querySelector('#btn-send-and-print').addEventListener('click', () => handleDispatch(true));

  // Dynamically load workshops from SQLite database
  const loadWorkshopOptions = async () => {
    try {
      const res = await window.pyApi.get_workshops();
      const parsed = typeof res === 'string' ? JSON.parse(res) : res;
      const workshops = (parsed && parsed.workshops && parsed.workshops.length > 0)
        ? parsed.workshops
        : [
            { id: 'ws_main', name: 'Main Plant / Central Workshop', is_default: 1 },
            { id: 'ws_dha', name: 'Workshop 1 (DHA Phase 5)', is_default: 0 },
            { id: 'ws_gulberg', name: 'Workshop 2 (Gulberg Express)', is_default: 0 },
            { id: 'ws_leather', name: 'Specialist Leather & Suede Care', is_default: 0 }
          ];

      selectWorkshop.innerHTML = workshops.map(w => `
        <option value="${w.name}" ${w.is_default === 1 ? 'selected' : ''}>
          ${w.name} ${w.is_default === 1 ? '⭐ (Default)' : ''}
        </option>
      `).join('');
    } catch (err) {
      console.error('Failed to load workshops for dropdown:', err);
    }
  };

  if (selectWorkshop) {
    selectWorkshop.addEventListener('change', () => {
      if (selectedToSendItems.length > 0) {
        footerSummary.textContent = `${selectedToSendItems.length} garments queued to send to ${selectWorkshop.value}`;
      }
    });
  }

  // Dynamically load service filter options from SQLite catalog
  const loadServiceFilterOptions = async () => {
    if (!filterServiceSelect) return;
    const currentVal = filterServiceSelect.value;
    let services = [];
    try {
      const catalog = await window.pyApi.get_service_catalog();
      if (catalog && Array.isArray(catalog.services) && catalog.services.length > 0) {
        services = catalog.services;
      }
    } catch (err) {
      console.warn('Service catalog load fallback:', err);
    }
    if (services.length === 0) {
      services = [
        { code: 'DC', name: 'Dry Clean' },
        { code: 'WI', name: 'Wash & Iron' },
        { code: 'SI', name: 'Steam Iron' }
      ];
    }

    const seen = new Set();
    const optionsHtml = ['<option value="">All - Services</option>'];
    services.forEach(s => {
      const code = String(s.code || '').trim();
      const name = String(s.name || '').trim();
      const val = (code || name).toLowerCase();
      if (!val || seen.has(val)) return;
      seen.add(val);
      const label = code && name ? `${name} (${code})` : (name || code);
      optionsHtml.push(`<option value="${val}">${label}</option>`);
    });

    filterServiceSelect.innerHTML = optionsHtml.join('');
    if (currentVal && seen.has(currentVal.toLowerCase())) {
      filterServiceSelect.value = currentVal;
    }
  };

  // Quick-Queue by Order # or Barcode / Tag ID (Enter key or + Queue button)
  const quickQueueByOrderOrBarcode = () => {
    const raw = (filterOrderInput ? filterOrderInput.value : '').trim();
    if (!raw) {
      if (window.showToast) window.showToast('Please enter an Order # or Barcode / Tag ID.');
      if (filterOrderInput) filterOrderInput.focus();
      return;
    }

    const matching = getFilteredAvailableItems();
    if (matching.length === 0) {
      if (window.showToast) window.showToast(`No matching garments found for "${raw}".`);
      return;
    }

    const matchedKeys = new Set(matching.map(it => it.piece_key));
    availableItems = availableItems.filter(it => !matchedKeys.has(it.piece_key));
    selectedToSendItems.push(...matching);
    matchedKeys.forEach(k => leftCheckedKeys.delete(k));

    filterOrderQuery = '';
    if (filterOrderInput) {
      filterOrderInput.value = '';
      filterOrderInput.focus();
    }

    renderLeftTable();
    renderRightTable();

    if (window.showToast) {
      window.showToast(`Added ${matching.length} garment(s) for "${raw}" to ${isReturnMode ? 'return' : 'workshop'} queue.`);
    }
  };

  // Filter Event Listeners (never destroy input DOM on input!)
  if (filterOrderInput) {
    filterOrderInput.addEventListener('input', (e) => {
      filterOrderQuery = e.target.value;
      renderLeftTable();
    });
    filterOrderInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        quickQueueByOrderOrBarcode();
      }
    });
  }
  if (clearOrderBtn) {
    clearOrderBtn.addEventListener('click', () => {
      filterOrderQuery = '';
      if (filterOrderInput) {
        filterOrderInput.value = '';
        filterOrderInput.focus();
      }
      renderLeftTable();
    });
  }
  if (btnQuickQueueOrder) {
    btnQuickQueueOrder.addEventListener('click', quickQueueByOrderOrBarcode);
  }

  if (filterServiceSelect) {
    filterServiceSelect.addEventListener('change', (e) => {
      filterService = e.target.value;
      renderLeftTable();
    });
  }

  if (filterCustomerInput) {
    filterCustomerInput.addEventListener('input', (e) => {
      filterCustomerQuery = e.target.value;
      renderLeftTable();
    });
  }
  if (clearCustomerBtn) {
    clearCustomerBtn.addEventListener('click', () => {
      filterCustomerQuery = '';
      if (filterCustomerInput) {
        filterCustomerInput.value = '';
        filterCustomerInput.focus();
      }
      renderLeftTable();
    });
  }

  if (filterDueDateInput) {
    filterDueDateInput.addEventListener('change', (e) => {
      filterDueDate = e.target.value;
      renderLeftTable();
    });
  }

  if (resetAllFiltersBtn) {
    resetAllFiltersBtn.addEventListener('click', () => {
      filterOrderQuery = '';
      filterService = '';
      filterCustomerQuery = '';
      filterDueDate = '';
      if (filterOrderInput) filterOrderInput.value = '';
      if (filterServiceSelect) filterServiceSelect.value = '';
      if (filterCustomerInput) filterCustomerInput.value = '';
      if (filterDueDateInput) filterDueDateInput.value = '';
      renderLeftTable();
    });
  }

  // Initial Data Load
  loadWorkshopOptions();
  loadServiceFilterOptions();
  loadData();
}

/**
 * Printable Workshop Delivery Challan / Gate Pass Modal
 */
function openWorkshopChallanPrintModal(challanData) {
  const modalBackdrop = document.createElement('div');
  modalBackdrop.className = 'modal-backdrop';
  modalBackdrop.style.zIndex = '9999';

  modalBackdrop.innerHTML = `
    <div style="background: white; width: 100%; max-width: 680px; border-radius: 0.75rem; box-shadow: var(--shadow-lg); overflow: hidden; border: 1px solid var(--slate-300); display: flex; flex-direction: column; max-height: 90vh;">
      
      <!-- Modal Header -->
      <div style="padding: 1rem 1.25rem; background: var(--slate-800); color: white; display: flex; align-items: center; justify-content: space-between;">
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <span style="font-size: 1.25rem;">📋</span>
          <div>
            <h3 style="font-size: 0.9375rem; font-weight: 800; margin: 0;">Workshop Delivery Challan / Transfer Manifest</h3>
            <span style="font-size: 0.6875rem; color: var(--slate-300);">Challan #${challanData.challan_no}</span>
          </div>
        </div>
        <button id="btn-close-challan" style="background: none; border: none; color: white; font-size: 1.25rem; cursor: pointer;">&times;</button>
      </div>

      <!-- Printable Document Body -->
      <div id="challan-printable-area" style="padding: 1.5rem; overflow-y: auto; font-family: monospace, sans-serif;">
        
        <div style="text-align: center; border-bottom: 2px dashed #000; padding-bottom: 0.75rem; margin-bottom: 0.75rem;">
          <h2 style="font-size: 1.125rem; font-weight: 900; margin: 0; text-transform: uppercase;">${(window.__qdcStoreInfo && window.__qdcStoreInfo.store_name) || 'Quick Dry Cleaning'}</h2>
          <div style="font-size: 0.75rem; font-weight: 700;">STORE TO WORKSHOP DISPATCH CHALLAN</div>
          <div style="font-size: 0.6875rem; color: #444; margin-top: 2px;">Main Terminal &bull; Gate Pass &bull; Slip Integrity Verified</div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; font-size: 0.75rem; margin-bottom: 0.75rem; border-bottom: 1px solid #ccc; padding-bottom: 0.5rem;">
          <div>
            <div><strong>Challan No:</strong> ${challanData.challan_no}</div>
            <div><strong>Target Workshop:</strong> ${challanData.workshop_name}</div>
          </div>
          <div style="text-align: right;">
            <div><strong>Date &amp; Time:</strong> ${challanData.dispatched_at}</div>
            <div><strong>Total Pieces:</strong> ${challanData.total_pcs} Pcs</div>
          </div>
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 0.6875rem; text-align: left; margin-bottom: 1rem;">
          <thead>
            <tr style="border-bottom: 1.5px solid #000;">
              <th style="padding: 4px; width: 30px;">#</th>
              <th style="padding: 4px; width: 60px;">Order</th>
              <th style="padding: 4px; width: 90px;">Tag ID</th>
              <th style="padding: 4px;">Customer</th>
              <th style="padding: 4px;">Garment Item</th>
              <th style="padding: 4px; width: 40px; text-align: center;">Serv</th>
            </tr>
          </thead>
          <tbody>
            ${challanData.items.map((it, idx) => `
              <tr style="border-bottom: 1px dotted #ccc;">
                <td style="padding: 3px 4px;">${idx + 1}</td>
                <td style="padding: 3px 4px; font-weight: bold;">${it.order_no}</td>
                <td style="padding: 3px 4px;">${it.tag_code}</td>
                <td style="padding: 3px 4px;">${it.customer_name}</td>
                <td style="padding: 3px 4px;">${it.item_name} ${it.color ? `(${it.color})` : ''}</td>
                <td style="padding: 3px 4px; text-align: center; font-weight: bold;">${it.service_code || 'DC'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div style="display: flex; justify-content: space-between; margin-top: 2rem; padding-top: 1rem; border-top: 1px dashed #666; font-size: 0.75rem;">
          <div>
            <div>Dispatched By: ___________________</div>
            <div style="font-size: 0.625rem; color: #666; margin-top: 2px;">Store Operator Signature</div>
          </div>
          <div>
            <div>Received By: _____________________</div>
            <div style="font-size: 0.625rem; color: #666; margin-top: 2px;">Workshop Manager Signature</div>
          </div>
        </div>

      </div>

      <!-- Modal Footer -->
      <div style="padding: 0.75rem 1.25rem; background: var(--slate-50); border-top: 1px solid var(--slate-200); display: flex; justify-content: flex-end; gap: 0.5rem;">
        <button id="btn-close-challan-footer" class="btn-secondary" style="padding: 0.4rem 1rem; font-size: 0.8125rem;">Close</button>
        <button id="btn-print-challan-now" class="btn-primary" style="padding: 0.4rem 1.25rem; font-size: 0.8125rem;">🖨️ Print Challan</button>
      </div>

    </div>
  `;

  document.body.appendChild(modalBackdrop);

  const closeModal = () => modalBackdrop.remove();
  modalBackdrop.querySelector('#btn-close-challan').addEventListener('click', closeModal);
  modalBackdrop.querySelector('#btn-close-challan-footer').addEventListener('click', closeModal);

  modalBackdrop.querySelector('#btn-print-challan-now').addEventListener('click', () => {
    window.print();
  });
}
