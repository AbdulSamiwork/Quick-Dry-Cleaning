/**
 * QDC Desktop App - DailyDashboardModal Component
 * Interactive modal presenting live workshop KPIs, pending orders, and store revenue summary.
 */

import { Icons } from '../icons.js';
import { store } from '../../store.js';

export function openDailyDashboardModal() {
  const existing = document.getElementById('daily-dashboard-modal-backdrop');
  if (existing) existing.remove();

  const state = store.getState();

  const backdrop = document.createElement('div');
  backdrop.id = 'daily-dashboard-modal-backdrop';
  backdrop.className = 'modal-backdrop';

  backdrop.innerHTML = `
    <div style="background: white; width: 100%; max-width: 680px; border-radius: 0.875rem; box-shadow: var(--shadow-lg); overflow: hidden; border: 1px solid var(--slate-200); animation: slideUp 0.15s ease-out;">
      <!-- Header -->
      <div style="padding: 1.25rem 1.5rem; border-bottom: 1px solid var(--slate-100); display: flex; align-items: center; justify-content: space-between; background: var(--slate-50);">
        <div style="display: flex; align-items: center; gap: 0.625rem;">
          <div style="width: 2.25rem; height: 2.25rem; border-radius: 0.5rem; background: var(--primary-100); color: var(--primary-700); display: flex; align-items: center; justify-content: center; font-size: 1.125rem;">
            📊
          </div>
          <div>
            <h3 style="font-size: 1rem; font-weight: 800; color: var(--slate-900);">Daily Workshop Dashboard</h3>
            <p style="font-size: 0.75rem; color: var(--slate-500);">Real-time garment intake, processing status, and revenue breakdown</p>
          </div>
        </div>
        <button id="dashboard-modal-close-btn" style="background: none; border: none; color: var(--slate-400); cursor: pointer; padding: 0.25rem; display: flex; align-items: center; justify-content: center; border-radius: 0.375rem;">
          ${Icons.get('close', { className: 'w-5 h-5' })}
        </button>
      </div>

      <!-- Dashboard Cards Content -->
      <div style="padding: 1.5rem;">
        <!-- Metrics Grid (4 KPI Cards) -->
        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; margin-bottom: 1.5rem;">
          <!-- Ready Orders -->
          <div class="kpi-card" style="border-left: 4px solid var(--primary-500);">
            <div style="font-size: 0.75rem; font-weight: 700; color: var(--slate-500); text-transform: uppercase;">
              Orders Ready for Delivery
            </div>
            <div style="font-size: 1.75rem; font-weight: 900; color: var(--primary-600); margin: 0.25rem 0;">
              ${state.readyOrdersCount ?? 0} <span style="font-size: 0.875rem; font-weight: 600; color: var(--slate-500);">Orders</span>
            </div>
            <div style="font-size: 0.6875rem; color: var(--slate-400);">Packaged and ready at front counter</div>
          </div>

          <!-- Pending Pickups -->
          <div class="kpi-card" style="border-left: 4px solid var(--amber-500);">
            <div style="font-size: 0.75rem; font-weight: 700; color: var(--slate-500); text-transform: uppercase;">
              Pending Pick Up Requests
            </div>
            <div style="font-size: 1.75rem; font-weight: 900; color: var(--amber-600); margin: 0.25rem 0;">
              ${state.pendingPickupsCount ?? 0} <span style="font-size: 0.875rem; font-weight: 600; color: var(--slate-500);">Pcs</span>
            </div>
            <div style="font-size: 0.6875rem; color: var(--slate-400);">Awaiting customer collection</div>
          </div>

          <!-- Total Unpaid Balance -->
          <div class="kpi-card" style="border-left: 4px solid var(--rose-500);">
            <div style="font-size: 0.75rem; font-weight: 700; color: var(--slate-500); text-transform: uppercase;">
              Total Outstanding Balance
            </div>
            <div style="font-size: 1.75rem; font-weight: 900; color: var(--rose-600); margin: 0.25rem 0;">
              Rs. ${(state.totalBalance ?? 0).toLocaleString()}
            </div>
            <div style="font-size: 0.6875rem; color: var(--rose-500);">To be settled upon garment handover</div>
          </div>

          <!-- System Status -->
          <div class="kpi-card" style="border-left: 4px solid var(--blue-500);">
            <div style="font-size: 0.75rem; font-weight: 700; color: var(--slate-500); text-transform: uppercase;">
              Store Database
            </div>
            <div style="font-size: 1.25rem; font-weight: 800; color: var(--slate-800); margin: 0.375rem 0; display: flex; align-items: center; gap: 0.5rem;">
              <span style="width: 0.625rem; height: 0.625rem; border-radius: 9999px; background: var(--primary-500);"></span>
              SQLite v3 Offline
            </div>
            <div style="font-size: 0.6875rem; color: var(--slate-400);">Local store terminal synchronizer</div>
          </div>
        </div>

        <!-- Quick Operational Actions -->
        <div style="background: var(--slate-50); border: 1px solid var(--slate-200); border-radius: 0.5rem; padding: 1rem; display: flex; align-items: center; justify-content: space-between;">
          <div>
            <div style="font-size: 0.8125rem; font-weight: 700; color: var(--slate-800);">Active Shift: ${state.currentUser?.name || 'Store Admin'}</div>
            <div style="font-size: 0.75rem; color: var(--slate-500);">Store Terminal #1 • Main Counter</div>
          </div>
          <button id="dashboard-refresh-btn" class="btn-secondary" style="padding: 0.375rem 0.875rem; font-size: 0.75rem;">
            <span>${Icons.get('refresh', { className: 'w-3.5 h-3.5' })} Refresh</span>
          </button>
        </div>
      </div>

      <!-- Footer -->
      <div style="padding: 1rem 1.5rem; border-top: 1px solid var(--slate-100); display: flex; justify-content: flex-end;">
        <button id="dashboard-close-action-btn" class="btn-primary" style="padding: 0.5rem 1.5rem;">
          Close Dashboard
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  const closeModal = () => backdrop.remove();
  backdrop.querySelector('#dashboard-modal-close-btn').addEventListener('click', closeModal);
  backdrop.querySelector('#dashboard-close-action-btn').addEventListener('click', closeModal);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });

  const refreshBtn = backdrop.querySelector('#dashboard-refresh-btn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', async () => {
      try {
        const metrics = await window.pyApi.get_live_store_metrics();
        if (metrics) {
          store.setState({
            pendingPickupsCount: metrics.pendingPickups || 0,
            readyOrdersCount: metrics.readyOrders || 0
          });
        }
        if (window.showToast) window.showToast('Dashboard metrics refreshed from SQLite');
        closeModal();
        openDailyDashboardModal(); // Re-render with new counts
      } catch (e) {
        console.error('Failed to refresh metrics:', e);
      }
    });
  }
}
