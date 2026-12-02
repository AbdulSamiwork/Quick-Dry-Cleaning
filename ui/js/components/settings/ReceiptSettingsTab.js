/**
 * QDC Store Terminal – Receipt Settings Tab
 * Allows admin to configure print toggles, terms & conditions, and footer message.
 * Store Name / Address / Slogan intentionally omitted (single-org deployment).
 */

import { showAlertDialog } from '../common/DialogModal.js';

// ─── Shared toggle renderer ──────────────────────────────────────────────────
function makeToggle(id, checked, label, hint = '') {
  return `
    <label for="${id}" style="display:flex; align-items:center; gap:0.75rem; cursor:pointer; padding:0.55rem 0; border-bottom:1px solid var(--slate-100); flex-wrap:wrap;">
      <span style="position:relative; display:inline-block; width:2.5rem; height:1.375rem; flex-shrink:0;">
        <input type="checkbox" id="${id}" ${checked ? 'checked' : ''} style="opacity:0;width:0;height:0;position:absolute;">
        <span class="rs-toggle-track" style="
          position:absolute; inset:0; border-radius:999px;
          background:${checked ? 'var(--primary-500)' : 'var(--slate-300)'};
          transition:background 0.2s;
        "></span>
        <span class="rs-toggle-thumb" style="
          position:absolute; top:0.1875rem; left:${checked ? '1.1875rem' : '0.1875rem'};
          width:1rem; height:1rem; border-radius:50%; background:white;
          transition:left 0.2s; box-shadow:0 1px 3px rgba(0,0,0,0.3);
        "></span>
      </span>
      <span style="flex:1; min-width:0;">
        <span style="font-size:0.8125rem; font-weight:600; color:var(--slate-800);">${label}</span>
        ${hint ? `<span style="display:block; font-size:0.6875rem; color:var(--slate-400); margin-top:1px;">${hint}</span>` : ''}
      </span>
    </label>`;
}

// ─── Main render ─────────────────────────────────────────────────────────────
export async function renderReceiptSettingsTab(container) {
  container.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;padding:2rem;color:var(--slate-400);font-size:0.875rem;">Loading receipt settings…</div>`;

  let s = {}; // current settings object
  let installedPrinters = [];
  let systemDefaultPrinter = '';

  // ── Fetch settings & installed printers from backend ─────────────────────
  try {
    const [rawSettings, rawPrinters] = await Promise.all([
      window.pyApi.get_receipt_settings(),
      window.pyApi.get_installed_printers ? window.pyApi.get_installed_printers() : Promise.resolve('{}')
    ]);
    const res = typeof rawSettings === 'string' ? JSON.parse(rawSettings) : rawSettings;
    s = res.settings || {};

    const pRes = typeof rawPrinters === 'string' ? JSON.parse(rawPrinters) : rawPrinters;
    installedPrinters = Array.isArray(pRes?.printers) ? pRes.printers : [];
    systemDefaultPrinter = pRes?.defaultPrinter || '';
  } catch (err) {
    container.innerHTML = `<div style="color:var(--red-500);padding:1.5rem;">Failed to load settings: ${err}</div>`;
    return;
  }

  // ── Helpers ──────────────────────────────────────────────────────────────
  const bool = (key, def = true) => (key in s ? !!s[key] : def);
  const str  = (key, def = '')   => (key in s ? String(s[key]) : def);

  const buildPrinterOptions = (selectedVal) => {
    const opts = [`<option value="">System Default${systemDefaultPrinter ? ` (${systemDefaultPrinter})` : ''}</option>`];
    const seen = new Set(['']);
    for (const p of installedPrinters) {
      if (!p || seen.has(p)) continue;
      seen.add(p);
      const sel = p === selectedVal ? 'selected' : '';
      opts.push(`<option value="${p.replace(/"/g, '&quot;')}" ${sel}>${p}</option>`);
    }
    if (selectedVal && !seen.has(selectedVal)) {
      opts.push(`<option value="${selectedVal.replace(/"/g, '&quot;')}" selected>${selectedVal} (Offline)</option>`);
    }
    return opts.join('');
  };

  const orderPrinterType = str('order_printer_type', 'thermal') === 'laser' ? 'laser' : 'thermal';
  const deliveryPrinterType = str('delivery_printer_type', 'thermal') === 'laser' ? 'laser' : 'thermal';

  // ── Render Shell ─────────────────────────────────────────────────────────
  container.innerHTML = `
    <div style="max-width:900px; margin:0 auto;">

      <!-- Save bar -->
      <div style="display:flex; align-items:center; justify-content:space-between; gap:1rem; margin-bottom:1.25rem; flex-wrap:wrap;">
        <div>
          <h2 style="margin:0; font-size:1rem; font-weight:800; color:var(--slate-900);">🧾 Receipt Print Settings</h2>
          <p style="margin:0.25rem 0 0; font-size:0.75rem; color:var(--slate-500);">Control what appears on printed invoices. Changes take effect on next print.</p>
        </div>
        <button id="rs-save-btn" style="
          background:var(--primary-600); color:white; border:none; border-radius:0.5rem;
          padding:0.6rem 1.25rem; font-size:0.8125rem; font-weight:700; cursor:pointer;
          display:inline-flex; align-items:center; gap:0.5rem; white-space:nowrap;
        ">💾 Save Settings</button>
      </div>

      <!-- Section 0: Printer Configurations (Order & Delivery) -->
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1rem;">

        <!-- Printer configurations - Order -->
        <div class="rs-card">
          <div class="rs-card-title">🖨️ Printer configurations - Order</div>
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            <div>
              <div style="font-size:0.75rem; font-weight:700; color:var(--slate-600); margin-bottom:0.375rem;">Receipt Paper Format</div>
              <div style="display:flex; flex-wrap:wrap; gap:1rem;">
                <label style="display:inline-flex; align-items:center; gap:0.4rem; font-size:0.8125rem; font-weight:600; color:var(--slate-800); cursor:pointer;">
                  <input type="radio" name="rs-order_printer_type" value="laser" ${orderPrinterType === 'laser' ? 'checked' : ''} style="accent-color:var(--primary-600); cursor:pointer;">
                  <span>Laser (8.5 × 5.5 Inches)</span>
                </label>
                <label style="display:inline-flex; align-items:center; gap:0.4rem; font-size:0.8125rem; font-weight:600; color:var(--slate-800); cursor:pointer;">
                  <input type="radio" name="rs-order_printer_type" value="thermal" ${orderPrinterType === 'thermal' ? 'checked' : ''} style="accent-color:var(--primary-600); cursor:pointer;">
                  <span>Thermal (80 mm Roll Paper)</span>
                </label>
              </div>
            </div>

            <div>
              <label for="rs-order_default_printer" style="display:block; font-size:0.75rem; font-weight:700; color:var(--slate-600); margin-bottom:0.3rem;">Default printer</label>
              <select id="rs-order_default_printer" dir="ltr" style="width:100%; box-sizing:border-box; border:1px solid var(--slate-300); border-radius:0.5rem; padding:0.45rem 0.65rem; font-size:0.8125rem; color:var(--slate-800); background:white; direction:ltr; text-align:left;">
                ${buildPrinterOptions(str('order_default_printer', ''))}
              </select>
            </div>

            <div style="padding-top:0.25rem;">
              ${makeToggle('rs-print_additional_store_copy', bool('print_additional_store_copy', false), 'Print additional store copy of invoice', 'Prints a second copy marked STORE COPY')}
            </div>
          </div>
        </div>

        <!-- Printer configurations - Delivery -->
        <div class="rs-card">
          <div class="rs-card-title">🚚 Printer configurations - Delivery</div>
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            <div>
              <div style="font-size:0.75rem; font-weight:700; color:var(--slate-600); margin-bottom:0.375rem;">Delivery Slip Format</div>
              <div style="display:flex; flex-wrap:wrap; gap:1rem;">
                <label style="display:inline-flex; align-items:center; gap:0.4rem; font-size:0.8125rem; font-weight:600; color:var(--slate-800); cursor:pointer;">
                  <input type="radio" name="rs-delivery_printer_type" value="laser" ${deliveryPrinterType === 'laser' ? 'checked' : ''} style="accent-color:var(--primary-600); cursor:pointer;">
                  <span>Laser (8.5 × 5.5 Inches)</span>
                </label>
                <label style="display:inline-flex; align-items:center; gap:0.4rem; font-size:0.8125rem; font-weight:600; color:var(--slate-800); cursor:pointer;">
                  <input type="radio" name="rs-delivery_printer_type" value="thermal" ${deliveryPrinterType === 'thermal' ? 'checked' : ''} style="accent-color:var(--primary-600); cursor:pointer;">
                  <span>Thermal (80 mm Roll Paper)</span>
                </label>
              </div>
            </div>

            <div>
              <label for="rs-delivery_default_printer" style="display:block; font-size:0.75rem; font-weight:700; color:var(--slate-600); margin-bottom:0.3rem;">Default printer</label>
              <select id="rs-delivery_default_printer" dir="ltr" style="width:100%; box-sizing:border-box; border:1px solid var(--slate-300); border-radius:0.5rem; padding:0.45rem 0.65rem; font-size:0.8125rem; color:var(--slate-800); background:white; direction:ltr; text-align:left;">
                ${buildPrinterOptions(str('delivery_default_printer', ''))}
              </select>
            </div>
          </div>
        </div>

      </div>

      <!-- Section 1: Receipt Detail Toggles -->
      <div class="rs-card">
        <div class="rs-card-title">📋 Receipt Detail Configurations</div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:0 2rem;">
          <div>
            ${makeToggle('rs-print_due_date',       bool('print_due_date'),       'Print Due Date',           'Shows ready-for-pickup date on slip')}
            ${makeToggle('rs-print_order_time',     bool('print_order_time',false),'Print Order Creation Time','Adds booking time stamp')}
            ${makeToggle('rs-print_barcode',        bool('print_barcode'),         'Print Barcode',            'Tracking barcode at bottom of slip')}
            ${makeToggle('rs-print_phone',          bool('print_phone'),           'Print Customer Phone No',  'Mobile number visible on slip')}
            ${makeToggle('rs-print_service',        bool('print_service'),         'Print Service Type',       'Dry Clean / Wash & Iron etc.')}
            ${makeToggle('rs-print_previous_due',   bool('print_previous_due',false),'Print Previous Due Balance','Shows older outstanding balance')}
          </div>
          <div>
            ${makeToggle('rs-print_price_details',  bool('print_price_details'),  'Show Per-Garment Price',   'Rate and total for each item')}
            ${makeToggle('rs-print_pieces_row',     bool('print_pieces_row',false),'Pieces in Separate Row',   'Prints total pcs on its own line')}
            ${makeToggle('rs-print_amount',         bool('print_amount'),          'Print Bill Amount',        'Gross, advance, and balance due')}
            ${makeToggle('rs-print_tax_amount',     bool('print_tax_amount',false),'Print Tax Amount',         'Show GST / tax line on slip')}
            ${makeToggle('rs-print_outline_border', bool('print_outline_border',false),'Print Table Border',   'Box border around item table')}
            ${makeToggle('rs-print_signature_box',  bool('print_signature_box',false),'Print Signature Box',  'Customer signature line at bottom')}
          </div>
        </div>
      </div>

      <!-- Section 2: Footer Message -->
      <div class="rs-card" style="margin-top:1rem;">
        <div class="rs-card-title">✍️ Receipt Footer Message</div>
        <p style="font-size:0.75rem; color:var(--slate-500); margin:0 0 0.75rem;">This line prints at the very end of every invoice.</p>
        <input
          id="rs-receipt_footer"
          type="text"
          dir="ltr"
          value="${str('receipt_footer', 'Thank You for Choosing Quick Dry Cleaning!')}"
          maxlength="80"
          placeholder="Thank You for Choosing Quick Dry Cleaning!"
          style="
            width:100%; box-sizing:border-box; border:1px solid var(--slate-300);
            border-radius:0.5rem; padding:0.6rem 0.875rem; font-size:0.8125rem;
            color:var(--slate-800); direction:ltr; text-align:left;
          "
        />
      </div>

      <!-- Section 3: Terms & Conditions -->
      <div class="rs-card" style="margin-top:1rem;">
        <div class="rs-card-title" style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.5rem;">
          <span>📜 Terms &amp; Conditions</span>
          ${makeToggle('rs-terms_enabled', bool('terms_enabled'), 'Print Terms on Slip', '')}
        </div>
        <p style="font-size:0.75rem; color:var(--slate-500); margin:0.25rem 0 1rem;">Up to 4 conditions. Leave blank to skip that line.</p>

        <div style="display:flex; flex-direction:column; gap:0.625rem;">
          ${[1,2,3,4].map(n => `
            <div style="display:flex; align-items:flex-start; gap:0.75rem;">
              <span style="
                width:1.5rem; height:1.5rem; border-radius:50%;
                background:var(--primary-100); color:var(--primary-700);
                font-size:0.6875rem; font-weight:800;
                display:flex; align-items:center; justify-content:center; flex-shrink:0; margin-top:0.35rem;
              ">${n}</span>
              <textarea
                id="rs-terms_${n}"
                rows="2"
                dir="ltr"
                maxlength="160"
                placeholder="Condition #${n} (optional)"
                style="
                  flex:1; resize:vertical; border:1px solid var(--slate-300); border-radius:0.5rem;
                  padding:0.5rem 0.75rem; font-size:0.8125rem; color:var(--slate-800);
                  direction:ltr; text-align:left; min-height:2.5rem;
                "
              >${str('terms_' + n)}</textarea>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Bottom spacer -->
      <div style="height:2rem;"></div>
    </div>

    <style>
      .rs-card {
        background:white; border:1px solid var(--slate-200);
        border-radius:0.75rem; padding:1.25rem 1.5rem;
        box-shadow:var(--shadow-sm);
      }
      .rs-card-title {
        font-size:0.9375rem; font-weight:800; color:var(--slate-800);
        margin-bottom:1rem; padding-bottom:0.625rem;
        border-bottom:1px solid var(--slate-100);
      }
      @media (max-width:640px) {
        .rs-card { padding:1rem; }
        div[style*="grid-template-columns:1fr 1fr"] {
          grid-template-columns:1fr !important;
        }
      }
    </style>
  `;

  // ── Wire up toggle visual behaviour ──────────────────────────────────────
  container.querySelectorAll('input[type="checkbox"]').forEach(cb => {
    cb.addEventListener('change', () => {
      const track = cb.nextElementSibling;
      const thumb = track.nextElementSibling;
      if (cb.checked) {
        track.style.background = 'var(--primary-500)';
        thumb.style.left = '1.1875rem';
      } else {
        track.style.background = 'var(--slate-300)';
        thumb.style.left = '0.1875rem';
      }
    });
  });

  // ── Save handler ─────────────────────────────────────────────────────────
  container.querySelector('#rs-save-btn').addEventListener('click', async () => {
    const btn = container.querySelector('#rs-save-btn');
    btn.disabled = true;
    btn.textContent = '⏳ Saving…';

    // Collect all toggle values
    const toggleKeys = [
      'print_due_date','print_order_time','print_barcode','print_phone',
      'print_service','print_price_details','print_pieces_row','print_amount',
      'print_tax_amount','print_outline_border','print_signature_box','print_previous_due',
      'terms_enabled'
    ];
    const payload = {};
    for (const key of toggleKeys) {
      const el = container.querySelector(`#rs-${key}`);
      if (el) payload[key] = el.checked;
    }

    // Collect printer configurations
    const orderTypeEl = container.querySelector('input[name="rs-order_printer_type"]:checked');
    const delivTypeEl = container.querySelector('input[name="rs-delivery_printer_type"]:checked');
    payload.order_printer_type = orderTypeEl ? orderTypeEl.value : 'thermal';
    payload.order_default_printer = container.querySelector('#rs-order_default_printer')?.value || '';
    payload.print_additional_store_copy = !!container.querySelector('#rs-print_additional_store_copy')?.checked;
    payload.delivery_printer_type = delivTypeEl ? delivTypeEl.value : 'thermal';
    payload.delivery_default_printer = container.querySelector('#rs-delivery_default_printer')?.value || '';

    // Collect text fields
    payload.receipt_footer = (container.querySelector('#rs-receipt_footer')?.value || '').trim();
    for (let n = 1; n <= 4; n++) {
      payload[`terms_${n}`] = (container.querySelector(`#rs-terms_${n}`)?.value || '').trim();
    }

    try {
      const raw = await window.pyApi.save_receipt_settings(JSON.stringify({ settings: payload }));
      const res = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (res.success) {
        btn.textContent = '✅ Saved!';
        window.showToast && window.showToast('Receipt settings saved successfully!', 'success');
        setTimeout(() => { btn.disabled = false; btn.innerHTML = '💾 Save Settings'; }, 1800);
      } else {
        await showAlertDialog('Save Failed', res.error || 'Could not save settings.', 'warning');
        btn.disabled = false; btn.innerHTML = '💾 Save Settings';
      }
    } catch (err) {
      await showAlertDialog('Error', String(err), 'danger');
      btn.disabled = false; btn.innerHTML = '💾 Save Settings';
    }
  });
}
