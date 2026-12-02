/**
 * QDC Desktop App - CustomerOrderDetailView Component
 * Customer 360° Profile View orchestrating CustomerProfileHeader and OrderLedgerTable.
 */

import { store } from '../../store.js';
import { renderCustomerHubView } from './customer_hub_view.js';
import { renderCustomerProfileHeader, attachCustomerProfileHeaderEvents } from './CustomerProfileHeader.js';
import { renderOrderLedgerTable, attachOrderLedgerEvents } from './OrderLedgerTable.js';

export function renderCustomerOrderDetailView(container) {
  const state = store.getState();
  const customer = state.selectedCustomer;

  if (!customer) {
    renderCustomerHubView(container);
    return;
  }

  let orders = [];
  let filter = 'all';
  let currentPage = 1;
  const pageSize = 10;

  container.innerHTML = `
    <div style="padding: 1.5rem; max-width: 1400px; margin: 0 auto;">
      <div id="customer-profile-header-slot"></div>

      <!-- Order History Table Surface -->
      <div class="card-modern" style="overflow: hidden; width: 100%;">
        <div style="padding: 0.875rem 1.25rem; border-bottom: 1.5px solid var(--slate-200); display: flex; align-items: center; justify-content: space-between; background: var(--slate-50); flex-wrap: wrap; gap: 0.5rem;">
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <h3 style="font-size: 0.9375rem; font-weight: 800; color: var(--slate-900); margin: 0;">Order History Ledger</h3>
            <span id="order-count-badge" class="badge-shortcut">Loading...</span>
            <span style="font-size: 0.6875rem; color: var(--slate-400);">(Click any order row to view/hide line items)</span>
          </div>

          <div style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.75rem; color: var(--slate-600);">
            <label style="font-weight: 600;">Filter View:</label>
            <select id="order-filter-select" style="padding: 0.25rem 0.5rem; border-radius: 0.375rem; border: 1px solid var(--slate-200); font-size: 0.75rem; outline: none; background: white;">
              <option value="all">All Orders</option>
              <option value="pending">Active / Pending Only</option>
              <option value="delivered">Delivered Only</option>
            </select>
          </div>
        </div>

        <div id="orders-table-container" style="overflow-x: auto; width: 100%; -webkit-overflow-scrolling: touch;">
          <div style="padding: 3rem; text-align: center; color: var(--slate-400);">
            Loading customer order ledger from SQLite...
          </div>
        </div>
      </div>
    </div>
  `;

  async function loadCustomerOrders() {
    try {
      orders = await window.pyApi.get_customer_orders(customer.id);
      if (!Array.isArray(orders)) orders = [];
    } catch (err) {
      console.error('Failed to load orders for customer:', err);
      orders = [];
    }

    renderFullView();
  }

  function renderFullView() {
    // Calculate aggregate garment piece counts and live unpaid balance
    let underProcessPcs = 0;
    let readyPcs = 0;
    let pendingOrdersCount = 0;
    let liveTotalDue = 0;

    orders.forEach(o => {
      const isCancelled = o.status === 'Cancelled';
      if (!isCancelled) {
        liveTotalDue += Math.max(0, Number(o.balance ?? o.balance_due ?? o.balanceDue ?? 0));
      }
      const isDelivered = o.status === 'Delivered' || isCancelled;
      if (!isDelivered) {
        pendingOrdersCount++;
        const pcs = Number(o.total_pieces) || (Array.isArray(o.items) ? o.items.reduce((s, it) => s + (Number(it.pcs || it.qty || 1)), 0) : 0);
        if (String(o.status || '').toUpperCase().includes('READY')) {
          readyPcs += pcs;
        } else {
          underProcessPcs += pcs;
        }
      }
    });

    const syncedCustomer = {
      ...customer,
      amount_due: liveTotalDue,
      amountDue: liveTotalDue
    };

    // 1. Render Header Slot
    const headerSlot = container.querySelector('#customer-profile-header-slot');
    if (headerSlot) {
      headerSlot.innerHTML = renderCustomerProfileHeader(syncedCustomer, {
        pendingOrdersCount,
        underProcessPcs,
        readyPcs
      });
      attachCustomerProfileHeaderEvents(headerSlot, syncedCustomer, (updatedCust) => {
        store.setSelectedCustomer(updatedCust);
        renderCustomerOrderDetailView(container);
      });
    }

    // Update Badge
    const badge = container.querySelector('#order-count-badge');
    if (badge) badge.innerText = `${orders.length} Orders`;

    // 2. Render Order Ledger Table
    renderTable();
  }

  function renderTable() {
    const tableContainer = container.querySelector('#orders-table-container');
    if (!tableContainer) return;

    tableContainer.innerHTML = renderOrderLedgerTable({
      orders,
      filter,
      currentPage,
      pageSize
    });

    attachOrderLedgerEvents(tableContainer, orders, {
      onStatusUpdated: async () => {
        // Refresh customer and orders from backend
        try {
          const searchRes = await window.pyApi.search_customers(customer.mobile || customer.name);
          if (Array.isArray(searchRes) && searchRes.length > 0) {
            const updated = searchRes.find(c => c.id === customer.id) || searchRes[0];
            store.setSelectedCustomer(updated);
          }
        } catch (_) {}
        loadCustomerOrders();
      },
      onPageChange: (newPage) => {
        currentPage = newPage;
        renderTable();
      }
    });
  }

  // Filter selector change
  const filterSelect = container.querySelector('#order-filter-select');
  if (filterSelect) {
    filterSelect.value = filter;
    filterSelect.addEventListener('change', (e) => {
      filter = e.target.value;
      currentPage = 1;
      renderTable();
    });
  }

  loadCustomerOrders();
}
