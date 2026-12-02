/**
 * QDC Desktop App - Store Information Settings Tab
 * Allows admin to configure Store Name, Address, Phone, Mobile, Email, and Tagline.
 * Syncs with thermal/laser receipts, WhatsApp messages, reports, and app header.
 */

import { showAlertDialog } from '../common/DialogModal.js';

const DEFAULTS = {
  store_name: 'QUICK DRY CLEANING SOFTWARE',
  store_address: 'Main Commercial Market, DHA Phase 5, Lahore',
  store_phone: '042-35890000',
  store_mobile: '0300-8800957',
  store_email: '',
  store_tagline: 'Store Terminal • POS Hub',
};

function formatContactLine(phone, mobile) {
  const parts = [];
  if (phone && phone.trim()) parts.push(`Tel: ${phone.trim()}`);
  if (mobile && mobile.trim()) parts.push(`Mob: ${mobile.trim()}`);
  return parts.join(' | ');
}

export async function renderStoreInformationTab(container) {
  container.innerHTML = `
    <div style="padding: 3rem; text-align: center; color: var(--slate-400); font-weight: 600;">
      Loading store information...
    </div>
  `;

  let info = { ...DEFAULTS };
  try {
    const raw = await window.pyApi.get_store_info();
    const res = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (res && res.store_info) {
      info = { ...DEFAULTS, ...res.store_info };
    }
  } catch (err) {
    console.warn('Could not load store info:', err);
  }

  const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const inputStyle = `
    width: 100%; box-sizing: border-box; padding: 0.55rem 0.75rem;
    border-radius: 0.5rem; border: 1.5px solid var(--slate-300);
    font-size: 0.875rem; font-weight: 600; color: var(--slate-800);
    outline: none; background: white;
    direction: ltr !important; text-align: left !important;
  `;

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 1.25rem;">
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 1.25rem; align-items: start;">

        <!-- Left Card: Store Details Form -->
        <div class="card-modern" style="padding: 1.25rem 1.5rem; background: white; border: 1px solid var(--slate-200); border-radius: 0.75rem;">
          <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 1rem; padding-bottom: 0.625rem; border-bottom: 1px solid var(--slate-100);">
            <span style="font-size: 1.25rem;">🏪</span>
            <div>
              <h3 style="margin: 0; font-size: 1rem; font-weight: 800; color: var(--slate-900);">Store Information</h3>
              <p style="margin: 0; font-size: 0.75rem; color: var(--slate-500);">Used on thermal/laser receipts, WhatsApp slips, reports, and header.</p>
            </div>
          </div>

          <div style="display: flex; flex-direction: column; gap: 0.875rem;">
            <div>
              <label for="si-store-name" style="display: block; font-size: 0.75rem; font-weight: 800; color: var(--slate-700); margin-bottom: 0.3rem;">
                Store Name *
              </label>
              <input id="si-store-name" type="text" dir="ltr" value="${esc(info.store_name)}" placeholder="e.g. Quick Dry Cleaning" style="${inputStyle}" />
            </div>

            <div>
              <label for="si-store-address" style="display: block; font-size: 0.75rem; font-weight: 800; color: var(--slate-700); margin-bottom: 0.3rem;">
                Store Address *
              </label>
              <input id="si-store-address" type="text" dir="ltr" value="${esc(info.store_address)}" placeholder="e.g. Main Commercial Market, DHA Phase 5, Lahore" style="${inputStyle}" />
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
              <div>
                <label for="si-store-phone" style="display: block; font-size: 0.75rem; font-weight: 800; color: var(--slate-700); margin-bottom: 0.3rem;">
                  Landline / Tel
                </label>
                <input id="si-store-phone" type="text" dir="ltr" value="${esc(info.store_phone)}" placeholder="e.g. 042-35890000" style="${inputStyle}" />
              </div>
              <div>
                <label for="si-store-mobile" style="display: block; font-size: 0.75rem; font-weight: 800; color: var(--slate-700); margin-bottom: 0.3rem;">
                  Mobile / WhatsApp
                </label>
                <input id="si-store-mobile" type="text" dir="ltr" value="${esc(info.store_mobile)}" placeholder="e.g. 0300-8800957" style="${inputStyle}" />
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
              <div>
                <label for="si-store-email" style="display: block; font-size: 0.75rem; font-weight: 800; color: var(--slate-700); margin-bottom: 0.3rem;">
                  Email (Optional)
                </label>
                <input id="si-store-email" type="email" dir="ltr" value="${esc(info.store_email)}" placeholder="e.g. info@store.com" style="${inputStyle}" />
              </div>
              <div>
                <label for="si-store-tagline" style="display: block; font-size: 0.75rem; font-weight: 800; color: var(--slate-700); margin-bottom: 0.3rem;">
                  Terminal Tagline
                </label>
                <input id="si-store-tagline" type="text" dir="ltr" value="${esc(info.store_tagline)}" placeholder="Store Terminal • POS Hub" style="${inputStyle}" />
              </div>
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end; gap: 0.625rem; margin-top: 1.25rem; padding-top: 1rem; border-top: 1px solid var(--slate-100);">
            <button id="btn-save-store-info" class="btn-primary" style="padding: 0.55rem 1.25rem; font-size: 0.875rem; font-weight: 800; display: inline-flex; align-items: center; gap: 0.4rem;">
              <span>💾</span>
              <span>Save Store Information</span>
            </button>
          </div>
        </div>

        <!-- Right Card: Live Receipt Header Preview -->
        <div class="card-modern" style="padding: 1.25rem 1.5rem; background: var(--slate-50); border: 1px solid var(--slate-200); border-radius: 0.75rem;">
          <div style="font-size: 0.75rem; font-weight: 800; color: var(--slate-500); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.75rem;">
            Live Receipt &amp; Slip Header Preview
          </div>
          <div style="background: white; border: 1px dashed var(--slate-300); border-radius: 0.5rem; padding: 1.25rem 1rem; text-align: center; font-family: 'Consolas', 'Courier New', monospace; color: #000;">
            <div id="si-preview-name" style="font-size: 1rem; font-weight: 900; letter-spacing: 0.5px; margin-bottom: 0.25rem;">
              ${esc(info.store_name)}
            </div>
            <div id="si-preview-address" style="font-size: 0.75rem; line-height: 1.35; margin-bottom: 0.2rem;">
              ${esc(info.store_address)}
            </div>
            <div id="si-preview-contact" style="font-size: 0.75rem; line-height: 1.35;">
              ${esc(formatContactLine(info.store_phone, info.store_mobile))}
            </div>
            <div id="si-preview-email" style="font-size: 0.7rem; color: #444; margin-top: 0.15rem; display: ${info.store_email ? 'block' : 'none'};">
              ${esc(info.store_email)}
            </div>
            <div style="border-top: 2px solid #000; border-bottom: 2px solid #000; margin-top: 0.75rem; padding: 0.25rem 0; font-size: 0.8rem; font-weight: 900; background: #000; color: #fff;">
              INVOICE / TOKEN: #1001
            </div>
          </div>
        </div>

      </div>
    </div>
  `;

  const nameEl = container.querySelector('#si-store-name');
  const addrEl = container.querySelector('#si-store-address');
  const phoneEl = container.querySelector('#si-store-phone');
  const mobileEl = container.querySelector('#si-store-mobile');
  const emailEl = container.querySelector('#si-store-email');
  const taglineEl = container.querySelector('#si-store-tagline');
  const saveBtn = container.querySelector('#btn-save-store-info');

  const updatePreview = () => {
    const pName = container.querySelector('#si-preview-name');
    const pAddr = container.querySelector('#si-preview-address');
    const pContact = container.querySelector('#si-preview-contact');
    const pEmail = container.querySelector('#si-preview-email');
    if (pName) pName.textContent = nameEl.value.trim() || DEFAULTS.store_name;
    if (pAddr) pAddr.textContent = addrEl.value.trim() || DEFAULTS.store_address;
    if (pContact) pContact.textContent = formatContactLine(phoneEl.value, mobileEl.value);
    if (pEmail) {
      const em = emailEl.value.trim();
      pEmail.textContent = em;
      pEmail.style.display = em ? 'block' : 'none';
    }
  };

  [nameEl, addrEl, phoneEl, mobileEl, emailEl].forEach((el) => {
    if (el) el.addEventListener('input', updatePreview);
  });

  if (saveBtn) {
    saveBtn.addEventListener('click', async () => {
      const storeName = nameEl.value.trim();
      const storeAddress = addrEl.value.trim();
      if (!storeName) {
        await showAlertDialog({
          title: 'Store Name Required',
          message: 'Please enter a Store Name before saving.',
          type: 'warning',
        });
        nameEl.focus();
        return;
      }

      const payload = {
        store_name: storeName,
        store_address: storeAddress,
        store_phone: phoneEl.value.trim(),
        store_mobile: mobileEl.value.trim(),
        store_email: emailEl.value.trim(),
        store_tagline: taglineEl.value.trim() || DEFAULTS.store_tagline,
      };

      saveBtn.disabled = true;
      const origHtml = saveBtn.innerHTML;
      saveBtn.innerHTML = '<span>⏳</span><span>Saving...</span>';
      try {
        const raw = await window.pyApi.save_store_info(JSON.stringify({ store_info: payload }));
        const res = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (res && res.success) {
          window.__qdcStoreInfo = payload;
          window.dispatchEvent(new CustomEvent('qdc-store-info-updated', { detail: payload }));
          if (window.showToast) {
            window.showToast('Store Information saved and synced across slips & header.');
          }
        } else {
          await showAlertDialog({
            title: 'Save Failed',
            message: (res && res.error) ? res.error : 'Could not save store information.',
            type: 'danger',
          });
        }
      } catch (err) {
        console.error('save_store_info error:', err);
        await showAlertDialog({
          title: 'Error',
          message: 'Failed to save store information: ' + err.message,
          type: 'danger',
        });
      } finally {
        saveBtn.disabled = false;
        saveBtn.innerHTML = origHtml;
      }
    });
  }
}
