/**
 * OrderLedgerTable Component
 * Paginated order ledger with collapsible line-item drawer, quick status changes,
 * thermal receipt triggers, and delivery balance settlement prompts.
 */

import { paginate, renderPagination, setupPaginationHandlers } from '../common/Pagination.js';
import { renderOrderStatusBadge, renderPaymentBadge } from '../common/StatusBadge.js';
import { openThermalReceiptPreview } from '../print/thermal_slip.js';
import { showAlertDialog } from '../common/DialogModal.js';

export function renderOrderLedgerTable({
  orders = [],
  filter = 'all',
  currentPage = 1,
  pageSize = 10
} = {}) {
  // Filter orders
  let filtered = [...orders];
  if (filter === 'pending') {
    filtered = filtered.filter(o => o.status !== 'Delivered' && o.status !== 'Cancelled');
  } else if (filter === 'delivered') {
    filtered = filtered.filter(o => o.status === 'Delivered');
  }

  const pageData = paginate(filtered, currentPage, pageSize);

  if (filtered.length === 0) {
    return `
      <div style="padding: 3rem; text-align: center; color: var(--slate-400);">
        <div style="font-size: 2rem; margin-bottom: 0.5rem;">📄</div>
        <div style="font-size: 0.9375rem; font-weight: 700; color: var(--slate-700);">No orders found</div>
        <p style="font-size: 0.8125rem; margin-top: 0.25rem;">No orders match the "${filter}" filter for this customer.</p>
      </div>
    `;
  }

  const rowsHtml = pageData.items.map(o => {
    const orderNo = o.order_no || o.orderNo || o.id;
    const balance = Number(o.balance ?? o.balance_due ?? o.balanceDue ?? 0);
    const gross = Number(o.gross_amount ?? o.grossAmount ?? o.amount ?? 0);
    const advance = Number(o.advance_paid ?? o.advancePaid ?? 0);
    const discount = Number(o.discount ?? o.discount_amount ?? o.discountAmount ?? 0);
    const items = Array.isArray(o.items) ? o.items : [];
    const dateStr = o.order_date || o.created_at || 'Today';

    return `
      <!-- Main Order Row -->
      <tr class="order-main-row" data-order-no="${orderNo}" style="
        border-bottom: 1px solid var(--slate-100); cursor: pointer; transition: background 0.15s ease;
      " onmouseover="this.style.backgroundColor='#fafbfc'" onmouseout="this.style.backgroundColor=''">
        <td style="padding: 0.875rem 1rem; font-weight: 800; color: var(--slate-900);">
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span id="caret-${orderNo}" style="font-size: 0.6875rem; color: var(--slate-400); transition: transform 0.2s ease;">▶</span>
            <span>#${orderNo}</span>
          </div>
        </td>
        <td style="padding: 0.875rem 1rem; font-size: 0.8125rem; color: var(--slate-600); white-space: nowrap;">
          ${dateStr}
        </td>
        <td style="padding: 0.875rem 1rem; text-align: center; font-weight: 700;">
          ${o.total_pieces || items.reduce((s, it) => s + (Number(it.pcs || it.qty || 1)), 0)} pcs
        </td>
        <td style="padding: 0.875rem 1rem; text-align: right; font-weight: 600;">
          Rs. ${gross.toLocaleString()}
        </td>
        <td style="padding: 0.875rem 1rem; text-align: right;">
          ${renderPaymentBadge(balance, advance)}
        </td>
        <td style="padding: 0.875rem 1rem; text-align: center;">
          ${renderOrderStatusBadge(o.status)}
        </td>
        <td style="padding: 0.875rem 1rem; text-align: right;">
          <div style="display: flex; align-items: center; justify-content: flex-end; gap: 0.375rem;" onclick="event.stopPropagation();">
            <button type="button" class="btn-print-order btn-secondary" data-order-no="${orderNo}" style="
              padding: 0.3rem 0.6rem; font-size: 0.75rem; font-weight: 700;
            " title="Print Thermal Slip">🖨️</button>

            ${(() => {
              const statusStr = String(o.status || '').toUpperCase();
              const isDelivered = statusStr === 'DELIVERED';
              const isReady = statusStr.includes('READY');

              if (isDelivered) {
                return `
                  <div style="display: inline-flex; align-items: center; gap: 0.375rem;">
                    ${balance > 0 ? `
                      <button type="button" class="btn-action-collect-due" data-order-no="${orderNo}" data-balance="${balance}" style="
                        padding: 0.3rem 0.6rem; font-size: 0.75rem; font-weight: 700; display: inline-flex; align-items: center; gap: 0.25rem;
                        background: #fef3c7; color: #b45309; border: 1px solid #f59e0b; border-radius: 0.375rem; cursor: pointer;
                      " title="Collect Remaining Balance (Rs. ${Math.round(balance).toLocaleString()})">💵 Pay Due</button>
                    ` : ''}
                    <span style="font-size: 0.6875rem; font-weight: 800; color: var(--primary-700); padding: 0.25rem 0.5rem; background: var(--primary-50); border: 1px solid var(--primary-200); border-radius: 0.375rem; display: inline-flex; align-items: center; gap: 0.25rem;">
                      ✓ Delivered
                    </span>
                  </div>
                `;
              }
              if (isReady) {
                return `
                  <button type="button" class="btn-action-deliver btn-primary" data-order-no="${orderNo}" data-balance="${balance}" style="
                    padding: 0.3rem 0.65rem; font-size: 0.75rem; font-weight: 700; display: inline-flex; align-items: center; gap: 0.25rem;
                  " title="Deliver to Customer">📦 Deliver</button>
                `;
              }
              // In Shop or In Process / Workshop - disabled deliver button
              const isInShop = statusStr.includes('SHOP');
              return `
                <button type="button" class="btn-action-deliver-disabled" disabled data-order-no="${orderNo}" style="
                  padding: 0.3rem 0.65rem; font-size: 0.75rem; font-weight: 700; opacity: 0.45; cursor: not-allowed; background: var(--slate-100); color: var(--slate-400); border: 1px solid var(--slate-200); border-radius: 0.375rem; display: inline-flex; align-items: center; gap: 0.25rem;
                " title="${isInShop ? 'Order is in shop (pending workshop dispatch). Delivery will be enabled once returned from workshop (Ready).' : 'Order is currently in workshop/process. Delivery will be enabled once garments are returned from workshop (Ready).'}">🔒 Deliver</button>
              `;
            })()}
          </div>
        </td>
      </tr>

      <!-- Collapsible Line Items Drawer -->
      <tr id="details-row-${orderNo}" class="order-details-drawer" style="display: none; background: #f8fafc;">
        <td colspan="7" style="padding: 0.875rem 1.25rem; border-bottom: 2px solid var(--slate-200);">
          <div style="background: #ffffff; border: 1px solid var(--slate-200); border-radius: 0.5rem; padding: 0.875rem;">
            <div style="font-weight: 800; font-size: 0.75rem; color: var(--slate-700); text-transform: uppercase; margin-bottom: 0.5rem; letter-spacing: 0.05em;">
              Garment Itemization (${items.length} items)
            </div>
            ${items.length > 0 ? `
              <table style="width: 100%; border-collapse: collapse; font-size: 0.75rem;">
                <thead>
                  <tr style="border-bottom: 1.5px solid var(--slate-100); color: var(--slate-500); text-transform: uppercase; font-size: 0.6875rem;">
                    <th style="padding: 4px 8px; text-align: left;">Garment</th>
                    <th style="padding: 4px 8px; text-align: left;">Service</th>
                    <th style="padding: 4px 8px; text-align: center;">Qty</th>
                    <th style="padding: 4px 8px; text-align: center;">Pcs</th>
                    <th style="padding: 4px 8px; text-align: right;">Unit Price</th>
                    <th style="padding: 4px 8px; text-align: right;">Total</th>
                    <th style="padding: 4px 8px; text-align: left;">Details</th>
                  </tr>
                </thead>
                <tbody>
                  ${items.map(it => `
                    <tr style="border-bottom: 1px solid var(--slate-100);">
                      <td style="padding: 6px 8px; font-weight: 700; color: var(--slate-800);">${it.name || it.item_name || 'Garment'}</td>
                      <td style="padding: 6px 8px;"><span style="font-size: 0.6875rem; background: var(--primary-50); color: var(--primary-700); font-weight: 700; padding: 2px 6px; border-radius: 4px;">${it.service || it.service_name || 'Dry Clean'}</span></td>
                      <td style="padding: 6px 8px; text-align: center; font-weight: 600;">${it.qty || 1}</td>
                      <td style="padding: 6px 8px; text-align: center; font-weight: 700; color: var(--primary-700);">${it.pcs || it.qty || 1} Pcs</td>
                      <td style="padding: 6px 8px; text-align: right;">Rs. ${Math.round(it.unit_price || it.price || 0)}</td>
                      <td style="padding: 6px 8px; text-align: right; font-weight: 700;">Rs. ${Math.round(it.total_price || 0)}</td>
                      <td style="padding: 6px 8px; color: var(--slate-500); font-size: 0.6875rem;">
                        ${it.color && it.color !== 'Default' ? `Color: ${it.color} ` : ''}
                        ${it.remarks && it.remarks !== 'None' ? `(${it.remarks})` : ''}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            ` : '<div style="font-size: 0.75rem; color: var(--slate-400);">No itemized records available.</div>'}
          </div>
        </td>
      </tr>
    `;
  }).join('');

  return `
    <div style="overflow-x: auto;">
      <table class="table-modern" style="width: 100%; border-collapse: collapse; font-size: 0.8125rem;">
        <thead>
          <tr style="background: var(--slate-50); border-bottom: 1.5px solid var(--slate-200); color: var(--slate-600); font-weight: 800; text-transform: uppercase; font-size: 0.6875rem;">
            <th style="padding: 0.875rem 1rem;">Order #</th>
            <th style="padding: 0.875rem 1rem;">Booking Date</th>
            <th style="padding: 0.875rem 1rem; text-align: center;">Pieces</th>
            <th style="padding: 0.875rem 1rem; text-align: right;">Gross Total</th>
            <th style="padding: 0.875rem 1rem; text-align: right;">Payment / Due</th>
            <th style="padding: 0.875rem 1rem; text-align: center;">Status</th>
            <th style="padding: 0.875rem 1rem; text-align: right;">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </div>

    <div id="order-ledger-pagination-mount">
      ${renderPagination({
        currentPage: pageData.currentPage,
        totalPages: pageData.totalPages,
        totalItems: pageData.totalItems,
        startIndex: pageData.startIndex,
        endIndex: pageData.endIndex
      })}
    </div>
  `;
}

export function attachOrderLedgerEvents(tableContainer, orders = [], { onStatusUpdated, onPageChange } = {}) {
  // 1. Accordion Toggle
  const rows = tableContainer.querySelectorAll('.order-main-row');
  rows.forEach(row => {
    row.addEventListener('click', (e) => {
      if (e.target.closest('button, select, input, a')) return;
      const orderNo = row.getAttribute('data-order-no');
      const drawer = tableContainer.querySelector(`#details-row-${orderNo}`);
      const caret = row.querySelector(`#caret-${orderNo}`);
      if (drawer) {
        const isHidden = drawer.style.display === 'none';
        drawer.style.display = isHidden ? 'table-row' : 'none';
        row.style.backgroundColor = isHidden ? '#f0fdf4' : '';
        if (caret) {
          caret.style.transform = isHidden ? 'rotate(90deg)' : 'none';
          caret.style.color = isHidden ? 'var(--primary-600)' : 'var(--slate-400)';
        }
      }
    });
  });

  // 2. Thermal Print Button
  const printBtns = tableContainer.querySelectorAll('.btn-print-order');
  printBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const orderNo = btn.getAttribute('data-order-no');
      const targetOrder = orders.find(o => String(o.order_no || o.id) === String(orderNo));
      if (targetOrder) openThermalReceiptPreview(targetOrder);
    });
  });

  // 3. Deliver Action Button (Active only when status is Ready)
  const deliverBtns = tableContainer.querySelectorAll('.btn-action-deliver');
  deliverBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      const orderNo = btn.getAttribute('data-order-no');
      const balance = parseFloat(btn.getAttribute('data-balance') || 0);

      if (balance <= 0) {
        await executePaymentUpdate(orderNo, 0, 'deliver', onStatusUpdated);
      } else {
        openPaymentCollectionModal({ orderNo, balance, mode: 'deliver', onStatusUpdated });
      }
    });
  });

  // 4. Collect Remaining Due Button (For already-delivered orders with balance > 0)
  const collectBtns = tableContainer.querySelectorAll('.btn-action-collect-due');
  collectBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const orderNo = btn.getAttribute('data-order-no');
      const balance = parseFloat(btn.getAttribute('data-balance') || 0);
      if (balance > 0) {
        openPaymentCollectionModal({ orderNo, balance, mode: 'collect', onStatusUpdated });
      }
    });
  });

  // 5. Pagination Handler
  const pagMount = tableContainer.querySelector('#order-ledger-pagination-mount');
  if (pagMount && typeof onPageChange === 'function') {
    setupPaginationHandlers(pagMount, onPageChange);
  }
}

async function executePaymentUpdate(orderNo, receivedAmount, mode, onStatusUpdated) {
  try {
    const payVal = Math.max(0, Number(receivedAmount) || 0);
    const res = await window.pyApi.update_order_status(JSON.stringify({
      order_no: orderNo,
      status: 'Delivered',
      clear_balance: payVal > 0,
      received_amount: payVal
    }));
    if (res && res.success) {
      const updatedBal = Number(res.order?.balance ?? 0);
      if (window.showToast) {
        if (mode === 'collect') {
          if (updatedBal <= 0) {
            window.showToast(`✅ Payment Rs. ${payVal.toLocaleString()} received — Order #${orderNo} Bill Cleared!`);
          } else {
            window.showToast(`💵 Rs. ${payVal.toLocaleString()} recorded for Order #${orderNo}. Remaining Due: Rs. ${updatedBal.toLocaleString()}`);
          }
        } else if (updatedBal <= 0) {
          window.showToast(`✅ Order #${orderNo} Delivered & Bill Cleared!`);
        } else {
          window.showToast(`📦 Order #${orderNo} Delivered! Remaining Due: Rs. ${updatedBal.toLocaleString()}`);
        }
      }
      if (typeof onStatusUpdated === 'function') onStatusUpdated();
    } else {
      await showAlertDialog({
        title: 'Payment Update Failed',
        message: 'Could not update order: ' + (res ? res.error : 'Unknown error'),
        type: 'warning'
      });
    }
  } catch (err) {
    await showAlertDialog({
      title: 'Payment Update Error',
      message: err.message || String(err),
      type: 'danger'
    });
  }
}

function openPaymentCollectionModal({ orderNo, balance, mode = 'deliver', onStatusUpdated }) {
  const existing = document.getElementById('deliver-choice-modal');
  if (existing) existing.remove();

  const isCollectOnly = mode === 'collect';
  const maxBalance = Math.max(0, Math.round(balance));
  const backdrop = document.createElement('div');
  backdrop.id = 'deliver-choice-modal';
  backdrop.className = 'modal-backdrop';
  backdrop.style.zIndex = '10000';

  backdrop.innerHTML = `
    <div class="modal-dialog" style="max-width: 450px; width: 95%; padding: 1.5rem; background: white; border-radius: 0.75rem; box-shadow: var(--shadow-lg); border: 1px solid var(--slate-200);">
      <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1rem;">
        <div style="width: 2.75rem; height: 2.75rem; border-radius: 50%; background: #fef3c7; color: #b45309; display: flex; align-items: center; justify-content: center; font-size: 1.25rem; flex-shrink: 0;">
          ${isCollectOnly ? '💵' : '📦'}
        </div>
        <div>
          <h3 style="font-size: 1.0625rem; font-weight: 800; color: var(--slate-900); margin: 0;">
            ${isCollectOnly ? `Collect Due Payment — Order #${orderNo}` : `Deliver Order #${orderNo}`}
          </h3>
          <p style="font-size: 0.8125rem; color: #b45309; margin: 0.2rem 0 0 0; font-weight: 700;">
            Pending Balance: Rs. ${maxBalance.toLocaleString()}
          </p>
        </div>
      </div>

      <div style="background: var(--slate-50); border: 1.5px solid var(--slate-200); border-radius: 0.5rem; padding: 0.875rem; margin-bottom: 1rem;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.45rem;">
          <label for="deliver-payment-input" style="font-size: 0.75rem; font-weight: 800; color: var(--slate-700);">
            Payment Received Now (Rs.)
          </label>
          <div style="display: flex; gap: 0.35rem;">
            <button type="button" id="btn-deliver-fill-full" style="padding: 2px 8px; font-size: 0.6875rem; font-weight: 700; border-radius: 4px; border: 1px solid var(--primary-300); background: var(--primary-50); color: var(--primary-700); cursor: pointer;">Full</button>
            ${!isCollectOnly ? `<button type="button" id="btn-deliver-fill-zero" style="padding: 2px 8px; font-size: 0.6875rem; font-weight: 700; border-radius: 4px; border: 1px solid var(--slate-300); background: white; color: var(--slate-600); cursor: pointer;">Rs. 0 (Credit)</button>` : ''}
          </div>
        </div>
        <input
          type="number"
          id="deliver-payment-input"
          min="${isCollectOnly ? 1 : 0}"
          max="${maxBalance}"
          value="${maxBalance}"
          dir="ltr"
          style="width: 100%; box-sizing: border-box; padding: 0.5rem 0.75rem; border-radius: 0.375rem; border: 1.5px solid var(--slate-300); font-size: 1rem; font-weight: 800; color: var(--slate-900); outline: none; background: white; direction: ltr !important; text-align: left !important;"
        />
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.625rem; font-size: 0.75rem;">
          <span style="color: var(--slate-600); font-weight: 600;">Remaining Customer Due:</span>
          <strong id="deliver-remaining-val" style="color: var(--primary-700); font-size: 0.875rem; font-weight: 900;">Rs. 0</strong>
        </div>
      </div>

      <div style="display: flex; justify-content: flex-end; gap: 0.5rem;">
        <button id="btn-cancel-delivery" type="button" style="padding: 0.5rem 1rem; background: white; color: var(--slate-600); border: 1.5px solid var(--slate-200); border-radius: 0.375rem; font-size: 0.8125rem; font-weight: 700; cursor: pointer;">
          Cancel
        </button>
        <button id="btn-confirm-delivery-pay" type="button" class="btn-primary" style="padding: 0.5rem 1.25rem; font-size: 0.8125rem; font-weight: 800; border-radius: 0.375rem;">
          ${isCollectOnly ? '💵 Record Payment' : '📦 Confirm Delivery'}
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  const payInput = backdrop.querySelector('#deliver-payment-input');
  const remValEl = backdrop.querySelector('#deliver-remaining-val');

  const syncRemaining = () => {
    let val = parseFloat(payInput.value);
    if (isNaN(val) || val < 0) val = 0;
    if (val > maxBalance) {
      val = maxBalance;
      payInput.value = maxBalance;
    }
    const rem = Math.max(0, maxBalance - val);
    remValEl.textContent = `Rs. ${rem.toLocaleString()}`;
    remValEl.style.color = rem > 0 ? 'var(--rose-600)' : 'var(--primary-700)';
  };

  payInput.addEventListener('input', syncRemaining);
  backdrop.querySelector('#btn-deliver-fill-full').onclick = () => {
    payInput.value = maxBalance;
    syncRemaining();
  };
  const zeroBtn = backdrop.querySelector('#btn-deliver-fill-zero');
  if (zeroBtn) {
    zeroBtn.onclick = () => {
      payInput.value = 0;
      syncRemaining();
    };
  }

  backdrop.querySelector('#btn-confirm-delivery-pay').onclick = async () => {
    let val = parseFloat(payInput.value);
    if (isNaN(val) || val < 0) val = 0;
    if (val > maxBalance) val = maxBalance;
    if (isCollectOnly && val <= 0) {
      await showAlertDialog({
        title: 'Invalid Amount',
        message: 'Please enter a payment amount greater than Rs. 0.',
        type: 'warning'
      });
      return;
    }
    backdrop.remove();
    await executePaymentUpdate(orderNo, val, mode, onStatusUpdated);
  };

  backdrop.querySelector('#btn-cancel-delivery').onclick = () => backdrop.remove();
  backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.remove(); };
  setTimeout(() => { payInput.focus(); payInput.select(); }, 50);
}
