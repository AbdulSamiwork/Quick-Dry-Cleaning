/**
 * QDC Desktop App - DropBookingView Component
 * Express Garment Intake screen orchestrated from ServiceSelector, CategoryFilterBar, GarmentGrid, and CartDrawer.
 */

import { store } from '../../store.js';
import { cartManager, renderCartDrawer } from '../pos/cart_drawer.js';
import { renderServicesTabs } from './ServiceSelector.js';
import { renderCategoryFilterBar, attachCategoryFilterBarEvents } from './CategoryFilterBar.js';
import { renderGarmentsGrid, attachGarmentGridEvents } from './GarmentGrid.js';

export function renderDropBookingView(container) {
  const state = store.getState();
  let customer = state.selectedCustomer;

  // Walk-in guard: if dummy/deleted walk-in is selected, clear it
  const isWalkInDummy = (c) =>
    c &&
    (c.id === 'CUST-100' ||
      c.mobile === '0300-0000000' ||
      c.mobile === '0000-0000000' ||
      (c.name || '').startsWith('[DELETED]') ||
      c.name === 'Walk-in Counter Client');

  if (isWalkInDummy(customer)) {
    store.setState({ selectedCustomer: null });
    customer = null;
  }

  let activeService = { id: 'dc', name: 'Dry Clean', code: 'DC', multiplier: 1.0, color: 'emerald' };
  let activeCategory = 'All';
  let activeColor = 'White';
  let activeRemark = 'Medium Starch';
  let servicesCatalog = [];
  let garmentsCatalog = [];

  container.innerHTML = `
    <!-- POS Terminal Master Flex Layout: 100% Responsive, Zero Clipping, Independent Scrolling -->
    <div style="display: flex; gap: 0.875rem; width: 100%; height: calc(100vh - 60px); padding: 0.625rem 0.875rem; box-sizing: border-box; overflow: hidden;">
      
      <!-- Left: Garments Intake Engine (Scrolls independently) -->
      <div style="flex: 1 1 auto; min-width: 0; height: 100%; overflow-y: auto; padding-right: 0.25rem; display: flex; flex-direction: column; gap: 0.625rem;">
        
        <!-- Top Service Tabs Mount -->
        <div id="services-tabs-mount" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 0.5rem; flex-shrink: 0;">
          <div style="grid-column: 1 / -1; padding: 0.75rem; text-align: center; color: var(--slate-400); font-size: 0.75rem;">
            Loading services catalog from SQLite...
          </div>
        </div>

        <!-- Category & Customizer Mount -->
        <div id="category-filter-bar-mount">
          ${renderCategoryFilterBar({ activeCategory, activeColor, activeRemark, urgentSettings: cartManager.urgentSettings })}
        </div>

        <!-- Garment Catalog Grid -->
        <div class="card-modern" style="padding: 0.75rem; flex: 1 1 auto; overflow-y: auto;">
          <div 
            id="garments-catalog-grid" 
            style="display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 0.625rem;"
          >
            <div style="grid-column: 1 / -1; padding: 2rem; text-align: center; color: var(--slate-400);">
              Loading catalog from SQLite...
            </div>
          </div>
        </div>

      </div>

      <!-- Right: Live POS Cart & Order Settlement Drawer -->
      <div 
        id="pos-cart-mount" 
        style="width: 380px; flex-shrink: 0; height: 100%; display: flex; flex-direction: column; overflow: hidden;"
      ></div>

    </div>
  `;

  // Attach Category & Customizer Events
  function attachCatBar() {
    const catBarMount = container.querySelector('#category-filter-bar-mount');
    if (catBarMount) {
      attachCategoryFilterBarEvents(catBarMount, {
        onCategoryChange: (cat) => {
          activeCategory = cat;
          refreshGarmentGrid();
        },
        onColorChange: (color) => {
          activeColor = color;
        },
        onRemarkChange: (remark) => {
          activeRemark = remark;
        }
      });
    }
  }
  attachCatBar();

  function refreshCategoryFilterBar() {
    const catBarMount = container.querySelector('#category-filter-bar-mount');
    if (!catBarMount) return;
    const u = cartManager.urgentSettings || {};
    if (u.freeformDefects && activeRemark === 'Medium Starch') {
      activeRemark = 'None';
    }
    catBarMount.innerHTML = renderCategoryFilterBar({
      activeCategory,
      activeColor,
      activeRemark,
      urgentSettings: u
    });
    attachCatBar();
  }

  function refreshGarmentGrid() {
    const grid = container.querySelector('#garments-catalog-grid');
    if (!grid) return;
    grid.innerHTML = renderGarmentsGrid({
      garments: garmentsCatalog,
      activeCategory,
      activeService
    });
    attachGarmentGridEvents(grid, garmentsCatalog, (garment) => {
      const u = cartManager.urgentSettings || {};
      const colorToUse = u.disableColor ? 'Standard' : (activeColor || 'Standard');
      const remarkToUse = u.disableDefects ? 'None' : (activeRemark || 'None');
      cartManager.addItem(garment, activeService, colorToUse, remarkToUse);
    });
  }

  function refreshServicesTabs() {
    const mount = container.querySelector('#services-tabs-mount');
    if (!mount) return;
    renderServicesTabs(servicesCatalog, activeService, mount, (selectedSvc) => {
      activeService = selectedSvc;
      refreshServicesTabs();
      refreshGarmentGrid();
    });
  }

  // Mount Cart Drawer & ensure New Order settings are loaded for customizer bar
  const cartMount = container.querySelector('#pos-cart-mount');
  renderCartDrawer(cartMount);
  cartManager.loadOrderSettings().then(() => {
    if (!document.body.contains(container)) return;
    refreshCategoryFilterBar();
    if (cartManager.defaultService && servicesCatalog.length > 0) {
      const match = servicesCatalog.find(
        s => (s.name || '').toLowerCase() === cartManager.defaultService.toLowerCase() ||
             String(s.id || '').toLowerCase() === cartManager.defaultService.toLowerCase()
      );
      if (match) {
        activeService = match;
        refreshServicesTabs();
        refreshGarmentGrid();
      }
    }
  });

  // Load Catalog asynchronously
  loadCatalog((catalog) => {
    servicesCatalog = catalog.services || [];
    garmentsCatalog = catalog.garments || [];

    if (servicesCatalog.length > 0) {
      const defSvc = cartManager.defaultService;
      const match = defSvc
        ? servicesCatalog.find(
            s => (s.name || '').toLowerCase() === defSvc.toLowerCase() ||
                 String(s.id || '').toLowerCase() === defSvc.toLowerCase()
          )
        : null;
      activeService = match || servicesCatalog[0];
    }

    refreshServicesTabs();
    refreshGarmentGrid();
  });
}

async function loadCatalog(callback) {
  try {
    const catalog = await window.pyApi.get_service_catalog();
    const services = (catalog && Array.isArray(catalog.services) && catalog.services.length > 0)
      ? catalog.services
      : [
          { id: 'dc', name: 'Dry Clean', code: 'DC', multiplier: 1.0, description: 'Solvent wash & press', color: 'emerald' },
          { id: 'wi', name: 'Wash & Iron', code: 'WI', multiplier: 0.6, description: 'Water wash & press', color: 'blue' },
          { id: 'si', name: 'Steam Iron', code: 'SI', multiplier: 0.35, description: 'Steam press only', color: 'teal' }
        ];
    const garments = (catalog && Array.isArray(catalog.garments) && catalog.garments.length > 0)
      ? catalog.garments
      : [];
    callback({ services, garments });
    return;
  } catch (e) {
    console.error('Catalog load failed:', e);
  }
  callback({
    services: [
      { id: 'dc', name: 'Dry Clean', code: 'DC', multiplier: 1.0, description: 'Solvent wash & press', color: 'emerald' },
      { id: 'wi', name: 'Wash & Iron', code: 'WI', multiplier: 0.6, description: 'Water wash & press', color: 'blue' },
      { id: 'si', name: 'Steam Iron', code: 'SI', multiplier: 0.35, description: 'Steam press only', color: 'teal' }
    ],
    garments: []
  });
}
