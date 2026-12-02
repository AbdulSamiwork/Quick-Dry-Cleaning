/**
 * QDC Desktop App - Reactive State Store
 * Manages active menu, customer, cart, and system notification state.
 */

class Store {
  constructor() {
    this.state = {
      activeMenu: 'home', // 'home' | 'dashboard' | 'customer' | 'pos' | 'reports' | 'setup' | 'support'
      sidebarCollapsed: false,
      currentUser: {
        name: 'Store Admin',
        role: 'Admin',
        store: 'Main Branch'
      },
      selectedCustomer: null,
      searchMode: 'customer', // 'customer' | 'invoice'
      searchQuery: '',
      pendingPickupsCount: 0,
      readyOrdersCount: 0,
      cart: [],
      orders: []
    };
    this.listeners = new Set();
  }

  getState() {
    return this.state;
  }

  setState(partialState) {
    this.state = { ...this.state, ...partialState };
    this.notify();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  setActiveMenu(menuId) {
    this.setState({ activeMenu: menuId });
  }

  toggleSidebar() {
    this.setState({ sidebarCollapsed: !this.state.sidebarCollapsed });
  }

  setSelectedCustomer(customer, navigate = true) {
    if (navigate) {
      this.setState({ selectedCustomer: customer, activeMenu: 'customer', _viewNonce: Date.now() });
    } else {
      this.setState({ selectedCustomer: customer, _viewNonce: Date.now() });
    }
  }

  refreshCustomerView() {
    this.setState({ activeMenu: 'customer', _viewNonce: Date.now() });
  }
}

export const store = new Store();
