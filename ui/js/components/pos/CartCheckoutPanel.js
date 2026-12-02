/**
 * CartCheckoutPanel Component
 * Handles financial breakdown, discount/advance caps, and the final checkout confirmation.
 */

export function renderCartCheckoutPanel({
  totals,
  discountType = 'fixed',
  discountValue = '',
  advancePaid = '',
  isRealCustomer = false,
  itemCount = 0
}) {
  return `
    <div style="padding: 0.45rem 0.65rem 0.55rem; border-top: 1.5px solid var(--slate-200); background: var(--slate-50); flex-shrink: 0; display: flex; flex-direction: column; gap: 0.25rem;">
      
      <!-- Totals & Subtotal Row -->
      <div style="display: flex; justify-content: space-between; align-items: baseline; font-size: 0.6875rem; padding-bottom: 0.15rem; border-bottom: 1px solid var(--slate-200);">
        <span style="color: var(--slate-500); font-weight: 600;">
          Total: <strong id="cart-pieces-val" style="color: var(--slate-800);">${totals.totalQty} U (${totals.totalPieces} Pcs)</strong>
        </span>
        <span style="color: var(--slate-600); font-weight: 700;">
          Gross: <strong id="cart-gross-val" style="font-size: 0.8125rem; color: var(--slate-900); font-weight: 900;">Rs. ${totals.grossAmount.toLocaleString()}</strong>
        </span>
      </div>

      <!-- Urgent Surcharge Breakdown (visible only when urgent mode is active) -->
      <div id="cart-urgent-row" style="display: ${totals.urgentSurcharge > 0 ? 'flex' : 'none'}; justify-content: space-between; font-size: 0.625rem; color: #dc2626; padding: 0 0.15rem;">
        <span style="font-weight: 700;">⚡ Urgent Surcharge (+${totals.urgentRate || 0}%):</span>
        <span id="cart-urgent-val" style="font-weight: 800;">+ Rs. ${(totals.urgentSurcharge || 0).toLocaleString()}</span>
      </div>

      <!-- Discount on Total Control (Capped to Gross Total + Urgent Surcharge) -->
      <div id="cart-discount-card" style="display: flex; align-items: center; justify-content: space-between; background: white; border: 1.5px solid var(--slate-200); padding: 0.25rem 0.45rem; border-radius: 0.375rem; cursor: pointer;">
        <div style="display: flex; align-items: center; gap: 0.25rem;">
          <label for="cart-discount-input" id="cart-discount-label" style="font-size: 0.6875rem; font-weight: 800; color: var(--slate-700); cursor: pointer; user-select: none;">
            Disc:
          </label>
          <div style="display: inline-flex; border: 1px solid var(--slate-300); border-radius: 3px; overflow: hidden; background: var(--slate-100);">
            <button 
              type="button" 
              id="btn-discount-mode-fixed" 
              style="padding: 1px 5px; font-size: 0.5625rem; font-weight: 800; border: none; cursor: pointer; background: ${discountType === 'fixed' ? 'var(--primary-600)' : 'transparent'}; color: ${discountType === 'fixed' ? 'white' : 'var(--slate-600)'}; transition: all 0.1s ease;"
            >Rs.</button>
            <button 
              type="button" 
              id="btn-discount-mode-percent" 
              style="padding: 1px 5px; font-size: 0.5625rem; font-weight: 800; border: none; cursor: pointer; background: ${discountType === 'percent' ? 'var(--primary-600)' : 'transparent'}; color: ${discountType === 'percent' ? 'white' : 'var(--slate-600)'}; transition: all 0.1s ease;"
            >%</button>
          </div>
        </div>
        <input 
          type="number" 
          id="cart-discount-input" 
          min="0" 
          max="${discountType === 'percent' ? 100 : (totals.grossWithUrgent ?? totals.grossAmount)}"
          placeholder="0" 
          value="${discountValue}" 
          dir="ltr"
          style="width: 65px; text-align: right; border: none; outline: none; font-weight: 800; font-size: 0.75rem; color: #b91c1c; background: transparent; direction: ltr !important; text-align: right !important;"
          title="Discount cannot exceed gross amount"
        />
      </div>

      <!-- Discount Deducted & Net Total Breakdown -->
      <div id="cart-discount-row" style="display: ${totals.discountAmount > 0 ? 'flex' : 'none'}; justify-content: space-between; font-size: 0.625rem; color: #b91c1c; padding: 0 0.15rem;">
        <span style="font-weight: 700;">Deducted:</span>
        <span id="cart-discount-val" style="font-weight: 800;">- Rs. ${totals.discountAmount.toLocaleString()}</span>
      </div>

      <div id="cart-net-row" style="display: ${totals.discountAmount > 0 ? 'flex' : 'none'}; justify-content: space-between; font-size: 0.6875rem; padding: 0 0.15rem;">
        <span style="font-weight: 700; color: var(--slate-700);">Net Total:</span>
        <span id="cart-net-val" style="font-weight: 900; color: var(--slate-900);">Rs. ${totals.netAmount.toLocaleString()}</span>
      </div>

      <!-- Advance Paid Control (Capped to Net Total) -->
      <div id="cart-advance-card" style="display: flex; align-items: center; justify-content: space-between; background: white; border: 1.5px solid var(--slate-200); padding: 0.25rem 0.45rem; border-radius: 0.375rem; cursor: pointer;">
        <label for="cart-advance-input" id="cart-advance-label" style="font-size: 0.6875rem; font-weight: 800; color: var(--slate-700); cursor: pointer; user-select: none;">
          Advance (Rs):
        </label>
        <input 
          type="number" 
          id="cart-advance-input"
          min="0"
          max="${totals.netAmount}"
          placeholder="0"
          value="${advancePaid}"
          dir="ltr"
          style="width: 75px; text-align: right; border: none; outline: none; font-weight: 800; font-size: 0.75rem; color: var(--primary-700); background: transparent; direction: ltr !important; text-align: right !important;"
          title="Advance paid cannot exceed net amount"
        />
      </div>

      <!-- Live Balance Banner -->
      <div id="cart-balance-box" style="display: flex; justify-content: space-between; align-items: center; padding: 0.35rem 0.55rem; border-radius: 0.375rem; background: ${totals.balance > 0 ? '#fff1f2' : '#ecfdf5'}; border: 1.5px solid ${totals.balance > 0 ? '#fecdd3' : '#a7f3d0'};">
        <span style="font-weight: 800; font-size: 0.6875rem; color: var(--slate-800);">Balance:</span>
        <span id="cart-balance-val" style="font-weight: 900; font-size: 0.875rem; color: ${totals.balance > 0 ? 'var(--rose-600)' : 'var(--primary-600)'};">
          Rs. ${totals.balance.toLocaleString()}
        </span>
      </div>

      <!-- Checkout Action Button -->
      <button 
        id="btn-confirm-booking"
        class="btn-primary" 
        style="width: 100%; padding: 0.45rem 0.5rem; font-size: 0.8125rem; font-weight: 800; border-radius: 0.375rem; background: ${isRealCustomer ? 'var(--primary-600)' : '#f97316'};"
        ${itemCount === 0 ? 'disabled' : ''}
      >
        <span>${isRealCustomer ? `Confirm &amp; Print Slip (${totals.totalPieces} Pcs)` : 'Set Customer to Print Slip'}</span>
      </button>
    </div>
  `;
}
