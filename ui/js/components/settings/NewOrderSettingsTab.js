/**
 * QDC Store Terminal – New Order Settings Tab
 * Configures default values for the New Order / Counter POS screen:
 * Start Order From, Delivery Date Offset, Delivery Time, Default Search Filter,
 * Workshop Note Type, Default Quantity, Default Service/Garment, Discount Type,
 * Net Amount Rounding, and Urgent Order configurations.
 */

import { showAlertDialog } from '../common/DialogModal.js';
import { cartManager } from '../pos/cart_drawer.js';

export async function renderNewOrderSettingsTab(container) {
  container.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;padding:2rem;color:var(--slate-400);font-size:0.875rem;">Loading New Order settings…</div>`;

  let s = {};
  let services = [];
  let garments = [];

  try {
    const [rawSettings, rawCatalog] = await Promise.all([
      window.pyApi.get_new_order_settings(),
      window.pyApi.get_service_catalog ? window.pyApi.get_service_catalog() : Promise.resolve('{}')
    ]);
    const res = typeof rawSettings === 'string' ? JSON.parse(rawSettings) : rawSettings;
    s = res.settings || {};

    const cat = typeof rawCatalog === 'string' ? JSON.parse(rawCatalog) : rawCatalog;
    services = Array.isArray(cat?.services) ? cat.services : [];
    garments = Array.isArray(cat?.garments) ? cat.garments : [];
  } catch (err) {
    container.innerHTML = `<div style="color:var(--red-500);padding:1.5rem;">Failed to load New Order settings: ${err}</div>`;
    return;
  }

  const str  = (k, def = '')    => (k in s && s[k] !== null && s[k] !== undefined ? String(s[k]) : def);
  const num  = (k, def = 0)     => (k in s && !isNaN(Number(s[k])) ? Number(s[k]) : def);
  const bool = (k, def = false) => (k in s ? !!s[k] : def);

  const makeToggle = (id, checked, label) => `
    <label for="${id}" style="display:flex; align-items:center; gap:0.65rem; cursor:pointer; padding:0.35rem 0;">
      <span style="position:relative; display:inline-block; width:2.4rem; height:1.3rem; flex-shrink:0;">
        <input type="checkbox" id="${id}" ${checked ? 'checked' : ''} style="opacity:0;width:0;height:0;position:absolute;">
        <span style="position:absolute; inset:0; border-radius:999px; background:${checked ? 'var(--primary-500)' : 'var(--slate-300)'}; transition:background 0.2s;"></span>
        <span style="position:absolute; top:0.175rem; left:${checked ? '1.15rem' : '0.175rem'}; width:0.95rem; height:0.95rem; border-radius:50%; background:white; transition:left 0.2s; box-shadow:0 1px 3px rgba(0,0,0,0.3);"></span>
      </span>
      <span style="font-size:0.78125rem; font-weight:600; color:var(--slate-700);">${label}</span>
    </label>`;

  const discType = str('default_discount_type', 'fixed') === 'percent' ? 'percent' : 'fixed';
  const netMode  = str('net_amount_mode', 'rounded') === 'decimal' ? 'decimal' : 'rounded';
  const defHour  = str('delivery_time_hour', '4');
  const defAmPm  = str('delivery_time_ampm', 'PM');
  const defQty   = num('default_quantity', 1);
  const defSvc   = str('default_service', '');
  const defGarm  = str('default_garment', '');
  const defCustFilter = str('default_customer_filter', 'All');
  const wsNoteType = str('workshop_note_type', 'Invoice With Item Detailer');

  const hourOptions = Array.from({ length: 12 }, (_, i) => String(i + 1))
    .map(h => `<option value="${h}" ${h === defHour ? 'selected' : ''}>${h}</option>`).join('');

  const qtyOptions = Array.from({ length: 10 }, (_, i) => i + 1)
    .map(q => `<option value="${q}" ${q === defQty ? 'selected' : ''}>${q}</option>`).join('');

  const svcOptions = [`<option value="">Auto (Default Service)</option>`]
    .concat(services.map(sv => {
      const name = sv.name || sv.service_name || '';
      if (!name) return '';
      return `<option value="${name.replace(/"/g, '&quot;')}" ${name === defSvc ? 'selected' : ''}>${name}</option>`;
    })).join('');

  const garmOptions = [`<option value="">None</option>`]
    .concat(garments.map(g => {
      const name = g.name || g.item_name || '';
      if (!name) return '';
      return `<option value="${name.replace(/"/g, '&quot;')}" ${name === defGarm ? 'selected' : ''}>${name}</option>`;
    })).join('');

  container.innerHTML = `
    <div style="max-width:960px; margin:0 auto;">

      <!-- Header & Save bar -->
      <div style="display:flex; align-items:center; justify-content:space-between; gap:1rem; margin-bottom:1.25rem; flex-wrap:wrap;">
        <div>
          <h2 style="margin:0; font-size:1rem; font-weight:800; color:var(--slate-900);">📋 New Order Screen Configurations</h2>
          <p style="margin:0.25rem 0 0; font-size:0.75rem; color:var(--slate-500);">Choose default values for the Counter POS / New Order screen.</p>
        </div>
        <button id="no-save-btn" style="
          background:var(--primary-600); color:white; border:none; border-radius:0.5rem;
          padding:0.6rem 1.25rem; font-size:0.8125rem; font-weight:700; cursor:pointer;
          display:inline-flex; align-items:center; gap:0.5rem; white-space:nowrap;
        ">💾 Save Settings</button>
      </div>

      <!-- Two-column New Order Screen configurations -->
      <div class="no-grid" style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1rem;">

        <!-- Left Card -->
        <div class="no-card">
          <div class="no-card-title">⚙️ New Order Screen configurations</div>
          <div class="no-form-list">

            <div class="no-row">
              <label class="no-lbl" for="no-start_order_from">Start Order From</label>
              <div style="display:flex; gap:0.5rem; flex:1; min-width:0;">
                <input id="no-order_no_prefix" type="text" dir="ltr" maxlength="8"
                  value="${str('order_no_prefix', '').replace(/"/g, '&quot;')}"
                  placeholder="Prefix"
                  style="width:4.5rem; flex-shrink:0;" class="no-input" />
                <input id="no-start_order_from" type="number" dir="ltr" min="1" step="1"
                  value="${num('start_order_from', 1001)}"
                  style="flex:1; min-width:0;" class="no-input" />
              </div>
            </div>

            <div class="no-row">
              <label class="no-lbl" for="no-delivery_date_offset">Delivery Date Offset</label>
              <div style="display:flex; align-items:center; gap:0.5rem; flex:1;">
                <input id="no-delivery_date_offset" type="number" dir="ltr" min="0" max="60" step="1"
                  value="${num('delivery_date_offset', 3)}"
                  class="no-input" style="flex:1;" />
                <span style="font-size:0.75rem; color:var(--slate-500); white-space:nowrap;">days</span>
              </div>
            </div>

            <div class="no-row">
              <label class="no-lbl" for="no-delivery_time_hour">Delivery Time</label>
              <div style="display:flex; gap:0.5rem; flex:1;">
                <select id="no-delivery_time_hour" dir="ltr" class="no-input" style="flex:1;">
                  ${hourOptions}
                </select>
                <select id="no-delivery_time_ampm" dir="ltr" class="no-input" style="width:4.75rem;">
                  <option value="AM" ${defAmPm === 'AM' ? 'selected' : ''}>AM</option>
                  <option value="PM" ${defAmPm === 'PM' ? 'selected' : ''}>PM</option>
                </select>
              </div>
            </div>

            <div class="no-row">
              <label class="no-lbl" for="no-default_customer_filter">Customer Search</label>
              <select id="no-default_customer_filter" dir="ltr" class="no-input" style="flex:1;">
                ${['All', 'Mobile', 'Name'].map(v => `<option value="${v}" ${v === defCustFilter ? 'selected' : ''}>${v}</option>`).join('')}
              </select>
            </div>

            <div class="no-row">
              <label class="no-lbl" for="no-workshop_note_type">Workshop note type</label>
              <select id="no-workshop_note_type" dir="ltr" class="no-input" style="flex:1;">
                ${['Invoice With Item Detailer', 'Summary Only', 'Itemized Only']
                  .map(v => `<option value="${v}" ${v === wsNoteType ? 'selected' : ''}>${v}</option>`).join('')}
              </select>
            </div>

          </div>
        </div>

        <!-- Right Card -->
        <div class="no-card">
          <div class="no-card-title">🧺 New Order Screen configurations</div>
          <div class="no-form-list">

            <div class="no-row">
              <label class="no-lbl" for="no-default_quantity">Default Quantity</label>
              <select id="no-default_quantity" dir="ltr" class="no-input" style="flex:1;">
                ${qtyOptions}
              </select>
            </div>

            <div class="no-row">
              <label class="no-lbl" for="no-default_service">Default Service</label>
              <select id="no-default_service" dir="ltr" class="no-input" style="flex:1;">
                ${svcOptions}
              </select>
            </div>

            <div class="no-row">
              <label class="no-lbl" for="no-default_garment">Default Garment</label>
              <select id="no-default_garment" dir="ltr" class="no-input" style="flex:1;">
                ${garmOptions}
              </select>
            </div>

            <div class="no-row">
              <label class="no-lbl" for="no-default_discount_type">Discount Type</label>
              <select id="no-default_discount_type" dir="ltr" class="no-input" style="flex:1;">
                <option value="percent" ${discType === 'percent' ? 'selected' : ''}>Percentage (%)</option>
                <option value="fixed" ${discType === 'fixed' ? 'selected' : ''}>Fixed Amount (Rs.)</option>
              </select>
            </div>

            <div class="no-row">
              <span class="no-lbl">Net Amount</span>
              <div style="display:flex; flex-wrap:wrap; gap:1rem; flex:1; align-items:center;">
                <label style="display:inline-flex; align-items:center; gap:0.4rem; font-size:0.8125rem; font-weight:600; color:var(--slate-800); cursor:pointer;">
                  <input type="radio" name="no-net_amount_mode" value="rounded" ${netMode === 'rounded' ? 'checked' : ''} style="accent-color:var(--primary-600); cursor:pointer;">
                  <span>Rounded</span>
                </label>
                <label style="display:inline-flex; align-items:center; gap:0.4rem; font-size:0.8125rem; font-weight:600; color:var(--slate-800); cursor:pointer;">
                  <input type="radio" name="no-net_amount_mode" value="decimal" ${netMode === 'decimal' ? 'checked' : ''} style="accent-color:var(--primary-600); cursor:pointer;">
                  <span>In Decimal</span>
                </label>
              </div>
            </div>

          </div>
        </div>

      </div>

      <!-- Urgent Order configurations -->
      <div class="no-card">
        <div class="no-card-title">⚡ Urgent Order configurations</div>
        <div style="display:flex; flex-direction:column; gap:0.75rem;">

          <!-- Urgent # 1 -->
          <div class="no-urgent-row">
            <span class="no-urgent-badge">Urgent # 1</span>
            <input id="no-urgent_1_label" type="text" dir="ltr" maxlength="60"
              value="${str('urgent_1_label', 'Same Day 100% Extra').replace(/"/g, '&quot;')}"
              placeholder="Same Day 100% Extra"
              class="no-input" style="flex:2; min-width:160px;" />
            <div class="no-inline-group">
              <span class="no-mini-lbl">Rate</span>
              <input id="no-urgent_1_rate" type="number" dir="ltr" min="0" max="500" step="1"
                value="${num('urgent_1_rate', 100)}"
                class="no-input" style="width:4.5rem;" />
              <span class="no-pct">%</span>
            </div>
            <div class="no-inline-group">
              <span class="no-mini-lbl">Day Offset</span>
              <input id="no-urgent_1_offset" type="number" dir="ltr" min="0" max="30" step="1"
                value="${num('urgent_1_offset', 0)}"
                class="no-input" style="width:4rem;" />
            </div>
          </div>

          <!-- Urgent # 2 -->
          <div class="no-urgent-row">
            <span class="no-urgent-badge">Urgent # 2</span>
            <input id="no-urgent_2_label" type="text" dir="ltr" maxlength="60"
              value="${str('urgent_2_label', 'Next Day 50% Extra').replace(/"/g, '&quot;')}"
              placeholder="Next Day 50% Extra"
              class="no-input" style="flex:2; min-width:160px;" />
            <div class="no-inline-group">
              <span class="no-mini-lbl">Rate</span>
              <input id="no-urgent_2_rate" type="number" dir="ltr" min="0" max="500" step="1"
                value="${num('urgent_2_rate', 50)}"
                class="no-input" style="width:4.5rem;" />
              <span class="no-pct">%</span>
            </div>
            <div class="no-inline-group">
              <span class="no-mini-lbl">Day Offset</span>
              <input id="no-urgent_2_offset" type="number" dir="ltr" min="0" max="30" step="1"
                value="${num('urgent_2_offset', 1)}"
                class="no-input" style="width:4rem;" />
            </div>
          </div>

          <!-- 4 Garment Description / Color Toggles -->
          <div class="no-grid" style="display:grid; grid-template-columns:1fr 1fr; gap:0.25rem 1.5rem; margin-top:0.35rem; padding-top:0.65rem; border-top:1px solid var(--slate-100);">
            ${makeToggle('no-disable_defects',  bool('disable_defects', false),  'Do not use Description/ Defects.')}
            ${makeToggle('no-freeform_defects', bool('freeform_defects', false), 'Let it be free form, we will type it on order screen.')}
            ${makeToggle('no-disable_color',    bool('disable_color', false),    'Do not capture color of the garments')}
            ${makeToggle('no-freeform_color',   bool('freeform_color', false),   'Do not allow color from master leave it free form.')}
          </div>

        </div>
      </div>

      <div style="height:2rem;"></div>
    </div>

    <style>
      .no-card {
        background:white; border:1px solid var(--slate-200);
        border-radius:0.75rem; padding:1.25rem 1.5rem;
        box-shadow:var(--shadow-sm);
      }
      .no-card-title {
        font-size:0.9375rem; font-weight:800; color:var(--slate-800);
        margin-bottom:1rem; padding-bottom:0.625rem;
        border-bottom:1px solid var(--slate-100);
      }
      .no-form-list { display:flex; flex-direction:column; gap:0.75rem; }
      .no-row { display:flex; align-items:center; gap:0.75rem; }
      .no-lbl {
        width:8.75rem; flex-shrink:0; font-size:0.78125rem; font-weight:700;
        color:var(--slate-700); background:var(--slate-50);
        border:1px solid var(--slate-200); border-radius:0.4rem;
        padding:0.45rem 0.65rem;
      }
      .no-input {
        border:1px solid var(--slate-300); border-radius:0.45rem;
        padding:0.45rem 0.65rem; font-size:0.8125rem; color:var(--slate-800);
        background:white; direction:ltr !important; text-align:left !important;
        box-sizing:border-box;
      }
      .no-urgent-row { display:flex; align-items:center; gap:0.65rem; flex-wrap:wrap; }
      .no-urgent-badge {
        width:6.25rem; flex-shrink:0; font-size:0.78125rem; font-weight:800;
        color:#dc2626; background:#fef2f2; border:1px solid #fecaca;
        border-radius:0.4rem; padding:0.45rem 0.65rem; text-align:center;
      }
      .no-inline-group { display:inline-flex; align-items:center; gap:0.35rem; }
      .no-mini-lbl {
        font-size:0.75rem; font-weight:700; color:var(--slate-600);
        background:var(--slate-50); border:1px solid var(--slate-200);
        border-radius:0.4rem; padding:0.45rem 0.55rem; white-space:nowrap;
      }
      .no-pct { font-size:0.8125rem; font-weight:800; color:#dc2626; }
      @media (max-width:768px) {
        .no-grid { grid-template-columns:1fr !important; }
        .no-row { flex-direction:column; align-items:stretch; gap:0.35rem; }
        .no-lbl { width:auto; }
      }
    </style>
  `;

  container.querySelectorAll('input[type="checkbox"]').forEach(cb => {
    cb.addEventListener('change', () => {
      const track = cb.nextElementSibling;
      const thumb = track.nextElementSibling;
      if (cb.checked) {
        track.style.background = 'var(--primary-500)';
        thumb.style.left = '1.15rem';
      } else {
        track.style.background = 'var(--slate-300)';
        thumb.style.left = '0.175rem';
      }
    });
  });

  container.querySelector('#no-save-btn').addEventListener('click', async () => {
    const btn = container.querySelector('#no-save-btn');
    btn.disabled = true;
    btn.textContent = '⏳ Saving…';

    const netEl = container.querySelector('input[name="no-net_amount_mode"]:checked');
    const payload = {
      order_no_prefix:         (container.querySelector('#no-order_no_prefix')?.value || '').trim(),
      start_order_from:        Math.max(1, parseInt(container.querySelector('#no-start_order_from')?.value || '1001', 10) || 1001),
      delivery_date_offset:    Math.max(0, parseInt(container.querySelector('#no-delivery_date_offset')?.value || '3', 10) || 0),
      delivery_time_hour:      container.querySelector('#no-delivery_time_hour')?.value || '4',
      delivery_time_ampm:      container.querySelector('#no-delivery_time_ampm')?.value || 'PM',
      default_customer_filter: container.querySelector('#no-default_customer_filter')?.value || 'All',
      workshop_note_type:      container.querySelector('#no-workshop_note_type')?.value || 'Invoice With Item Detailer',
      default_quantity:        Math.max(1, parseInt(container.querySelector('#no-default_quantity')?.value || '1', 10) || 1),
      default_service:         container.querySelector('#no-default_service')?.value || '',
      default_garment:         container.querySelector('#no-default_garment')?.value || '',
      default_discount_type:   container.querySelector('#no-default_discount_type')?.value || 'fixed',
      net_amount_mode:         netEl ? netEl.value : 'rounded',
      urgent_1_label:          (container.querySelector('#no-urgent_1_label')?.value || '').trim(),
      urgent_1_rate:           Math.max(0, parseFloat(container.querySelector('#no-urgent_1_rate')?.value || '100') || 0),
      urgent_1_offset:         Math.max(0, parseInt(container.querySelector('#no-urgent_1_offset')?.value || '0', 10) || 0),
      urgent_2_label:          (container.querySelector('#no-urgent_2_label')?.value || '').trim(),
      urgent_2_rate:           Math.max(0, parseFloat(container.querySelector('#no-urgent_2_rate')?.value || '50') || 0),
      urgent_2_offset:         Math.max(0, parseInt(container.querySelector('#no-urgent_2_offset')?.value || '1', 10) || 0),
      disable_defects:         !!container.querySelector('#no-disable_defects')?.checked,
      freeform_defects:        !!container.querySelector('#no-freeform_defects')?.checked,
      disable_color:           !!container.querySelector('#no-disable_color')?.checked,
      freeform_color:          !!container.querySelector('#no-freeform_color')?.checked,
    };

    try {
      const raw = await window.pyApi.save_new_order_settings(JSON.stringify({ settings: payload }));
      const res = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (res.success) {
        cartManager.loadOrderSettings(true);
        btn.textContent = '✅ Saved!';
        window.showToast && window.showToast('New Order settings saved successfully!', 'success');
        setTimeout(() => { btn.disabled = false; btn.innerHTML = '💾 Save Settings'; }, 1800);
      } else {
        await showAlertDialog({ title: 'Save Failed', message: res.error || 'Could not save settings.', type: 'warning' });
        btn.disabled = false; btn.innerHTML = '💾 Save Settings';
      }
    } catch (err) {
      await showAlertDialog({ title: 'Error', message: String(err), type: 'danger' });
      btn.disabled = false; btn.innerHTML = '💾 Save Settings';
    }
  });
}
