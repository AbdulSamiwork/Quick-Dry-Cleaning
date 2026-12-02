/**
 * QDC Desktop App - PickUpSettlementModal Component
 * Interactive modal for garment pickup confirmation, balance clearance, and payment mode selection.
 */

import { Icons } from '../icons.js';
import { store } from '../../store.js';

export function openPickUpSettlementModal(customer) {
  const existing = document.getElementById('pickup-modal-backdrop');
  if (existing) existing.remove();

  if (!customer) return;

  const backdrop = document.createElement('div');
  backdrop.id = 'pickup-modal-backdrop';
  backdrop.className = 'modal-backdrop';

  // Loading skeleton while fetching orders
  backdrop.innerHTML = `
    <div style="background: white; width: 100%; max-width: 600px; border-radius: 0.875rem; box-shadow: var(--shadow-lg); overflow: hidden; border: 1px solid var(--slate-200); animation: slideUp 0.15s ease-out;">
      <div style="padding: 1.25rem 1.5rem; border-bottom: 1px solid var(--slate-100); display: flex; align-items: center; justify-content: space-between; background: var(--slate-50);">
        <div style="display: flex; align-items: center; gap: 0.625rem;">
          <div style="width: 2.25rem; height: 2.25rem; border-radius: 0.5rem; background: var(--amber-100); color: var(--amber-800); display: flex; align-items: center; justify-content: center; font-size: 1.25rem;">
            📦
          </div>
          <div>
            <h3 style="font-size: 1rem; font-weight: 800; color: var(--slate-900);">Pick Up Garments & Settle Balance</h3>
            <p style="font-size: 0.75rem; color: var(--slate-500);">Handover processed garments to <strong>${customer.name}</strong></p>
          </div>
        </div>
        <button id="pickup-modal-close-btn" style="background: none; border: none; color: var(--slate-400); cursor: pointer; padding: 0.25rem;">
          ${Icons.get('close', { className: 'w-5 h-5' })}
        </button>
      </div>

      <div id="pickup-modal-body" style="padding: 1.5rem;">
        <div style="padding: 2rem; text-align: center; color: var(--slate-400);">
          Loading ready garments from SQLite...
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  const closeModal = () => backdrop.remove();
  backdrop.querySelector('#pickup-modal-close-btn').addEventListener('click', closeModal);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });

  // Query customer orders via pyApi
  (async () => {
    try {
      const orders = await window.pyApi.get_customer_orders(customer.id);
      renderPickupContent(backdrop, customer, Array.isArray(orders) ? orders : [], closeModal);
    } catch (e) {
      console.error('Failed to load orders for pickup settlement:', e);
      renderPickupContent(backdrop, customer, [], closeModal);
    }
  })();
}

function renderPickupContent(backdrop, customer, orders, closeModal) {
  const modalBody = backdrop.querySelector('#pickup-modal-body');
  if (!modalBody) return;

  // Filter orders that are ready or active
  const deliverableOrders = orders.filter(o => o.status !== 'Delivered');

  if (deliverableOrders.length === 0) {
    modalBody.innerHTML = `
      <div style="padding: 2rem; text-align: center;">
        <div style="font-size: 2rem; margin-bottom: 0.5rem;">🎉</div>
        <div style="font-weight: 800; color: var(--slate-800); font-size: 1rem;">No Pending Deliveries</div>
        <div style="font-size: 0.8125rem; color: var(--slate-500); margin-top: 0.25rem;">
          All orders for ${customer.name} have already been collected and cleared.
        </div>
        <div style="margin-top: 1.5rem;">
          <button id="pickup-ok-btn" class="btn-primary" style="padding: 0.5rem 1.5rem;">OK</button>
        </div>
      </div>
    `;
    modalBody.querySelector('#pickup-ok-btn').addEventListener('click', closeModal);
    return;
  }

  let selectedOrderNos = new Set(deliverableOrders.map(o => o.order_no));
  let paymentMode = 'Cash';

  function updateCalculations() {
    let totalPcs = 0;
    let totalBalance = 0;

    deliverableOrders.forEach(o => {
      if (selectedOrderNos.has(o.order_no)) {
        totalPcs += (o.ready || o.total_pcs || 1);
        totalBalance += (o.balance || 0);
      }
    });

    const pcsDisplay = backdrop.querySelector('#pickup-calc-pcs');
    const balDisplay = backdrop.querySelector('#pickup-calc-balance');
    const submitBtn = backdrop.querySelector('#btn-confirm-pickup');

    if (pcsDisplay) pcsDisplay.innerText = `${totalPcs} Pcs`;
    if (balDisplay) balDisplay.innerText = `Rs. ${totalBalance.toLocaleString()}`;
    if (submitBtn) {
      submitBtn.disabled = selectedOrderNos.size === 0;
      submitBtn.innerText = `Confirm Delivery (${totalPcs} Pcs • Rs. ${totalBalance})`;
    }
  }

  modalBody.innerHTML = `
    <!-- Deliverable Orders Checklist -->
    <div style="margin-bottom: 1.25rem;">
      <label style="display: block; font-size: 0.75rem; font-weight: 800; color: var(--slate-500); text-transform: uppercase; margin-bottom: 0.5rem;">
        Select Orders to Handover
      </label>
      <div style="border: 1px solid var(--slate-200); border-radius: 0.5rem; max-height: 200px; overflow-y: auto;">
        ${deliverableOrders.map(o => `
          <div style="padding: 0.75rem 1rem; border-bottom: 1px solid var(--slate-100); display: flex; align-items: center; justify-content: space-between; background: white;">
            <label style="display: flex; align-items: center; gap: 0.75rem; cursor: pointer; flex: 1;">
              <input 
                type="checkbox" 
                class="order-checkbox" 
                data-order-no="${o.order_no}"
                checked 
                style="width: 1.125rem; height: 1.125rem; accent-color: var(--primary-500); cursor: pointer;"
              />
              <div>
                <span style="font-weight: 800; color: var(--slate-900);">Order #${o.order_no}</span>
                <span style="font-size: 0.75rem; color: var(--slate-500); margin-left: 0.5rem;">
                  (${o.ready || o.total_pcs} Ready Pcs • Due: ${o.due_date})
                </span>
              </div>
            </label>
            <div style="text-align: right;">
              <span style="font-size: 0.8125rem; font-weight: 800; color: ${o.balance > 0 ? 'var(--rose-600)' : 'var(--primary-600)'};">
                ${o.balance > 0 ? `Rs. ${o.balance} Due` : 'Paid'}
              </span>
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Payment Mode Selector -->
    <div style="margin-bottom: 1.25rem;">
      <label style="display: block; font-size: 0.75rem; font-weight: 800; color: var(--slate-500); text-transform: uppercase; margin-bottom: 0.5rem;">
        Settlement Payment Mode
      </label>
      <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.75rem;">
        <button type="button" class="pay-mode-btn active" data-mode="Cash" style="padding: 0.625rem; border-radius: 0.5rem; border: 1.5px solid var(--primary-500); background: var(--primary-50); color: var(--primary-800); font-weight: 800; font-size: 0.8125rem; cursor: pointer;">
          💵 Cash
        </button>
        <button type="button" class="pay-mode-btn" data-mode="Card" style="padding: 0.625rem; border-radius: 0.5rem; border: 1.5px solid var(--slate-200); background: white; color: var(--slate-700); font-weight: 700; font-size: 0.8125rem; cursor: pointer;">
          💳 POS Card
        </button>
        <button type="button" class="pay-mode-btn" data-mode="Online" style="padding: 0.625rem; border-radius: 0.5rem; border: 1.5px solid var(--slate-200); background: white; color: var(--slate-700); font-weight: 700; font-size: 0.8125rem; cursor: pointer;">
          📱 JazzCash / Online
        </button>
      </div>
    </div>

    <!-- Summary Total Card -->
    <div style="background: var(--slate-50); border: 1px solid var(--slate-200); border-radius: 0.5rem; padding: 1rem; display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.5rem;">
      <div>
        <div style="font-size: 0.75rem; font-weight: 700; color: var(--slate-500); text-transform: uppercase;">
          Handover Summary
        </div>
        <div id="pickup-calc-pcs" style="font-size: 1.25rem; font-weight: 800; color: var(--slate-900);">
          ...
        </div>
      </div>
      <div style="text-align: right;">
        <div style="font-size: 0.75rem; font-weight: 700; color: var(--slate-500); text-transform: uppercase;">
          Balance Cleared
        </div>
        <div id="pickup-calc-balance" style="font-size: 1.25rem; font-weight: 900; color: var(--rose-600);">
          ...
        </div>
      </div>
    </div>

    <!-- Action Buttons -->
    <div style="display: flex; justify-content: flex-end; gap: 0.75rem;">
      <button id="btn-cancel-pickup" class="btn-secondary" style="padding: 0.5rem 1.25rem;">
        Cancel
      </button>
      <button id="btn-confirm-pickup" class="btn-primary" style="padding: 0.5rem 1.5rem;">
        Confirm Delivery
      </button>
    </div>
  `;

  // Attach Checkbox Listeners
  const checkboxes = modalBody.querySelectorAll('.order-checkbox');
  checkboxes.forEach(cb => {
    cb.addEventListener('change', (e) => {
      const orderNo = e.target.getAttribute('data-order-no');
      if (e.target.checked) {
        selectedOrderNos.add(orderNo);
      } else {
        selectedOrderNos.delete(orderNo);
      }
      updateCalculations();
    });
  });

  // Attach Payment Mode Listeners
  const modeBtns = modalBody.querySelectorAll('.pay-mode-btn');
  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      modeBtns.forEach(b => {
        b.style.borderColor = 'var(--slate-200)';
        b.style.background = 'white';
        b.style.color = 'var(--slate-700)';
      });
      btn.style.borderColor = 'var(--primary-500)';
      btn.style.background = 'var(--primary-50)';
      btn.style.color = 'var(--primary-800)';
      paymentMode = btn.getAttribute('data-mode');
    });
  });

  updateCalculations();

  // Cancel Handler
  modalBody.querySelector('#btn-cancel-pickup').addEventListener('click', closeModal);

  // Submit Handler
  modalBody.querySelector('#btn-confirm-pickup').addEventListener('click', async () => {
    const submitBtn = modalBody.querySelector('#btn-confirm-pickup');
    submitBtn.disabled = true;
    submitBtn.innerText = 'Settling SQLite...';

    const ordersToSettle = Array.from(selectedOrderNos);
    try {
      for (const orderNo of ordersToSettle) {
        await window.pyApi.settle_pickup(JSON.stringify({ orderNo, paymentMode }));
      }
      closeModal();
      if (window.showToast) {
        window.showToast(`Delivered & cleared ${ordersToSettle.length} order(s) via ${paymentMode}`);
      }
      // Re-fetch customer from database to update balance
      const custs = await window.pyApi.search_customers(customer.id);
      if (Array.isArray(custs) && custs.length > 0) {
        store.setSelectedCustomer(custs[0]);
      } else {
        store.refreshCustomerView();
      }
    } catch (err) {
      console.error('Failed to settle pickup:', err);
      closeModal();
      if (window.showToast) {
        window.showToast('Settlement failed: ' + (err.message || err));
      }
    }
  });
}
