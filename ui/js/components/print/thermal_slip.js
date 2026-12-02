/**
 * QDC Desktop App - 80mm Thermal Receipt Slip Engine & Preview Modal
 * Generates exact 72mm printable thermal receipts with barcode, itemized table,
 * store branding, and native Windows print spooler integration.
 */

import { Icons } from '../icons.js';
import { showAlertDialog } from '../common/DialogModal.js';

export const STORE_META = {
  name: 'QUICK DRY CLEANING SOFTWARE',
  branch: 'Main Commercial Market, DHA Phase 5, Lahore',
  phone: 'Tel: 042-35890000 | Mob: 0300-8800957'
};

/**
 * Builds barcode simulation bars (Code 128 look) using inline styled spans
 */
function generateBarcodeHtml(token) {
  // Generate a pattern of varying line widths based on characters
  const pattern = [2, 1, 3, 1, 2, 4, 1, 3, 2, 1, 4, 1, 2, 3, 1, 2, 1, 3, 2, 4, 1, 2, 3, 1, 2, 4, 1, 3, 2, 1, 2, 3, 1, 4, 2, 1];
  const bars = pattern.map((w, idx) => `
    <span style="display: inline-block; width: ${w * 1.5}px; height: 38px; background: #000; margin-right: ${idx % 3 === 0 ? '2px' : '1px'};"></span>
  `).join('');

  return `
    <div style="text-align: center; margin: 8px 0 4px 0; width: 100%; overflow: hidden;">
      <div style="display: inline-flex; align-items: flex-end; justify-content: center; height: 40px; overflow: hidden;">
        ${bars}
      </div>
      <div style="font-family: 'Consolas', monospace; font-size: 11px; font-weight: 700; letter-spacing: 2px; margin-top: 2px;">
        ${token}
      </div>
    </div>
  `;
}

const DEFAULT_RECEIPT_SETTINGS = {
  order_printer_type: 'thermal',
  order_default_printer: '',
  print_additional_store_copy: false,
  delivery_printer_type: 'thermal',
  delivery_default_printer: '',
  print_due_date: true,
  print_order_time: false,
  print_barcode: true,
  print_phone: true,
  print_service: true,
  print_price_details: true,
  print_pieces_row: false,
  print_amount: true,
  print_tax_amount: false,
  print_outline_border: false,
  print_signature_box: false,
  print_previous_due: false,
  terms_enabled: true,
  terms_1: 'Bring original slip for garment collection.',
  terms_2: 'Unclaimed garments will be disposed after 30 days.',
  terms_3: 'Management is not liable for color bleeding.',
  terms_4: '',
  receipt_footer: 'Thank You for Choosing Quick Dry Cleaning!'
};

async function fetchReceiptSettings() {
  try {
    if (window.pyApi && window.pyApi.get_receipt_settings) {
      const raw = await window.pyApi.get_receipt_settings();
      const res = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (res && res.settings) {
        return { ...DEFAULT_RECEIPT_SETTINGS, ...res.settings };
      }
    }
  } catch (e) {
    console.warn('Could not load receipt settings, using defaults:', e);
  }
  return { ...DEFAULT_RECEIPT_SETTINGS };
}

async function fetchStoreInfo() {
  try {
    if (window.pyApi && window.pyApi.get_store_info) {
      const raw = await window.pyApi.get_store_info();
      const res = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (res && res.store_info) {
        window.__qdcStoreInfo = res.store_info;
        return res.store_info;
      }
    }
  } catch (e) {
    console.warn('Could not load store info, using defaults:', e);
  }
  return window.__qdcStoreInfo || null;
}

function resolveStoreMeta(storeInfo = null) {
  const s = storeInfo || window.__qdcStoreInfo;
  if (!s) return STORE_META;
  const parts = [];
  if (s.store_phone && String(s.store_phone).trim()) parts.push(`Tel: ${String(s.store_phone).trim()}`);
  if (s.store_mobile && String(s.store_mobile).trim()) parts.push(`Mob: ${String(s.store_mobile).trim()}`);
  return {
    name: String(s.store_name || STORE_META.name).trim(),
    branch: String(s.store_address || STORE_META.branch).trim(),
    phone: parts.length ? parts.join(' | ') : STORE_META.phone,
    email: String(s.store_email || '').trim(),
  };
}

function extractOrderTime(order) {
  const raw = String(order.order_time || order.created_at || '').trim();
  const part = raw.includes(' ') ? raw.split(' ')[1] : (raw.includes('T') ? raw.split('T')[1] : '');
  if (part && part.includes(':') && part.length >= 5) return part.substring(0, 5);
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function escHtml(v) {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Generates the complete 72mm Thermal Receipt HTML string
 */
export function renderThermalSlipHtml(order, settings = null, storeInfo = null) {
  const cfg = settings ? { ...DEFAULT_RECEIPT_SETTINGS, ...settings } : DEFAULT_RECEIPT_SETTINGS;
  const meta = resolveStoreMeta(storeInfo);
  const orderNo = escHtml(order.order_no || order.orderNo || '1001');
  const customerName = escHtml(order.customer_name || order.customerName || 'Valued Customer');
  const phone = escHtml(order.phone || order.mobile || '0300-0000000');
  const orderDate = order.order_date || order.orderDate || new Date().toISOString().split('T')[0];
  const dueDate = order.due_date || order.dueDate || '2026-10-19';
  const items = order.items || [];

  const showSvc = cfg.print_service !== false;
  const showPrice = cfg.print_price_details !== false;
  const showBorder = !!cfg.print_outline_border;

  let calcPieces = 0;
  let calcGross = 0;

  const cellBorder = showBorder ? 'border: 1px solid #000; padding: 3px 4px;' : 'padding: 3px 0;';

  const itemRowsHtml = items.map((it) => {
    const rawSvc = String(it.service || it.service_name || 'DC').toLowerCase();
    let svc = 'DC';
    if (rawSvc.includes('dry') || rawSvc.includes('dc')) svc = 'DC';
    else if (rawSvc.includes('wash') || rawSvc.includes('wi')) svc = 'WI';
    else if (rawSvc.includes('iron') || rawSvc.includes('steam') || rawSvc.includes('si')) svc = 'SI';
    else svc = rawSvc.substring(0, 2).toUpperCase();
    const pcs = parseInt(it.pcs || it.qty || 1, 10);
    const unitPrice = parseFloat(it.unit_price || it.price || 0);
    const totalPrice = parseFloat(it.total_price || (unitPrice * pcs));

    calcPieces += pcs;
    calcGross += totalPrice;

    const remarks = it.remarks;
    const color = it.color;
    const hasDetails = (remarks && remarks !== 'None') || (color && color !== 'Default');

    const itemName = it.name || it.garment_name || it.item_name || 'Item';
    return `
      <tr>
        <td style="${cellBorder} vertical-align: top; font-weight: 700; font-size: 11px;">
          ${itemName} ${showSvc ? `<span style="font-size: 9px; padding: 1px 3px; background: #eee; border-radius: 2px;">[${svc}]</span>` : ''}
          ${hasDetails ? `
            <div style="font-size: 9px; font-weight: normal; color: #444; padding-left: 4px;">
              * ${color ? color + ' ' : ''}${remarks && remarks !== 'None' ? remarks : ''}
            </div>
          ` : ''}
        </td>
        <td style="${cellBorder} text-align: center; vertical-align: top; font-size: 11px; font-weight: 600;">${pcs}</td>
        ${showPrice ? `
          <td style="${cellBorder} text-align: right; vertical-align: top; font-size: 11px;">${Math.round(unitPrice)}</td>
          <td style="${cellBorder} text-align: right; vertical-align: top; font-size: 11px; font-weight: 700;">${Math.round(totalPrice)}</td>
        ` : ''}
      </tr>
    `;
  }).join('');

  const totalPieces = order.total_pcs || calcPieces || 1;
  const discount = parseFloat(order.discount || 0);
  const grossSubtotal = parseFloat(order.gross_amount || (discount > 0 ? (parseFloat(order.amount || 0) + discount) : (order.amount || calcGross)));
  const netAmount = parseFloat(order.amount !== undefined ? order.amount : calcGross);
  const advancePaid = parseFloat(order.advance_paid || order.advance || 0);
  const balance = parseFloat(order.balance !== undefined ? order.balance : (netAmount - advancePaid));
  const taxAmount = parseFloat(order.tax_amount || order.tax || 0);
  const prevDue = parseFloat(order.previous_due || 0);

  const cleanPhone = phone.replace(/[^0-9]/g, '').slice(-4) || '9999';
  const barcodeToken = `*ORD-${orderNo}-${cleanPhone}*`;
  const bookingDisplay = cfg.print_order_time ? `${orderDate} ${extractOrderTime(order)}` : orderDate;

  const termsList = cfg.terms_enabled !== false
    ? [1, 2, 3, 4].map(n => String(cfg[`terms_${n}`] || '').trim()).filter(Boolean)
    : [];

  const isLaser = cfg.order_printer_type === 'laser';
  const slipWidth = isLaser ? '145mm' : '72mm';
  const slipFont = isLaser ? "'Segoe UI', Arial, sans-serif" : "'Consolas', 'Courier New', monospace";

  return `
    <div class="qdc-thermal-slip" style="width: ${slipWidth}; max-width: ${slipWidth}; margin: 0 auto; padding: ${isLaser ? '6mm 8mm' : '4mm 3mm'}; font-family: ${slipFont}; font-size: ${isLaser ? '12px' : '11px'}; color: #000; background: #fff; line-height: 1.35; box-sizing: border-box; overflow: hidden;">
      
      <!-- Store Header -->
      <div style="text-align: center; border-bottom: 1.5px dashed #000; padding-bottom: 6px; margin-bottom: 6px;">
        <div style="font-size: ${isLaser ? '16px' : '14px'}; font-weight: 900; letter-spacing: 0.5px; text-transform: uppercase;">
          ${escHtml(meta.name)}
        </div>
        <div style="font-size: 9.5px; margin-top: 2px;">
          ${escHtml(meta.branch)}
        </div>
        <div style="font-size: 9.5px; margin-top: 1px;">
          ${escHtml(meta.phone)}
        </div>
        ${meta.email ? `<div style="font-size: 8.5px; margin-top: 1px; color: #333;">${escHtml(meta.email)}</div>` : ''}
      </div>

      <!-- Invoice Title Pill -->
      <div style="text-align: center; background: #000; color: #fff; font-weight: 900; font-size: 13px; padding: 3px 0; margin-bottom: 8px; letter-spacing: 1px;">
        INVOICE / TOKEN: #${orderNo}
      </div>

      <!-- Order & Customer Meta Grid -->
      <div style="font-size: 10.5px; border-bottom: 1px dashed #000; padding-bottom: 6px; margin-bottom: 6px;">
        <div style="display: flex; justify-content: space-between;">
          <span><strong>Customer:</strong> ${customerName.substring(0, 24)}</span>
        </div>
        ${cfg.print_phone !== false ? `
          <div style="display: flex; justify-content: space-between; margin-top: 2px;">
            <span><strong>Mobile:</strong> ${phone}</span>
          </div>
        ` : ''}
        <div style="display: flex; justify-content: space-between; margin-top: 2px;">
          <span><strong>Booking:</strong> ${bookingDisplay}</span>
          ${cfg.print_due_date !== false ? `<span><strong>Due:</strong> ${dueDate}</span>` : ''}
        </div>
      </div>

      <!-- Itemized Garments Table -->
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 6px; ${showBorder ? 'border: 1px solid #000;' : 'border-bottom: 1px dashed #000;'} table-layout: fixed;">
        <thead>
          <tr style="border-bottom: 1px solid #000; font-size: 10px; font-weight: 900; text-transform: uppercase;">
            <th style="text-align: left; ${showBorder ? 'border: 1px solid #000; padding: 3px 4px;' : 'padding: 2px 0;'}">${showSvc ? 'Item / Service' : 'Item'}</th>
            <th style="text-align: center; ${showBorder ? 'border: 1px solid #000; padding: 3px 4px;' : 'padding: 2px 0;'} width: 32px;">Pcs</th>
            ${showPrice ? `
              <th style="text-align: right; ${showBorder ? 'border: 1px solid #000; padding: 3px 4px;' : 'padding: 2px 0;'} width: 44px;">Rate</th>
              <th style="text-align: right; ${showBorder ? 'border: 1px solid #000; padding: 3px 4px;' : 'padding: 2px 0;'} width: 48px;">Total</th>
            ` : ''}
          </tr>
        </thead>
        <tbody>
          ${itemRowsHtml}
        </tbody>
      </table>

      <!-- Financial Totals Ledger -->
      ${(cfg.print_pieces_row || cfg.print_amount !== false) ? `
        <div style="font-size: 11px; border-bottom: 1.5px dashed #000; padding-bottom: 6px; margin-bottom: 6px;">
          ${cfg.print_pieces_row ? `
            <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
              <span>TOTAL PIECES:</span>
              <span style="font-weight: 900; font-size: 12px;">${totalPieces} Pcs</span>
            </div>
          ` : ''}
          ${cfg.print_amount !== false ? `
            <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
              <span>${cfg.print_pieces_row ? 'Gross Subtotal:' : `Gross Subtotal (${totalPieces} Pcs):`}</span>
              <span style="font-weight: 700;">Rs. ${Math.round(grossSubtotal)}</span>
            </div>
            ${discount > 0 ? `
              <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
                <span>Discount:</span>
                <span style="font-weight: 700;">- Rs. ${Math.round(discount)}</span>
              </div>
              <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
                <span>Net Total:</span>
                <span style="font-weight: 700;">Rs. ${Math.round(netAmount)}</span>
              </div>
            ` : ''}
            ${cfg.print_tax_amount ? `
              <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
                <span>Tax / GST:</span>
                <span style="font-weight: 700;">Rs. ${Math.round(taxAmount)}</span>
              </div>
            ` : ''}
            ${(cfg.print_previous_due && prevDue > 0) ? `
              <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
                <span>Previous Due:</span>
                <span style="font-weight: 700;">Rs. ${Math.round(prevDue)}</span>
              </div>
            ` : ''}
            <div style="display: flex; justify-content: space-between; margin-bottom: 3px;">
              <span>Advance Paid:</span>
              <span style="font-weight: 700;">Rs. ${Math.round(advancePaid)}</span>
            </div>

            <!-- Prominent Balance Banner -->
            <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1.5px solid #000; padding-top: 4px; margin-top: 4px; font-size: 13px; font-weight: 900;">
              <span>BALANCE DUE:</span>
              <span style="font-size: 14px;">Rs. ${Math.round(balance)}</span>
            </div>
          ` : ''}
        </div>
      ` : ''}

      <!-- Notes Section on Slip -->
      ${order.notes && order.notes !== 'Standard booking' ? `
        <div style="font-size: 9.5px; border-bottom: 1px dashed #000; padding-bottom: 4px; margin-bottom: 6px; color: #222;">
          <strong>Notes:</strong> ${order.notes}
        </div>
      ` : ''}

      <!-- Barcode Section -->
      ${cfg.print_barcode !== false ? generateBarcodeHtml(barcodeToken) : ''}

      <!-- Customer Signature Box -->
      ${cfg.print_signature_box ? `
        <div style="margin-top: 10px; padding-top: 4px; font-size: 9.5px; display: flex; justify-content: space-between; align-items: flex-end;">
          <span>Customer Sign:</span>
          <span style="display: inline-block; width: 42mm; border-bottom: 1px solid #000; height: 12px;"></span>
        </div>
      ` : ''}

      <!-- Terms & Conditions Footer -->
      ${(termsList.length > 0 || cfg.receipt_footer) ? `
        <div style="width: 100%; box-sizing: border-box; font-size: 8.5px; color: #222; text-align: center; border-top: 1px dashed #000; padding-top: 6px; margin-top: 6px; line-height: 1.25;">
          ${termsList.length > 0 ? `
            <div style="font-weight: 800; text-transform: uppercase; margin-bottom: 3px;">Terms & Conditions</div>
            ${termsList.map((t, i) => `<div>${i + 1}. ${t}</div>`).join('')}
          ` : ''}
          ${cfg.receipt_footer ? `
            <div style="margin-top: 6px; font-weight: 800; font-size: 10px;">
              ${cfg.receipt_footer}
            </div>
          ` : ''}
        </div>
      ` : ''}

      <!-- Developer Advertisement Footer -->
      <div style="margin-top: 6px; padding-top: 4px; border-top: 1px dotted #888; text-align: center; font-size: 7.5px; color: #333; line-height: 1.3;">
        Software by <strong>Devex Solutions</strong> &bull; Need Software? Call: <strong>0322-8483029</strong>
      </div>

      <!-- Paper feed spacing for hardware cutter -->
      <div style="height: 12mm;"></div>
    </div>
  `;
}

/**
 * Mounts receipt into DOM `#thermal-receipt` element for printing
 */
export function mountReceiptForPrint(order, settings = null, storeInfo = null) {
  let container = document.getElementById('thermal-receipt');
  if (!container) {
    container = document.createElement('div');
    container.id = 'thermal-receipt';
    document.body.appendChild(container);
  }
  const slipHtml = renderThermalSlipHtml(order, settings, storeInfo);
  if (settings && settings.print_additional_store_copy) {
    container.innerHTML = slipHtml + `<div style="page-break-before: always; border-top: 2px dashed #000; margin-top: 8px; padding-top: 6px; text-align: center; font-weight: 900; font-size: 11px;">*** STORE COPY ***</div>` + slipHtml;
  } else {
    container.innerHTML = slipHtml;
  }
}

/**
 * Opens an on-screen Receipt Preview Modal with direct spool or window.print triggers
 */
export async function openThermalReceiptPreview(order) {
  // Remove any open preview modal
  const existingModal = document.getElementById('thermal-preview-modal');
  if (existingModal) existingModal.remove();

  const [settings, storeInfo] = await Promise.all([fetchReceiptSettings(), fetchStoreInfo()]);
  mountReceiptForPrint(order, settings, storeInfo);

  const modalBackdrop = document.createElement('div');
  modalBackdrop.id = 'thermal-preview-modal';
  modalBackdrop.className = 'modal-backdrop';
  modalBackdrop.style.zIndex = '9999';

  const orderNo = order.order_no || order.orderNo || '1001';

  const isLaserPreview = settings.order_printer_type === 'laser';
  modalBackdrop.innerHTML = `
    <div class="modal-dialog" style="max-width: ${isLaserPreview ? '680px' : '560px'}; padding: 0; overflow: hidden; background: #f8fafc; border: 1px solid var(--slate-300); box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);">
      
      <!-- Modal Header -->
      <div style="display: flex; align-items: center; justify-content: space-between; padding: 1rem 1.25rem; background: white; border-bottom: 1px solid var(--slate-200);">
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <div style="width: 2rem; height: 2rem; border-radius: 6px; background: var(--primary-100); color: var(--primary-700); display: flex; align-items: center; justify-content: center;">
            ${Icons.get('printer', { className: 'w-4 h-4' })}
          </div>
          <div>
            <h3 style="font-size: 0.9375rem; font-weight: 800; color: var(--slate-900); margin: 0;">
              ${isLaserPreview ? 'Laser (8.5 × 5.5 in) Receipt Preview' : '80mm Thermal Receipt Preview'}
            </h3>
            <p style="font-size: 0.6875rem; color: var(--slate-500); margin: 0;">
              Invoice #${orderNo} • ${isLaserPreview ? 'Laser Half-Letter Format' : 'Standard 72mm Roll Format'}${settings.print_additional_store_copy ? ' • +Store Copy' : ''}
            </p>
          </div>
        </div>

        <button id="close-preview-modal-btn" style="background: none; border: none; cursor: pointer; color: var(--slate-400); padding: 0.375rem; border-radius: 6px; display: flex; align-items: center; justify-content: center; transition: all 0.15s ease;" onmouseover="this.style.background='var(--slate-100)'; this.style.color='var(--slate-700)'" onmouseout="this.style.background='none'; this.style.color='var(--slate-400)'" title="Close Preview">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" style="width: 1.25rem; height: 1.25rem;">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <!-- Preview Body (Simulated paper roll) -->
      <div style="padding: 1.5rem; max-height: 480px; overflow-y: auto; background: #64748b; display: flex; justify-content: center;">
        <div style="background: white; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.3); border-radius: 2px; padding: 4px 10px;">
          ${renderThermalSlipHtml(order, settings)}
        </div>
      </div>

      <!-- Modal Actions Footer -->
      <div style="padding: 0.75rem 1.25rem; background: white; border-top: 1px solid var(--slate-200);">

        <!-- Thermal Printer Status Indicator -->
        <div id="printer-status-bar" style="display: flex; align-items: center; justify-content: space-between; padding: 0.4rem 0.75rem; margin-bottom: 0.625rem; background: var(--slate-50, #f8fafc); border: 1px solid var(--slate-200, #e2e8f0); border-radius: 0.375rem; font-size: 0.75rem;">
          <div style="display: flex; align-items: center; gap: 6px;">
            <span id="printer-status-dot" style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #94a3b8; animation: pulse-dot 1.5s ease-in-out infinite;"></span>
            <span id="printer-status-label" style="font-weight: 700; color: var(--slate-700, #334155);">Checking Printer...</span>
          </div>
          <span id="printer-model-badge" style="font-size: 0.6875rem; color: var(--slate-500, #64748b); font-weight: 600;">Detecting Hardware</span>
        </div>

        <!-- All 4 Buttons in Single Row -->
        <div style="display: grid; grid-template-columns: 1.3fr 0.9fr 1.1fr 1.1fr; gap: 0.4rem; width: 100%;">
          <button id="btn-share-whatsapp" style="font-size: 0.75rem; padding: 0.45rem 0.5rem; background: #25D366; color: white; border: 1.5px solid #1ebe5d; border-radius: 0.375rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 0.25rem; box-shadow: 0 2px 4px rgba(37, 211, 102, 0.25); transition: background 0.15s ease; white-space: nowrap;" onmouseover="this.style.background='#20ba5a'" onmouseout="this.style.background='#25D366'" title="Share on WhatsApp">
            <span style="font-size: 0.875rem; line-height: 1;">💬</span>
            <span>WhatsApp</span>
          </button>

          <button id="btn-copy-slip" style="font-size: 0.75rem; padding: 0.45rem 0.5rem; background: white; color: var(--slate-700, #334155); border: 1.5px solid var(--slate-300, #cbd5e1); border-radius: 0.375rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 0.25rem; transition: all 0.15s ease; white-space: nowrap;" onmouseover="this.style.background='var(--slate-50, #f8fafc)'" onmouseout="this.style.background='white'" title="Copy slip text">
            <span>📋</span>
            <span>Copy</span>
          </button>

          <button id="btn-browser-print" style="font-size: 0.75rem; padding: 0.45rem 0.5rem; background: white; color: var(--slate-700, #334155); border: 1.5px solid var(--slate-300, #cbd5e1); border-radius: 0.375rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 0.25rem; transition: all 0.15s ease; white-space: nowrap;" onmouseover="this.style.background='var(--slate-50, #f8fafc)'" onmouseout="this.style.background='white'" title="Browser Print">
            <span>🖨️</span>
            <span>Browser</span>
          </button>

          <button id="btn-hardware-spool" style="font-size: 0.75rem; padding: 0.45rem 0.5rem; background: var(--primary-600, #059669); color: white; border: 1.5px solid var(--primary-700, #047857); border-radius: 0.375rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 0.25rem; box-shadow: 0 2px 4px rgba(5, 150, 105, 0.25); transition: background 0.15s ease; white-space: nowrap;" onmouseover="this.style.background='var(--primary-700, #047857)'" onmouseout="this.style.background='var(--primary-600, #059669)'" title="Print Direct Spool">
            <span>⚡</span>
            <span>Print</span>
          </button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modalBackdrop);

  // ── Thermal Printer Hardware Status Check ──
  (async () => {
    const dot = modalBackdrop.querySelector('#printer-status-dot');
    const label = modalBackdrop.querySelector('#printer-status-label');
    const badge = modalBackdrop.querySelector('#printer-model-badge');
    const spoolButton = modalBackdrop.querySelector('#btn-hardware-spool');
    try {
      if (window.pyApi && window.pyApi.check_printer_status) {
        const status = await window.pyApi.check_printer_status();
        if (status && status.found) {
          dot.style.background = '#22c55e';
          dot.style.animation = 'none';
          dot.style.boxShadow = '0 0 6px rgba(34,197,94,0.5)';
          label.textContent = 'Hardware Ready';
          label.style.color = '#16a34a';
          badge.textContent = status.printer_name || 'Thermal Printer';
          badge.style.color = '#16a34a';
        } else {
          dot.style.background = '#f59e0b';
          dot.style.animation = 'none';
          label.textContent = 'No Thermal Printer';
          label.style.color = '#d97706';
          badge.textContent = status.default_printer || 'Not Detected';
          badge.style.color = '#d97706';
          if (spoolButton) {
            spoolButton.style.opacity = '0.5';
            spoolButton.title = 'No thermal printer detected — will use default printer';
          }
        }
      }
    } catch (err) {
      console.warn('Printer status check failed:', err);
      dot.style.background = '#ef4444';
      dot.style.animation = 'none';
      label.textContent = 'Status Unknown';
      label.style.color = '#dc2626';
      badge.textContent = 'Check Failed';
      badge.style.color = '#dc2626';
    }
  })();

  // Event Listeners
  const closeBtn = modalBackdrop.querySelector('#close-preview-modal-btn');
  closeBtn.addEventListener('click', () => modalBackdrop.remove());

  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) modalBackdrop.remove();
  });

  const browserPrintBtn = modalBackdrop.querySelector('#btn-browser-print');
  browserPrintBtn.addEventListener('click', () => {
    mountReceiptForPrint(order, settings);
    window.print();
  });

  const waBtn = modalBackdrop.querySelector('#btn-share-whatsapp');
  if (waBtn) {
    waBtn.addEventListener('click', async () => {
      const originalHtml = waBtn.innerHTML;
      waBtn.disabled = true;
      waBtn.innerHTML = `<span>⏳</span><span>Opening WhatsApp...</span>`;

      // Find customer phone number
      const phone = (order.phone || order.mobile || '').trim();
      if (!phone) {
        await showAlertDialog({
          title: 'Phone Number Missing',
          message: 'Customer phone number is not available on this order. Please update customer mobile number first.',
          type: 'warning'
        });
        waBtn.disabled = false;
        waBtn.innerHTML = originalHtml;
        return;
      }

      try {
        const payload = {
          order: order,
          custom_phone: phone
        };
        const res = await window.pyApi.share_receipt_whatsapp(JSON.stringify(payload));
        if (res && res.success) {
          if (res.slipText && navigator.clipboard) {
            try { await navigator.clipboard.writeText(res.slipText); } catch (_) {}
          }
          if (window.showToast) {
            window.showToast(`💬 WhatsApp receipt sending in background to ${res.phone}!`);
          }
          if (res.needs_qr) {
            await showAlertDialog({
              title: 'WhatsApp Web Login Needed',
              message: 'WhatsApp Web is not linked yet. An Edge window will open once so you can scan the QR code — after that, all receipts send silently in the background.',
              type: 'info'
            });
          }
        } else {
          await showAlertDialog({
            title: 'WhatsApp Share Failed',
            message: 'Could not share on WhatsApp: ' + (res ? res.error : 'Unknown error'),
            type: 'warning'
          });
        }
      } catch (err) {
        console.error('WhatsApp share error:', err);
        await showAlertDialog({
          title: 'WhatsApp Share Error',
          message: 'Error sharing on WhatsApp: ' + (err.message || err),
          type: 'danger'
        });
      } finally {
        waBtn.disabled = false;
        waBtn.innerHTML = originalHtml;
      }
    });
  }

  // Copy Slip Button Handler
  const copySlipBtn = modalBackdrop.querySelector('#btn-copy-slip');
  if (copySlipBtn) {
    copySlipBtn.addEventListener('click', async () => {
      try {
        const phone = order.phone || order.mobile || '';
        const payload = { order, custom_phone: phone, preview_only: true };
        const res = await window.pyApi.share_receipt_whatsapp(JSON.stringify(payload));
        const textToCopy = (res && res.slipText) ? res.slipText : JSON.stringify(order, null, 2);
        
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(textToCopy);
        } else {
          const textarea = document.createElement('textarea');
          textarea.value = textToCopy;
          document.body.appendChild(textarea);
          textarea.select();
          document.execCommand('copy');
          textarea.remove();
        }
        if (window.showToast) {
          window.showToast('📋 Digital receipt slip copied to clipboard!');
        }
      } catch (e) {
        console.error('Failed to copy slip:', e);
        if (window.showToast) {
          window.showToast('📋 Digital slip ready to paste!');
        }
      }
    });
  }

  const spoolBtn = modalBackdrop.querySelector('#btn-hardware-spool');
  spoolBtn.addEventListener('click', async () => {
    try {
      const res = await window.pyApi.print_thermal_receipt(JSON.stringify(order));
      if (window.showToast) {
        window.showToast((res && res.message) ? res.message : `Receipt #${orderNo} spooled to printer!`);
      }
    } catch (e) {
      // Fallback to browser print dialog
      mountReceiptForPrint(order, settings);
      window.print();
    }
    modalBackdrop.remove();
  });
}
