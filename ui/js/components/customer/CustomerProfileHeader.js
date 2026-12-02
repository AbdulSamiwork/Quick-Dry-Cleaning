/**
 * CustomerProfileHeader Component
 * Profile header, contact information, account balance, and KPI metric summary.
 */

import { renderKpiCard } from '../common/KpiCard.js';
import { openCustomerEditModal } from './CustomerEditModal.js';
import { openPickUpSettlementModal } from './pickup_settlement_modal.js';
import { store } from '../../store.js';
import { cartManager } from '../pos/cart_drawer.js';

export function renderCustomerProfileHeader(customer, { onCustomerUpdated, pendingOrdersCount = 0, underProcessPcs = 0, readyPcs = 0 } = {}) {
  const balance = Number(customer.amount_due || customer.amountDue || 0);
  const spent = Number(customer.total_spent || customer.totalSpent || 0);
  const initials = (customer.name || 'CU').slice(0, 2).toUpperCase();
  const prefs = Array.isArray(customer.preferences) ? customer.preferences : ['Medium Starch', 'Hanger Pack'];

  return `
    <div class="customer-profile-header-wrapper">
      <!-- Top Action Bar -->
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.25rem; flex-wrap: wrap; gap: 0.75rem;">
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <button id="btn-back-to-hub" class="btn-secondary" style="padding: 0.375rem 0.875rem; font-size: 0.8125rem; font-weight: 700; display: inline-flex; align-items: center; gap: 0.375rem;">
            <span>👥</span>
            <span>All Customers</span>
          </button>
          <button id="btn-back-to-portal" class="btn-secondary" style="padding: 0.375rem 0.875rem; font-size: 0.8125rem;">
            <span>← Search Portal</span>
          </button>
        </div>

        <div style="display: flex; gap: 0.625rem; align-items: center; flex-wrap: wrap;">
          <button id="btn-whatsapp-reminder" style="
            padding: 0.5rem 1rem; font-size: 0.8125rem; font-weight: 800; background: #25D366;
            color: white; border: 1.5px solid #1ebe5d; border-radius: 0.375rem; cursor: pointer;
            display: inline-flex; align-items: center; gap: 0.375rem; box-shadow: 0 2px 4px rgba(37,211,102,0.25);
            transition: background 0.15s ease;
          " title="Send WhatsApp status and pickup reminder to customer">
            <span style="font-size: 1rem; line-height: 1;">💬</span>
            <span>WhatsApp Reminder</span>
          </button>

          <button id="btn-drop-new-order" class="btn-primary" style="padding: 0.5rem 1.15rem; font-size: 0.8125rem;">
            <span>+</span>
            <span>Drop (New Order)</span>
          </button>

          <button id="btn-pickup-settlement" class="btn-secondary" style="padding: 0.5rem 1.15rem; font-size: 0.8125rem; border-color: var(--primary-400); color: var(--primary-800); background: var(--primary-50);">
            <span>📦</span>
            <span>Pick Up Garments</span>
          </button>
        </div>
      </div>

      <!-- Customer Profile Header Card -->
      <div class="card-modern" style="padding: 1.5rem; margin-bottom: 1.5rem; border-left: 5px solid var(--primary-500);">
        <div style="display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 1rem;">
          
          <!-- Left: Identity & Contact -->
          <div style="display: flex; gap: 1rem; align-items: flex-start; flex: 1 1 300px;">
            <div style="width: 3.5rem; height: 3.5rem; border-radius: 9999px; background: linear-gradient(135deg, var(--primary-100), var(--primary-200)); color: var(--primary-800); display: flex; align-items: center; justify-content: center; font-size: 1.25rem; font-weight: 900; box-shadow: var(--shadow-sm); flex-shrink: 0;">
              ${initials}
            </div>
            <div>
              <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
                <h2 style="font-size: 1.375rem; font-weight: 900; color: var(--slate-900);">
                  ${customer.name}
                </h2>
                <span style="font-size: 0.75rem; font-weight: 700; color: var(--primary-700); background: var(--primary-50); border: 1px solid var(--primary-200); padding: 0.125rem 0.5rem; border-radius: 9999px;">
                  ${customer.membership_id || customer.membershipId || 'MEM-8800'}
                </span>
                <span style="font-size: 0.75rem; font-weight: 800; color: #b45309; background: #fef3c7; border: 1px solid #fde68a; padding: 0.125rem 0.5rem; border-radius: 9999px;">
                  Credit: ${customer.credit_rating || customer.creditRating || 'A+'}
                </span>
              </div>

              <!-- Contact Info -->
              <div style="display: flex; flex-wrap: wrap; gap: 1.25rem; margin-top: 0.5rem; font-size: 0.8125rem; color: var(--slate-600);">
                <span style="display: flex; align-items: center; gap: 0.375rem;">
                  📞 <strong>${customer.mobile || customer.phone || 'N/A'}</strong>
                </span>
                <span style="display: flex; align-items: center; gap: 0.375rem;">
                  ✉️ ${customer.email || 'No email registered'}
                </span>
                <span style="display: flex; align-items: center; gap: 0.375rem;">
                  📍 ${customer.address || 'Address not provided'}
                </span>
              </div>

              <!-- Preferences -->
              <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.75rem;">
                <span style="font-size: 0.6875rem; font-weight: 800; color: var(--slate-400); text-transform: uppercase; align-self: center;">
                  Preferences:
                </span>
                ${prefs.map(pref => `
                  <span class="badge-preference">
                    ✓ ${pref}
                  </span>
                `).join('')}
              </div>
            </div>
          </div>

          <!-- Right: Balance & Edit -->
          <div style="text-align: right; background: var(--slate-50); border: 1px solid var(--slate-200); padding: 0.75rem 1.25rem; border-radius: 0.625rem; min-width: 170px;">
            <div style="font-size: 0.6875rem; font-weight: 800; color: var(--slate-500); text-transform: uppercase;">
              Account Balance
            </div>
            <div id="customer-account-balance-val" style="font-size: 1.5rem; font-weight: 900; color: ${balance > 0 ? 'var(--rose-600)' : 'var(--primary-600)'};">
              Rs. ${balance.toLocaleString()}
            </div>
            <div style="font-size: 0.6875rem; color: var(--slate-400); margin-top: 0.125rem;">
              Total Spent: Rs. ${spent.toLocaleString()}
            </div>
            <button id="btn-edit-customer" style="
              margin-top: 0.625rem; width: 100%; padding: 0.35rem 0.65rem; border-radius: 0.375rem;
              border: 1.5px solid var(--primary-500); background: white; color: var(--primary-700);
              font-size: 0.75rem; font-weight: 800; cursor: pointer; display: flex; align-items: center;
              justify-content: center; gap: 0.375rem; transition: all 0.15s ease;
            " title="Edit customer profile details">
              <span>✏️</span>
              <span>Edit Customer Info</span>
            </button>
          </div>

        </div>
      </div>

      <!-- KPI Summary Cards Grid (4 Cards) -->
      <div id="customer-kpi-container" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
        ${renderKpiCard({
          title: 'Pending Orders',
          value: pendingOrdersCount.toString(),
          subtext: 'Active in pipeline',
          colorScheme: 'emerald'
        })}
        ${renderKpiCard({
          title: 'Amount Due',
          value: `Rs. ${balance.toLocaleString()}`,
          subtext: 'Payment pending clearance',
          colorScheme: balance > 0 ? 'rose' : 'emerald'
        })}
        ${renderKpiCard({
          title: 'Pcs Under Process',
          value: `${underProcessPcs} pcs`,
          subtext: 'In washing/ironing',
          colorScheme: 'blue'
        })}
        ${renderKpiCard({
          title: 'Pcs Ready for Pick Up',
          value: `${readyPcs} pcs`,
          subtext: 'Packaged & ready on shelf',
          colorScheme: 'amber'
        })}
      </div>
    </div>
  `;
}

export function attachCustomerProfileHeaderEvents(container, customer, onCustomerUpdated) {
  const btnHub = container.querySelector('#btn-back-to-hub');
  if (btnHub) {
    btnHub.addEventListener('click', () => {
      store.setState({ selectedCustomer: null, _viewNonce: Date.now() });
    });
  }

  const btnPortal = container.querySelector('#btn-back-to-portal');
  if (btnPortal) {
    btnPortal.addEventListener('click', () => store.setActiveMenu('home'));
  }

  const btnDrop = container.querySelector('#btn-drop-new-order');
  if (btnDrop) {
    btnDrop.addEventListener('click', () => {
      cartManager.prepareForCustomerDrop(customer);
      store.setActiveMenu('pos');
    });
  }

  const btnPickup = container.querySelector('#btn-pickup-settlement');
  if (btnPickup) {
    btnPickup.addEventListener('click', () => openPickUpSettlementModal(customer));
  }

  const btnEdit = container.querySelector('#btn-edit-customer');
  if (btnEdit) {
    btnEdit.addEventListener('click', () => {
      openCustomerEditModal(customer, (updated) => {
        if (typeof onCustomerUpdated === 'function') {
          onCustomerUpdated(updated);
        }
      });
    });
  }

  const btnWa = container.querySelector('#btn-whatsapp-reminder');
  if (btnWa) {
    btnWa.addEventListener('click', () => {
      const phone = (customer.mobile || customer.phone || '').replace(/\D/g, '');
      const storeName = (window.__qdcStoreInfo && window.__qdcStoreInfo.store_name) || 'Quick Dry Cleaning';
      const balance = Number(customer.amount_due || customer.amountDue || 0);
      const text = encodeURIComponent(
        `Assalam-o-Alaikum ${customer.name},\nThis is a status update from ${storeName}.\nYour pending balance: Rs. ${balance.toLocaleString()}.\nThank you for choosing us!`
      );
      const waUrl = `https://wa.me/92${phone.startsWith('0') ? phone.slice(1) : phone}?text=${text}`;
      window.open(waUrl, '_blank');
    });
  }
}
