/**
 * ClothPricingTab Component
 * Clothing items & garments catalog administration (Create, Read, Update, Delete, Piece count & Base price).
 */

import { showConfirmDialog, showAlertDialog } from '../common/DialogModal.js';

export function renderClothPricingTab(container, onGarmentsCountUpdated) {
  let cachedGarments = [];

  container.innerHTML = `
    <div class="card-modern" style="padding: 1.25rem; background: white;">
      <!-- Action & Search Bar -->
      <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1.25rem;">
        <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
          <input 
            type="text" 
            id="garment-search-input" 
            placeholder="🔍 Search cloth type..." 
            dir="ltr"
            style="padding: 0.45rem 0.75rem; border: 1.5px solid var(--slate-200); border-radius: 0.375rem; font-size: 0.8125rem; outline: none; width: 220px; direction: ltr !important; text-align: left !important;"
          />
          <select id="garment-cat-filter" style="padding: 0.45rem 0.625rem; border: 1.5px solid var(--slate-200); border-radius: 0.375rem; font-size: 0.8125rem; outline: none; background: white;">
            <option value="All">All Categories</option>
            <option value="Men">Men</option>
            <option value="Women">Women</option>
            <option value="Household">Household</option>
            <option value="Special">Special</option>
          </select>
        </div>

        <button id="btn-add-garment" class="btn-primary" style="padding: 0.45rem 1rem; font-size: 0.8125rem; display: inline-flex; align-items: center; gap: 0.375rem;">
          <span>+</span>
          <span>Add New Cloth / Garment</span>
        </button>
      </div>

      <!-- Garments Table Container -->
      <div id="garments-table-wrapper" style="overflow-x: auto; width: 100%;">
        <div style="padding: 2.5rem; text-align: center; color: var(--slate-400);">Loading garments catalog...</div>
      </div>
    </div>
  `;

  async function loadGarments() {
    try {
      const res = await window.pyApi.get_service_catalog();
      cachedGarments = (res && res.garments) ? res.garments : [];
      if (typeof onGarmentsCountUpdated === 'function') {
        onGarmentsCountUpdated(cachedGarments.length);
      }
      populateTable(cachedGarments);
    } catch (e) {
      console.error('Error fetching garments:', e);
    }
  }

  function populateTable(garments) {
    const wrapper = container.querySelector('#garments-table-wrapper');
    if (!wrapper) return;

    if (garments.length === 0) {
      wrapper.innerHTML = `
        <div style="padding: 2.5rem; text-align: center; color: var(--slate-400);">
          <div style="font-size: 2rem; margin-bottom: 0.375rem;">👔</div>
          <div style="font-weight: 700; color: var(--slate-600);">No cloth types match the search criteria</div>
        </div>
      `;
      return;
    }

    wrapper.innerHTML = `
      <table class="table-modern" style="width: 100%; min-width: 650px;">
        <thead>
          <tr style="background: var(--slate-50); border-bottom: 1.5px solid var(--slate-200);">
            <th style="padding: 8px 10px; width: 60px; text-align: center;">Icon</th>
            <th style="padding: 8px 10px;">Cloth / Garment Name</th>
            <th style="padding: 8px 10px; width: 120px;">Category</th>
            <th style="padding: 8px 10px; width: 110px;">Base Price</th>
            <th style="padding: 8px 10px; width: 100px; text-align: center;">Pieces (Pcs)</th>
            <th style="padding: 8px 10px; text-align: right; width: 130px;">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${garments.map(g => {
            const catColors = getCategoryColor(g.category);
            return `
              <tr style="border-bottom: 1px solid var(--slate-100); transition: background 0.15s ease;">
                <td style="text-align: center; font-size: 1.35rem; padding: 6px 10px;">${g.icon || '👕'}</td>
                <td style="padding: 6px 10px; font-weight: 800; color: var(--slate-900); font-size: 0.8125rem;">
                  ${g.name}
                </td>
                <td style="padding: 6px 10px;">
                  <span style="font-size: 0.6875rem; font-weight: 700; padding: 2px 8px; border-radius: 9999px; background: ${catColors.bg}; color: ${catColors.text}; border: 1px solid ${catColors.border};">
                    ${g.category}
                  </span>
                </td>
                <td style="padding: 6px 10px; font-weight: 800; color: var(--primary-700); font-size: 0.875rem;">
                  Rs. ${Math.round(g.base_price)}
                </td>
                <td style="padding: 6px 10px; text-align: center; font-weight: 700; color: var(--slate-700); font-size: 0.8125rem;">
                  ${g.pcs_per_unit || 1} Pcs
                </td>
                <td style="padding: 6px 10px; text-align: right;">
                  <div style="display: inline-flex; align-items: center; gap: 6px;">
                    <button 
                      class="btn-edit-garment btn-secondary" 
                      data-id="${g.id}"
                      style="padding: 3px 8px; font-size: 0.75rem; font-weight: 700;"
                      title="Edit Item Details"
                    >
                      ✏️ Edit
                    </button>
                    <button 
                      class="btn-delete-garment" 
                      data-id="${g.id}"
                      data-name="${g.name}"
                      style="padding: 3px 8px; font-size: 0.75rem; font-weight: 700; background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; border-radius: 4px; cursor: pointer;"
                      title="Delete Item"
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

    wrapper.querySelectorAll('.btn-edit-garment').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-id');
        const target = cachedGarments.find(g => g.id === id);
        if (target) {
          openGarmentModal(target, async () => {
            await loadGarments();
          });
        }
      };
    });

    wrapper.querySelectorAll('.btn-delete-garment').forEach(btn => {
      btn.onclick = async () => {
        const id = btn.getAttribute('data-id');
        const name = btn.getAttribute('data-name');
        const confirmed = await showConfirmDialog({
          title: 'Delete Garment Item',
          message: `Are you sure you want to remove <strong>"${name}"</strong> from the catalog? This garment will no longer appear in the POS grid.`,
          confirmText: 'Delete Garment',
          type: 'danger'
        });
        if (confirmed) {
          try {
            const res = await window.pyApi.delete_garment(id);
            if (res && res.success) {
              if (window.showToast) window.showToast(`🗑️ "${name}" deleted from catalog.`);
              await loadGarments();
            } else {
              await showAlertDialog({
                title: 'Cannot Delete Garment',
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

  // Filter handlers
  const searchInput = container.querySelector('#garment-search-input');
  const catFilter = container.querySelector('#garment-cat-filter');

  function applyFilter() {
    const q = searchInput.value.toLowerCase().trim();
    const cat = catFilter.value;
    const filtered = cachedGarments.filter(g => {
      const matchesQ = !q || g.name.toLowerCase().includes(q);
      const matchesCat = cat === 'All' || g.category === cat;
      return matchesQ && matchesCat;
    });
    populateTable(filtered);
  }

  if (searchInput) searchInput.addEventListener('input', applyFilter);
  if (catFilter) catFilter.addEventListener('change', applyFilter);

  const addBtn = container.querySelector('#btn-add-garment');
  if (addBtn) {
    addBtn.onclick = () => {
      openGarmentModal(null, async () => {
        await loadGarments();
      });
    };
  }

  loadGarments();
}

function openGarmentModal(garment, onSaved) {
  const existing = document.getElementById('garment-modal');
  if (existing) existing.remove();

  const isEdit = !!garment;
  const modal = document.createElement('div');
  modal.id = 'garment-modal';
  modal.className = 'modal-backdrop';
  modal.style.zIndex = '10000';

  modal.innerHTML = `
    <div class="modal-dialog card-modern" style="max-width: 460px; padding: 1.5rem; background: white; border-radius: 0.75rem; box-shadow: var(--shadow-lg);">
      <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--slate-100); padding-bottom: 0.875rem; margin-bottom: 1.25rem;">
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <span style="font-size: 1.25rem;">${isEdit ? '✏️' : '➕'}</span>
          <h3 style="font-size: 1.0625rem; font-weight: 800; color: var(--slate-900); margin: 0;">
            ${isEdit ? `Edit Cloth: ${garment.name}` : 'Add New Cloth / Garment'}
          </h3>
        </div>
        <button id="close-garment-modal" style="background: none; border: none; font-size: 1.25rem; cursor: pointer; color: var(--slate-400);">✕</button>
      </div>

      <form id="garment-form" onsubmit="return false;" dir="ltr">
        <div style="display: flex; flex-direction: column; gap: 1rem;">
          <div>
            <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 4px;">
              CLOTH / GARMENT NAME <span style="color: #ef4444;">*</span>
            </label>
            <input 
              type="text" 
              id="modal-garment-name" 
              placeholder="e.g. Mens Shirt, Kurta, Prince Coat"
              value="${isEdit ? garment.name : ''}"
              dir="ltr"
              style="width: 100%; padding: 0.55rem 0.75rem; border: 1.5px solid var(--slate-200); border-radius: 0.375rem; font-size: 0.8125rem; font-weight: 700; direction: ltr !important; text-align: left !important;"
              required
            />
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 4px;">
                CATEGORY <span style="color: #ef4444;">*</span>
              </label>
              <select id="modal-garment-cat" style="width: 100%; padding: 0.55rem 0.625rem; border: 1.5px solid var(--slate-200); border-radius: 0.375rem; font-size: 0.8125rem; background: white;">
                <option value="Men" ${isEdit && garment.category === 'Men' ? 'selected' : ''}>Men</option>
                <option value="Women" ${isEdit && garment.category === 'Women' ? 'selected' : ''}>Women</option>
                <option value="Household" ${isEdit && garment.category === 'Household' ? 'selected' : ''}>Household</option>
                <option value="Special" ${isEdit && garment.category === 'Special' ? 'selected' : ''}>Special</option>
              </select>
            </div>

            <div>
              <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 4px;">
                BASE PRICE (Rs) <span style="color: #ef4444;">*</span>
              </label>
              <input 
                type="number" 
                id="modal-garment-price" 
                placeholder="200"
                value="${isEdit ? garment.base_price : ''}"
                dir="ltr"
                style="width: 100%; padding: 0.55rem 0.75rem; border: 1.5px solid var(--slate-200); border-radius: 0.375rem; font-size: 0.8125rem; font-weight: 700; color: var(--primary-700); direction: ltr !important; text-align: left !important;"
                required
              />
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 4px;">
                PIECES PER UNIT (Pcs) <span style="color: #ef4444;">*</span>
              </label>
              <input 
                type="number" 
                id="modal-garment-pcs" 
                min="1"
                placeholder="1"
                value="${isEdit ? (garment.pcs_per_unit || 1) : 1}"
                dir="ltr"
                style="width: 100%; padding: 0.55rem 0.75rem; border: 1.5px solid var(--slate-200); border-radius: 0.375rem; font-size: 0.8125rem; font-weight: 700; direction: ltr !important; text-align: left !important;"
                required
              />
            </div>

            <div>
              <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--slate-700); margin-bottom: 4px;">
                EMOJI ICON
              </label>
              <input 
                type="text" 
                id="modal-garment-icon" 
                placeholder="👕"
                value="${isEdit ? (garment.icon || '👕') : '👕'}"
                dir="ltr"
                style="width: 100%; padding: 0.55rem 0.75rem; border: 1.5px solid var(--slate-200); border-radius: 0.375rem; font-size: 0.8125rem; text-align: center; direction: ltr !important;"
              />
            </div>
          </div>
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 0.625rem; margin-top: 1.5rem; border-top: 1px solid var(--slate-100); padding-top: 1rem;">
          <button id="btn-cancel-garment" type="button" class="btn-secondary" style="font-size: 0.8125rem; padding: 0.5rem 1rem;">
            Cancel
          </button>
          <button id="btn-save-garment" type="button" class="btn-primary" style="font-size: 0.8125rem; padding: 0.5rem 1.25rem;">
            💾 Save Cloth Type
          </button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(modal);

  modal.querySelector('#close-garment-modal').onclick = () => modal.remove();
  modal.querySelector('#btn-cancel-garment').onclick = () => modal.remove();
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };

  modal.querySelector('#btn-save-garment').onclick = async () => {
    const name = modal.querySelector('#modal-garment-name').value.trim();
    const category = modal.querySelector('#modal-garment-cat').value;
    const base_price = parseFloat(modal.querySelector('#modal-garment-price').value || 0);
    const pcs_per_unit = parseInt(modal.querySelector('#modal-garment-pcs').value || 1, 10);
    const icon = modal.querySelector('#modal-garment-icon').value.trim() || '👕';

    if (!name) {
      await showAlertDialog({
        title: 'Required Field',
        message: 'Garment name is required.',
        type: 'warning'
      });
      return;
    }
    if (base_price <= 0) {
      await showAlertDialog({
        title: 'Invalid Base Price',
        message: 'Please enter a valid base price greater than 0.',
        type: 'warning'
      });
      return;
    }

    const payload = {
      name,
      category,
      base_price,
      pcs_per_unit,
      icon
    };
    if (isEdit) payload.id = garment.id;

    try {
      const res = await window.pyApi.save_garment(JSON.stringify(payload));
      if (res && res.success) {
        if (window.showToast) window.showToast(`✅ "${name}" saved to catalog!`);
        modal.remove();
        if (onSaved) onSaved();
      } else {
        await showAlertDialog({
          title: 'Cannot Save Garment',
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

function getCategoryColor(cat) {
  switch (cat) {
    case 'Men': return { bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' };
    case 'Women': return { bg: '#fdf2f8', text: '#be185d', border: '#fbcfe8' };
    case 'Household': return { bg: '#f0fdf4', text: '#15803d', border: '#bbf7d0' };
    default: return { bg: '#fefce8', text: '#a16207', border: '#fef08a' };
  }
}
