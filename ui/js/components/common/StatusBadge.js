/**
 * StatusBadge Component
 * Standardized pill badges for Order Status, Payment Status, and System States.
 */

export function renderOrderStatusBadge(status = '') {
  const norm = String(status).toUpperCase();
  if (norm.includes('READY')) {
    return `<span class="badge-status-ready" style="display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px; border-radius: 9999px; font-size: 0.75rem; font-weight: 700; background: var(--amber-50); color: var(--amber-700); border: 1px solid var(--amber-200);">
      <span style="width: 6px; height: 6px; border-radius: 50%; background: var(--amber-500);"></span> Ready
    </span>`;
  }
  if (norm.includes('DELIVERED')) {
    return `<span class="badge-status-delivered" style="display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px; border-radius: 9999px; font-size: 0.75rem; font-weight: 700; background: var(--primary-50); color: var(--primary-700); border: 1px solid var(--primary-200);">
      <span style="width: 6px; height: 6px; border-radius: 50%; background: var(--primary-500);"></span> Delivered
    </span>`;
  }
  if (norm.includes('CANCEL')) {
    return `<span class="badge-status-cancel" style="display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px; border-radius: 9999px; font-size: 0.75rem; font-weight: 700; background: var(--slate-100); color: var(--slate-600); border: 1px solid var(--slate-300);">
      <span style="width: 6px; height: 6px; border-radius: 50%; background: var(--slate-400);"></span> Cancelled
    </span>`;
  }
  if (norm.includes('SHOP')) {
    return `<span class="badge-status-shop" style="display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px; border-radius: 9999px; font-size: 0.75rem; font-weight: 700; background: #eef2ff; color: #4338ca; border: 1px solid #c7d2fe;">
      <span style="width: 6px; height: 6px; border-radius: 50%; background: #6366f1;"></span> In Shop
    </span>`;
  }
  // Default: In Process / In Wash
  return `<span class="badge-status-process" style="display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px; border-radius: 9999px; font-size: 0.75rem; font-weight: 700; background: var(--blue-50); color: var(--blue-700); border: 1px solid var(--blue-200);">
    <span style="width: 6px; height: 6px; border-radius: 50%; background: var(--blue-500);"></span> In Process
  </span>`;
}

export function renderPaymentBadge(balance = 0, advancePaid = 0) {
  const numBalance = Math.max(0, Number(balance) || 0);
  const numAdvance = Math.max(0, Number(advancePaid) || 0);

  if (numBalance <= 0) {
    return `<span style="display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px; border-radius: 9999px; font-size: 0.75rem; font-weight: 700; background: var(--primary-50); color: var(--primary-700); border: 1px solid var(--primary-200);">
      <span style="width: 6px; height: 6px; border-radius: 50%; background: var(--primary-500);"></span> Paid
    </span>`;
  }

  if (numAdvance > 0) {
    return `<span style="display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px; border-radius: 9999px; font-size: 0.75rem; font-weight: 700; background: #fffbeb; color: #b45309; border: 1px solid #fde68a;" title="Advance Paid: Rs. ${numAdvance.toLocaleString()}">
      <span style="width: 6px; height: 6px; border-radius: 50%; background: #f59e0b;"></span> Partial • Due Rs. ${numBalance.toLocaleString()}
    </span>`;
  }

  return `<span style="display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px; border-radius: 9999px; font-size: 0.75rem; font-weight: 700; background: var(--rose-50); color: var(--rose-700); border: 1px solid var(--rose-200);">
    <span style="width: 6px; height: 6px; border-radius: 50%; background: var(--rose-500);"></span> Unpaid • Due Rs. ${numBalance.toLocaleString()}
  </span>`;
}
