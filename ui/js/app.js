/**
 * QDC Desktop App - Main JavaScript Bootstrap & Route Coordinator
 * Mounts components, connects Python API via pywebview bridge,
 * manages global shortcuts, and synchronizes real-time metrics.
 *
 * Bridge API:
 *   pywebview uses window.pywebview.api.<method>() which returns a Promise.
 *   Old QWebChannel bridge (window.pyBridge) has been replaced.
 */

import { store } from './store.js';
import { renderTopHeader } from './components/layout/top_header.js';
import { renderSidebar } from './components/layout/sidebar.js';
import { renderHomeSearchPortal } from './components/portal/home_search.js';
import { renderCustomerOrderDetailView } from './components/customer/customer_order_detail_view.js';
import { renderCustomerHubView } from './components/customer/customer_hub_view.js';
import { renderDropBookingView } from './components/booking/drop_booking_view.js';
import { renderStoreSetupView } from './components/settings/store_setup_view.js';
import { renderWorkshopView } from './components/workshop/workshop_view.js';
import { renderReportsView } from './components/reports/reports_view.js';
import { renderAccountsView } from './components/accounts/accounts_view.js';
import { renderDashboardView } from './components/dashboard/dashboard_view.js';
import { renderHelpSupportView } from './components/support/help_support_view.js';
import { showConfirmDialog, showAlertDialog } from './components/common/DialogModal.js';

// Attach global system dialogs to window
window.showConfirmDialog = showConfirmDialog;
window.showAlertDialog = showAlertDialog;
window.showConfirm = showConfirmDialog;
window.showAlert = showAlertDialog;

// ─────────────────────────────────────────────────────────────────────────────
// Python Bridge — unified wrapper around pywebview.api
// Usage: await window.pyApi.search_customers("Tariq")
// ─────────────────────────────────────────────────────────────────────────────
window.pyApi = new Proxy({}, {
  get(_, method) {
    return function(...args) {
      // Wait for pywebview to be ready, then call the method
      return new Promise((resolve, reject) => {
        function callWhenReady() {
          if (window.pywebview && window.pywebview.api && typeof window.pywebview.api[method] === 'function') {
            window.pywebview.api[method](...args)
              .then(result => {
                // pywebview returns raw strings for JSON; parse if needed
                if (typeof result === 'string') {
                  try { resolve(JSON.parse(result)); }
                  catch { resolve(result); }
                } else {
                  resolve(result);
                }
              })
              .catch(reject);
          } else {
            // pywebview not ready yet — retry in 100ms
            setTimeout(callWhenReady, 100);
          }
        }
        callWhenReady();
      });
    };
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// Initialize App — fetch initial state from Python backend
// ─────────────────────────────────────────────────────────────────────────────
async function initApp() {
  try {
    const state = await window.pyApi.get_initial_state();
    if (state && state.operator) {
      store.setState({ currentUser: state.operator });
    }
    if (state && state.systemStatus) {
      store.setState({
        pendingPickupsCount: state.systemStatus.pendingPickups ?? 0,
        readyOrdersCount:   state.systemStatus.readyOrders   ?? 0,
        dbConnected:        state.systemStatus.dbConnected   || false,
      });
    }
    console.log('QDC Bridge connected. Store:', store.getState());
  } catch (e) {
    console.warn('Bridge init failed (standalone browser mode):', e);
    // Graceful fallback with defaults
    store.setState({
      currentUser: { name: 'Store Admin', role: 'Store Manager' },
      pendingPickupsCount: 0,
      readyOrdersCount: 0,
      dbConnected: false,
    });
  }
  renderApp();
}

// ─────────────────────────────────────────────────────────────────────────────
// Global Toast System
// ─────────────────────────────────────────────────────────────────────────────
window.showToast = function(message, type = 'info') {
  let toastContainer = document.getElementById('toast-container');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.id = 'toast-container';
    toastContainer.className = 'toast-container';
    document.body.appendChild(toastContainer);
  }

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span>🧺</span><span>${message}</span>`;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 200);
  }, 3500);
};

// ─────────────────────────────────────────────────────────────────────────────
// Render Application Shell
// ─────────────────────────────────────────────────────────────────────────────
let currentRenderedMenu = null;
let currentRenderedNonce = null;

function renderApp() {
  const topHeaderContainer = document.getElementById('top-header-slot');
  const sidebarContainer   = document.getElementById('sidebar-slot');
  const viewContainer      = document.getElementById('view-container');

  renderTopHeader(topHeaderContainer);
  renderSidebar(sidebarContainer);

  const state = store.getState();
  const needsViewRender = (currentRenderedMenu !== state.activeMenu) || 
                          (state._viewNonce && state._viewNonce !== currentRenderedNonce);

  if (needsViewRender) {
    currentRenderedMenu = state.activeMenu;
    currentRenderedNonce = state._viewNonce;

    if (state.activeMenu === 'home') {
      renderHomeSearchPortal(viewContainer);
    } else if (state.activeMenu === 'dashboard') {
      renderDashboardView(viewContainer);
    } else if (state.activeMenu === 'customer') {
      if (state.selectedCustomer) {
        renderCustomerOrderDetailView(viewContainer);
      } else {
        renderCustomerHubView(viewContainer);
      }
    } else if (state.activeMenu === 'pos') {
      renderDropBookingView(viewContainer);
    } else if (state.activeMenu === 'workshop') {
      renderWorkshopView(viewContainer);
    } else if (state.activeMenu === 'account') {
      renderAccountsView(viewContainer);
    } else if (state.activeMenu === 'reports') {
      renderReportsView(viewContainer);
    } else if (state.activeMenu === 'setup') {
      renderStoreSetupView(viewContainer);
    } else if (state.activeMenu === 'support') {
      renderHelpSupportView(viewContainer);
    } else {
      viewContainer.innerHTML = `
        <div style="max-width:800px;margin:4rem auto;padding:2.5rem;background:white;border:1px solid var(--slate-200);border-radius:0.75rem;text-align:center;box-shadow:var(--shadow-sm);">
          <div style="width:3.5rem;height:3.5rem;margin:0 auto 1.25rem auto;border-radius:9999px;background:var(--primary-50);color:var(--primary-600);display:flex;align-items:center;justify-content:center;font-size:1.75rem;">
            🧺
          </div>
          <h2 style="font-size:1.25rem;font-weight:800;color:var(--slate-900);text-transform:capitalize;">
            ${state.activeMenu === 'customer' ? 'Customer Hub Directory' : `${state.activeMenu} Module`}
          </h2>
          <p style="font-size:0.875rem;color:var(--slate-500);margin-top:0.5rem;max-width:450px;margin-left:auto;margin-right:auto;">
            Press <kbd class="badge-shortcut">Ctrl+H</kbd> to return to Home Search Portal.
          </p>
          <div style="margin-top:1.5rem;">
            <button id="btn-back-home" class="btn-primary">← Return to Home Search</button>
          </div>
        </div>
      `;
      const btn = viewContainer.querySelector('#btn-back-home');
      if (btn) btn.addEventListener('click', () => store.setActiveMenu('home'));
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Global Keyboard Shortcuts
// ─────────────────────────────────────────────────────────────────────────────
window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && (e.key === 'h' || e.key === 'H')) {
    e.preventDefault();
    store.setActiveMenu('home');
  }
  if (e.key === 'Escape') {
    const modal = document.querySelector('.modal-backdrop');
    if (modal) modal.remove();
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// Store subscription → re-render on state change
// ─────────────────────────────────────────────────────────────────────────────
store.subscribe(() => renderApp());

function bootstrap() {
  try {
    renderApp();
    initApp();
  } catch (err) {
    console.error('Fatal bootstrap error:', err);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
