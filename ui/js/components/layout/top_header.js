/**
 * QDC Desktop App - TopHeader Component
 * Renders software branding, pending pickup alert strip, live SQLite status, and operator profile pill.
 */

import { Icons } from '../icons.js';
import { store } from '../../store.js';

export function renderTopHeader(container) {
  const state = store.getState();

  container.innerHTML = `
    <header class="top-header">
      <!-- Left: Brand Logo & Title -->
      <div style="display: flex; align-items: center; gap: 0.75rem;">
        <div style="width: 2.35rem; height: 2.35rem; border-radius: 0.625rem; background: linear-gradient(135deg, var(--primary-700), var(--primary-500), #14b8a6); color: white; display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: var(--shadow-emerald); border: 1px solid rgba(255,255,255,0.28); flex-shrink: 0;">
          <span style="font-size: 0.72rem; font-weight: 900; letter-spacing: 0.04em; line-height: 1; text-shadow: 0 1px 2px rgba(6,78,59,0.45);">QDC</span>
          <span style="width: 1.25rem; height: 2px; border-radius: 9999px; background: #d1fae5; margin-top: 2px;"></span>
        </div>
        <div>
          <span id="top-header-store-name" style="font-size: 0.8125rem; font-weight: 900; letter-spacing: -0.025em; color: var(--slate-900); display: block; line-height: 1.15;">
            ${(window.__qdcStoreInfo && window.__qdcStoreInfo.store_name) || 'QUICK DRY CLEANING'}
          </span>
          <span id="top-header-store-tagline" style="font-size: 0.625rem; font-weight: 800; color: var(--primary-600); text-transform: uppercase; letter-spacing: 0.05em;">
            ${(window.__qdcStoreInfo && window.__qdcStoreInfo.store_tagline) || 'Store Terminal • POS Hub'}
          </span>
        </div>
      </div>

      <!-- Center: Dynamic Pending Pick-Up Alert Banner -->
      <div 
        id="top-pending-alert-banner"
        style="display: flex; align-items: center; gap: 0.625rem; background: var(--amber-50); border: 1.5px solid var(--amber-200); padding: 0.3125rem 0.875rem; border-radius: 9999px; cursor: pointer; transition: all 0.15s ease;"
        title="Click to view pending pickups"
      >
        <span style="color: var(--amber-600); display: flex; align-items: center;">
          ${Icons.get('bell', { className: 'w-4 h-4' })}
        </span>
        <span style="font-size: 0.75rem; font-weight: 600; color: var(--amber-700);">
          You have <strong style="font-weight: 800; color: var(--amber-900); text-decoration: underline;">${state.pendingPickupsCount ?? 0}</strong> pending pick up requests.
        </span>
      </div>

      <!-- Right: System Status & Operator Profile -->
      <div style="display: flex; align-items: center; gap: 0.75rem;">
        <!-- Ready Orders Chip -->
        <div style="display: flex; align-items: center; gap: 0.375rem; background: var(--amber-50); border: 1px solid var(--amber-200); padding: 0.25rem 0.625rem; border-radius: 9999px;">
          <span style="font-size: 0.6875rem; font-weight: 800; color: var(--amber-700);">
            📦 ${state.readyOrdersCount ?? 0} Ready
          </span>
        </div>

        <!-- Offline SQLite DB Status Pill with Pulsing Dot -->
        <div style="display: flex; align-items: center; gap: 0.375rem; background: var(--primary-50); border: 1px solid var(--primary-200); padding: 0.25rem 0.625rem; border-radius: 9999px;">
          <span style="position: relative; display: flex; width: 0.5rem; height: 0.5rem;">
            <span style="position: absolute; display: inline-flex; width: 100%; height: 100%; border-radius: 9999px; background-color: var(--primary-400); opacity: 0.75; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></span>
            <span style="position: relative; display: inline-flex; border-radius: 9999px; width: 0.5rem; height: 0.5rem; background-color: var(--primary-500);"></span>
          </span>
          <span style="font-size: 0.6875rem; font-weight: 700; color: var(--primary-700);">SQLite Offline Ready</span>
        </div>

        <!-- User Profile Pill -->
        <div 
          id="user-profile-trigger"
          style="display: flex; align-items: center; gap: 0.5rem; background: var(--slate-100); border: 1px solid var(--slate-200); padding: 0.25rem 0.75rem; border-radius: 9999px; cursor: pointer; user-select: none;"
          title="Operator Details"
        >
          <div style="width: 1.5rem; height: 1.5rem; border-radius: 9999px; background: var(--primary-100); color: var(--primary-700); display: flex; align-items: center; justify-content: center; font-size: 0.6875rem; font-weight: 800;">
            ${(state.currentUser?.name || 'SA').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()}
          </div>
          <span style="font-size: 0.75rem; font-weight: 700; color: var(--slate-800);">
            ${state.currentUser.name}
          </span>
        </div>
      </div>
    </header>
  `;

  // Attach click listener on pending pickup banner
  const pendingBanner = container.querySelector('#top-pending-alert-banner');
  if (pendingBanner) {
    pendingBanner.addEventListener('click', () => {
      store.setActiveMenu('customer');
    });
  }

  const applyStoreBranding = (info) => {
    if (!info) return;
    const nameEl = document.getElementById('top-header-store-name');
    const tagEl = document.getElementById('top-header-store-tagline');
    if (nameEl && info.store_name) nameEl.textContent = info.store_name;
    if (tagEl && info.store_tagline) tagEl.textContent = info.store_tagline;
  };

  if (!window.__qdcStoreInfo && window.pyApi && window.pyApi.get_store_info) {
    Promise.resolve(window.pyApi.get_store_info()).then((raw) => {
      const res = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (res && res.store_info) {
        window.__qdcStoreInfo = res.store_info;
        applyStoreBranding(res.store_info);
      }
    }).catch(() => {});
  }

  if (!window.__qdcHeaderStoreListener) {
    window.__qdcHeaderStoreListener = true;
    window.addEventListener('qdc-store-info-updated', (e) => applyStoreBranding(e.detail));
  }
}
