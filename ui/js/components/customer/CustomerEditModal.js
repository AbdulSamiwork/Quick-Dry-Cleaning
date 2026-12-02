/**
 * CustomerEditModal Component
 * Reusable modal for editing customer information with Pakistani phone validation.
 */

import { Modal } from '../common/Modal.js';
import { sanitizePhoneNumber, isValidPakistaniPhone, enforcePakistaniPhoneInput } from '../common/FormControls.js';
import { showAlertDialog } from '../common/DialogModal.js';

export function openCustomerEditModal(customer, onSaved) {
  const modalId = 'modal-edit-customer';
  
  const contentHtml = `
    <div style="display: flex; flex-direction: column; gap: 0.875rem;">
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
        <div>
          <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.25rem;">
            Full Name <span style="color: var(--rose-500);">*</span>
          </label>
          <input type="text" id="edit-cust-name" value="${customer.name || ''}" dir="ltr" style="
            width: 100%; height: 38px; padding: 0.45rem 0.65rem; border-radius: 0.375rem;
            border: 1.5px solid var(--slate-200); font-size: 0.8125rem; font-weight: 600;
            color: var(--slate-800); direction: ltr !important; text-align: left !important;
          " />
        </div>
        <div>
          <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.25rem;">
            Mobile (03xxxxxxxxx) <span style="color: var(--rose-500);">*</span>
          </label>
          <input type="tel" id="edit-cust-mobile" value="${customer.mobile || customer.phone || ''}" dir="ltr" maxlength="11" inputmode="numeric" pattern="[0-9]*" placeholder="03001234567" style="
            width: 100%; height: 38px; padding: 0.45rem 0.65rem; border-radius: 0.375rem;
            border: 1.5px solid var(--slate-200); font-size: 0.8125rem; font-weight: 600;
            color: var(--slate-800); direction: ltr !important; text-align: left !important;
          " />
          <div id="edit-cust-mobile-error" style="display: none; font-size: 0.6875rem; color: var(--rose-600); font-weight: 600; margin-top: 2px;">
            ⚠️ Must start with 03 and be exactly 11 digits (e.g. 03001234567).
          </div>
        </div>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
        <div>
          <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.25rem;">
            Email Address
          </label>
          <input type="email" id="edit-cust-email" value="${customer.email || ''}" dir="ltr" style="
            width: 100%; height: 38px; padding: 0.45rem 0.65rem; border-radius: 0.375rem;
            border: 1.5px solid var(--slate-200); font-size: 0.8125rem; font-weight: 500;
            color: var(--slate-800); direction: ltr !important; text-align: left !important;
          " />
        </div>
        <div>
          <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.25rem;">
            Credit Rating
          </label>
          <select id="edit-cust-credit" style="
            width: 100%; height: 38px; padding: 0.45rem 0.65rem; border-radius: 0.375rem;
            border: 1.5px solid var(--slate-200); font-size: 0.8125rem; font-weight: 600;
            color: var(--slate-800); background: #ffffff;
          ">
            <option value="A+" ${customer.credit_rating === 'A+' ? 'selected' : ''}>A+ (VIP / Trusted)</option>
            <option value="A" ${customer.credit_rating === 'A' ? 'selected' : ''}>A (Regular Good)</option>
            <option value="B+" ${customer.credit_rating === 'B+' ? 'selected' : ''}>B+ (Standard)</option>
            <option value="B" ${customer.credit_rating === 'B' ? 'selected' : ''}>B (Strict Payment)</option>
          </select>
        </div>
      </div>

      <div>
        <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.25rem;">
          Address
        </label>
        <textarea id="edit-cust-address" rows="2" dir="ltr" style="
          width: 100%; padding: 0.45rem 0.65rem; border-radius: 0.375rem;
          border: 1.5px solid var(--slate-200); font-size: 0.8125rem; font-weight: 500;
          color: var(--slate-800); direction: ltr !important; text-align: left !important; resize: vertical;
        ">${customer.address || ''}</textarea>
      </div>

      <div>
        <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.25rem;">
          Preferences (comma separated)
        </label>
        <input type="text" id="edit-cust-prefs" value="${Array.isArray(customer.preferences) ? customer.preferences.join(', ') : (customer.preferences || '')}" placeholder="Medium Starch, Hanger Pack" dir="ltr" style="
          width: 100%; height: 38px; padding: 0.45rem 0.65rem; border-radius: 0.375rem;
          border: 1.5px solid var(--slate-200); font-size: 0.8125rem; font-weight: 500;
          color: var(--slate-800); direction: ltr !important; text-align: left !important;
        " />
      </div>

      <div>
        <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 0.25rem;">
          Internal Notes
        </label>
        <input type="text" id="edit-cust-notes" value="${customer.notes || ''}" placeholder="VIP regular, delicate fabrics, etc." dir="ltr" style="
          width: 100%; height: 38px; padding: 0.45rem 0.65rem; border-radius: 0.375rem;
          border: 1.5px solid var(--slate-200); font-size: 0.8125rem; font-weight: 500;
          color: var(--slate-800); direction: ltr !important; text-align: left !important;
        " />
      </div>
    </div>
  `;

  const footerHtml = `
    <button type="button" class="btn-secondary" id="btn-cancel-cust-edit" style="padding: 0.5rem 1rem; font-size: 0.8125rem;">Cancel</button>
    <button type="button" class="btn-primary" id="btn-save-cust-edit" style="padding: 0.5rem 1.25rem; font-size: 0.8125rem;">Save Changes</button>
  `;

  const modal = new Modal({
    id: modalId,
    title: `✏️ Edit Customer Profile (${customer.membership_id || customer.id})`,
    contentHtml,
    footerHtml,
    maxWidth: '520px'
  });

  const modalEl = modal.mount();

  const cancelBtn = modalEl.querySelector('#btn-cancel-cust-edit');
  if (cancelBtn) cancelBtn.addEventListener('click', () => modal.close());

  const saveBtn = modalEl.querySelector('#btn-save-cust-edit');
  const nameInput = modalEl.querySelector('#edit-cust-name');
  const mobileInput = modalEl.querySelector('#edit-cust-mobile');
  const mobileErr = modalEl.querySelector('#edit-cust-mobile-error');

  if (mobileInput) {
    enforcePakistaniPhoneInput(mobileInput, mobileErr);
  }

  if (saveBtn) {
    saveBtn.addEventListener('click', async () => {
      const name = (nameInput?.value || '').trim();
      const rawMobile = (mobileInput?.value || '').trim();
      const cleanMobile = sanitizePhoneNumber(rawMobile);
      const email = (modalEl.querySelector('#edit-cust-email')?.value || '').trim();
      const address = (modalEl.querySelector('#edit-cust-address')?.value || '').trim();
      const credit_rating = modalEl.querySelector('#edit-cust-credit')?.value || 'A+';
      const prefsRaw = (modalEl.querySelector('#edit-cust-prefs')?.value || '').trim();
      const notes = (modalEl.querySelector('#edit-cust-notes')?.value || '').trim();

      if (!name) {
        if (window.showToast) window.showToast('Customer full name is required.');
        nameInput?.focus();
        return;
      }

      if (!isValidPakistaniPhone(cleanMobile)) {
        if (mobileErr) mobileErr.style.display = 'block';
        if (mobileInput) {
          mobileInput.style.borderColor = 'var(--rose-500)';
          mobileInput.focus();
        }
        if (window.showToast) window.showToast('⚠️ Mobile must start with 03 and be 11 digits');
        return;
      }
      if (mobileErr) mobileErr.style.display = 'none';

      const preferences = prefsRaw ? prefsRaw.split(',').map(p => p.trim()).filter(Boolean) : [];

      saveBtn.disabled = true;
      saveBtn.innerText = 'Saving...';

      try {
        const payload = {
          id: customer.id,
          name,
          mobile: cleanMobile,
          email,
          address,
          credit_rating,
          preferences,
          notes
        };

        const res = await window.pyApi.update_customer(JSON.stringify(payload));
        const parsed = typeof res === 'string' ? JSON.parse(res) : res;
        if (parsed && (parsed.success || parsed.customer)) {
          const updated = parsed.customer || parsed;
          if (window.showToast) window.showToast(`Customer profile for ${updated.name} updated!`);
          modal.close();
          if (typeof onSaved === 'function') {
            onSaved(updated);
          }
        } else {
          await showAlertDialog({
            title: 'Customer Update Failed',
            message: parsed ? parsed.error : 'Could not update customer record.',
            type: 'warning'
          });
          saveBtn.disabled = false;
          saveBtn.innerText = 'Save Changes';
        }
      } catch (err) {
        await showAlertDialog({
          title: 'Update Error',
          message: err.message || 'An unexpected error occurred.',
          type: 'danger'
        });
        saveBtn.disabled = false;
        saveBtn.innerText = 'Save Changes';
      }
    });
  }
}
