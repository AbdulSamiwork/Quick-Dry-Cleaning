/**
 * CartCustomerBanner Component
 * Renders verified customer identity or registration banner and delivery due date.
 */

import { isValidPakistaniPhone, sanitizePhoneNumber } from '../common/FormControls.js';

export function renderCartCustomerBanner({
  customer,
  isRealCustomer,
  deliveryDate,
  deliveryTimeLabel = '4:00 PM',
  itemCount,
  urgentMode = null,
  urgentSettings = {}
}) {
  const u1Label = urgentSettings.urgent1Label || 'Same Day 100% Extra';
  const u2Label = urgentSettings.urgent2Label || 'Next Day 50% Extra';
  return `
    <div style="padding: 0.625rem 0.75rem; border-bottom: 1px solid var(--slate-200); background: ${isRealCustomer ? 'var(--slate-50)' : '#fff7ed'}; flex-shrink: 0; border-top: 3px solid ${isRealCustomer ? 'var(--primary-500)' : '#f97316'};">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.375rem;">
        <div id="cart-cust-header-name" style="display: flex; align-items: center; gap: 0.375rem; flex: 1; min-width: 0; cursor: pointer;" title="Click to set or change customer">
          <div style="width: 1.875rem; height: 1.875rem; border-radius: 9999px; background: ${isRealCustomer ? 'var(--primary-100)' : '#ffedd5'}; color: ${isRealCustomer ? 'var(--primary-700)' : '#ea580c'}; display: flex; align-items: center; justify-content: center; font-size: 0.75rem; font-weight: 800; flex-shrink: 0;">
            ${isRealCustomer ? customer.name.slice(0, 2).toUpperCase() : '👤'}
          </div>
          <div style="min-width: 0; flex: 1;">
            ${isRealCustomer ? `
              <div style="font-size: 0.8125rem; font-weight: 900; color: var(--slate-900); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                ${customer.name}
              </div>
              <div style="font-size: 0.625rem; color: var(--primary-700); font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                📞 ${customer.mobile} ${customer.membership_id ? `• ${customer.membership_id}` : ''}
              </div>
            ` : `
              <div style="font-size: 0.75rem; font-weight: 900; color: #c2410c; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                Customer Required
              </div>
              <div style="font-size: 0.625rem; color: #9a3412;">
                Name &amp; Mobile needed for slip
              </div>
            `}
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 0.25rem; flex-shrink: 0;">
          <button id="btn-quick-customer" type="button" style="background: white; border: 1.5px solid ${isRealCustomer ? 'var(--slate-200)' : '#ea580c'}; color: ${isRealCustomer ? 'var(--slate-700)' : '#c2410c'}; padding: 0.2rem 0.5rem; border-radius: 0.375rem; font-size: 0.6875rem; font-weight: 800; cursor: pointer;" title="${isRealCustomer ? 'Change Customer' : 'Set Customer Name & Phone'}">
            <span>${isRealCustomer ? 'Change' : '+ Add'}</span>
          </button>
          ${itemCount > 0 ? `
            <button id="btn-clear-cart" type="button" style="background: none; border: none; font-size: 0.6875rem; font-weight: 700; color: var(--rose-600); cursor: pointer; padding: 0.15rem 0.35rem;" title="Clear Cart">
              Clear
            </button>
          ` : ''}
        </div>
      </div>

      <!-- Quick Customer Registration Form -->
      <div id="quick-customer-form" style="display: none; background: white; border: 1.5px solid var(--primary-500); border-radius: 0.5rem; padding: 0.5rem; margin-bottom: 0.375rem; box-shadow: var(--shadow-md);">
        <div style="font-size: 0.6875rem; font-weight: 800; color: var(--slate-800); margin-bottom: 0.25rem; display: flex; align-items: center; justify-content: space-between;">
          <span>📋 Customer Details for Slip</span>
          <button id="btn-close-quick-cust" type="button" style="background: none; border: none; font-size: 0.8125rem; color: var(--slate-400); cursor: pointer; line-height: 1;">&times;</button>
        </div>
        <input 
          type="text" 
          id="quick-cust-name" 
          placeholder="Customer Full Name *" 
          dir="ltr"
          style="width: 100%; box-sizing: border-box; padding: 0.3rem 0.45rem; border-radius: 0.375rem; border: 1px solid var(--slate-300); font-size: 0.6875rem; font-weight: 700; color: var(--slate-800); margin-bottom: 0.25rem; outline: none; direction: ltr !important; text-align: left !important;"
        />
        <input 
          type="tel" 
          id="quick-cust-phone" 
          placeholder="03xxxxxxxxx (11 digits only)" 
          dir="ltr"
          maxlength="11"
          inputmode="numeric"
          pattern="[0-9]*"
          style="width: 100%; box-sizing: border-box; padding: 0.3rem 0.45rem; border-radius: 0.375rem; border: 1.5px solid var(--slate-300); font-size: 0.6875rem; font-weight: 700; color: var(--slate-800); margin-bottom: 0.2rem; outline: none; direction: ltr !important; text-align: left !important;"
        />
        <div id="quick-cust-phone-error" style="display: none; font-size: 0.625rem; color: #dc2626; font-weight: 700; margin-bottom: 0.35rem;">⚠️ Must start with 03 and be 11 digits (e.g. 03001234567)</div>
        <div style="display: flex; justify-content: flex-end; gap: 0.25rem;">
          <button id="btn-cancel-quick-cust" type="button" style="padding: 0.15rem 0.45rem; border-radius: 0.375rem; border: 1px solid var(--slate-200); background: white; font-size: 0.625rem; font-weight: 700; color: var(--slate-600); cursor: pointer;">Cancel</button>
          <button id="btn-save-quick-cust" type="button" style="padding: 0.15rem 0.65rem; border-radius: 0.375rem; border: none; background: var(--primary-600); font-size: 0.625rem; font-weight: 800; color: white; cursor: pointer;">Save &amp; Select</button>
        </div>
      </div>

      <!-- Delivery Due Date Input -->
      <div style="display: flex; align-items: center; justify-content: space-between; background: white; border: 1px solid ${urgentMode ? '#fca5a5' : 'var(--slate-200)'}; padding: 0.2rem 0.45rem; border-radius: 0.375rem;">
        <span style="font-size: 0.625rem; font-weight: 700; color: ${urgentMode ? '#dc2626' : 'var(--slate-600)'};">
          ${urgentMode ? '⚡ Urgent Due:' : '📅 Due:'}
        </span>
        <div style="display: flex; align-items: center; gap: 0.375rem;">
          <span style="font-size: 0.5625rem; font-weight: 700; color: var(--slate-400);">${deliveryTimeLabel}</span>
          <input 
            type="date" 
            id="cart-delivery-date" 
            value="${deliveryDate}"
            style="border: none; outline: none; font-size: 0.6875rem; font-weight: 700; color: ${urgentMode ? '#b91c1c' : 'var(--slate-800)'}; cursor: pointer;"
          />
        </div>
      </div>

      <!-- Urgent Order Quick Toggles -->
      <div style="display: flex; align-items: center; gap: 0.25rem; margin-top: 0.35rem;">
        <button
          id="btn-urgent-1"
          type="button"
          title="${u1Label}"
          style="flex: 1; min-width: 0; padding: 0.2rem 0.35rem; border-radius: 0.375rem; font-size: 0.625rem; font-weight: 800; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: all 0.12s ease; border: 1px solid ${urgentMode === 1 ? '#b91c1c' : 'var(--slate-200)'}; background: ${urgentMode === 1 ? '#dc2626' : 'white'}; color: ${urgentMode === 1 ? 'white' : 'var(--slate-700)'};"
        >⚡ ${u1Label}</button>
        <button
          id="btn-urgent-2"
          type="button"
          title="${u2Label}"
          style="flex: 1; min-width: 0; padding: 0.2rem 0.35rem; border-radius: 0.375rem; font-size: 0.625rem; font-weight: 800; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: all 0.12s ease; border: 1px solid ${urgentMode === 2 ? '#b91c1c' : 'var(--slate-200)'}; background: ${urgentMode === 2 ? '#dc2626' : 'white'}; color: ${urgentMode === 2 ? 'white' : 'var(--slate-700)'};"
        >⚡ ${u2Label}</button>
        ${urgentMode ? `
          <button
            id="btn-urgent-clear"
            type="button"
            title="Clear Urgent Mode"
            style="padding: 0.2rem 0.4rem; border-radius: 0.375rem; font-size: 0.625rem; font-weight: 800; cursor: pointer; border: 1px solid #fecaca; background: #fef2f2; color: #dc2626; flex-shrink: 0;"
          >✕</button>
        ` : ''}
      </div>
    </div>
  `;
}
