/**
 * QDC Desktop App - Help & Support View
 * Two-tab support hub:
 *   1) Software User Guide (step-by-step instructions for every module)
 *   2) Developer Contact & Support (placeholder developer info + issue report helper)
 */

import { store } from '../../store.js';

/**
 * Placeholder developer contact details — update these values later when ready.
 */
const DEVELOPER_CONTACT = {
  name: 'Devex Solutions',
  role: 'Software Development & Technical Support',
  logo: 'assets/devex-logo.jpg',
  portfolio: 'https://devexsolutions.tech',
  phone: '03228483029',
  whatsapp: '03228483029',
  email: 'devexsoultionsofficals@gmail.com',
  hours: 'Mon – Sat • 10:00 AM – 8:00 PM',
};

const USER_GUIDE_SECTIONS = [
  {
    icon: '🏠',
    title: '1. Home & Quick Search (Ctrl + H)',
    badge: 'Start Here',
    steps: [
      'Press <strong>Ctrl + H</strong> from anywhere in the app to return to the Home Search screen.',
      'Search any customer by <strong>Name, Mobile (03xx), Address, or Membership ID (MEM-xxx)</strong>.',
      'Switch the search mode toggle to <strong>Invoice / Order #</strong> to jump directly to a specific order slip.',
    ],
  },
  {
    icon: '🛒',
    title: '2. Counter POS — Booking a New Order',
    badge: 'Daily Use',
    steps: [
      'Select a <strong>Service</strong> at the top (e.g., Dry Clean, Wash &amp; Iron, Steam Iron).',
      'Optionally pick a <strong>Category</strong>, <strong>Garment Color</strong>, and <strong>Remark</strong> (unless disabled in Store Set Up → New Order).',
      'Click garment cards to add them to the right-side Cart. Adjust quantities with <strong>+ / -</strong>.',
      'Click <strong>+ Add</strong> (or <strong>Change</strong>) in the Cart header to attach a customer name &amp; 11-digit mobile number.',
      '<strong>Urgent Orders:</strong> Click <strong>⚡ Urgent #1</strong> or <strong>⚡ Urgent #2</strong> — or simply pick today/tomorrow on the Due Date calendar to auto-apply the urgent surcharge and due date.',
      'Enter <strong>Discount</strong> (Rs. or %) and <strong>Advance Paid</strong>, then click <strong>Confirm &amp; Print Slip</strong>. New orders start in <strong>In Shop</strong> status.',
    ],
  },
  {
    icon: '🏭',
    title: '3. Send to Workshop & Return Cloth Flow',
    badge: 'Lifecycle',
    steps: [
      '<strong>Step A — In Shop → In Process:</strong> Open <strong>Send to Workshop</strong>, select pending garments, choose the workshop, and click <strong>Send to Workshop</strong>. A Delivery Challan is generated and order status automatically becomes <strong>In Process</strong>.',
      '<strong>Step B — In Process → Ready for Pickup:</strong> Switch to <strong>Return Cloth</strong> mode, select garments returning from the plant, and click <strong>Receive Cloth</strong> (or <strong>Receive &amp; WhatsApp</strong>). Order status automatically becomes <strong>Ready for Pickup</strong>.',
    ],
  },
  {
    icon: '📦',
    title: '4. Customer Hub & Order Delivery',
    badge: 'Pickup',
    steps: [
      'Open <strong>Customer Hub</strong> (or click any customer from search) to view their Order History, Ready Pieces, and Balance Due.',
      'Orders with <strong>Ready</strong> status have an active <strong>📦 Deliver</strong> button. Click it to collect payment and mark the order <strong>Delivered</strong>.',
      'If a customer delivers with partial payment, use <strong>💵 Pay Due</strong> later to settle the remaining balance.',
      'Click <strong>WhatsApp</strong> on the slip preview or Customer Profile to send automated updates in the background.',
    ],
  },
  {
    icon: '💰',
    title: '5. Accounts, Expenses & Receivables',
    badge: 'Finance',
    steps: [
      'Track daily store <strong>Expenses</strong>, <strong>Cash Book</strong> entries, and custom <strong>Ledgers</strong>.',
      'Open <strong>Receivables</strong> to see all customers with pending balances and send bulk <strong>WhatsApp Payment Reminders</strong>.',
    ],
  },
  {
    icon: '📊',
    title: '6. Reports & Audits',
    badge: 'Exports',
    steps: [
      'View <strong>Orders Report</strong> (filter by All Active, In Shop, In Process, Ready, or Delivered) and <strong>Delivery &amp; Sales Report</strong>.',
      'Filter by date range, order number, customer, or discount, and export directly to <strong>Excel</strong> or <strong>PDF</strong>.',
    ],
  },
  {
    icon: '⚙️',
    title: '7. Store Set Up & Configuration',
    badge: 'Admin',
    steps: [
      '<strong>Cloth Types &amp; Pricing / Services / Workshops:</strong> Add, edit, or update base garment prices, service multipliers, and workshop plants.',
      '<strong>Receipt Settings:</strong> Choose Thermal (80mm) or Laser printer, select default Windows printer, toggle slip fields (barcode, phone, tax, signature), and edit Terms &amp; Footer.',
      '<strong>New Order:</strong> Configure order number prefix/start number, default delivery offset &amp; time, default service/quantity/discount type, Urgent #1 &amp; #2 rates/offsets, and Color/Defects toggles.',
      '<strong>Store Information:</strong> Set your Store Name, Address, Phone, Mobile, Email, and Tagline — synced across all slips, WhatsApp messages, exports, and header.',
      '<strong>Online DB Backup:</strong> Back up your SQLite database safely to Google Drive.',
    ],
  },
];

export function renderHelpSupportView(container) {
  let activeTab = 'guide'; // 'guide' | 'contact'
  let guideQuery = '';

  function renderShell() {
    const q = guideQuery.trim().toLowerCase();
    const filteredSections = q
      ? USER_GUIDE_SECTIONS.filter(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.steps.some((st) => st.toLowerCase().includes(q))
        )
      : USER_GUIDE_SECTIONS;

    container.innerHTML = `
      <div style="max-width: 1100px; margin: 1.5rem auto; padding: 0 1rem 2rem;">

        <!-- Header Banner -->
        <div style="background: white; border: 1px solid var(--slate-200); border-radius: 0.75rem; padding: 1.25rem 1.5rem; margin-bottom: 1.25rem; display: flex; align-items: center; justify-content: space-between; box-shadow: var(--shadow-sm); flex-wrap: wrap; gap: 0.75rem;">
          <div style="display: flex; align-items: center; gap: 1rem;">
            <div style="width: 3rem; height: 3rem; border-radius: 0.5rem; background: var(--primary-50); color: var(--primary-600); display: flex; align-items: center; justify-content: center; font-size: 1.5rem;">
              🛟
            </div>
            <div>
              <h1 style="font-size: 1.25rem; font-weight: 800; color: var(--slate-900); margin: 0;">Help &amp; Support Center</h1>
              <p style="font-size: 0.8125rem; color: var(--slate-500); margin-top: 0.25rem;">Step-by-step software guide and developer support contact for quick troubleshooting.</p>
            </div>
          </div>
          <button id="btn-support-back-home" class="btn-secondary" style="font-size: 0.8125rem; padding: 0.5rem 0.875rem; display: inline-flex; align-items: center; gap: 0.375rem;">
            <span>←</span>
            <span>Back to Home</span>
          </button>
        </div>

        <!-- Tabs -->
        <div style="display: flex; gap: 0.5rem; border-bottom: 2px solid var(--slate-200); margin-bottom: 1.5rem;">
          <button id="tab-support-guide" type="button" style="
            padding: 0.625rem 1.25rem; font-size: 0.875rem; font-weight: 700; border: none; background: none; cursor: pointer;
            border-bottom: 3px solid ${activeTab === 'guide' ? 'var(--primary-600)' : 'transparent'};
            color: ${activeTab === 'guide' ? 'var(--primary-700)' : 'var(--slate-500)'};
            display: inline-flex; align-items: center; gap: 0.5rem;
          ">
            <span>📘</span>
            <span>How to Use Software (User Guide)</span>
          </button>

          <button id="tab-support-contact" type="button" style="
            padding: 0.625rem 1.25rem; font-size: 0.875rem; font-weight: 700; border: none; background: none; cursor: pointer;
            border-bottom: 3px solid ${activeTab === 'contact' ? 'var(--primary-600)' : 'transparent'};
            color: ${activeTab === 'contact' ? 'var(--primary-700)' : 'var(--slate-500)'};
            display: inline-flex; align-items: center; gap: 0.5rem;
          ">
            <span>🛠️</span>
            <span>Contact Developer &amp; Support</span>
          </button>
        </div>

        ${activeTab === 'guide' ? `
          <!-- Tab 1: Software User Guide -->
          <div style="display: flex; flex-direction: column; gap: 1rem;">
            <!-- Quick Filter -->
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap;">
              <input
                id="support-guide-search"
                type="text"
                dir="ltr"
                value="${guideQuery.replace(/"/g, '&quot;')}"
                placeholder="Search guide topics (e.g. urgent, workshop, receipt, backup, deliver)..."
                style="flex: 1; min-width: 240px; padding: 0.55rem 0.85rem; border-radius: 0.5rem; border: 1.5px solid var(--slate-300); font-size: 0.875rem; font-weight: 600; color: var(--slate-800); background: white; outline: none; direction: ltr !important; text-align: left !important;"
              />
              <span style="font-size: 0.75rem; font-weight: 700; color: var(--slate-500);">
                Showing ${filteredSections.length} of ${USER_GUIDE_SECTIONS.length} sections
              </span>
            </div>

            <!-- Order Lifecycle Visual Strip -->
            <div style="background: linear-gradient(90deg, #eef2ff, #eff6ff, #fffbeb, #ecfdf5); border: 1px solid var(--slate-200); border-radius: 0.75rem; padding: 0.875rem 1.25rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem;">
              <span style="font-size: 0.75rem; font-weight: 800; color: var(--slate-700);">ORDER LIFECYCLE:</span>
              <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap; font-size: 0.75rem; font-weight: 800;">
                <span style="background: #eef2ff; color: #4338ca; border: 1px solid #c7d2fe; padding: 3px 10px; border-radius: 9999px;">1. In Shop (Booked)</span>
                <span style="color: var(--slate-400);">→</span>
                <span style="background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; padding: 3px 10px; border-radius: 9999px;">2. In Process (At Workshop)</span>
                <span style="color: var(--slate-400);">→</span>
                <span style="background: #fffbeb; color: #b45309; border: 1px solid #fde68a; padding: 3px 10px; border-radius: 9999px;">3. Ready for Pickup</span>
                <span style="color: var(--slate-400);">→</span>
                <span style="background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; padding: 3px 10px; border-radius: 9999px;">4. Delivered</span>
              </div>
            </div>

            <!-- Guide Cards -->
            <div id="support-guide-cards" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 1rem;">
              ${filteredSections.length === 0 ? `
                <div style="grid-column: 1 / -1; padding: 2.5rem; text-align: center; background: white; border: 1px solid var(--slate-200); border-radius: 0.75rem; color: var(--slate-500);">
                  No guide topics matched "${guideQuery.replace(/</g, '&lt;')}".
                </div>
              ` : filteredSections.map((sec) => `
                <div class="card-modern" style="padding: 1.15rem 1.25rem; background: white; border: 1px solid var(--slate-200); border-radius: 0.75rem; display: flex; flex-direction: column; gap: 0.625rem;">
                  <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding-bottom: 0.5rem; border-bottom: 1px solid var(--slate-100);">
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                      <span style="font-size: 1.25rem;">${sec.icon}</span>
                      <h3 style="margin: 0; font-size: 0.9375rem; font-weight: 800; color: var(--slate-900);">${sec.title}</h3>
                    </div>
                    <span style="font-size: 0.625rem; font-weight: 800; background: var(--primary-50); color: var(--primary-700); border: 1px solid var(--primary-200); padding: 2px 7px; border-radius: 9999px; white-space: nowrap;">
                      ${sec.badge}
                    </span>
                  </div>
                  <ul style="margin: 0; padding-left: 1.1rem; display: flex; flex-direction: column; gap: 0.4rem; font-size: 0.8125rem; color: var(--slate-700); line-height: 1.45;">
                    ${sec.steps.map((step) => `<li>${step}</li>`).join('')}
                  </ul>
                </div>
              `).join('')}
            </div>
          </div>
        ` : `
          <!-- Tab 2: Developer Contact & Issue Helper -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 1.25rem; align-items: start;">

            <!-- Developer Info Card -->
            <div class="card-modern" style="padding: 1.35rem 1.5rem; background: white; border: 1px solid var(--slate-200); border-radius: 0.75rem;">
              <div style="display: flex; align-items: center; gap: 0.875rem; margin-bottom: 1rem; padding-bottom: 0.75rem; border-bottom: 1px solid var(--slate-100);">
                <img
                  src="${DEVELOPER_CONTACT.logo}"
                  alt="${DEVELOPER_CONTACT.name}"
                  style="width: 3.25rem; height: 3.25rem; border-radius: 0.625rem; object-fit: cover; border: 1px solid var(--slate-200); background: white; flex-shrink: 0;"
                />
                <div style="min-width: 0;">
                  <h3 style="margin: 0; font-size: 1.05rem; font-weight: 800; color: var(--slate-900);">${DEVELOPER_CONTACT.name}</h3>
                  <div style="font-size: 0.75rem; font-weight: 600; color: var(--slate-500);">${DEVELOPER_CONTACT.role}</div>
                  <a
                    href="${DEVELOPER_CONTACT.portfolio}"
                    target="_blank"
                    rel="noopener noreferrer"
                    style="display: inline-flex; align-items: center; gap: 0.25rem; margin-top: 0.2rem; font-size: 0.75rem; font-weight: 800; color: #2563eb; text-decoration: none;"
                  >
                    <span>🌐 devexsolutions.tech</span>
                    <span style="font-size: 0.6875rem;">↗</span>
                  </a>
                </div>
              </div>

              <div style="display: flex; flex-direction: column; gap: 0.7rem; font-size: 0.8125rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.5rem 0.75rem; background: var(--slate-50); border-radius: 0.5rem; border: 1px solid var(--slate-200);">
                  <span style="font-weight: 700; color: var(--slate-600);">📞 Phone:</span>
                  <a href="tel:${DEVELOPER_CONTACT.phone}" style="font-weight: 800; color: #2563eb; text-decoration: underline;">${DEVELOPER_CONTACT.phone}</a>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.5rem 0.75rem; background: var(--slate-50); border-radius: 0.5rem; border: 1px solid var(--slate-200);">
                  <span style="font-weight: 700; color: var(--slate-600);">💬 WhatsApp:</span>
                  <a href="https://wa.me/92${DEVELOPER_CONTACT.whatsapp.replace(/^0/, '')}" target="_blank" rel="noopener noreferrer" style="font-weight: 800; color: var(--primary-700); text-decoration: underline;">${DEVELOPER_CONTACT.whatsapp} ↗</a>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.5rem 0.75rem; background: var(--slate-50); border-radius: 0.5rem; border: 1px solid var(--slate-200); gap: 0.5rem;">
                  <span style="font-weight: 700; color: var(--slate-600); flex-shrink: 0;">✉️ Email:</span>
                  <a href="mailto:${DEVELOPER_CONTACT.email}" style="font-weight: 800; color: #2563eb; text-decoration: underline; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${DEVELOPER_CONTACT.email}</a>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.5rem 0.75rem; background: var(--slate-50); border-radius: 0.5rem; border: 1px solid var(--slate-200);">
                  <span style="font-weight: 700; color: var(--slate-600);">🕒 Support Hours:</span>
                  <span style="font-weight: 700; color: var(--slate-700);">${DEVELOPER_CONTACT.hours}</span>
                </div>
              </div>
            </div>

            <!-- Issue Report Builder -->
            <div class="card-modern" style="padding: 1.35rem 1.5rem; background: white; border: 1px solid var(--slate-200); border-radius: 0.75rem;">
              <div style="margin-bottom: 1rem; padding-bottom: 0.75rem; border-bottom: 1px solid var(--slate-100);">
                <h3 style="margin: 0; font-size: 1rem; font-weight: 800; color: var(--slate-900);">📋 Prepare Issue Summary for Developer</h3>
                <p style="margin: 0.2rem 0 0; font-size: 0.75rem; color: var(--slate-500);">Describe any problem below and copy the formatted report to send via WhatsApp or Email.</p>
              </div>

              <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                <div>
                  <label for="support-issue-module" style="display: block; font-size: 0.75rem; font-weight: 800; color: var(--slate-700); margin-bottom: 0.25rem;">Affected Screen / Module</label>
                  <select id="support-issue-module" dir="ltr" style="width: 100%; padding: 0.5rem 0.75rem; border-radius: 0.5rem; border: 1.5px solid var(--slate-300); font-size: 0.8125rem; font-weight: 600; background: white; direction: ltr !important; text-align: left !important;">
                    <option value="Counter POS">Counter POS / New Order</option>
                    <option value="Send to Workshop">Send to Workshop / Return Cloth</option>
                    <option value="Customer Hub / Delivery">Customer Hub / Order Delivery</option>
                    <option value="Receipt Printing / WhatsApp">Receipt Printing / WhatsApp</option>
                    <option value="Accounts / Reports">Accounts / Reports &amp; Audits</option>
                    <option value="Store Set Up">Store Set Up / Backup</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label for="support-issue-desc" style="display: block; font-size: 0.75rem; font-weight: 800; color: var(--slate-700); margin-bottom: 0.25rem;">Problem Description</label>
                  <textarea id="support-issue-desc" rows="4" dir="ltr" placeholder="Explain what happened, order number (if any), and any error message shown..." style="width: 100%; box-sizing: border-box; padding: 0.55rem 0.75rem; border-radius: 0.5rem; border: 1.5px solid var(--slate-300); font-size: 0.8125rem; font-weight: 600; color: var(--slate-800); resize: vertical; outline: none; direction: ltr !important; text-align: left !important;"></textarea>
                </div>

                <div style="display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 0.25rem;">
                  <button id="btn-copy-issue-report" type="button" class="btn-primary" style="padding: 0.55rem 1.1rem; font-size: 0.8125rem; font-weight: 800; display: inline-flex; align-items: center; gap: 0.4rem;">
                    <span>📋</span>
                    <span>Copy Issue Report</span>
                  </button>
                </div>
              </div>
            </div>

          </div>
        `}
      </div>
    `;

    const btnBack = container.querySelector('#btn-support-back-home');
    if (btnBack) btnBack.onclick = () => store.setActiveMenu('home');

    const btnGuide = container.querySelector('#tab-support-guide');
    const btnContact = container.querySelector('#tab-support-contact');
    if (btnGuide) btnGuide.onclick = () => { activeTab = 'guide'; renderShell(); };
    if (btnContact) btnContact.onclick = () => { activeTab = 'contact'; renderShell(); };

    const searchInput = container.querySelector('#support-guide-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        guideQuery = e.target.value;
        const cardsWrap = container.querySelector('#support-guide-cards');
        const qNorm = guideQuery.trim().toLowerCase();
        const matches = qNorm
          ? USER_GUIDE_SECTIONS.filter(
              (s) =>
                s.title.toLowerCase().includes(qNorm) ||
                s.steps.some((st) => st.toLowerCase().includes(qNorm))
            )
          : USER_GUIDE_SECTIONS;
        if (cardsWrap) {
          cardsWrap.innerHTML = matches.length === 0
            ? `<div style="grid-column: 1 / -1; padding: 2.5rem; text-align: center; background: white; border: 1px solid var(--slate-200); border-radius: 0.75rem; color: var(--slate-500);">No guide topics matched "${guideQuery.replace(/</g, '&lt;')}".</div>`
            : matches.map((sec) => `
              <div class="card-modern" style="padding: 1.15rem 1.25rem; background: white; border: 1px solid var(--slate-200); border-radius: 0.75rem; display: flex; flex-direction: column; gap: 0.625rem;">
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding-bottom: 0.5rem; border-bottom: 1px solid var(--slate-100);">
                  <div style="display: flex; align-items: center; gap: 0.5rem;">
                    <span style="font-size: 1.25rem;">${sec.icon}</span>
                    <h3 style="margin: 0; font-size: 0.9375rem; font-weight: 800; color: var(--slate-900);">${sec.title}</h3>
                  </div>
                  <span style="font-size: 0.625rem; font-weight: 800; background: var(--primary-50); color: var(--primary-700); border: 1px solid var(--primary-200); padding: 2px 7px; border-radius: 9999px; white-space: nowrap;">
                    ${sec.badge}
                  </span>
                </div>
                <ul style="margin: 0; padding-left: 1.1rem; display: flex; flex-direction: column; gap: 0.4rem; font-size: 0.8125rem; color: var(--slate-700); line-height: 1.45;">
                  ${sec.steps.map((step) => `<li>${step}</li>`).join('')}
                </ul>
              </div>
            `).join('');
        }
      });
    }

    const btnCopyReport = container.querySelector('#btn-copy-issue-report');
    if (btnCopyReport) {
      btnCopyReport.addEventListener('click', async () => {
        const mod = container.querySelector('#support-issue-module')?.value || 'General';
        const desc = (container.querySelector('#support-issue-desc')?.value || '').trim();
        const storeName = (window.__qdcStoreInfo && window.__qdcStoreInfo.store_name) || 'QDC Store';
        const operator = store.getState().currentUser?.name || 'Admin';
        const report = [
          `--- QDC Support Issue Report ---`,
          `Store: ${storeName}`,
          `Operator: ${operator}`,
          `Module: ${mod}`,
          `Time: ${new Date().toLocaleString()}`,
          `Details: ${desc || '(No description provided)'}`,
        ].join('\n');

        try {
          await navigator.clipboard.writeText(report);
          if (window.showToast) window.showToast('Issue report copied to clipboard!');
        } catch {
          if (window.showToast) window.showToast('Could not access clipboard automatically.');
        }
      });
    }
  }

  renderShell();
}
