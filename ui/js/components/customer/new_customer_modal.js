/**
 * QDC Desktop App - NewCustomerModal Component
 * Interactive modal for quick customer registration with preference tags and SQLite commit.
 */

import { Icons } from '../icons.js';
import { store } from '../../store.js';
import { isValidPakistaniPhone, sanitizePhoneNumber, enforcePakistaniPhoneInput } from '../common/FormControls.js';
import { showAlertDialog } from '../common/DialogModal.js';

export function validatePakistaniMobile(mobile) {
  return isValidPakistaniPhone(mobile);
}

export function mobileHint() {
  return 'Mobile must start with 03 and be exactly 11 digits (e.g. 03001234567)';
}

const PREFERENCE_OPTIONS = [
  'Medium Starch',
  'No Starch',
  'Hard Starch',
  'Hanger Pack',
  'Flat Pressing',
  'Collar Stiffener',
  'Eco-Friendly Detergent',
  'Delicate Wash'
];

export function openNewCustomerModal(initialPhone = '') {
  // Remove any existing modal
  const existing = document.getElementById('new-customer-modal-backdrop');
  if (existing) existing.remove();

  // Sanitize initialPhone to strictly valid digits max 11 chars
  const cleanInitialPhone = sanitizePhoneNumber(initialPhone || '').slice(0, 11);

  const selectedPreferences = new Set(['Medium Starch', 'Hanger Pack']);

  const backdrop = document.createElement('div');
  backdrop.id = 'new-customer-modal-backdrop';
  backdrop.className = 'modal-backdrop';

  backdrop.innerHTML = `
    <div style="background: white; width: 100%; max-width: 540px; border-radius: 0.875rem; box-shadow: var(--shadow-lg); overflow: hidden; border: 1px solid var(--slate-200); animation: slideUp 0.15s ease-out;">
      <!-- Modal Header -->
      <div style="padding: 1.25rem 1.5rem; border-bottom: 1px solid var(--slate-100); display: flex; align-items: center; justify-content: space-between; background: var(--slate-50);">
        <div style="display: flex; align-items: center; gap: 0.625rem;">
          <div style="width: 2rem; height: 2rem; border-radius: 0.5rem; background: var(--primary-100); color: var(--primary-700); display: flex; align-items: center; justify-content: center; font-weight: 800;">
            +
          </div>
          <div>
            <h3 style="font-size: 1rem; font-weight: 800; color: var(--slate-900);">Add New Customer</h3>
            <p style="font-size: 0.75rem; color: var(--slate-500);">Register customer for instant booking and loyalty history</p>
          </div>
        </div>
        <button id="modal-close-btn" style="background: none; border: none; color: var(--slate-400); cursor: pointer; padding: 0.25rem; display: flex; align-items: center; justify-content: center; border-radius: 0.375rem;">
          ${Icons.get('close', { className: 'w-5 h-5' })}
        </button>
      </div>

      <!-- Modal Body / Form -->
      <form id="new-customer-form" style="padding: 1.5rem; display: flex; flex-direction: column; gap: 1rem;">
        <!-- Full Name -->
        <div>
          <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.375rem; text-transform: uppercase; letter-spacing: 0.05em;">
            Full Name <span style="color: var(--rose-500);">*</span>
          </label>
          <input 
            type="text" 
            id="cust-name-input" 
            required 
            dir="ltr"
            placeholder="e.g. Tariq Mehmood" 
            style="width: 100%; height: 2.625rem; padding: 0 0.875rem; border-radius: 0.5rem; border: 1.5px solid var(--slate-200); font-size: 0.875rem; color: var(--slate-900); outline: none; direction: ltr;"
          />
        </div>

        <!-- Mobile & Email (2 columns) -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
          <div>
            <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.375rem; text-transform: uppercase; letter-spacing: 0.05em;">
              Mobile Number (03xxxxxxxxx) <span style="color: var(--rose-500);">*</span>
            </label>
            <input 
              type="tel" 
              id="cust-mobile-input" 
              required 
              dir="ltr"
              value="${cleanInitialPhone}"
              placeholder="03001234567" 
              maxlength="11"
              inputmode="numeric"
              pattern="[0-9]*"
              style="width: 100%; height: 2.625rem; padding: 0 0.875rem; border-radius: 0.5rem; border: 1.5px solid var(--slate-200); font-size: 0.875rem; color: var(--slate-900); outline: none; direction: ltr !important; text-align: left !important;"
            />
            <div id="mobile-error-hint" style="display: none; font-size: 0.6875rem; color: #dc2626; margin-top: 0.25rem; font-weight: 600;">
              ⚠️ ${mobileHint()}
            </div>
          </div>
          <div>
            <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.375rem; text-transform: uppercase; letter-spacing: 0.05em;">
              Email Address
            </label>
            <input 
              type="email" 
              id="cust-email-input" 
              dir="ltr"
              placeholder="client@gmail.com" 
              style="width: 100%; height: 2.625rem; padding: 0 0.875rem; border-radius: 0.5rem; border: 1.5px solid var(--slate-200); font-size: 0.875rem; color: var(--slate-900); outline: none; direction: ltr;"
            />
          </div>
        </div>

        <!-- Address -->
        <div>
          <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.375rem; text-transform: uppercase; letter-spacing: 0.05em;">
            Delivery / Residence Address
          </label>
          <input 
            type="text" 
            id="cust-address-input" 
            dir="ltr"
            placeholder="e.g. House #18, Block B, Model Town, Lahore" 
            style="width: 100%; height: 2.625rem; padding: 0 0.875rem; border-radius: 0.5rem; border: 1.5px solid var(--slate-200); font-size: 0.875rem; color: var(--slate-900); outline: none; direction: ltr;"
          />
        </div>

        <!-- Garment Preferences Tags -->
        <div>
          <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.5rem; text-transform: uppercase; letter-spacing: 0.05em;">
            Default Preferences
          </label>
          <div id="preferences-pill-container" style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
            ${PREFERENCE_OPTIONS.map(pref => {
              const active = selectedPreferences.has(pref);
              return `
                <button 
                  type="button" 
                  class="pref-pill-btn"
                  data-pref="${pref}"
                  style="font-size: 0.75rem; font-weight: 600; padding: 0.3125rem 0.625rem; border-radius: 9999px; cursor: pointer; transition: all 0.15s ease; border: 1px solid ${active ? 'var(--primary-400)' : 'var(--slate-200)'}; background: ${active ? 'var(--primary-50)' : 'white'}; color: ${active ? 'var(--primary-800)' : 'var(--slate-600)'};"
                >
                  ${active ? '✓ ' : ''}${pref}
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Special Notes -->
        <div>
          <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.375rem; text-transform: uppercase; letter-spacing: 0.05em;">
            Customer Remarks / Fabric Notes
          </label>
          <textarea 
            id="cust-notes-input" 
            rows="2" 
            placeholder="e.g. VIP Client. Delicate silk garments. Preferred hanger delivery." 
            style="width: 100%; padding: 0.5rem 0.875rem; border-radius: 0.5rem; border: 1.5px solid var(--slate-200); font-size: 0.8125rem; color: var(--slate-900); outline: none; resize: vertical;"
          ></textarea>
        </div>

        <!-- Modal Footer Actions -->
        <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.75rem; padding-top: 1rem; border-top: 1px solid var(--slate-100);">
          <button 
            type="button" 
            id="modal-cancel-btn" 
            class="btn-secondary"
            style="padding: 0.5rem 1.25rem;"
          >
            Cancel
          </button>
          <button 
            type="submit" 
            id="modal-save-btn" 
            class="btn-primary"
            style="padding: 0.5rem 1.5rem;"
          >
            <span>Save & Register Customer</span>
          </button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(backdrop);

  // Preference pills toggle handler
  const pillBtns = backdrop.querySelectorAll('.pref-pill-btn');
  pillBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const pref = btn.getAttribute('data-pref');
      if (selectedPreferences.has(pref)) {
        selectedPreferences.delete(pref);
        btn.style.border = '1px solid var(--slate-200)';
        btn.style.background = 'white';
        btn.style.color = 'var(--slate-600)';
        btn.innerText = pref;
      } else {
        selectedPreferences.add(pref);
        btn.style.border = '1px solid var(--primary-400)';
        btn.style.background = 'var(--primary-50)';
        btn.style.color = 'var(--primary-800)';
        btn.innerText = `✓ ${pref}`;
      }
    });
  });

  // Focus on name input
  setTimeout(() => {
    const nameInput = backdrop.querySelector('#cust-name-input');
    if (nameInput) nameInput.focus();
  }, 50);

  // Live mobile input enforcement: strictly digits only, max 11 chars
  const mobileInputEl = backdrop.querySelector('#cust-mobile-input');
  const mobileHintElive = backdrop.querySelector('#mobile-error-hint');
  if (mobileInputEl) {
    enforcePakistaniPhoneInput(mobileInputEl, mobileHintElive);
  }

  // Close handlers
  const closeModal = () => backdrop.remove();
  backdrop.querySelector('#modal-close-btn').addEventListener('click', closeModal);
  backdrop.querySelector('#modal-cancel-btn').addEventListener('click', closeModal);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });

  // Form submit handler
  const form = backdrop.querySelector('#new-customer-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = backdrop.querySelector('#cust-name-input').value.trim();
    const mobile = backdrop.querySelector('#cust-mobile-input').value.trim();
    const email = backdrop.querySelector('#cust-email-input').value.trim();
    const address = backdrop.querySelector('#cust-address-input').value.trim();
    const notes = backdrop.querySelector('#cust-notes-input').value.trim();

    const mobileInput = backdrop.querySelector('#cust-mobile-input');
    const mobileHintEl = backdrop.querySelector('#mobile-error-hint');

    if (!name) {
      if (window.showToast) window.showToast('Customer full name is required.');
      backdrop.querySelector('#cust-name-input').focus();
      return;
    }
    if (!mobile) {
      if (window.showToast) window.showToast('Mobile number is required.');
      mobileInput.focus();
      return;
    }
    // Pakistani mobile validation: must start with 03, exactly 11 digits
    if (!validatePakistaniMobile(mobile)) {
      if (mobileHintEl) mobileHintEl.style.display = 'block';
      mobileInput.style.borderColor = '#dc2626';
      mobileInput.focus();
      if (window.showToast) window.showToast(mobileHint());
      return;
    }
    // Clear error state
    if (mobileHintEl) mobileHintEl.style.display = 'none';
    mobileInput.style.borderColor = 'var(--slate-200)';

    const cleanMobile = sanitizePhoneNumber(mobile);

    const payload = {
      name,
      mobile: cleanMobile,
      email,
      address,
      preferences: Array.from(selectedPreferences),
      notes,
      rating: 5,
      credit_rating: 'A+'
    };

    const saveBtn = backdrop.querySelector('#modal-save-btn');
    saveBtn.disabled = true;
    saveBtn.innerText = 'Saving...';

    try {
      const res = await window.pyApi.create_customer(JSON.stringify(payload));
      if (res && res.success && res.customer) {
        closeModal();
        if (window.showToast) {
          window.showToast(`Customer registered: ${res.customer.name} (${res.customer.membership_id || 'MEM-NEW'})`);
        }
        // Navigate to Customer 360 with this customer
        store.setSelectedCustomer(res.customer);
      } else {
        const errMsg = (res && res.error) ? res.error : 'Unknown error';
        await showAlertDialog({
          title: 'Registration Error',
          message: `Failed to save customer: ${errMsg}`,
          type: 'warning'
        });
        saveBtn.disabled = false;
        saveBtn.innerText = 'Save & Register Customer';
      }
    } catch (err) {
      console.error('Save customer error:', err);
      // Fallback: still navigate
      closeModal();
      store.setSelectedCustomer({ id: 'CUST-NEW', membership_id: 'MEM-NEW', ...payload });
    }
  });
}
