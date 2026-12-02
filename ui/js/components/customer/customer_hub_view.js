/**
 * QDC Desktop App - CustomerHubView Component
 * High-performance Customer Directory with client-side pagination (15/25/50 per page),
 * live search, metric cards, and instant 360° inspection routing.
 */

import { Icons } from '../icons.js';
import { store } from '../../store.js';
import { openNewCustomerModal } from './new_customer_modal.js';
import { paginate, renderPagination, setupPaginationHandlers } from '../common/Pagination.js';
import { renderKpiCard } from '../common/KpiCard.js';
import { cartManager } from '../pos/cart_drawer.js';

export function renderCustomerHubView(container) {
  // Skeleton / loading state
  container.innerHTML = `
    <div style="padding: 1.5rem; max-width: 1400px; margin: 0 auto;">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.5rem;">
        <div>
          <h2 style="font-size: 1.5rem; font-weight: 900; color: var(--slate-900); display: flex; align-items: center; gap: 0.5rem;">
            <span>👥</span> Customer Hub & Directory
          </h2>
          <p style="font-size: 0.875rem; color: var(--slate-500); margin-top: 0.25rem;">
            Loading customer accounts and active balances from database...
          </p>
        </div>
      </div>
      <div class="card-modern" style="padding: 3rem; text-align: center; color: var(--slate-500);">
        <div style="font-size: 2rem; margin-bottom: 1rem;">⏳</div>
        <p style="font-size: 0.9375rem; font-weight: 600;">Fetching customer directory from SQLite...</p>
      </div>
    </div>
  `;

  loadCustomerDirectory(container);
}

async function loadCustomerDirectory(container) {
  let customers = [];
  try {
    customers = await window.pyApi.get_all_customers();
    if (!Array.isArray(customers)) {
      customers = [];
    }
  } catch (err) {
    console.error('Failed to load customers:', err);
    customers = [];
  }

  let filterQuery = '';
  let activeFilterTab = 'all'; // 'all' | 'balance' | 'ready' | 'process'
  let currentSort = 'recent'; // 'recent' | 'name' | 'balance' | 'orders'
  let currentPage = 1;
  let pageSize = 15;

  function getFilteredAndSorted() {
    const q = filterQuery.toLowerCase().trim();
    let filtered = customers.filter(c => {
      const nameMatch = (c.name || '').toLowerCase().includes(q);
      const phoneMatch = (c.mobile || c.phone || '').toLowerCase().includes(q);
      const memMatch = (c.membership_id || '').toLowerCase().includes(q);
      const addrMatch = (c.address || '').toLowerCase().includes(q);
      const searchMatches = !q || (nameMatch || phoneMatch || memMatch || addrMatch);

      if (!searchMatches) return false;
      if (activeFilterTab === 'balance') return (Number(c.total_balance) || 0) > 0;
      if (activeFilterTab === 'ready') return (Number(c.ready_pcs) || 0) > 0;
      if (activeFilterTab === 'process') return (Number(c.under_process_pcs) || 0) > 0;
      return true;
    });

    if (currentSort === 'name') {
      filtered.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    } else if (currentSort === 'balance') {
      filtered.sort((a, b) => (Number(b.total_balance) || 0) - (Number(a.total_balance) || 0));
    } else if (currentSort === 'orders') {
      filtered.sort((a, b) => (Number(b.total_orders) || 0) - (Number(a.total_orders) || 0));
    } else {
      filtered.sort((a, b) => (b.id || '').localeCompare(a.id || ''));
    }
    return filtered;
  }

  function renderCustomerRow(c, idx) {
    const initials = (c.name || 'CU').slice(0, 2).toUpperCase();
    const balance = Number(c.total_balance) || 0;
    const readyPcs = Number(c.ready_pcs) || 0;
    const processPcs = Number(c.under_process_pcs) || 0;
    const totalOrders = Number(c.total_orders) || 0;
    const prefs = Array.isArray(c.preferences) ? c.preferences : [];

    return `
      <tr 
        class="customer-row" 
        data-customer-id="${c.id}" 
        style="border-bottom: 1px solid var(--slate-100); transition: background 0.1s ease; cursor: pointer;"
        onmouseover="this.style.background='var(--slate-50)'"
        onmouseout="this.style.background='#ffffff'"
      >
        <!-- Customer Name & Membership ID -->
        <td style="padding: 0.875rem 1rem;">
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <div style="width: 2.375rem; height: 2.375rem; border-radius: 9999px; background: linear-gradient(135deg, var(--primary-100), var(--primary-200)); color: var(--primary-800); display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.8125rem; flex-shrink: 0;">
              ${initials}
            </div>
            <div>
              <div style="font-weight: 800; color: var(--slate-900); font-size: 0.875rem; line-height: 1.2;">
                ${c.name}
              </div>
              <div style="display: flex; align-items: center; gap: 0.375rem; margin-top: 0.25rem;">
                <span style="font-size: 0.6875rem; font-weight: 700; color: var(--primary-700); background: var(--primary-50); border: 1px solid var(--primary-200); padding: 1px 6px; border-radius: 4px;">
                  ${c.membership_id || 'MEM-8800'}
                </span>
                <span style="font-size: 0.6875rem; color: var(--slate-400);">
                  #${c.id}
                </span>
              </div>
            </div>
          </div>
        </td>

        <!-- Contact & Address -->
        <td style="padding: 0.875rem 1rem;">
          <div style="display: flex; align-items: center; gap: 0.375rem; font-weight: 700; color: var(--slate-800); font-size: 0.8125rem;">
            <span>📞</span>
            <span>${c.mobile || c.phone || 'N/A'}</span>
          </div>
          <div style="font-size: 0.75rem; color: var(--slate-500); margin-top: 0.125rem; max-width: 220px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${c.address || ''}">
            📍 ${c.address || 'Registered Client'}
          </div>
        </td>

        <!-- Total Orders -->
        <td style="padding: 0.875rem 1rem; text-align: center;">
          <span style="display: inline-block; padding: 0.25rem 0.625rem; border-radius: 9999px; font-weight: 800; font-size: 0.75rem; background: var(--slate-100); color: var(--slate-700);">
            ${totalOrders} order${totalOrders === 1 ? '' : 's'}
          </span>
        </td>

        <!-- Ready / Process Garments -->
        <td style="padding: 0.875rem 1rem; text-align: center;">
          <div style="display: flex; align-items: center; justify-content: center; gap: 0.375rem; flex-wrap: wrap;">
            ${readyPcs > 0 ? `
              <span style="font-size: 0.6875rem; font-weight: 800; color: #b45309; background: #fef3c7; border: 1px solid #fde68a; padding: 2px 7px; border-radius: 9999px;" title="${readyPcs} Garments Ready for Pickup">
                📦 ${readyPcs} Ready
              </span>
            ` : ''}
            ${processPcs > 0 ? `
              <span style="font-size: 0.6875rem; font-weight: 800; color: #1d4ed8; background: #eff6ff; border: 1px solid #bfdbfe; padding: 2px 7px; border-radius: 9999px;" title="${processPcs} Garments Under Process">
                ⏳ ${processPcs} In Process
              </span>
            ` : ''}
            ${readyPcs === 0 && processPcs === 0 ? '<span style="font-size: 0.75rem; color: var(--slate-400);">—</span>' : ''}
          </div>
        </td>

        <!-- Outstanding Balance -->
        <td style="padding: 0.875rem 1rem; text-align: right;">
          ${balance > 0 ? `
            <div>
              <span style="font-weight: 900; color: #b91c1c; font-size: 0.9375rem;">
                Rs. ${balance.toLocaleString()}
              </span>
              <div style="margin-top: 0.125rem;">
                <span style="font-size: 0.625rem; font-weight: 800; text-transform: uppercase; color: #b91c1c; background: #fee2e2; padding: 1px 6px; border-radius: 4px;">
                  Balance Due
                </span>
              </div>
            </div>
          ` : `
            <div>
              <span style="font-weight: 800; color: var(--primary-700); font-size: 0.875rem;">
                Rs. 0
              </span>
              <div style="margin-top: 0.125rem;">
                <span style="font-size: 0.625rem; font-weight: 700; color: var(--primary-700); background: var(--primary-50); padding: 1px 6px; border-radius: 4px;">
                  Cleared
                </span>
              </div>
            </div>
          `}
        </td>

        <!-- Preferences Chips -->
        <td style="padding: 0.875rem 1rem; text-align: center;">
          <div style="display: flex; gap: 0.25rem; justify-content: center; flex-wrap: wrap; max-width: 180px; margin: 0 auto;">
            ${prefs.slice(0, 2).map(p => `
              <span style="font-size: 0.625rem; font-weight: 600; color: var(--slate-600); background: var(--slate-100); border: 1px solid var(--slate-200); padding: 1px 5px; border-radius: 4px;">
                ${p}
              </span>
            `).join('')}
            ${prefs.length > 2 ? `<span style="font-size: 0.625rem; color: var(--slate-400); font-weight: 700;">+${prefs.length - 2}</span>` : ''}
            ${prefs.length === 0 ? '<span style="font-size: 0.75rem; color: var(--slate-300);">None</span>' : ''}
          </div>
        </td>

        <!-- Actions: Select 360 & Drop Order -->
        <td style="padding: 0.875rem 1rem; text-align: right;">
          <div style="display: flex; align-items: center; justify-content: flex-end; gap: 0.5rem;">
            <button 
              class="btn-select-customer btn-primary" 
              data-cust-id="${c.id}"
              style="padding: 0.375rem 0.875rem; font-size: 0.75rem; font-weight: 800; display: inline-flex; align-items: center; gap: 0.375rem; white-space: nowrap;"
              title="Inspect Customer 360 Profile and Order Ledger"
            >
              <span>Select Profile</span>
              <span>→</span>
            </button>
            <button 
              class="btn-quick-drop btn-secondary" 
              data-cust-id="${c.id}"
              style="padding: 0.375rem 0.625rem; font-size: 0.75rem; font-weight: 700; border-color: var(--primary-400); color: var(--primary-800); background: var(--primary-50);"
              title="Start Express Drop Booking for this customer"
            >
              + Drop
            </button>
          </div>
        </td>
      </tr>
    `;
  }

  function renderContent() {
    const totalCustomers = customers.length;
    const totalBalance = customers.reduce((sum, c) => sum + (Number(c.total_balance) || 0), 0);
    const totalReadyPcs = customers.reduce((sum, c) => sum + (Number(c.ready_pcs) || 0), 0);
    const totalProcessPcs = customers.reduce((sum, c) => sum + (Number(c.under_process_pcs) || 0), 0);

    const withBalanceCount = customers.filter(c => (Number(c.total_balance) || 0) > 0).length;
    const withReadyCount = customers.filter(c => (Number(c.ready_pcs) || 0) > 0).length;
    const withProcessCount = customers.filter(c => (Number(c.under_process_pcs) || 0) > 0).length;

    const filtered = getFilteredAndSorted();
    const pageData = paginate(filtered, currentPage, pageSize);
    currentPage = pageData.currentPage;

    container.innerHTML = `
      <div style="padding: 1.5rem; max-width: 1400px; margin: 0 auto;">
        
        <!-- Top Action & Title Header -->
        <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1.5rem;">
          <div>
            <div style="display: flex; align-items: center; gap: 0.75rem;">
              <span style="display: inline-flex; align-items: center; justify-content: center; width: 2.5rem; height: 2.5rem; border-radius: 0.625rem; background: var(--primary-100); color: var(--primary-700); font-size: 1.25rem;">
                👥
              </span>
              <div>
                <h1 style="font-size: 1.375rem; font-weight: 900; color: var(--slate-900); line-height: 1.2;">
                  Customer Hub & Directory
                </h1>
                <p style="font-size: 0.8125rem; color: var(--slate-500); margin-top: 0.125rem;">
                  Browse, inspect, and select from ${totalCustomers} registered customer accounts.
                </p>
              </div>
            </div>
          </div>

          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <button id="btn-refresh-customers" class="btn-secondary" style="padding: 0.5rem 0.875rem; font-size: 0.8125rem; display: flex; align-items: center; gap: 0.375rem;" title="Refresh Customer List">
              <span>🔄</span>
              <span>Refresh</span>
            </button>
            <button id="btn-add-customer-hub" class="btn-primary" style="padding: 0.5rem 1.125rem; font-size: 0.8125rem; display: flex; align-items: center; gap: 0.5rem;">
              <span style="font-size: 1.125rem; font-weight: 800; line-height: 1;">+</span>
              <span>Add New Customer</span>
            </button>
          </div>
        </div>

        <!-- 4 Summary KPI Metric Cards -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
          ${renderKpiCard({
            title: 'Total Accounts',
            value: totalCustomers.toString(),
            subtext: 'Active in Store',
            iconSvg: '👤',
            colorScheme: 'emerald'
          })}
          ${renderKpiCard({
            title: 'Total Balance Due',
            value: `Rs. ${totalBalance.toLocaleString()}`,
            subtext: `Across ${withBalanceCount} customer(s)`,
            iconSvg: '💳',
            colorScheme: totalBalance > 0 ? 'rose' : 'emerald'
          })}
          ${renderKpiCard({
            title: 'Ready for Pickup',
            value: `${totalReadyPcs} pcs`,
            subtext: `${withReadyCount} customer(s) waiting`,
            iconSvg: '📦',
            colorScheme: 'amber'
          })}
          ${renderKpiCard({
            title: 'Under Process',
            value: `${totalProcessPcs} pcs`,
            subtext: `${withProcessCount} customer(s) in wash`,
            iconSvg: '⏳',
            colorScheme: 'blue'
          })}
        </div>

        <!-- Filter & Search Section -->
        <div class="card-modern" style="padding: 1rem 1.25rem; margin-bottom: 1.25rem; background: #ffffff;">
          <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem;">
            
            <!-- Live Search Input -->
            <div style="position: relative; flex: 1; min-width: 280px;">
              <span style="position: absolute; left: 0.875rem; top: 50%; transform: translateY(-50%); color: var(--slate-400); pointer-events: none; font-size: 0.9375rem;">
                🔍
              </span>
              <input 
                type="text" 
                id="customer-hub-search-input" 
                placeholder="Search by name, phone (03xx), or membership ID..." 
                value="${filterQuery}"
                dir="ltr"
                style="
                  width: 100%;
                  height: 2.375rem;
                  padding-left: 2.375rem;
                  padding-right: 2rem;
                  border-radius: 0.5rem;
                  border: 1.5px solid var(--slate-200);
                  font-size: 0.8125rem;
                  color: var(--slate-800);
                  background: #ffffff;
                  direction: ltr !important;
                  text-align: left !important;
                "
              />
              ${filterQuery ? `
                <button id="btn-clear-hub-search" style="position: absolute; right: 0.75rem; top: 50%; transform: translateY(-50%); background: none; border: none; color: var(--slate-400); cursor: pointer; font-size: 0.875rem;">
                  ✕
                </button>
              ` : ''}
            </div>

            <!-- Filter Status Pills -->
            <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
              <button 
                class="filter-tab ${activeFilterTab === 'all' ? 'active' : ''}" 
                data-tab="all"
                style="padding: 0.375rem 0.75rem; font-size: 0.75rem; font-weight: 700; border-radius: 9999px; border: 1px solid ${activeFilterTab === 'all' ? 'var(--primary-500)' : 'var(--slate-200)'}; background: ${activeFilterTab === 'all' ? 'var(--primary-50)' : '#ffffff'}; color: ${activeFilterTab === 'all' ? 'var(--primary-700)' : 'var(--slate-600)'}; cursor: pointer;"
              >
                All Accounts (${totalCustomers})
              </button>

              <button 
                class="filter-tab ${activeFilterTab === 'balance' ? 'active' : ''}" 
                data-tab="balance"
                style="padding: 0.375rem 0.75rem; font-size: 0.75rem; font-weight: 700; border-radius: 9999px; border: 1px solid ${activeFilterTab === 'balance' ? 'var(--rose-500)' : 'var(--slate-200)'}; background: ${activeFilterTab === 'balance' ? 'var(--rose-50)' : '#ffffff'}; color: ${activeFilterTab === 'balance' ? 'var(--rose-700)' : 'var(--slate-600)'}; cursor: pointer;"
              >
                With Balance Due (${withBalanceCount})
              </button>

              <button 
                class="filter-tab ${activeFilterTab === 'ready' ? 'active' : ''}" 
                data-tab="ready"
                style="padding: 0.375rem 0.75rem; font-size: 0.75rem; font-weight: 700; border-radius: 9999px; border: 1px solid ${activeFilterTab === 'ready' ? '#f59e0b' : 'var(--slate-200)'}; background: ${activeFilterTab === 'ready' ? '#fffbeb' : '#ffffff'}; color: ${activeFilterTab === 'ready' ? '#b45309' : 'var(--slate-600)'}; cursor: pointer;"
              >
                Ready for Pickup (${withReadyCount})
              </button>

              <button 
                class="filter-tab ${activeFilterTab === 'process' ? 'active' : ''}" 
                data-tab="process"
                style="padding: 0.375rem 0.75rem; font-size: 0.75rem; font-weight: 700; border-radius: 9999px; border: 1px solid ${activeFilterTab === 'process' ? '#3b82f6' : 'var(--slate-200)'}; background: ${activeFilterTab === 'process' ? '#eff6ff' : '#ffffff'}; color: ${activeFilterTab === 'process' ? '#1d4ed8' : 'var(--slate-600)'}; cursor: pointer;"
              >
                Under Process (${withProcessCount})
              </button>
            </div>

            <!-- Sort and Page Size Controls -->
            <div style="display: flex; align-items: center; gap: 0.875rem;">
              <div style="display: flex; align-items: center; gap: 0.375rem;">
                <span style="font-size: 0.75rem; font-weight: 700; color: var(--slate-500);">Sort:</span>
                <div style="position: relative; display: inline-flex; align-items: center;">
                  <select id="select-customer-sort" style="
                    height: 2.125rem;
                    padding: 0.25rem 2rem 0.25rem 0.75rem;
                    font-size: 0.75rem;
                    font-weight: 700;
                    color: var(--slate-700);
                    background-color: #ffffff;
                    border: 1.5px solid var(--slate-200);
                    border-radius: 0.5rem;
                    outline: none;
                    cursor: pointer;
                    -webkit-appearance: none;
                    -moz-appearance: none;
                    appearance: none;
                    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
                    transition: all 0.15s ease;
                  ">
                    <option value="recent" ${currentSort === 'recent' ? 'selected' : ''}>Recently Added</option>
                    <option value="name" ${currentSort === 'name' ? 'selected' : ''}>Name (A-Z)</option>
                    <option value="balance" ${currentSort === 'balance' ? 'selected' : ''}>Highest Balance</option>
                    <option value="orders" ${currentSort === 'orders' ? 'selected' : ''}>Most Orders</option>
                  </select>
                  <span style="position: absolute; right: 0.625rem; pointer-events: none; color: var(--slate-400); font-size: 0.625rem; display: flex; align-items: center;">
                    ▼
                  </span>
                </div>
              </div>

              <div style="display: flex; align-items: center; gap: 0.375rem;">
                <span style="font-size: 0.75rem; font-weight: 700; color: var(--slate-500);">Show:</span>
                <div style="position: relative; display: inline-flex; align-items: center;">
                  <select id="select-page-size" style="
                    height: 2.125rem;
                    padding: 0.25rem 1.75rem 0.25rem 0.75rem;
                    font-size: 0.75rem;
                    font-weight: 700;
                    color: var(--slate-700);
                    background-color: #ffffff;
                    border: 1.5px solid var(--slate-200);
                    border-radius: 0.5rem;
                    outline: none;
                    cursor: pointer;
                    -webkit-appearance: none;
                    -moz-appearance: none;
                    appearance: none;
                    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
                    transition: all 0.15s ease;
                  ">
                    <option value="15" ${pageSize === 15 ? 'selected' : ''}>15</option>
                    <option value="25" ${pageSize === 25 ? 'selected' : ''}>25</option>
                    <option value="50" ${pageSize === 50 ? 'selected' : ''}>50</option>
                  </select>
                  <span style="position: absolute; right: 0.5rem; pointer-events: none; color: var(--slate-400); font-size: 0.625rem; display: flex; align-items: center;">
                    ▼
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>

        <!-- Customer List Table -->
        <div class="card-modern" style="padding: 0; overflow: hidden; background: #ffffff;">
          ${filtered.length === 0 ? `
            <div style="padding: 3.5rem 1.5rem; text-align: center;">
              <div style="font-size: 2.5rem; margin-bottom: 0.75rem;">🔍</div>
              <h3 style="font-size: 1.125rem; font-weight: 800; color: var(--slate-800);">No Customers Found</h3>
              <p style="font-size: 0.8125rem; color: var(--slate-500); margin-top: 0.25rem; max-width: 400px; margin-left: auto; margin-right: auto;">
                ${filterQuery ? `No customer matched "${filterQuery}". You can register them as a new customer.` : 'No customers match the selected filter.'}
              </p>
              ${filterQuery ? `
                <button id="btn-empty-register" class="btn-primary" style="margin-top: 1.25rem; font-size: 0.8125rem; padding: 0.5rem 1.25rem;">
                  + Register "${filterQuery}" Now
                </button>
              ` : ''}
            </div>
          ` : `
            <div style="overflow-x: auto;">
              <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.8125rem;">
                <thead>
                  <tr style="background: var(--slate-50); border-bottom: 1.5px solid var(--slate-200); color: var(--slate-600); font-weight: 800; text-transform: uppercase; font-size: 0.6875rem; letter-spacing: 0.05em;">
                    <th style="padding: 0.875rem 1rem;">Customer</th>
                    <th style="padding: 0.875rem 1rem;">Contact & Address</th>
                    <th style="padding: 0.875rem 1rem; text-align: center;">Orders</th>
                    <th style="padding: 0.875rem 1rem; text-align: center;">Garments</th>
                    <th style="padding: 0.875rem 1rem; text-align: right;">Outstanding Balance</th>
                    <th style="padding: 0.875rem 1rem; text-align: center;">Preferences</th>
                    <th style="padding: 0.875rem 1rem; text-align: right;">Action</th>
                  </tr>
                </thead>
                <tbody id="customer-table-body">
                  ${pageData.items.map((c, idx) => renderCustomerRow(c, idx)).join('')}
                </tbody>
              </table>
            </div>

            <!-- Reusable Pagination Bar Mount -->
            <div id="hub-pagination-container">
              ${renderPagination({
                currentPage: pageData.currentPage,
                totalPages: pageData.totalPages,
                totalItems: pageData.totalItems,
                startIndex: pageData.startIndex,
                endIndex: pageData.endIndex
              })}
            </div>
          `}
        </div>

      </div>
    `;

    attachHandlers();
  }

  function updateTableOnly() {
    const filtered = getFilteredAndSorted();
    const pageData = paginate(filtered, currentPage, pageSize);
    currentPage = pageData.currentPage;

    const tbody = container.querySelector('#customer-table-body');
    const pagContainer = container.querySelector('#hub-pagination-container');

    if (!tbody || !pagContainer) {
      renderContent();
      return;
    }

    if (pageData.items.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="padding: 2.5rem; text-align: center; color: var(--slate-500);">
            No customers found matching "<strong>${filterQuery}</strong>".
          </td>
        </tr>
      `;
      pagContainer.innerHTML = '';
      return;
    }

    tbody.innerHTML = pageData.items.map((c, idx) => renderCustomerRow(c, idx)).join('');
    pagContainer.innerHTML = renderPagination({
      currentPage: pageData.currentPage,
      totalPages: pageData.totalPages,
      totalItems: pageData.totalItems,
      startIndex: pageData.startIndex,
      endIndex: pageData.endIndex
    });

    setupPaginationHandlers(pagContainer, (newPage) => {
      currentPage = newPage;
      updateTableOnly();
    });

    bindRowActions(tbody);
  }

  function bindRowActions(targetTbody) {
    const selectButtons = targetTbody.querySelectorAll('.btn-select-customer');
    selectButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const custId = btn.getAttribute('data-cust-id');
        const cust = customers.find(c => c.id === custId);
        if (cust) store.setSelectedCustomer(cust);
      });
    });

    const dropButtons = targetTbody.querySelectorAll('.btn-quick-drop');
    dropButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const custId = btn.getAttribute('data-cust-id');
        const cust = customers.find(c => c.id === custId);
        if (cust) {
          cartManager.prepareForCustomerDrop(cust);
          store.setState({ selectedCustomer: cust, activeMenu: 'pos', _viewNonce: Date.now() });
        }
      });
    });

    const rows = targetTbody.querySelectorAll('.customer-row');
    rows.forEach(row => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        const custId = row.getAttribute('data-customer-id');
        const cust = customers.find(c => c.id === custId);
        if (cust) store.setSelectedCustomer(cust);
      });
    });
  }

  function attachHandlers() {
    const searchInput = container.querySelector('#customer-hub-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        filterQuery = e.target.value;
        currentPage = 1;
        updateTableOnly();
      });
    }

    const clearBtn = container.querySelector('#btn-clear-hub-search');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        filterQuery = '';
        currentPage = 1;
        renderContent();
      });
    }

    const tabButtons = container.querySelectorAll('.filter-tab');
    tabButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        activeFilterTab = btn.getAttribute('data-tab');
        currentPage = 1;
        renderContent();
      });
    });

    const sortSelect = container.querySelector('#select-customer-sort');
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        currentSort = e.target.value;
        currentPage = 1;
        updateTableOnly();
      });
    }

    const sizeSelect = container.querySelector('#select-page-size');
    if (sizeSelect) {
      sizeSelect.addEventListener('change', (e) => {
        pageSize = parseInt(e.target.value, 10) || 15;
        currentPage = 1;
        updateTableOnly();
      });
    }

    const refreshBtn = container.querySelector('#btn-refresh-customers');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        loadCustomerDirectory(container);
      });
    }

    const addBtn = container.querySelector('#btn-add-customer-hub');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        openNewCustomerModal();
      });
    }

    const emptyRegBtn = container.querySelector('#btn-empty-register');
    if (emptyRegBtn) {
      emptyRegBtn.addEventListener('click', () => {
        openNewCustomerModal(filterQuery);
      });
    }

    const pagContainer = container.querySelector('#hub-pagination-container');
    if (pagContainer) {
      setupPaginationHandlers(pagContainer, (newPage) => {
        currentPage = newPage;
        updateTableOnly();
      });
    }

    const tbody = container.querySelector('#customer-table-body');
    if (tbody) {
      bindRowActions(tbody);
    }
  }

  renderContent();
}
