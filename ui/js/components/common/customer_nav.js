/**
 * QDC Desktop App — Shared Customer 360 Navigation Helper
 * Opens Customer 360 view directly from Dashboard, Reports, or Accounts Receivable.
 */

import { store } from '../../store.js';

/**
 * Fetches full customer record by ID (or falls back to minimal object)
 * and navigates to the Customer 360 view.
 * @param {string} customerId
 * @param {object} [fallbackCustomer]
 */
export async function openCustomer360ById(customerId, fallbackCustomer = null) {
  if (!customerId) return;
  try {
    const custs = await window.pyApi.search_customers(String(customerId));
    const match = Array.isArray(custs)
      ? (custs.find(c => String(c.id) === String(customerId)) || custs[0])
      : null;

    const target = match || fallbackCustomer;
    if (target) {
      store.setState({
        activeMenu: 'customer',
        selectedCustomer: { ...target, _viewNonce: Date.now() },
      });
    }
  } catch (err) {
    console.error('openCustomer360ById error:', err);
    if (fallbackCustomer) {
      store.setState({
        activeMenu: 'customer',
        selectedCustomer: { ...fallbackCustomer, _viewNonce: Date.now() },
      });
    }
  }
}
