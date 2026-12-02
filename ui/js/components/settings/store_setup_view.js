/**
 * QDC Desktop App - Store Set Up & Administration View
 * Orchestrates ClothPricingTab, ServicesCatalogTab, and DatabaseBackupTab.
 */

import { store } from '../../store.js';
import { renderClothPricingTab } from './ClothPricingTab.js';
import { renderServicesCatalogTab } from './ServicesCatalogTab.js';
import { renderWorkshopsTab } from './WorkshopsTab.js';
import { renderDatabaseBackupTab } from './DatabaseBackupTab.js';
import { renderReceiptSettingsTab } from './ReceiptSettingsTab.js';
import { renderNewOrderSettingsTab } from './NewOrderSettingsTab.js';
import { renderStoreInformationTab } from './StoreInformationTab.js';

export async function renderStoreSetupView(container) {
  let activeTab = 'garments'; // 'garments' | 'services' | 'workshops' | 'new_order' | 'receipt' | 'backup'
  let garmentsCount = 0;
  let servicesCount = 0;
  let workshopsCount = 0;

  function renderShell() {
    container.innerHTML = `
      <div style="max-width: 1100px; margin: 1.5rem auto; padding: 0 1rem;">
        
        <!-- Header Banner -->
        <div style="background: white; border: 1px solid var(--slate-200); border-radius: 0.75rem; padding: 1.25rem 1.5rem; margin-bottom: 1.25rem; display: flex; align-items: center; justify-content: space-between; box-shadow: var(--shadow-sm); flex-wrap: wrap; gap: 0.75rem;">
          <div style="display: flex; align-items: center; gap: 1rem;">
            <div style="width: 3rem; height: 3rem; border-radius: 0.5rem; background: var(--primary-50); color: var(--primary-600); display: flex; align-items: center; justify-content: center; font-size: 1.5rem;">
              ⚙️
            </div>
            <div>
              <h1 style="font-size: 1.25rem; font-weight: 800; color: var(--slate-900); margin: 0;">Store Set Up & Catalog Inventory</h1>
              <p style="font-size: 0.8125rem; color: var(--slate-500); margin-top: 0.25rem;">Manage cloth types, prices, dry cleaning services, processing workshops, and cloud database backup.</p>
            </div>
          </div>
          <button id="btn-back-home" class="btn-secondary" style="font-size: 0.8125rem; padding: 0.5rem 0.875rem; display: inline-flex; align-items: center; gap: 0.375rem;">
            <span>←</span>
            <span>Back to Home</span>
          </button>
        </div>

        <!-- Navigation Tabs -->
        <div style="display: flex; gap: 0.5rem; border-bottom: 2px solid var(--slate-200); margin-bottom: 1.5rem; overflow-x: auto;">
          <button id="tab-btn-garments" class="settings-tab-btn ${activeTab === 'garments' ? 'active' : ''}" style="
            padding: 0.625rem 1.25rem; font-size: 0.875rem; font-weight: 700; border: none; background: none; cursor: pointer;
            border-bottom: 3px solid ${activeTab === 'garments' ? 'var(--primary-600)' : 'transparent'};
            color: ${activeTab === 'garments' ? 'var(--primary-700)' : 'var(--slate-500)'};
            display: inline-flex; align-items: center; gap: 0.5rem; white-space: nowrap;
          ">
            <span>👔</span>
            <span>Cloth Types & Pricing</span>
            <span id="garments-count-badge" style="background: var(--slate-100); color: var(--slate-600); font-size: 0.6875rem; padding: 1px 6px; border-radius: 9999px;">
              ${garmentsCount || '...'}
            </span>
          </button>

          <button id="tab-btn-services" class="settings-tab-btn ${activeTab === 'services' ? 'active' : ''}" style="
            padding: 0.625rem 1.25rem; font-size: 0.875rem; font-weight: 700; border: none; background: none; cursor: pointer;
            border-bottom: 3px solid ${activeTab === 'services' ? 'var(--primary-600)' : 'transparent'};
            color: ${activeTab === 'services' ? 'var(--primary-700)' : 'var(--slate-500)'};
            display: inline-flex; align-items: center; gap: 0.5rem; white-space: nowrap;
          ">
            <span>🧺</span>
            <span>Services Catalog</span>
            <span id="services-count-badge" style="background: var(--slate-100); color: var(--slate-600); font-size: 0.6875rem; padding: 1px 6px; border-radius: 9999px;">
              ${servicesCount || '...'}
            </span>
          </button>

          <button id="tab-btn-workshops" class="settings-tab-btn ${activeTab === 'workshops' ? 'active' : ''}" style="
            padding: 0.625rem 1.25rem; font-size: 0.875rem; font-weight: 700; border: none; background: none; cursor: pointer;
            border-bottom: 3px solid ${activeTab === 'workshops' ? 'var(--primary-600)' : 'transparent'};
            color: ${activeTab === 'workshops' ? 'var(--primary-700)' : 'var(--slate-500)'};
            display: inline-flex; align-items: center; gap: 0.5rem; white-space: nowrap;
          ">
            <span>🏢</span>
            <span>Processing Plants & Workshops</span>
            <span id="workshops-count-badge" style="background: var(--slate-100); color: var(--slate-600); font-size: 0.6875rem; padding: 1px 6px; border-radius: 9999px;">
              ${workshopsCount || '...'}
            </span>
          </button>

          <button id="tab-btn-backup" class="settings-tab-btn ${activeTab === 'backup' ? 'active' : ''}" style="
            padding: 0.625rem 1.25rem; font-size: 0.875rem; font-weight: 700; border: none; background: none; cursor: pointer;
            border-bottom: 3px solid ${activeTab === 'backup' ? 'var(--primary-600)' : 'transparent'};
            color: ${activeTab === 'backup' ? 'var(--primary-700)' : 'var(--slate-500)'};
            display: inline-flex; align-items: center; gap: 0.5rem; white-space: nowrap;
          ">
            <span>☁️</span>
            <span>Online DB Backup</span>
          </button>

          <button id="tab-btn-receipt" class="settings-tab-btn ${activeTab === 'receipt' ? 'active' : ''}" style="
            padding: 0.625rem 1.25rem; font-size: 0.875rem; font-weight: 700; border: none; background: none; cursor: pointer;
            border-bottom: 3px solid ${activeTab === 'receipt' ? 'var(--primary-600)' : 'transparent'};
            color: ${activeTab === 'receipt' ? 'var(--primary-700)' : 'var(--slate-500)'};
            display: inline-flex; align-items: center; gap: 0.5rem; white-space: nowrap;
          ">
            <span>🧾</span>
            <span>Receipt Settings</span>
          </button>

          <button id="tab-btn-new-order" class="settings-tab-btn ${activeTab === 'new_order' ? 'active' : ''}" style="
            padding: 0.625rem 1.25rem; font-size: 0.875rem; font-weight: 700; border: none; background: none; cursor: pointer;
            border-bottom: 3px solid ${activeTab === 'new_order' ? 'var(--primary-600)' : 'transparent'};
            color: ${activeTab === 'new_order' ? 'var(--primary-700)' : 'var(--slate-500)'};
            display: inline-flex; align-items: center; gap: 0.5rem; white-space: nowrap;
          ">
            <span>📋</span>
            <span>New Order</span>
          </button>

          <button id="tab-btn-store-info" class="settings-tab-btn ${activeTab === 'store_info' ? 'active' : ''}" style="
            padding: 0.625rem 1.25rem; font-size: 0.875rem; font-weight: 700; border: none; background: none; cursor: pointer;
            border-bottom: 3px solid ${activeTab === 'store_info' ? 'var(--primary-600)' : 'transparent'};
            color: ${activeTab === 'store_info' ? 'var(--primary-700)' : 'var(--slate-500)'};
            display: inline-flex; align-items: center; gap: 0.5rem; white-space: nowrap;
          ">
            <span>🏪</span>
            <span>Store Information</span>
          </button>
        </div>

        <!-- Tab Content Area -->
        <div id="tab-content-area"></div>

      </div>
    `;

    const btnHome = container.querySelector('#btn-back-home');
    if (btnHome) btnHome.onclick = () => store.setActiveMenu('home');

    container.querySelector('#tab-btn-garments').onclick = () => {
      activeTab = 'garments';
      renderShell();
    };
    container.querySelector('#tab-btn-services').onclick = () => {
      activeTab = 'services';
      renderShell();
    };
    container.querySelector('#tab-btn-workshops').onclick = () => {
      activeTab = 'workshops';
      renderShell();
    };
    container.querySelector('#tab-btn-backup').onclick = () => {
      activeTab = 'backup';
      renderShell();
    };
    container.querySelector('#tab-btn-receipt').onclick = () => {
      activeTab = 'receipt';
      renderShell();
    };
    container.querySelector('#tab-btn-new-order').onclick = () => {
      activeTab = 'new_order';
      renderShell();
    };
    container.querySelector('#tab-btn-store-info').onclick = () => {
      activeTab = 'store_info';
      renderShell();
    };

    const tabArea = container.querySelector('#tab-content-area');
    if (activeTab === 'garments') {
      renderClothPricingTab(tabArea, (count) => {
        garmentsCount = count;
        const b = container.querySelector('#garments-count-badge');
        if (b) b.innerText = count.toString();
      });
    } else if (activeTab === 'services') {
      renderServicesCatalogTab(tabArea, (count) => {
        servicesCount = count;
        const b = container.querySelector('#services-count-badge');
        if (b) b.innerText = count.toString();
      });
    } else if (activeTab === 'workshops') {
      renderWorkshopsTab(tabArea, (count) => {
        workshopsCount = count;
        const b = container.querySelector('#workshops-count-badge');
        if (b) b.innerText = count.toString();
      });
    } else if (activeTab === 'receipt') {
      renderReceiptSettingsTab(tabArea);
    } else if (activeTab === 'new_order') {
      renderNewOrderSettingsTab(tabArea);
    } else if (activeTab === 'store_info') {
      renderStoreInformationTab(tabArea);
    } else {
      renderDatabaseBackupTab(tabArea);
    }
  }

  renderShell();
}
