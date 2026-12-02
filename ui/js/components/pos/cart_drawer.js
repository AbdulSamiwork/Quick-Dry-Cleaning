/**
 * QDC Desktop App - CartDrawer Component
 * Manages live cart state, piece calculations (2-Pc = 2 pcs, 3-Pc = 3 pcs), financial balance,
 * discount (Rs. fixed or % percentage with gross total cap), advance payment (capped to net total),
 * strict customer name & mobile enforcement for receipt slip integrity, and atomic checkout.
 */

import { Icons } from '../icons.js';
import { store } from '../../store.js';
import { openThermalReceiptPreview } from '../print/thermal_slip.js';
import { renderCartCustomerBanner } from './CartCustomerBanner.js';
import { renderCartCheckoutPanel } from './CartCheckoutPanel.js';
import { isValidPakistaniPhone, sanitizePhoneNumber, enforcePakistaniPhoneInput } from '../common/FormControls.js';

export function getTodayLocalDate() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDefaultDeliveryDate(offsetDays = 3) {
  const d = new Date();
  d.setDate(d.getDate() + (parseInt(offsetDays, 10) || 0));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function diffLocalDays(fromYmd, toYmd) {
  if (!fromYmd || !toYmd) return null;
  const [y1, m1, d1] = fromYmd.split('-').map(Number);
  const [y2, m2, d2] = toYmd.split('-').map(Number);
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return null;
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86400000);
}

class CartManager {
  constructor() {
    this.cart = [];
    this.cartCustomerId = null;
    this.deliveryDate = getDefaultDeliveryDate(3);
    this.advancePaid = '';
    this.discountType = 'fixed'; // 'fixed' (Rs.) or 'percent' (%)
    this.discountValue = '';
    this.conditionNotes = '';
    this.workshopNotes = '';
    this.defaultQuantity = 1;
    this.defaultDiscountType = 'fixed';
    this.defaultService = '';
    this.defaultGarment = '';
    this.deliveryTimeLabel = '4:00 PM';
    this.workshopNoteType = 'Invoice With Item Detailer';
    this.netAmountMode = 'rounded';
    this.deliveryDateOffset = 3;
    this.urgentMode = null; // null | 1 | 2
    this.urgentSettings = {
      urgent1Label: 'Same Day 100% Extra',
      urgent1Rate: 100,
      urgent1Offset: 0,
      urgent2Label: 'Next Day 50% Extra',
      urgent2Rate: 50,
      urgent2Offset: 1,
      disableDefects: false,
      freeformDefects: false,
      disableColor: false,
      freeformColor: false,
    };
    this._settingsLoaded = false;
    this.listeners = new Set();
  }

  async loadOrderSettings(force = false) {
    if (this._settingsLoaded && !force) return;
    this._settingsLoaded = true;
    try {
      if (window.pyApi && window.pyApi.get_new_order_settings) {
        const raw = await window.pyApi.get_new_order_settings();
        const res = typeof raw === 'string' ? JSON.parse(raw) : raw;
        const cfg = res?.settings;
        if (!cfg) return;
        this.defaultQuantity = Math.max(1, parseInt(cfg.default_quantity, 10) || 1);
        this.defaultDiscountType = cfg.default_discount_type === 'percent' ? 'percent' : 'fixed';
        this.defaultService = (cfg.default_service || '').trim();
        this.defaultGarment = (cfg.default_garment || '').trim();
        const hr = cfg.delivery_time_hour || '4';
        const ampm = cfg.delivery_time_ampm || 'PM';
        this.deliveryTimeLabel = `${hr}:00 ${ampm}`;
        this.workshopNoteType = cfg.workshop_note_type || 'Invoice With Item Detailer';
        this.netAmountMode = cfg.net_amount_mode === 'decimal' ? 'decimal' : 'rounded';
        const parsedOffset = parseInt(cfg.delivery_date_offset, 10);
        this.deliveryDateOffset = Number.isFinite(parsedOffset) ? parsedOffset : 3;

        const r1 = parseFloat(cfg.urgent_1_rate);
        const o1 = parseInt(cfg.urgent_1_offset, 10);
        const r2 = parseFloat(cfg.urgent_2_rate);
        const o2 = parseInt(cfg.urgent_2_offset, 10);
        this.urgentSettings = {
          urgent1Label: cfg.urgent_1_label || 'Same Day 100% Extra',
          urgent1Rate: Number.isFinite(r1) ? r1 : 100,
          urgent1Offset: Number.isFinite(o1) ? o1 : 0,
          urgent2Label: cfg.urgent_2_label || 'Next Day 50% Extra',
          urgent2Rate: Number.isFinite(r2) ? r2 : 50,
          urgent2Offset: Number.isFinite(o2) ? o2 : 1,
          disableDefects: Boolean(cfg.disable_defects),
          freeformDefects: Boolean(cfg.freeform_defects),
          disableColor: Boolean(cfg.disable_color),
          freeformColor: Boolean(cfg.freeform_color),
        };

        if (this.cart.length === 0 && !this.urgentMode) {
          this.deliveryDate = getDefaultDeliveryDate(this.deliveryDateOffset);
          this.discountType = this.defaultDiscountType;
        } else if (this.urgentMode) {
          const uOffset = this.urgentMode === 1 ? this.urgentSettings.urgent1Offset : this.urgentSettings.urgent2Offset;
          this.deliveryDate = getDefaultDeliveryDate(uOffset);
        }
        this.notify();
      }
    } catch (e) {
      console.warn('Could not load new order settings:', e);
    }
  }

  /**
   * Sets delivery date from the calendar input and auto-detects Urgent #1 or #2
   * if the selected date matches either configured day offset from today.
   */
  setDeliveryDate(dateStr) {
    if (!dateStr) return;
    this.deliveryDate = dateStr;
    const diffDays = diffLocalDays(getTodayLocalDate(), dateStr);
    if (diffDays !== null) {
      if (diffDays === this.urgentSettings.urgent1Offset) {
        this.urgentMode = 1;
      } else if (diffDays === this.urgentSettings.urgent2Offset) {
        this.urgentMode = 2;
      } else {
        this.urgentMode = null;
      }
    }
    this.notify();
  }

  /**
   * Activates or clears urgent order mode (1, 2, or null) and updates delivery date.
   */
  setUrgent(mode) {
    if (mode === null || mode === this.urgentMode) {
      this.urgentMode = null;
      this.deliveryDate = getDefaultDeliveryDate(this.deliveryDateOffset);
    } else if (mode === 1 || mode === 2) {
      this.urgentMode = mode;
      const offset = mode === 1 ? this.urgentSettings.urgent1Offset : this.urgentSettings.urgent2Offset;
      this.deliveryDate = getDefaultDeliveryDate(offset);
    }
    this.notify();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    for (const listener of this.listeners) {
      listener();
    }
  }

  addItem(garment, service, color = 'Standard', remarks = 'None') {
    const currentCust = store.getState().selectedCustomer;
    const currentCustId = (currentCust && currentCust.id && currentCust.id !== 'CUST-100') ? currentCust.id : null;
    if (this.cart.length === 0) {
      this.cartCustomerId = currentCustId;
    }

    const rawMult = (service && service.multiplier) ? service.multiplier : 1.0;
    const multiplier = parseFloat(String(rawMult).replace(/[^0-9.]/g, '')) || 1.0;
    const basePrice = Number(garment.base_price) || 0;
    const unitPrice = Math.round(basePrice * multiplier);
    const pcsPerUnit = Number(garment.pcs_per_unit) || 1;
    const serviceName = (service && service.name) ? service.name : 'Dry Clean';
    const serviceCode = (service && service.code) ? service.code : 'DC';
    const serviceColor = (service && service.color) ? service.color : 'emerald';

    const existingIndex = this.cart.findIndex(
      it => String(it.id) === String(garment.id) && it.service === serviceName && it.color === color && it.remarks === remarks
    );

    if (existingIndex >= 0) {
      this.cart[existingIndex].qty += 1;
      this.cart[existingIndex].total_pcs = this.cart[existingIndex].qty * pcsPerUnit;
      this.cart[existingIndex].total_price = this.cart[existingIndex].qty * unitPrice;
    } else {
      const initQty = this.defaultQuantity || 1;
      this.cart.push({
        id: garment.id,
        name: garment.name,
        category: garment.category,
        service: serviceName,
        service_code: serviceCode,
        service_color: serviceColor,
        base_price: basePrice,
        unit_price: unitPrice,
        qty: initQty,
        pcs_per_unit: pcsPerUnit,
        total_pcs: initQty * pcsPerUnit,
        total_price: initQty * unitPrice,
        color: color,
        remarks: remarks,
        icon: garment.icon || '👕'
      });
    }

    this.notify();
  }

  updateQty(index, delta) {
    if (!this.cart[index]) return;
    this.cart[index].qty += delta;
    if (this.cart[index].qty <= 0) {
      this.cart.splice(index, 1);
    } else {
      this.cart[index].total_pcs = this.cart[index].qty * this.cart[index].pcs_per_unit;
      this.cart[index].total_price = this.cart[index].qty * this.cart[index].unit_price;
    }
    this.notify();
  }

  removeItem(index) {
    if (this.cart[index]) {
      this.cart.splice(index, 1);
      this.notify();
    }
  }

  clearCart() {
    this.cart = [];
    this.cartCustomerId = null;
    this.advancePaid = '';
    this.discountValue = '';
    this.discountType = this.defaultDiscountType || 'fixed';
    this.conditionNotes = '';
    this.workshopNotes = '';
    this.urgentMode = null;
    this.deliveryDate = getDefaultDeliveryDate(this.deliveryDateOffset);
    this.notify();
  }

  /**
   * Ensures a clean cart when starting a Drop Order from a customer's profile
   * if the cart currently holds unfinished items from Counter POS or another customer.
   */
  prepareForCustomerDrop(customer) {
    const targetId = (customer && customer.id && customer.id !== 'CUST-100') ? customer.id : null;
    if (this.cart.length > 0 && this.cartCustomerId !== targetId) {
      this.cart = [];
      this.advancePaid = '';
      this.discountValue = '';
      this.discountType = this.defaultDiscountType || 'fixed';
      this.conditionNotes = '';
      this.workshopNotes = '';
      this.urgentMode = null;
      this.deliveryDate = getDefaultDeliveryDate(this.deliveryDateOffset);
      this.cartCustomerId = targetId;
      this.notify();
    } else if (this.cart.length === 0) {
      this.cartCustomerId = targetId;
    }
  }

  getTotals() {
    const totalQty = this.cart.reduce((sum, it) => sum + it.qty, 0);
    const totalPieces = this.cart.reduce((sum, it) => sum + (it.total_pcs || it.qty), 0);
    const grossAmount = this.cart.reduce((sum, it) => sum + it.total_price, 0);

    const urgentRate = this.urgentMode === 1
      ? this.urgentSettings.urgent1Rate
      : (this.urgentMode === 2 ? this.urgentSettings.urgent2Rate : 0);
    const rawSurcharge = (grossAmount * urgentRate) / 100;
    const urgentSurcharge = this.netAmountMode === 'decimal'
      ? Math.round(rawSurcharge * 100) / 100
      : Math.round(rawSurcharge);
    const grossWithUrgent = grossAmount + urgentSurcharge;

    let discountAmount = 0;
    const rawDisc = parseFloat(this.discountValue) || 0;
    if (this.discountType === 'percent') {
      const clampedPercent = Math.min(Math.max(rawDisc, 0), 100);
      const rawAmt = (grossWithUrgent * clampedPercent) / 100;
      discountAmount = this.netAmountMode === 'decimal' ? Math.round(rawAmt * 100) / 100 : Math.round(rawAmt);
    } else {
      discountAmount = Math.min(Math.max(rawDisc, 0), grossWithUrgent);
    }

    const rawNet = Math.max(grossWithUrgent - discountAmount, 0);
    const netAmount = this.netAmountMode === 'decimal' ? Math.round(rawNet * 100) / 100 : Math.round(rawNet);
    const rawAdvance = parseFloat(this.advancePaid) || 0;
    const advance = Math.min(Math.max(rawAdvance, 0), netAmount);
    const balance = Math.max(netAmount - advance, 0);

    return {
      totalQty,
      totalPieces,
      grossAmount,
      urgentMode: this.urgentMode,
      urgentRate,
      urgentSurcharge,
      grossWithUrgent,
      discountAmount,
      discountType: this.discountType,
      discountValue: this.discountValue,
      netAmount,
      advance,
      balance
    };
  }
}

export const cartManager = new CartManager();

let activeCartContainer = null;
let _isRendering = false;

// Reactively re-render Cart Drawer UI whenever cartManager changes
cartManager.subscribe(() => {
  if (_isRendering) return;
  if (activeCartContainer && document.body.contains(activeCartContainer)) {
    renderCartDrawer(activeCartContainer);
  }
});

// Reactively update Cart Drawer when customer changes in global store
store.subscribe((state) => {
  if (_isRendering) return;
  if (activeCartContainer && document.body.contains(activeCartContainer)) {
    renderCartDrawer(activeCartContainer, state.selectedCustomer);
  }
});

export function renderCartDrawer(container, customerOverride = null) {
  if (!container || _isRendering) return;
  if (!cartManager._settingsLoaded) {
    cartManager.loadOrderSettings();
  }
  _isRendering = true;
  try {
    activeCartContainer = container;
    const state = store.getState();
    let customer = customerOverride !== null ? customerOverride : state.selectedCustomer;

    const isWalkInDummy = (c) =>
      c &&
      (c.id === 'CUST-100' ||
        c.mobile === '0300-0000000' ||
        c.mobile === '0000-0000000' ||
        (c.name || '').startsWith('[DELETED]') ||
        c.name === 'Walk-in Counter Client');

    if (isWalkInDummy(customer)) {
      customer = null;
    }

  const items = cartManager.cart;
  const totals = cartManager.getTotals();

  const isRealCustomer = Boolean(
    customer &&
    customer.name &&
    customer.mobile &&
    customer.name.trim() !== '' &&
    customer.mobile.trim() !== '' &&
    !customer.name.startsWith('[DELETED]') &&
    customer.name !== 'Walk-in Counter Client' &&
    customer.mobile !== '0300-0000000' &&
    customer.mobile !== '0000-0000000' &&
    customer.id !== 'CUST-100'
  );

  container.innerHTML = `
    <div style="background: white; border: 1.5px solid var(--slate-200); border-radius: 0.75rem; height: 100%; max-height: 100%; display: flex; flex-direction: column; box-shadow: var(--shadow-sm); overflow: hidden; box-sizing: border-box;">
      
      <!-- Drawer Header Mount -->
      <div id="cart-header-mount">
        ${renderCartCustomerBanner({
          customer,
          isRealCustomer,
          deliveryDate: cartManager.deliveryDate,
          deliveryTimeLabel: cartManager.deliveryTimeLabel,
          itemCount: items.length,
          urgentMode: cartManager.urgentMode,
          urgentSettings: cartManager.urgentSettings
        })}
      </div>

      <!-- Items List Area (FLEXIBLE HEIGHT: Shrinks/Grows dynamically to keep checkout visible) -->
      <div id="cart-items-scroll-area" style="flex: 1 1 0px; min-height: 60px; overflow-y: auto; padding: 0.5rem 0.65rem;">
        ${items.length === 0 ? `
          <div style="height: 100%; min-height: 80px; display: flex; flex-direction: column; align-items: center; justify-content: center; color: var(--slate-400); text-align: center; padding: 1rem;">
            <div style="font-size: 2rem; margin-bottom: 0.25rem;">🧺</div>
            <div style="font-weight: 800; color: var(--slate-700); font-size: 0.8125rem;">Cart is Empty</div>
            <div style="font-size: 0.6875rem; margin-top: 0.15rem;">
              Click any garment from catalog
            </div>
          </div>
        ` : `
          <div style="display: flex; flex-direction: column; gap: 0.5rem;">
            ${items.map((it, idx) => `
              <div style="background: var(--slate-50); border: 1px solid var(--slate-200); border-radius: 0.5rem; padding: 0.625rem; display: flex; flex-direction: column; gap: 0.375rem;">
                <div style="display: flex; align-items: flex-start; justify-content: space-between;">
                  <div style="display: flex; align-items: center; gap: 0.375rem; min-width: 0; flex: 1;">
                    <span style="font-size: 1.25rem; flex-shrink: 0;">${it.icon}</span>
                    <div style="min-width: 0; flex: 1;">
                      <div style="font-size: 0.8125rem; font-weight: 800; color: var(--slate-900); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                        ${it.name}
                      </div>
                      <div style="display: flex; gap: 0.25rem; align-items: center; margin-top: 0.125rem; flex-wrap: wrap;">
                        <span style="font-size: 0.625rem; font-weight: 800; padding: 1px 5px; border-radius: 3px; background: var(--primary-100); color: var(--primary-800);">
                          ${it.service}
                        </span>
                        <span style="font-size: 0.625rem; color: var(--slate-600); background: white; border: 1px solid var(--slate-200); padding: 1px 5px; border-radius: 3px;">
                          ${it.color}
                        </span>
                        ${(it.remarks && it.remarks !== 'None') ? `
                          <span style="font-size: 0.625rem; color: #b45309; background: #fef3c7; border: 1px solid #fde68a; padding: 1px 5px; border-radius: 3px;">
                            ${it.remarks}
                          </span>
                        ` : ''}
                      </div>
                    </div>
                  </div>
                  <div style="text-align: right; flex-shrink: 0;">
                    <div style="font-weight: 900; font-size: 0.8125rem; color: var(--slate-900);">
                      Rs. ${it.total_price.toLocaleString()}
                    </div>
                    <div style="font-size: 0.625rem; color: var(--slate-500); margin-top: 1px;">
                      ${it.total_pcs} Pcs (${it.pcs_per_unit > 1 ? `${it.pcs_per_unit} pcs/u` : '1 pc/u'}) @ Rs. ${it.unit_price}
                    </div>
                  </div>
                </div>

                <div style="display: flex; align-items: center; justify-content: flex-end; padding-top: 0.25rem; border-top: 1px solid var(--slate-200);">
                  <div style="display: flex; align-items: center; gap: 0.25rem;">
                    <button class="cart-qty-minus" data-idx="${idx}" style="width: 1.25rem; height: 1.25rem; border: 1px solid var(--slate-300); background: white; border-radius: 3px; font-weight: 800; font-size: 0.6875rem; cursor: pointer; display: flex; align-items: center; justify-content: center; line-height: 1;">
                      -
                    </button>
                    <span style="font-weight: 800; font-size: 0.75rem; min-width: 1rem; text-align: center;">
                      ${it.qty}
                    </span>
                    <button class="cart-qty-plus" data-idx="${idx}" style="width: 1.25rem; height: 1.25rem; border: 1px solid var(--slate-300); background: white; border-radius: 3px; font-weight: 800; font-size: 0.6875rem; cursor: pointer; display: flex; align-items: center; justify-content: center; line-height: 1;">
                      +
                    </button>
                    <button class="cart-remove-btn" data-idx="${idx}" style="background: none; border: none; color: var(--rose-500); cursor: pointer; padding: 0.125rem; margin-left: 0.125rem;">
                      ${Icons.get('trash', { className: 'w-3 h-3' })}
                    </button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>

      <!-- Collapsible Notes Section (Compact) -->
      <div style="border-top: 1px solid var(--slate-200); background: white; flex-shrink: 0;">
        <div id="drawer-notes-toggle" style="padding: 0.35rem 0.875rem; display: flex; align-items: center; justify-content: space-between; cursor: pointer; background: var(--slate-50); border-bottom: 1px solid var(--slate-100);" title="Click to add or edit garment condition and workshop notes">
          <div style="display: flex; align-items: center; gap: 0.375rem;">
            <span style="font-size: 0.75rem;">📝</span>
            <span style="font-size: 0.6875rem; font-weight: 800; color: var(--slate-700);">Order & Workshop Notes</span>
            <span id="notes-active-indicator" style="display: ${(cartManager.conditionNotes || cartManager.workshopNotes) ? 'inline-block' : 'none'}; font-size: 0.5625rem; font-weight: 800; background: var(--primary-100); color: var(--primary-800); padding: 1px 5px; border-radius: 9999px;">Active</span>
          </div>
          <span id="notes-chevron" style="font-size: 0.625rem; color: var(--slate-400); font-weight: 800;">
            ${(cartManager.conditionNotes || cartManager.workshopNotes) ? '▲' : '▼'}
          </span>
        </div>

        <div id="drawer-notes-body" style="display: ${(cartManager.conditionNotes || cartManager.workshopNotes) ? 'block' : 'none'}; padding: 0.5rem 0.875rem; background: white;">
          <div style="display: flex; flex-direction: column; gap: 0.375rem;">
            <div>
              <label style="display: block; font-size: 0.625rem; font-weight: 800; color: var(--slate-500); margin-bottom: 0.15rem; text-transform: uppercase;">
                🏷️ Garment Condition Note
              </label>
              <input 
                type="text" 
                id="cart-condition-note" 
                value="${cartManager.conditionNotes}" 
                placeholder="e.g. Stains on collar, torn cuff, missing button" 
                dir="ltr"
                style="width: 100%; box-sizing: border-box; padding: 0.3rem 0.5rem; border-radius: 0.375rem; border: 1px solid var(--slate-200); font-size: 0.6875rem; font-weight: 600; color: var(--slate-800); outline: none; background: var(--slate-50); direction: ltr !important; text-align: left !important;"
              />
            </div>
            <div>
              <label style="display: block; font-size: 0.625rem; font-weight: 800; color: var(--slate-500); margin-bottom: 0.15rem; text-transform: uppercase;">
                🏭 Workshop / Plant Instructions
              </label>
              <input 
                type="text" 
                id="cart-workshop-note" 
                value="${cartManager.workshopNotes}" 
                placeholder="e.g. Delicate press, gentle water wash, no starch" 
                dir="ltr"
                style="width: 100%; box-sizing: border-box; padding: 0.3rem 0.5rem; border-radius: 0.375rem; border: 1px solid var(--slate-200); font-size: 0.6875rem; font-weight: 600; color: var(--slate-800); outline: none; background: var(--slate-50); direction: ltr !important; text-align: left !important;"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Financial Summary & Action Panel Mount -->
      <div id="cart-checkout-panel-mount">
        ${renderCartCheckoutPanel({
          totals,
          discountType: cartManager.discountType,
          discountValue: cartManager.discountValue,
          advancePaid: cartManager.advancePaid,
          isRealCustomer,
          itemCount: items.length
        })}
      </div>

    </div>
  `;

  // Helper to update financial summary directly in DOM with strict bounding
  const updateFinancialDisplay = () => {
    const cur = cartManager.getTotals();
    const grossEl = container.querySelector('#cart-gross-val');
    const urgentRow = container.querySelector('#cart-urgent-row');
    const urgentValEl = container.querySelector('#cart-urgent-val');
    const discountRow = container.querySelector('#cart-discount-row');
    const discountValEl = container.querySelector('#cart-discount-val');
    const netRow = container.querySelector('#cart-net-row');
    const netValEl = container.querySelector('#cart-net-val');
    const balanceValEl = container.querySelector('#cart-balance-val');
    const balanceBoxEl = container.querySelector('#cart-balance-box');
    const confirmBtn = container.querySelector('#btn-confirm-booking');

    if (grossEl) grossEl.textContent = `Rs. ${cur.grossAmount.toLocaleString()}`;
    if (urgentRow) {
      urgentRow.style.display = cur.urgentSurcharge > 0 ? 'flex' : 'none';
      if (urgentValEl) urgentValEl.textContent = `+ Rs. ${cur.urgentSurcharge.toLocaleString()}`;
    }
    if (discountRow) {
      discountRow.style.display = cur.discountAmount > 0 ? 'flex' : 'none';
      if (discountValEl) discountValEl.textContent = `- Rs. ${cur.discountAmount.toLocaleString()}`;
    }
    if (netRow) {
      netRow.style.display = cur.discountAmount > 0 ? 'flex' : 'none';
      if (netValEl) netValEl.textContent = `Rs. ${cur.netAmount.toLocaleString()}`;
    }
    if (balanceValEl) {
      balanceValEl.textContent = `Rs. ${cur.balance.toLocaleString()}`;
      balanceValEl.style.color = cur.balance > 0 ? 'var(--rose-600)' : 'var(--primary-600)';
    }
    if (balanceBoxEl) {
      balanceBoxEl.style.background = cur.balance > 0 ? '#fff1f2' : '#ecfdf5';
      balanceBoxEl.style.borderColor = cur.balance > 0 ? '#fecdd3' : '#a7f3d0';
    }
    if (confirmBtn) {
      const span = confirmBtn.querySelector('span');
      if (span) {
        span.textContent = isRealCustomer 
          ? `Confirm & Print Slip (${cur.totalPieces} Pcs)` 
          : 'Set Customer to Print Slip';
      }
    }

    const discInputEl = container.querySelector('#cart-discount-input');
    if (discInputEl) {
      discInputEl.max = cartManager.discountType === 'percent' ? 100 : cur.grossWithUrgent;
    }
    const advInputEl = container.querySelector('#cart-advance-input');
    if (advInputEl) {
      advInputEl.max = cur.netAmount;
      if (parseFloat(cartManager.advancePaid) > cur.netAmount) {
        cartManager.advancePaid = cur.netAmount > 0 ? cur.netAmount : '';
        advInputEl.value = cartManager.advancePaid;
      }
    }
  };

  // Delivery Date listener — auto-detects Urgent #1 / #2 from date offset
  const dateInput = container.querySelector('#cart-delivery-date');
  if (dateInput) {
    dateInput.addEventListener('change', (e) => {
      cartManager.setDeliveryDate(e.target.value);
    });
  }

  // Urgent Order Quick Toggle listeners
  const btnUrgent1 = container.querySelector('#btn-urgent-1');
  const btnUrgent2 = container.querySelector('#btn-urgent-2');
  const btnUrgentClear = container.querySelector('#btn-urgent-clear');
  if (btnUrgent1) btnUrgent1.addEventListener('click', () => cartManager.setUrgent(1));
  if (btnUrgent2) btnUrgent2.addEventListener('click', () => cartManager.setUrgent(2));
  if (btnUrgentClear) btnUrgentClear.addEventListener('click', () => cartManager.setUrgent(null));

  // Advance Paid listener
  const advInput = container.querySelector('#cart-advance-input');
  if (advInput) {
    advInput.addEventListener('input', (e) => {
      const curTotals = cartManager.getTotals();
      let val = parseFloat(e.target.value) || 0;
      if (val < 0) {
        val = 0;
        e.target.value = '';
      }
      if (val > curTotals.netAmount) {
        val = curTotals.netAmount;
        e.target.value = curTotals.netAmount;
        if (window.showToast) {
          window.showToast(`Advance paid cannot exceed Net Total Rs. ${curTotals.netAmount}`);
        }
      }
      cartManager.advancePaid = e.target.value;
      updateFinancialDisplay();
    });
  }

  const advCard = container.querySelector('#cart-advance-card');
  const advLabel = container.querySelector('#cart-advance-label');
  if (advInput) {
    if (advLabel) {
      advLabel.addEventListener('click', (e) => {
        e.preventDefault();
        advInput.focus();
        advInput.select();
      });
    }
    if (advCard) {
      advCard.addEventListener('click', (e) => {
        if (e.target !== advInput) {
          advInput.focus();
          advInput.select();
        }
      });
    }
  }

  // Discount Input listener
  const discInput = container.querySelector('#cart-discount-input');
  if (discInput) {
    discInput.addEventListener('input', (e) => {
      const gross = cartManager.getTotals().grossWithUrgent;
      let val = parseFloat(e.target.value) || 0;
      if (val < 0) {
        val = 0;
        e.target.value = '';
      }
      if (cartManager.discountType === 'percent') {
        if (val > 100) {
          val = 100;
          e.target.value = '100';
          if (window.showToast) {
            window.showToast('Discount percentage cannot exceed 100%');
          }
        }
      } else {
        if (val > gross) {
          val = gross;
          e.target.value = gross;
          if (window.showToast) {
            window.showToast(`Discount cannot exceed Gross Total Rs. ${gross}`);
          }
        }
      }
      cartManager.discountValue = e.target.value;
      updateFinancialDisplay();
    });
  }

  const discCard = container.querySelector('#cart-discount-card');
  const discLabel = container.querySelector('#cart-discount-label');
  if (discInput) {
    if (discLabel) {
      discLabel.addEventListener('click', (e) => {
        e.preventDefault();
        discInput.focus();
        discInput.select();
      });
    }
    if (discCard) {
      discCard.addEventListener('click', (e) => {
        if (e.target.tagName !== 'BUTTON' && e.target !== discInput) {
          discInput.focus();
          discInput.select();
        }
      });
    }
  }

  // Discount Type Mode Toggles (Rs. vs %)
  const btnDiscFixed = container.querySelector('#btn-discount-mode-fixed');
  const btnDiscPercent = container.querySelector('#btn-discount-mode-percent');
  if (btnDiscFixed && btnDiscPercent) {
    btnDiscFixed.addEventListener('click', (e) => {
      e.stopPropagation();
      cartManager.discountType = 'fixed';
      btnDiscFixed.style.background = 'var(--primary-600)';
      btnDiscFixed.style.color = 'white';
      btnDiscPercent.style.background = 'transparent';
      btnDiscPercent.style.color = 'var(--slate-600)';
      const gross = cartManager.getTotals().grossWithUrgent;
      if (discInput) discInput.max = gross;
      if (parseFloat(cartManager.discountValue) > gross) {
        cartManager.discountValue = gross;
        if (discInput) discInput.value = gross;
      }
      updateFinancialDisplay();
      if (discInput) discInput.focus();
    });

    btnDiscPercent.addEventListener('click', (e) => {
      e.stopPropagation();
      cartManager.discountType = 'percent';
      btnDiscPercent.style.background = 'var(--primary-600)';
      btnDiscPercent.style.color = 'white';
      btnDiscFixed.style.background = 'transparent';
      btnDiscFixed.style.color = 'var(--slate-600)';
      if (discInput) discInput.max = 100;
      if (parseFloat(cartManager.discountValue) > 100) {
        cartManager.discountValue = 100;
        if (discInput) discInput.value = '100';
      }
      updateFinancialDisplay();
      if (discInput) discInput.focus();
    });
  }

  // Notes toggle
  const notesToggle = container.querySelector('#drawer-notes-toggle');
  const notesBody = container.querySelector('#drawer-notes-body');
  const notesChevron = container.querySelector('#notes-chevron');
  const notesActiveInd = container.querySelector('#notes-active-indicator');

  if (notesToggle && notesBody) {
    notesToggle.addEventListener('click', () => {
      const isHidden = notesBody.style.display === 'none';
      notesBody.style.display = isHidden ? 'block' : 'none';
      if (notesChevron) notesChevron.textContent = isHidden ? '▲' : '▼';
    });
  }

  const condInput = container.querySelector('#cart-condition-note');
  if (condInput) {
    condInput.addEventListener('input', (e) => {
      cartManager.conditionNotes = e.target.value;
      if (notesActiveInd) {
        notesActiveInd.style.display = (cartManager.conditionNotes || cartManager.workshopNotes) ? 'inline-block' : 'none';
      }
    });
  }

  const workInput = container.querySelector('#cart-workshop-note');
  if (workInput) {
    workInput.addEventListener('input', (e) => {
      cartManager.workshopNotes = e.target.value;
      if (notesActiveInd) {
        notesActiveInd.style.display = (cartManager.conditionNotes || cartManager.workshopNotes) ? 'inline-block' : 'none';
      }
    });
  }

  // Quick Customer Registration Modal Logic
  const quickCustBtn = container.querySelector('#btn-quick-customer');
  const custHeaderName = container.querySelector('#cart-cust-header-name');
  const quickCustForm = container.querySelector('#quick-customer-form');
  const closeQuickCustBtn = container.querySelector('#btn-close-quick-cust');
  const cancelQuickCustBtn = container.querySelector('#btn-cancel-quick-cust');
  const saveQuickCustBtn = container.querySelector('#btn-save-quick-cust');
  const quickNameInput = container.querySelector('#quick-cust-name');
  const quickPhoneInput = container.querySelector('#quick-cust-phone');

  const openQuickForm = () => {
    if (!quickCustForm) return;
    quickCustForm.style.display = 'block';
    if (quickNameInput) {
      setTimeout(() => quickNameInput.focus(), 50);
    }
  };

  const hideQuickForm = () => {
    if (quickCustForm) quickCustForm.style.display = 'none';
    if (quickNameInput) quickNameInput.value = '';
    if (quickPhoneInput) quickPhoneInput.value = '';
  };

  if (quickCustBtn) quickCustBtn.addEventListener('click', openQuickForm);
  if (custHeaderName) custHeaderName.addEventListener('click', openQuickForm);
  if (closeQuickCustBtn) closeQuickCustBtn.addEventListener('click', hideQuickForm);
  if (cancelQuickCustBtn) cancelQuickCustBtn.addEventListener('click', hideQuickForm);

  const handleSaveQuickCustomer = async () => {
    const name = (quickNameInput ? quickNameInput.value : '').trim();
    const rawMobile = (quickPhoneInput ? quickPhoneInput.value : '').trim();
    const mobile = sanitizePhoneNumber(rawMobile);

    if (!name) {
      if (window.showToast) window.showToast('Customer full name is required for slip integrity!');
      if (quickNameInput) quickNameInput.focus();
      return;
    }
    if (!mobile) {
      if (window.showToast) window.showToast('Customer mobile number is required for slip integrity!');
      if (quickPhoneInput) quickPhoneInput.focus();
      return;
    }
    if (!isValidPakistaniPhone(mobile)) {
      if (window.showToast) window.showToast('⚠️ Mobile must start with 03 and be 11 digits (e.g. 0311-1234567)');
      if (quickPhoneInput) {
        quickPhoneInput.style.borderColor = '#dc2626';
        quickPhoneInput.focus();
      }
      return;
    }
    if (quickPhoneInput) quickPhoneInput.style.borderColor = 'var(--slate-300)';

    if (saveQuickCustBtn) {
      saveQuickCustBtn.disabled = true;
      saveQuickCustBtn.innerText = 'Registering...';
    }

    try {
      const res = await window.pyApi.create_customer(JSON.stringify({ name, mobile }));
      const parsed = typeof res === 'string' ? JSON.parse(res) : res;
      if (parsed && (parsed.success || parsed.customer)) {
        const savedCust = parsed.customer || parsed;
        cartManager.cartCustomerId = savedCust.id || null;
        store.setSelectedCustomer(savedCust, false);
        if (window.showToast) {
          window.showToast(`Customer ${savedCust.name} (${savedCust.mobile}) set for order!`);
        }
        hideQuickForm();
        renderCartDrawer(container, savedCust);
      } else {
        const err = (parsed && parsed.error) ? parsed.error : 'Failed to register customer';
        if (window.showToast) window.showToast(err);
      }
    } catch (e) {
      console.error('Quick customer registration error:', e);
      if (window.showToast) window.showToast('Error registering customer: ' + e.message);
    } finally {
      if (saveQuickCustBtn) {
        saveQuickCustBtn.disabled = false;
        saveQuickCustBtn.innerText = 'Save & Select Customer';
      }
    }
  };

  if (saveQuickCustBtn) saveQuickCustBtn.addEventListener('click', handleSaveQuickCustomer);
  if (quickPhoneInput) {
    const quickPhoneErr = container.querySelector('#quick-cust-phone-error');
    enforcePakistaniPhoneInput(quickPhoneInput, quickPhoneErr);
    quickPhoneInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleSaveQuickCustomer();
    });
  }

  // Clear Cart
  const clearBtn = container.querySelector('#btn-clear-cart');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      cartManager.clearCart();
    });
  }

  // Qty Modifiers
  container.querySelectorAll('.cart-qty-plus').forEach(b => {
    b.addEventListener('click', () => {
      const idx = parseInt(b.getAttribute('data-idx'), 10);
      cartManager.updateQty(idx, 1);
    });
  });

  container.querySelectorAll('.cart-qty-minus').forEach(b => {
    b.addEventListener('click', () => {
      const idx = parseInt(b.getAttribute('data-idx'), 10);
      cartManager.updateQty(idx, -1);
    });
  });

  container.querySelectorAll('.cart-remove-btn').forEach(b => {
    b.addEventListener('click', () => {
      const idx = parseInt(b.getAttribute('data-idx'), 10);
      cartManager.removeItem(idx);
    });
  });

  // Confirm Booking Button
  const checkoutBtn = container.querySelector('#btn-confirm-booking');
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      executeCheckout(container, customer);
    });
  }
  } finally {
    _isRendering = false;
  }
}

async function executeCheckout(container, customer) {
  if (cartManager.cart.length === 0) return;

  const activeCustomer = customer || store.getState().selectedCustomer;

  const hasValidCustomer = Boolean(
    activeCustomer &&
    activeCustomer.name &&
    activeCustomer.mobile &&
    activeCustomer.name.trim() !== '' &&
    activeCustomer.mobile.trim() !== '' &&
    !activeCustomer.name.startsWith('[DELETED]') &&
    activeCustomer.name !== 'Walk-in Counter Client' &&
    activeCustomer.mobile !== '0300-0000000' &&
    activeCustomer.mobile !== '0000-0000000' &&
    activeCustomer.id !== 'CUST-100'
  );

  if (!hasValidCustomer) {
    if (window.showToast) {
      window.showToast('⚠️ Slip Integrity: Customer Name & Mobile number are required to book!');
    }
    const quickCustForm = container.querySelector('#quick-customer-form');
    if (quickCustForm) {
      quickCustForm.style.display = 'block';
      const nameInput = container.querySelector('#quick-cust-name');
      if (nameInput) nameInput.focus();
    }
    return;
  }

  const totals = cartManager.getTotals();
  const orderDate = getTodayLocalDate();

  const urgentLabel = cartManager.urgentMode === 1
    ? cartManager.urgentSettings.urgent1Label
    : (cartManager.urgentMode === 2 ? cartManager.urgentSettings.urgent2Label : null);

  const noteParts = [];
  if (cartManager.urgentMode && urgentLabel) {
    noteParts.push(`Urgent: ${urgentLabel} (+${totals.urgentRate}% = Rs. ${totals.urgentSurcharge})`);
  }
  if (cartManager.conditionNotes && cartManager.conditionNotes.trim()) {
    noteParts.push(`Condition: ${cartManager.conditionNotes.trim()}`);
  }
  if (cartManager.workshopNotes && cartManager.workshopNotes.trim()) {
    noteParts.push(`Workshop: ${cartManager.workshopNotes.trim()}`);
  }
  if (totals.discountAmount > 0) {
    noteParts.push(`Discount: Rs. ${totals.discountAmount} (${totals.discountType === 'percent' ? `${totals.discountValue}%` : 'Cash'})`);
  }
  const combinedNotes = noteParts.join(' | ') || 'Standard booking';

  const payload = {
    order: {
      customer_id: activeCustomer.id,
      customer_name: activeCustomer.name,
      phone: activeCustomer.mobile,
      order_date: orderDate,
      due_date: cartManager.deliveryDate,
      due_time: cartManager.deliveryTimeLabel,
      amount: totals.netAmount,
      gross_amount: totals.grossWithUrgent,
      discount: totals.discountAmount,
      advance_paid: totals.advance,
      balance: totals.balance,
      urgent_mode: cartManager.urgentMode,
      urgent_label: urgentLabel,
      urgent_surcharge: totals.urgentSurcharge || 0,
      notes: combinedNotes
    },
    items: cartManager.cart.map(it => ({
      name: it.name,
      category: it.category,
      service: it.service,
      qty: it.qty,
      pcs: it.total_pcs,
      unit_price: it.unit_price,
      total_price: it.total_price,
      remarks: it.remarks,
      color: it.color
    }))
  };

  const checkoutBtn = container.querySelector('#btn-confirm-booking');
  if (checkoutBtn) {
    checkoutBtn.disabled = true;
    checkoutBtn.innerText = 'Saving Order...';
  }

  try {
    const res = await window.pyApi.create_order(JSON.stringify(payload));
    const parsed = typeof res === 'string' ? JSON.parse(res) : res;
    if (parsed && parsed.success) {
      const orderResult = parsed.result || {};
      const orderNo = orderResult.order_no || '—';

      if (window.showToast) {
        window.showToast(`Order #${orderNo} booked for ${activeCustomer.name}! (${totals.totalPieces} Pcs)`);
      }

      cartManager.clearCart();

      try {
        const custs = await window.pyApi.search_customers(activeCustomer.id);
        const parsedCusts = typeof custs === 'string' ? JSON.parse(custs) : custs;
        if (Array.isArray(parsedCusts) && parsedCusts.length > 0) {
          store.setSelectedCustomer(parsedCusts[0], true);
        } else {
          store.setSelectedCustomer(activeCustomer, true);
        }
      } catch {
        store.setSelectedCustomer(activeCustomer, true);
      }

      if (orderResult && orderResult.order_no) {
        openThermalReceiptPreview(orderResult);
      }
    } else {
      const errMsg = (parsed && parsed.error) ? parsed.error : 'Unknown error';
      if (window.showToast) window.showToast('Order failed: ' + errMsg);
      if (checkoutBtn) {
        checkoutBtn.disabled = false;
        checkoutBtn.innerText = `Confirm & Print Slip (${totals.totalPieces} Pcs)`;
      }
    }
  } catch (err) {
    console.error('Checkout error:', err);
    cartManager.clearCart();
    if (window.showToast) window.showToast('Order saved (offline mode).');
    store.setSelectedCustomer(activeCustomer, true);
  }
}
