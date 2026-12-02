/**
 * ServicesCatalogTab Component
 * Dry cleaning & laundry services catalog administration (Create, Read, Update, Delete, Multipliers & Themes).
 */

import { showConfirmDialog, showAlertDialog } from '../common/DialogModal.js';

export function renderServicesCatalogTab(container, onServicesCountUpdated) {
  let cachedServices = [];

  container.innerHTML = `
    <div class="card-modern" style="padding: 1.25rem; background: white;">
      <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1.25rem;">
        <div>
          <h2 style="font-size: 1rem; font-weight: 800; color: var(--slate-900); margin: 0;">Dry Cleaning & Laundry Services</h2>
          <p style="font-size: 0.75rem; color: var(--slate-500); margin-top: 0.2rem;">Service codes, pricing multipliers, and description tags.</p>
        </div>
        <button id="btn-add-service" class="btn-primary" style="padding: 0.45rem 1rem; font-size: 0.8125rem; display: inline-flex; align-items: center; gap: 0.375rem;">
          <span>+</span>
          <span>Add New Service</span>
        </button>
      </div>

      <div id="services-table-wrapper" style="overflow-x: auto; width: 100%;">
        <div style="padding: 2.5rem; text-align: center; color: var(--slate-400);">Loading services catalog...</div>
      </div>
    </div>
  `;

  async function loadServices() {
    try {
      const res = await window.pyApi.get_service_catalog();
      cachedServices = (res && res.services) ? res.services : [];
      if (typeof onServicesCountUpdated === 'function') {
        onServicesCountUpdated(cachedServices.length);
      }
      populateTable(cachedServices);
    } catch (e) {
      console.error('Error fetching services:', e);
    }
  }

  function populateTable(services) {
    const wrapper = container.querySelector('#services-table-wrapper');
    if (!wrapper) return;

    if (services.length === 0) {
      wrapper.innerHTML = `
        <div style="padding: 2.5rem; text-align: center; color: var(--slate-400);">
          <div style="font-size: 2rem; margin-bottom: 0.375rem;">🧺</div>
          <div style="font-weight: 700; color: var(--slate-600);">No services configured in database</div>
        </div>
      `;
      return;
    }

    wrapper.innerHTML = `
      <table class="table-modern" style="width: 100%; min-width: 600px;">
        <thead>
          <tr style="background: var(--slate-50); border-bottom: 1.5px solid var(--slate-200);">
            <th style="padding: 8px 10px; width: 70px;">Code</th>
            <th style="padding: 8px 10px;">Service Name</th>
            <th style="padding: 8px 10px; width: 100px; text-align: center;">Multiplier</th>
            <th style="padding: 8px 10px;">Description</th>
            <th style="padding: 8px 10px; width: 80px; text-align: center;">Color Tag</th>
            <th style="padding: 8px 10px; text-align: right; width: 130px;">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${services.map(s => `
            <tr style="border-bottom: 1px solid var(--slate-100); transition: background 0.15s ease;">
              <td style="padding: 6px 10px; font-weight: 900; color: var(--slate-900);">
                <span style="background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-size: 0.75rem;">
                  [${s.code}]
                </span>
              </td>
              <td style="padding: 6px 10px; font-weight: 800; color: var(--slate-900); font-size: 0.8125rem;">
                ${s.name}
              </td>
              <td style="padding: 6px 10px; text-align: center; font-weight: 800; color: var(--primary-700); font-size: 0.8125rem;">
                ${s.multiplier}x
              </td>
              <td style="padding: 6px 10px; font-size: 0.75rem; color: var(--slate-600);">
                ${s.description || '-'}
              </td>
              <td style="padding: 6px 10px; text-align: center;">
                <span style="display: inline-block; width: 14px; height: 14px; border-radius: 50%; background: ${getColorHex(s.color)}; border: 1px solid rgba(0,0,0,0.15);" title="${s.color}"></span>
              </td>
              <td style="padding: 6px 10px; text-align: right;">
                <div style="display: inline-flex; align-items: center; gap: 6px;">
                  <button 
                    class="btn-edit-service btn-secondary" 
                    data-id="${s.id}"
                    style="padding: 3px 8px; font-size: 0.75rem; font-weight: 700;"
                    title="Edit Service"
                  >
                    ✏️ Edit
                  </button>
                  <button 
                    class="btn-delete-service" 
                    data-id="${s.id}"
                    data-name="${s.name}"
                    style="padding: 3px 8px; font-size: 0.75rem; font-weight: 700; background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; border-radius: 4px; cursor: pointer;"
                    title="Delete Service"
                  >
                    🗑️
                  </button>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;

    wrapper.querySelectorAll('.btn-edit-service').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-id');
        const target = cachedServices.find(s => s.id === id);
        if (target) {
          openServiceModal(target, async () => {
            await loadServices();
          });
        }
      };
    });

    wrapper.querySelectorAll('.btn-delete-service').forEach(btn => {
      btn.onclick = async () => {
        const id = btn.getAttribute('data-id');
        const name = btn.getAttribute('data-name');
        const confirmed = await showConfirmDialog({
          title: 'Delete Service',
          message: `Are you sure you want to delete the service <strong>"${name}"</strong>? Garments using this service will no longer be able to select it.`,
          confirmText: 'Delete Service',
          type: 'danger'
        });
        if (confirmed) {
          try {
            const res = await window.pyApi.delete_service(id);
            if (res && res.success) {
              if (window.showToast) window.showToast(`🗑️ "${name}" service deleted.`);
              await loadServices();
            } else {
              await showAlertDialog({
                title: 'Cannot Delete Service',
                message: res ? res.error : 'Unknown error',
                type: 'warning'
              });
            }
          } catch (err) {
            await showAlertDialog({
              title: 'Delete Error',
              message: err.message || 'An unexpected error occurred.',
              type: 'danger'
            });
          }
        }
      };
    });
  }

  const addBtn = container.querySelector('#btn-add-service');
  if (addBtn) {
    addBtn.onclick = () => {
      openServiceModal(null, async () => {
        await loadServices();
      });
    };
  }

  loadServices();
}

function openServiceModal(service, onSaved) {
  const existing = document.getElementById('service-modal');
  if (existing) existing.remove();

  const isEdit = !!service;
  const modal = document.createElement('div');
  modal.id = 'service-modal';
  modal.className = 'modal-backdrop';
  modal.style.zIndex = '10000';

  modal.innerHTML = `
    <div class="modal-dialog card-modern" style="max-width: 460px; padding: 1.5rem; background: white; border-radius: 0.75rem; box-shadow: var(--shadow-lg);">
      <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--slate-100); padding-bottom: 0.875rem; margin-bottom: 1.25rem;">
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <span style="font-size: 1.25rem;">${isEdit ? '✏️' : '➕'}</span>
          <h3 style="font-size: 1.0625rem; font-weight: 800; color: var(--slate-900); margin: 0;">
            ${isEdit ? `Edit Service: ${service.name}` : 'Add New Service'}
          </h3>
        </div>
        <button id="close-service-modal" style="background: none; border: none; font-size: 1.25rem; cursor: pointer; color: var(--slate-400);">✕</button>
      </div>

      <form id="service-form" onsubmit="return false;" dir="ltr">
        <div style="display: flex; flex-direction: column; gap: 1rem;">
          <div>
            <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 4px;">
              SERVICE NAME <span style="color: #ef4444;">*</span>
            </label>
            <input 
              type="text" 
              id="modal-svc-name" 
              placeholder="e.g. Dry Clean, Steam Iron, Wash & Fold"
              value="${isEdit ? service.name : ''}"
              dir="ltr"
              style="width: 100%; padding: 0.55rem 0.75rem; border: 1.5px solid var(--slate-200); border-radius: 0.375rem; font-size: 0.8125rem; font-weight: 700; direction: ltr !important; text-align: left !important;"
              required
            />
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 4px;">
                CODE (2-4 LETTERS) <span style="color: #ef4444;">*</span>
              </label>
              <input 
                type="text" 
                id="modal-svc-code" 
                placeholder="e.g. DC, WI, SI"
                value="${isEdit ? service.code : ''}"
                dir="ltr"
                style="width: 100%; padding: 0.55rem 0.75rem; border: 1.5px solid var(--slate-200); border-radius: 0.375rem; font-size: 0.8125rem; font-weight: 800; text-transform: uppercase; direction: ltr !important; text-align: left !important;"
                required
              />
            </div>

            <div>
              <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 4px;">
                RATE MULTIPLIER <span style="color: #ef4444;">*</span>
              </label>
              <input 
                type="number" 
                step="0.05"
                id="modal-svc-multiplier" 
                placeholder="1.0"
                value="${isEdit ? service.multiplier : '1.0'}"
                dir="ltr"
                style="width: 100%; padding: 0.55rem 0.75rem; border: 1.5px solid var(--slate-200); border-radius: 0.375rem; font-size: 0.8125rem; font-weight: 700; color: var(--primary-700); direction: ltr !important; text-align: left !important;"
                required
              />
            </div>
          </div>

          <div>
            <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 4px;">
              COLOR THEME
            </label>
            <select id="modal-svc-color" style="width: 100%; padding: 0.55rem 0.625rem; border: 1.5px solid var(--slate-200); border-radius: 0.375rem; font-size: 0.8125rem; background: white;">
              <option value="emerald" ${isEdit && service.color === 'emerald' ? 'selected' : ''}>Emerald (Green)</option>
              <option value="teal" ${isEdit && service.color === 'teal' ? 'selected' : ''}>Teal (Cyan)</option>
              <option value="blue" ${isEdit && service.color === 'blue' ? 'selected' : ''}>Blue</option>
              <option value="amber" ${isEdit && service.color === 'amber' ? 'selected' : ''}>Amber (Gold)</option>
              <option value="purple" ${isEdit && service.color === 'purple' ? 'selected' : ''}>Purple</option>
            </select>
          </div>

          <div>
            <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 4px;">
              DESCRIPTION
            </label>
            <input 
              type="text" 
              id="modal-svc-desc" 
              placeholder="e.g. Special chemical solvent clean & press"
              value="${isEdit ? (service.description || '') : ''}"
              dir="ltr"
              style="width: 100%; padding: 0.55rem 0.75rem; border: 1.5px solid var(--slate-200); border-radius: 0.375rem; font-size: 0.8125rem; direction: ltr !important; text-align: left !important;"
            />
          </div>
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 0.625rem; margin-top: 1.5rem; border-top: 1px solid var(--slate-100); padding-top: 1rem;">
          <button id="btn-cancel-service" type="button" class="btn-secondary" style="font-size: 0.8125rem; padding: 0.5rem 1rem;">
            Cancel
          </button>
          <button id="btn-save-service" type="button" class="btn-primary" style="font-size: 0.8125rem; padding: 0.5rem 1.25rem;">
            💾 Save Service
          </button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(modal);

  modal.querySelector('#close-service-modal').onclick = () => modal.remove();
  modal.querySelector('#btn-cancel-service').onclick = () => modal.remove();
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };

  modal.querySelector('#btn-save-service').onclick = async () => {
    const name = modal.querySelector('#modal-svc-name').value.trim();
    const code = modal.querySelector('#modal-svc-code').value.trim().toUpperCase();
    const multiplier = parseFloat(modal.querySelector('#modal-svc-multiplier').value || 1.0);
    const color = modal.querySelector('#modal-svc-color').value;
    const description = modal.querySelector('#modal-svc-desc').value.trim();

    if (!name || !code) {
      await showAlertDialog({
        title: 'Required Fields',
        message: 'Service Name and Service Code are required.',
        type: 'warning'
      });
      return;
    }

    const payload = {
      name,
      code,
      multiplier,
      color,
      description
    };
    if (isEdit) payload.id = service.id;

    try {
      const res = await window.pyApi.save_service(JSON.stringify(payload));
      if (res && res.success) {
        if (window.showToast) window.showToast(`✅ Service "${name}" saved!`);
        modal.remove();
        if (onSaved) onSaved();
      } else {
        await showAlertDialog({
          title: 'Cannot Save Service',
          message: res ? res.error : 'Unknown error',
          type: 'warning'
        });
      }
    } catch (err) {
      await showAlertDialog({
        title: 'Save Error',
        message: err.message || 'An unexpected error occurred.',
        type: 'danger'
      });
    }
  };
}

function getColorHex(color) {
  switch (color) {
    case 'teal': return '#0d9488';
    case 'blue': return '#2563eb';
    case 'amber': return '#d97706';
    case 'purple': return '#7c3aed';
    default: return '#059669';
  }
}
