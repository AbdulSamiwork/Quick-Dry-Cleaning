/**
 * QDC Desktop App - WorkshopsTab Component
 * Processing Plants & External Workshops administration (Create, Read, Update, Delete, Address & Default Assignment).
 */

import { Icons } from '../icons.js';
import { showConfirmDialog, showAlertDialog } from '../common/DialogModal.js';

export function renderWorkshopsTab(container, onWorkshopsCountUpdated) {
  let cachedWorkshops = [];

  container.innerHTML = `
    <div class="card-modern" style="padding: 1.25rem; background: white;">
      <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1.25rem;">
        <div>
          <h2 style="font-size: 1rem; font-weight: 800; color: var(--slate-900); margin: 0; display: flex; align-items: center; gap: 0.5rem;">
            <span>🏢</span>
            <span>Processing Plants & Workshops</span>
          </h2>
          <p style="font-size: 0.75rem; color: var(--slate-500); margin-top: 0.2rem;">
            Manage central plants and partner workshops where garments are dispatched for cleaning, washing, and specialized care.
          </p>
        </div>
        <button id="btn-add-workshop" class="btn-primary" style="padding: 0.45rem 1rem; font-size: 0.8125rem; display: inline-flex; align-items: center; gap: 0.375rem;">
          <span>+</span>
          <span>Add New Workshop</span>
        </button>
      </div>

      <div id="workshops-table-wrapper" style="overflow-x: auto; width: 100%;">
        <div style="padding: 2.5rem; text-align: center; color: var(--slate-400);">Loading workshops catalog from SQLite...</div>
      </div>
    </div>
  `;

  async function loadWorkshops() {
    try {
      const res = await window.pyApi.get_workshops();
      const parsed = typeof res === 'string' ? JSON.parse(res) : res;
      cachedWorkshops = (parsed && parsed.workshops) ? parsed.workshops : [];
      if (typeof onWorkshopsCountUpdated === 'function') {
        onWorkshopsCountUpdated(cachedWorkshops.length);
      }
      populateTable(cachedWorkshops);
    } catch (e) {
      console.error('Error fetching workshops:', e);
      const wrapper = container.querySelector('#workshops-table-wrapper');
      if (wrapper) {
        wrapper.innerHTML = `
          <div style="padding: 2rem; text-align: center; color: var(--rose-600); font-size: 0.8125rem;">
            Failed to load workshops: ${e.message}
          </div>
        `;
      }
    }
  }

  function populateTable(workshops) {
    const wrapper = container.querySelector('#workshops-table-wrapper');
    if (!wrapper) return;

    if (workshops.length === 0) {
      wrapper.innerHTML = `
        <div style="padding: 2.5rem; text-align: center; color: var(--slate-400);">
          <div style="font-size: 2rem; margin-bottom: 0.375rem;">🏭</div>
          <div style="font-weight: 700; color: var(--slate-600);">No workshops or processing plants configured.</div>
          <p style="font-size: 0.75rem; margin-top: 0.25rem;">Click "Add New Workshop" to register your first processing plant.</p>
        </div>
      `;
      return;
    }

    wrapper.innerHTML = `
      <table class="table-modern" style="width: 100%; min-width: 700px; border-collapse: collapse; font-size: 0.8125rem;">
        <thead>
          <tr style="background: var(--slate-50); border-bottom: 1.5px solid var(--slate-200); text-align: left; color: var(--slate-600); font-size: 0.6875rem; text-transform: uppercase;">
            <th style="padding: 10px 12px; width: 110px;">Status</th>
            <th style="padding: 10px 12px;">Workshop / Plant Name</th>
            <th style="padding: 10px 12px; width: 160px;">Contact Person</th>
            <th style="padding: 10px 12px; width: 140px;">Phone / Mobile</th>
            <th style="padding: 10px 12px;">Plant Address / Location</th>
            <th style="padding: 10px 12px; text-align: right; width: 140px;">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${workshops.map(ws => {
            const isDefault = ws.is_default === 1;
            return `
              <tr style="border-bottom: 1px solid var(--slate-100); transition: background 0.15s ease;" onmouseover="this.style.backgroundColor='#fafbfc'" onmouseout="this.style.backgroundColor=''">
                <td style="padding: 8px 12px;">
                  ${isDefault ? `
                    <span style="font-size: 0.6875rem; font-weight: 800; background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; padding: 2px 8px; border-radius: 9999px; display: inline-flex; align-items: center; gap: 0.25rem;">
                      ⭐ Default
                    </span>
                  ` : `
                    <span style="font-size: 0.6875rem; font-weight: 600; color: var(--slate-400);">
                      Secondary
                    </span>
                  `}
                </td>
                <td style="padding: 8px 12px;">
                  <div style="font-weight: 800; color: var(--slate-900);">
                    ${ws.name}
                  </div>
                  ${ws.notes ? `
                    <div style="font-size: 0.6875rem; color: var(--slate-500); margin-top: 2px;">
                      ${ws.notes}
                    </div>
                  ` : ''}
                </td>
                <td style="padding: 8px 12px; color: var(--slate-700); font-weight: 600;">
                  ${ws.contact_person || '—'}
                </td>
                <td style="padding: 8px 12px; font-weight: 700; color: var(--slate-800); white-space: nowrap;">
                  ${ws.phone || '—'}
                </td>
                <td style="padding: 8px 12px; font-size: 0.75rem; color: var(--slate-600);">
                  ${ws.address || '—'}
                </td>
                <td style="padding: 8px 12px; text-align: right;">
                  <div style="display: inline-flex; align-items: center; gap: 6px;">
                    <button 
                      class="btn-edit-workshop btn-secondary" 
                      data-id="${ws.id}"
                      style="padding: 3px 8px; font-size: 0.75rem; font-weight: 700; cursor: pointer;"
                      title="Edit Workshop Details"
                    >
                      ✏️ Edit
                    </button>
                    <button 
                      class="btn-delete-workshop" 
                      data-id="${ws.id}"
                      data-name="${ws.name}"
                      style="padding: 3px 7px; font-size: 0.75rem; font-weight: 700; color: var(--rose-600); background: white; border: 1px solid var(--rose-200); border-radius: 4px; cursor: pointer; transition: all 0.15s ease;"
                      title="Delete Workshop"
                    >
                      🗑️
                    </button>
                  </div>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;

    // Attach row events
    wrapper.querySelectorAll('.btn-edit-workshop').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const ws = workshops.find(w => String(w.id) === String(id));
        if (ws) openWorkshopModal(ws);
      });
    });

    wrapper.querySelectorAll('.btn-delete-workshop').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        const name = btn.getAttribute('data-name');
        const confirmed = await showConfirmDialog({
          title: 'Delete Workshop Plant',
          message: `Are you sure you want to delete workshop <strong>"${name}"</strong>? This action cannot be undone.`,
          confirmText: 'Delete Workshop',
          type: 'danger'
        });
        if (confirmed) {
          try {
            const res = await window.pyApi.delete_workshop(id);
            const parsed = typeof res === 'string' ? JSON.parse(res) : res;
            if (parsed && parsed.success) {
              if (window.showToast) window.showToast(`Workshop "${name}" deleted successfully.`);
              await loadWorkshops();
            } else {
              await showAlertDialog({
                title: 'Cannot Delete Workshop',
                message: parsed ? parsed.error : 'Unknown error',
                type: 'warning'
              });
            }
          } catch (e) {
            await showAlertDialog({
              title: 'Delete Error',
              message: e.message || 'An unexpected error occurred.',
              type: 'danger'
            });
          }
        }
      });
    });
  }

  // Open Add / Edit Modal
  function openWorkshopModal(wsToEdit = null) {
    const isEdit = Boolean(wsToEdit);
    const existing = document.getElementById('workshop-modal-backdrop');
    if (existing) existing.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'workshop-modal-backdrop';
    backdrop.className = 'modal-backdrop';
    backdrop.style.cssText = `
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55);
      backdrop-filter: blur(2px); display: flex; align-items: center;
      justify-content: center; z-index: 10000; padding: 1rem;
    `;

    backdrop.innerHTML = `
      <div style="background: white; border-radius: 0.75rem; width: 100%; max-width: 480px; box-shadow: var(--shadow-xl); overflow: hidden; animation: fadeIn 0.15s ease;">
        <!-- Modal Header -->
        <div style="padding: 1rem 1.25rem; border-bottom: 1px solid var(--slate-200); display: flex; align-items: center; justify-content: space-between; background: var(--slate-50);">
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span style="font-size: 1.25rem;">🏢</span>
            <h3 style="font-size: 0.9375rem; font-weight: 800; color: var(--slate-900); margin: 0;">
              ${isEdit ? 'Edit Processing Workshop' : 'Register New Workshop'}
            </h3>
          </div>
          <button id="modal-close-btn" style="background: none; border: none; font-size: 1.25rem; color: var(--slate-400); cursor: pointer; padding: 0.25rem; line-height: 1;">&times;</button>
        </div>

        <!-- Modal Form -->
        <form id="workshop-form" style="padding: 1.25rem; display: flex; flex-direction: column; gap: 0.875rem;">
          <input type="hidden" id="ws-id" value="${wsToEdit ? wsToEdit.id : ''}" />

          <div>
            <label style="display: block; font-size: 0.75rem; font-weight: 800; color: var(--slate-700); margin-bottom: 0.25rem;">
              Workshop / Plant Name <span style="color: var(--rose-600);">*</span>
            </label>
            <input 
              type="text" 
              id="ws-name" 
              value="${wsToEdit ? wsToEdit.name : ''}" 
              placeholder="e.g. Main Plant / Central Workshop" 
              required
              dir="ltr"
              style="width: 100%; box-sizing: border-box; padding: 0.45rem 0.65rem; border: 1.5px solid var(--slate-300); border-radius: 0.375rem; font-size: 0.8125rem; font-weight: 600; outline: none; direction: ltr !important; text-align: left !important;"
            />
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-size: 0.75rem; font-weight: 800; color: var(--slate-700); margin-bottom: 0.25rem;">
                Contact Person / Incharge
              </label>
              <input 
                type="text" 
                id="ws-contact" 
                value="${wsToEdit ? (wsToEdit.contact_person || '') : ''}" 
                placeholder="e.g. Master Akram" 
                dir="ltr"
                style="width: 100%; box-sizing: border-box; padding: 0.45rem 0.65rem; border: 1.5px solid var(--slate-300); border-radius: 0.375rem; font-size: 0.8125rem; font-weight: 600; outline: none; direction: ltr !important; text-align: left !important;"
              />
            </div>
            <div>
              <label style="display: block; font-size: 0.75rem; font-weight: 800; color: var(--slate-700); margin-bottom: 0.25rem;">
                Phone / Mobile <span style="color: var(--rose-600);">*</span>
              </label>
              <input 
                type="text" 
                id="ws-phone" 
                value="${wsToEdit ? (wsToEdit.phone || '').replace(/\D/g, '').slice(0, 11) : ''}" 
                placeholder="e.g. 03001234567" 
                maxlength="11"
                inputmode="numeric"
                required
                dir="ltr"
                style="width: 100%; box-sizing: border-box; padding: 0.45rem 0.65rem; border: 1.5px solid var(--slate-300); border-radius: 0.375rem; font-size: 0.8125rem; font-weight: 600; outline: none; direction: ltr !important; text-align: left !important;"
              />
            </div>
          </div>

          <div>
            <label style="display: block; font-size: 0.75rem; font-weight: 800; color: var(--slate-700); margin-bottom: 0.25rem;">
              Plant Address / Location
            </label>
            <input 
              type="text" 
              id="ws-address" 
              value="${wsToEdit ? (wsToEdit.address || '') : ''}" 
              placeholder="e.g. Plot 45, Industrial Area, Kot Lakhpat, Lahore" 
              dir="ltr"
              style="width: 100%; box-sizing: border-box; padding: 0.45rem 0.65rem; border: 1.5px solid var(--slate-300); border-radius: 0.375rem; font-size: 0.8125rem; font-weight: 600; outline: none; direction: ltr !important; text-align: left !important;"
            />
          </div>

          <div>
            <label style="display: block; font-size: 0.75rem; font-weight: 800; color: var(--slate-700); margin-bottom: 0.25rem;">
              Notes / Specialization
            </label>
            <input 
              type="text" 
              id="ws-notes" 
              value="${wsToEdit ? (wsToEdit.notes || '') : ''}" 
              placeholder="e.g. Dry cleaning solvent wash, leather items, express ironing" 
              dir="ltr"
              style="width: 100%; box-sizing: border-box; padding: 0.45rem 0.65rem; border: 1.5px solid var(--slate-300); border-radius: 0.375rem; font-size: 0.8125rem; font-weight: 600; outline: none; direction: ltr !important; text-align: left !important;"
            />
          </div>

          <div style="background: var(--slate-50); border: 1px solid var(--slate-200); border-radius: 0.375rem; padding: 0.5rem 0.75rem; display: flex; align-items: center; gap: 0.5rem;">
            <input 
              type="checkbox" 
              id="ws-is-default" 
              ${(wsToEdit && wsToEdit.is_default === 1) ? 'checked' : ''} 
              style="accent-color: var(--primary-600); cursor: pointer;"
            />
            <label for="ws-is-default" style="font-size: 0.75rem; font-weight: 700; color: var(--slate-800); cursor: pointer; user-select: none;">
              Set as Default Workshop (Auto-selected in Send to Workshop)
            </label>
          </div>

          <!-- Buttons -->
          <div style="display: flex; align-items: center; justify-content: flex-end; gap: 0.5rem; margin-top: 0.5rem; padding-top: 0.75rem; border-top: 1px solid var(--slate-100);">
            <button type="button" id="modal-cancel-btn" class="btn-secondary" style="padding: 0.45rem 0.875rem; font-size: 0.8125rem; cursor: pointer;">
              Cancel
            </button>
            <button type="submit" id="modal-submit-btn" class="btn-primary" style="padding: 0.45rem 1.25rem; font-size: 0.8125rem; cursor: pointer; font-weight: 800;">
              ${isEdit ? 'Update Workshop' : 'Save Workshop'}
            </button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(backdrop);

    const close = () => backdrop.remove();
    backdrop.querySelector('#modal-close-btn').onclick = close;
    backdrop.querySelector('#modal-cancel-btn').onclick = close;
    backdrop.onclick = (e) => { if (e.target === backdrop) close(); };

    const nameInput = backdrop.querySelector('#ws-name');
    const phoneInput = backdrop.querySelector('#ws-phone');
    if (phoneInput) {
      phoneInput.addEventListener('input', () => {
        const cleaned = phoneInput.value.replace(/\D/g, '').slice(0, 11);
        if (phoneInput.value !== cleaned) {
          phoneInput.value = cleaned;
        }
      });
    }
    setTimeout(() => nameInput.focus(), 50);

    const form = backdrop.querySelector('#workshop-form');
    form.onsubmit = async (e) => {
      e.preventDefault();
      const name = nameInput.value.trim();
      if (!name) {
        await showAlertDialog({
          title: 'Required Field',
          message: 'Please enter a workshop or processing plant name.',
          type: 'warning'
        });
        nameInput.focus();
        return;
      }

      const phone = phoneInput ? phoneInput.value.trim() : '';
      if (!/^03\d{9}$/.test(phone)) {
        await showAlertDialog({
          title: 'Invalid Phone Number',
          message: 'Phone number must start with <strong>03</strong> and be exactly <strong>11 digits</strong> (e.g. <code>03001234567</code>).',
          type: 'warning'
        });
        if (phoneInput) phoneInput.focus();
        return;
      }

      const submitBtn = backdrop.querySelector('#modal-submit-btn');
      submitBtn.disabled = true;
      submitBtn.innerText = 'Saving...';

      const payload = {
        id: backdrop.querySelector('#ws-id').value || undefined,
        name: name,
        contact_person: backdrop.querySelector('#ws-contact').value.trim(),
        phone: backdrop.querySelector('#ws-phone').value.trim(),
        address: backdrop.querySelector('#ws-address').value.trim(),
        notes: backdrop.querySelector('#ws-notes').value.trim(),
        is_default: backdrop.querySelector('#ws-is-default').checked ? 1 : 0
      };

      try {
        const res = await window.pyApi.save_workshop(JSON.stringify(payload));
        const parsed = typeof res === 'string' ? JSON.parse(res) : res;
        if (parsed && parsed.success) {
          if (window.showToast) {
            window.showToast(`Workshop "${name}" saved successfully!`);
          }
          close();
          await loadWorkshops();
        } else {
          await showAlertDialog({
            title: 'Failed to Save Workshop',
            message: parsed ? parsed.error : 'Unknown error',
            type: 'warning'
          });
        }
      } catch (err) {
        await showAlertDialog({
          title: 'Save Error',
          message: err.message || 'An unexpected error occurred.',
          type: 'danger'
        });
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerText = isEdit ? 'Update Workshop' : 'Save Workshop';
      }
    };
  }

  // Bind Add Workshop Button
  const btnAdd = container.querySelector('#btn-add-workshop');
  if (btnAdd) {
    btnAdd.addEventListener('click', () => openWorkshopModal(null));
  }

  // Initial load
  loadWorkshops();
}
