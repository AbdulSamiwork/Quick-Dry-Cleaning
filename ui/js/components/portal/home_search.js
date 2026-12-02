/**
 * QDC Desktop App - Home Search Portal Component
 * Features dual-mode radio selector, live debounced SQLite search, keyboard navigation, and modal triggers.
 */

import { Icons } from '../icons.js';
import { store } from '../../store.js';
import { openNewCustomerModal } from '../customer/new_customer_modal.js';
import { openDailyDashboardModal } from '../dashboard/daily_dashboard_modal.js';

let searchDebounceTimer = null;

export function renderHomeSearchPortal(container) {
  const state = store.getState();

  container.innerHTML = `
    <div style="max-width: 960px; margin: 2.5rem auto; padding: 0 1.5rem;">
      <!-- Central Search Card Surface -->
      <div class="card-modern" style="padding: 1.75rem; box-shadow: var(--shadow-md); position: relative;">
        <!-- Dual Mode Radio Selectors -->
        <div style="display: flex; gap: 2rem; margin-bottom: 1.25rem;">
          <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer; font-size: 0.875rem; font-weight: 700; color: ${state.searchMode === 'customer' ? 'var(--primary-700)' : 'var(--slate-700)'};">
            <input 
              type="radio" 
              name="portal_search_mode" 
              value="customer" 
              ${state.searchMode === 'customer' ? 'checked' : ''} 
              style="accent-color: var(--primary-500); width: 1.125rem; height: 1.125rem; cursor: pointer;"
            />
            Search Customer (Name, Address, Mobile Number, Membership id or customer id)
          </label>

          <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer; font-size: 0.875rem; font-weight: 700; color: ${state.searchMode === 'invoice' ? 'var(--primary-700)' : 'var(--slate-700)'};">
            <input 
              type="radio" 
              name="portal_search_mode" 
              value="invoice" 
              ${state.searchMode === 'invoice' ? 'checked' : ''} 
              style="accent-color: var(--primary-500); width: 1.125rem; height: 1.125rem; cursor: pointer;"
            />
            Search Invoice
          </label>
        </div>

        <!-- Search Input Bar & Dropdown Container -->
        <div style="position: relative;">
          <div style="position: absolute; left: 1.125rem; top: 50%; transform: translateY(-50%); color: var(--slate-400); pointer-events: none; display: flex; align-items: center;">
            ${Icons.get('search', { className: 'w-5 h-5' })}
          </div>
          <input 
            id="portal-search-input"
            type="text" 
            autocomplete="off"
            dir="ltr"
            placeholder="${state.searchMode === 'customer' ? 'Type customer name, phone (0300-8800957), address or MEM ID...' : 'Enter invoice / order number (e.g. 1001)...'}"
            value="${state.searchQuery || ''}"
            style="width: 100%; height: 3.5rem; padding-left: 3.25rem; padding-right: 3rem; border-radius: 0.625rem; border: 2px solid var(--slate-200); font-size: 1rem; font-weight: 500; color: var(--slate-900); outline: none; transition: all 0.15s ease; direction: ltr; text-align: left; unicode-bidi: plaintext;"
          />
          <button 
            id="btn-clear-search" 
            style="display: ${state.searchQuery ? 'flex' : 'none'}; position: absolute; right: 1rem; top: 50%; transform: translateY(-50%); background: none; border: none; color: var(--slate-400); cursor: pointer; padding: 0.25rem; align-items: center; justify-content: center;"
            title="Clear search"
          >
            ${Icons.get('close', { className: 'w-4 h-4' })}
          </button>

          <!-- Live Results Suggestions Dropdown -->
          <div 
            id="search-suggestions-dropdown" 
            style="display: none; position: absolute; left: 0; right: 0; top: calc(100% + 6px); background: white; border: 1.5px solid var(--primary-100); border-radius: 0.75rem; box-shadow: var(--shadow-lg); max-height: 380px; overflow-y: auto; z-index: 50;"
          ></div>
        </div>

        <!-- Action Buttons Bar -->
        <div style="display: flex; gap: 0.75rem; margin-top: 1.25rem; justify-content: flex-end;">
          <button 
            id="btn-add-customer-trigger"
            class="btn-primary"
            style="padding: 0.625rem 1.25rem; font-size: 0.875rem;"
          >
            <span>+</span>
            <span>Add New Customer</span>
          </button>

          <button 
            id="btn-daily-dashboard-trigger"
            class="btn-secondary"
            style="padding: 0.625rem 1.25rem; font-size: 0.875rem;"
          >
            <span>📊</span>
            <span>Daily Dashboard</span>
          </button>
        </div>
      </div>

      <!-- Quick Tour & Support Help Guides -->
      <div style="margin-top: 2.25rem;">
        <h3 style="font-size: 0.8125rem; font-weight: 800; color: var(--slate-400); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.875rem;">
          Get Started Quick Guides
        </h3>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem;">
          <div 
            id="guide-add-customer"
            class="card-modern" 
            style="padding: 1.25rem; cursor: pointer; transition: transform 0.15s ease, box-shadow 0.15s ease;"
          >
            <div style="width: 2.5rem; height: 2.5rem; border-radius: 0.5rem; background: var(--primary-50); color: var(--primary-600); display: flex; align-items: center; justify-content: center; font-size: 1.25rem; margin-bottom: 0.75rem;">
              ✨
            </div>
            <div style="font-weight: 800; font-size: 0.9375rem; color: var(--slate-900);">
              Help me to add a new customer and create order
            </div>
            <div style="font-size: 0.75rem; color: var(--slate-500); margin-top: 0.375rem; line-height: 1.4;">
              Rapid 3-step garment intake workflow with service multiplier auto-pricing.
            </div>
          </div>

          <div 
            id="guide-deliver-garments"
            class="card-modern" 
            style="padding: 1.25rem; cursor: pointer; transition: transform 0.15s ease, box-shadow 0.15s ease;"
          >
            <div style="width: 2.5rem; height: 2.5rem; border-radius: 0.5rem; background: var(--amber-50); color: var(--amber-600); display: flex; align-items: center; justify-content: center; font-size: 1.25rem; margin-bottom: 0.75rem;">
              📦
            </div>
            <div style="font-weight: 800; font-size: 0.9375rem; color: var(--slate-900);">
              Help me understand how to deliver garments
            </div>
            <div style="font-size: 0.75rem; color: var(--slate-500); margin-top: 0.375rem; line-height: 1.4;">
              Garment handover checklist, payment balance settlement, and delivery thermal receipts.
            </div>
          </div>

          <div 
            id="guide-support-technical"
            class="card-modern" 
            style="padding: 1.25rem; cursor: pointer; transition: transform 0.15s ease, box-shadow 0.15s ease;"
          >
            <div style="width: 2.5rem; height: 2.5rem; border-radius: 0.5rem; background: var(--blue-50); color: var(--blue-600); display: flex; align-items: center; justify-content: center; font-size: 1.25rem; margin-bottom: 0.75rem;">
              🛟
            </div>
            <div style="font-weight: 800; font-size: 0.9375rem; color: var(--slate-900);">
              Connect to support team for technical assistance
            </div>
            <div style="font-size: 0.75rem; color: var(--slate-500); margin-top: 0.375rem; line-height: 1.4;">
              Configure local thermal receipt printers (80mm) and backup local SQLite database.
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Attach search input listeners
  const searchInput = container.querySelector('#portal-search-input');
  const dropdown = container.querySelector('#search-suggestions-dropdown');

  if (searchInput) {
    searchInput.focus();

    searchInput.addEventListener('focus', () => {
      searchInput.style.borderColor = 'var(--primary-500)';
      if (searchInput.value.trim().length > 0) {
        performLiveSearch(searchInput.value.trim(), dropdown);
      }
    });

    searchInput.addEventListener('blur', () => {
      searchInput.style.borderColor = 'var(--slate-200)';
      // Delay closing dropdown so click event on suggestions can fire
      setTimeout(() => {
        dropdown.style.display = 'none';
      }, 250);
    });

    searchInput.addEventListener('input', (e) => {
      const query = e.target.value;
      store.state.searchQuery = query; // Keep query in store without triggering view tear-down
      const clearBtnEl = container.querySelector('#btn-clear-search');
      if (clearBtnEl) {
        clearBtnEl.style.display = query.length > 0 ? 'flex' : 'none';
      }
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(() => {
        performLiveSearch(query.trim(), dropdown);
      }, 150);
    });

    // Keyboard navigation in search input
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        dropdown.style.display = 'none';
      }
    });
  }

  // Clear search button
  const clearBtn = container.querySelector('#btn-clear-search');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      store.state.searchQuery = '';
      if (searchInput) searchInput.value = '';
      clearBtn.style.display = 'none';
      dropdown.style.display = 'none';
      if (searchInput) searchInput.focus();
    });
  }

  // Radio toggle listeners
  const radios = container.querySelectorAll('input[name="portal_search_mode"]');
  radios.forEach(radio => {
    radio.addEventListener('change', (e) => {
      store.setState({ searchMode: e.target.value });
      if (searchInput.value.trim().length > 0) {
        performLiveSearch(searchInput.value.trim(), dropdown);
      }
    });
  });

  // Action buttons
  container.querySelector('#btn-add-customer-trigger').addEventListener('click', () => {
    const currentQ = searchInput.value.trim();
    const isPhone = /^[0-9\-]+$/.test(currentQ);
    openNewCustomerModal(isPhone ? currentQ : '');
  });

  container.querySelector('#btn-daily-dashboard-trigger').addEventListener('click', () => {
    openDailyDashboardModal();
  });

  // Guide triggers
  container.querySelector('#guide-add-customer').addEventListener('click', () => {
    openNewCustomerModal();
  });

  container.querySelector('#guide-deliver-garments').addEventListener('click', () => {
    store.setActiveMenu('customer');
  });

  container.querySelector('#guide-support-technical').addEventListener('click', () => {
    if (window.showToast) window.showToast('Support: WhatsApp 0300-8800000 | Store Terminal v1.0 Offline');
  });
}

/**
 * Executes debounced live search query against SQLite via Python bridge
 */
async function performLiveSearch(query, dropdown) {
  if (!query) {
    dropdown.style.display = 'none';
    dropdown.innerHTML = '';
    return;
  }

  const state = store.getState();
  const isInvoiceMode = state.searchMode === 'invoice';

  try {
    if (isInvoiceMode) {
      const invoices = await window.pyApi.search_orders(query);
      renderInvoiceSuggestions(Array.isArray(invoices) ? invoices : [], query, dropdown);
    } else {
      const customers = await window.pyApi.search_customers(query);
      renderCustomerSuggestions(Array.isArray(customers) ? customers : [], query, dropdown);
    }
  } catch (e) {
    console.error('Search failed:', e);
  }
}

function renderCustomerSuggestions(customers, query, dropdown) {
  if (!customers || customers.length === 0) {
    dropdown.innerHTML = `
      <div style="padding: 1.5rem; text-align: center; color: var(--slate-500); font-size: 0.875rem;">
        No customers matching "<strong>${query}</strong>".
        <div style="margin-top: 0.75rem;">
          <button id="dropdown-add-cust-btn" class="btn-primary" style="padding: 0.375rem 1rem; font-size: 0.75rem;">
            + Register "${query}"
          </button>
        </div>
      </div>
    `;
    dropdown.style.display = 'block';

    const addBtn = dropdown.querySelector('#dropdown-add-cust-btn');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        const isPhone = /^[0-9\-+ ]+$/.test(query);
        openNewCustomerModal(isPhone ? query : '');
      });
    }
    return;
  }

  dropdown.innerHTML = `
    <div style="padding: 0.5rem 0;">
      <div style="padding: 0.375rem 1rem; font-size: 0.6875rem; font-weight: 800; color: var(--slate-400); text-transform: uppercase;">
        Matching Customers (${customers.length})
      </div>
      ${customers.map(c => `
        <div 
          class="suggestion-item" 
          data-cust-id="${c.id}"
          style="padding: 0.75rem 1rem; display: flex; align-items: center; justify-content: space-between; cursor: pointer; border-bottom: 1px solid var(--slate-100); transition: background 0.1s ease;"
        >
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <div style="width: 2.25rem; height: 2.25rem; border-radius: 9999px; background: var(--primary-100); color: var(--primary-700); display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.8125rem;">
              ${c.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div style="font-size: 0.875rem; font-weight: 800; color: var(--slate-900);">
                ${c.name} 
                <span style="font-size: 0.6875rem; font-weight: 600; color: var(--primary-600); background: var(--primary-50); padding: 1px 6px; border-radius: 4px; margin-left: 0.375rem;">
                  ${c.membership_id || c.membershipId || 'MEM-REG'}
                </span>
              </div>
              <div style="font-size: 0.75rem; color: var(--slate-500); display: flex; gap: 0.75rem; margin-top: 0.125rem;">
                <span>📞 ${c.mobile}</span>
                <span>📍 ${c.address ? c.address.slice(0, 32) + '...' : 'Main City'}</span>
              </div>
            </div>
          </div>

          <div style="text-align: right;">
            ${(c.amount_due || c.amountDue || 0) > 0 ? `
              <div class="badge-status-due">
                Rs. ${c.amount_due || c.amountDue} Due
              </div>
            ` : `
              <div class="badge-status-delivered">
                Paid Clean
              </div>
            `}
          </div>
        </div>
      `).join('')}
    </div>
  `;

  dropdown.style.display = 'block';

  // Attach click listener to customer items
  const items = dropdown.querySelectorAll('.suggestion-item');
  items.forEach(el => {
    el.addEventListener('mouseenter', () => {
      el.style.backgroundColor = 'var(--slate-50)';
    });
    el.addEventListener('mouseleave', () => {
      el.style.backgroundColor = 'white';
    });
    el.addEventListener('click', () => {
      const custId = el.getAttribute('data-cust-id');
      const targetCustomer = customers.find(c => c.id === custId);
      if (targetCustomer) {
        dropdown.style.display = 'none';
        store.setSelectedCustomer(targetCustomer);
      }
    });
  });
}

function renderInvoiceSuggestions(invoices, query, dropdown) {
  if (!invoices || invoices.length === 0) {
    dropdown.innerHTML = `
      <div style="padding: 1.5rem; text-align: center; color: var(--slate-500); font-size: 0.875rem;">
        No invoice matching Order No "<strong>${query}</strong>".
      </div>
    `;
    dropdown.style.display = 'block';
    return;
  }

  dropdown.innerHTML = `
    <div style="padding: 0.5rem 0;">
      <div style="padding: 0.375rem 1rem; font-size: 0.6875rem; font-weight: 800; color: var(--slate-400); text-transform: uppercase;">
        Matching Orders / Invoices (${invoices.length})
      </div>
      ${invoices.map(inv => `
        <div 
          class="invoice-suggestion-item" 
          data-order-no="${inv.order_no}"
          style="padding: 0.75rem 1rem; display: flex; align-items: center; justify-content: space-between; cursor: pointer; border-bottom: 1px solid var(--slate-100); transition: background 0.1s ease;"
        >
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <div style="width: 2.25rem; height: 2.25rem; border-radius: 0.5rem; background: var(--slate-100); color: var(--slate-700); display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 0.8125rem;">
              #${inv.order_no}
            </div>
            <div>
              <div style="font-size: 0.875rem; font-weight: 800; color: var(--slate-900);">
                ${inv.customer_name}
                <span style="font-size: 0.75rem; font-weight: 600; color: var(--slate-500); margin-left: 0.5rem;">
                  (${inv.total_pcs} Pieces)
                </span>
              </div>
              <div style="font-size: 0.75rem; color: var(--slate-500);">
                Due: ${inv.due_date} • 📞 ${inv.phone}
              </div>
            </div>
          </div>

          <div style="text-align: right;">
            <div style="font-size: 0.875rem; font-weight: 900; color: var(--slate-900);">
              Rs. ${inv.amount}
            </div>
            <div style="font-size: 0.75rem; font-weight: 700; color: ${inv.balance > 0 ? 'var(--rose-600)' : 'var(--primary-600)'};">
              ${inv.balance > 0 ? `Rs. ${inv.balance} Balance` : 'Fully Paid'}
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;

  dropdown.style.display = 'block';

  const items = dropdown.querySelectorAll('.invoice-suggestion-item');
  items.forEach(el => {
    el.addEventListener('mouseenter', () => {
      el.style.backgroundColor = 'var(--slate-50)';
    });
    el.addEventListener('mouseleave', () => {
      el.style.backgroundColor = 'white';
    });
    el.addEventListener('click', () => {
      const orderNo = el.getAttribute('data-order-no');
      const targetInvoice = invoices.find(i => i.order_no === orderNo);
      if (targetInvoice) {
        dropdown.style.display = 'none';
        if (window.showToast) {
          window.showToast(`Selected Invoice #${targetInvoice.order_no} for ${targetInvoice.customer_name}`);
        }
        // Navigate to Customer 360 with customer_id
        store.setSelectedCustomer({
          id: targetInvoice.customer_id,
          name: targetInvoice.customer_name,
          mobile: targetInvoice.phone
        });
      }
    });
  });
}
