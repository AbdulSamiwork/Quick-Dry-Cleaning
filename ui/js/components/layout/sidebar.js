/**
 * QDC Desktop App - Collapsible Sidebar Component
 * Supports Ctrl+H shortcut, active route highlight, custom badges, tooltips, and smooth collapse toggle.
 */

import { Icons } from '../icons.js';
import { store } from '../../store.js';

export function renderSidebar(container) {
  const state = store.getState();
  const collapsed = state.sidebarCollapsed;

  const menuItems = [
    { id: 'home', label: 'Home', shortcut: 'Ctrl+H', iconName: 'home' },
    { id: 'dashboard', label: 'Dashboard', badge: 'Live', badgeClass: 'badge-live', iconName: 'dashboard' },
    { id: 'customer', label: 'Customer Hub', iconName: 'customer' },
    { id: 'pos', label: 'Counter POS', badge: 'Fast', badgeClass: 'badge-live', iconName: 'pos' },
    { id: 'workshop', label: 'Send to Workshop', badge: 'Plant', badgeClass: 'badge-live', iconName: 'workshop' },
    { id: 'account', label: 'Accounts', iconName: 'account' },
    { id: 'reports', label: 'Reports & Audits', iconName: 'reports' },
    { id: 'setup', label: 'Store Set Up', iconName: 'setup' },
    { id: 'support', label: 'Help & Support', iconName: 'support' }
  ];

  container.className = `sidebar ${collapsed ? 'collapsed' : 'expanded'}`;
  container.innerHTML = `
    <!-- Top Branding & Navigation Links -->
    <div style="padding-top: 0.5rem;">
      <!-- Collapsed Brand Indicator -->
      ${!collapsed ? `
        <div style="padding: 0.75rem 1rem 0.5rem 1rem; display: flex; align-items: center; justify-content: space-between;">
          <span style="font-size: 0.6875rem; font-weight: 800; color: var(--slate-400); text-transform: uppercase; letter-spacing: 0.05em;">
            Navigation Menu
          </span>
          <span style="font-size: 0.625rem; font-weight: 700; color: var(--primary-600); background: var(--primary-50); padding: 1px 6px; border-radius: 4px;">
            v1.0
          </span>
        </div>
      ` : ''}

      <nav style="display: flex; flex-direction: column; gap: 0.125rem;">
        ${menuItems.map(item => `
          <div 
            class="sidebar-nav-item ${state.activeMenu === item.id ? 'active' : ''}" 
            data-menu-id="${item.id}"
            title="${collapsed ? `${item.label} ${item.shortcut ? `(${item.shortcut})` : ''}` : ''}"
            style="position: relative;"
          >
            <span style="display: inline-flex; align-items: center; justify-content: center; width: 1.25rem; height: 1.25rem; flex-shrink: 0; color: ${state.activeMenu === item.id ? 'var(--primary-600)' : 'var(--slate-500)'};">
              ${Icons.get(item.iconName, { className: 'w-5 h-5' })}
            </span>
            ${!collapsed ? `
              <span style="margin-left: 0.75rem; flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 0.8125rem;">
                ${item.label}
              </span>
              ${item.badge ? `<span class="${item.badgeClass || 'badge-live'}">${item.badge}</span>` : ''}
              ${item.shortcut ? `<span class="badge-shortcut">${item.shortcut}</span>` : ''}
            ` : ''}
          </div>
        `).join('')}
      </nav>
    </div>

    <!-- Bottom Collapse Toggle Button -->
    <div style="padding: 0.75rem; border-top: 1px solid var(--slate-100); background: #ffffff;">
      <button 
        id="btn-toggle-sidebar" 
        style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 0.5rem; padding: 0.5rem; border-radius: 0.375rem; border: 1.5px solid var(--slate-200); background: #ffffff; color: var(--slate-600); cursor: pointer; transition: all 0.15s ease;"
        title="${collapsed ? 'Expand Menu' : 'Collapse Menu'}"
      >
        <span style="display: flex; align-items: center; color: var(--slate-500);">
          ${Icons.get(collapsed ? 'expand' : 'collapse', { className: 'w-4 h-4' })}
        </span>
        ${!collapsed ? '<span style="font-size: 0.75rem; font-weight: 700; color: var(--slate-700);">Collapse Menu</span>' : ''}
      </button>
    </div>
  `;

  // Attach click listeners to menu navigation items
  const navItems = container.querySelectorAll('.sidebar-nav-item');
  navItems.forEach(el => {
    el.addEventListener('click', () => {
      const menuId = el.getAttribute('data-menu-id');
      if (menuId === 'customer') {
        store.setState({ activeMenu: 'customer', selectedCustomer: null, _viewNonce: Date.now() });
      } else {
        store.setActiveMenu(menuId);
      }
    });
  });

  // Attach toggle sidebar listener
  const toggleBtn = container.querySelector('#btn-toggle-sidebar');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      store.toggleSidebar();
    });
  }
}
