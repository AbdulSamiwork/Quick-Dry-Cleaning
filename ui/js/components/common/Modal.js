/**
 * Modal Component
 * Reusable modal wrapper with backdrop, smooth animation, Escape key listener,
 * and clean mount/unmount lifecycle.
 */

export class Modal {
  constructor({
    id,
    title = '',
    contentHtml = '',
    footerHtml = '',
    maxWidth = '550px',
    onClose = null
  } = {}) {
    this.id = id || `modal-${Date.now()}`;
    this.title = title;
    this.contentHtml = contentHtml;
    this.footerHtml = footerHtml;
    this.maxWidth = maxWidth;
    this.onClose = onClose;
    this.element = null;
    this._handleKeyDown = this._handleKeyDown.bind(this);
  }

  render() {
    return `
      <div id="${this.id}" class="modal-backdrop" style="
        position: fixed; inset: 0; background-color: rgba(15, 23, 42, 0.55);
        backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center;
        z-index: 1000; padding: 1rem; animation: fadeIn 0.15s ease-out;
      ">
        <div class="modal-window card-modern" style="
          width: 100%; max-width: ${this.maxWidth}; max-height: 90vh;
          display: flex; flex-direction: column; background: #ffffff;
          border-radius: 0.875rem; box-shadow: var(--shadow-lg); overflow: hidden;
          animation: scaleUp 0.18s cubic-bezier(0.16, 1, 0.3, 1);
        ">
          <!-- Modal Header -->
          <div class="modal-header" style="
            display: flex; align-items: center; justify-content: space-between;
            padding: 1.125rem 1.5rem; border-bottom: 1px solid var(--slate-100);
            background: #ffffff;
          ">
            <h3 style="font-size: 1.0625rem; font-weight: 700; color: var(--slate-900); margin: 0;">
              ${this.title}
            </h3>
            <button type="button" class="modal-close-btn" style="
              background: none; border: none; font-size: 1.25rem; color: var(--slate-400);
              cursor: pointer; padding: 4px 8px; border-radius: 6px; line-height: 1;
              transition: color 0.15s ease, background 0.15s ease;
            " title="Close (Esc)">✕</button>
          </div>

          <!-- Modal Body -->
          <div class="modal-body" style="
            padding: 1.25rem 1.5rem; overflow-y: auto; flex: 1 1 auto;
          ">
            ${this.contentHtml}
          </div>

          <!-- Modal Footer -->
          ${this.footerHtml ? `
            <div class="modal-footer" style="
              display: flex; align-items: center; justify-content: flex-end; gap: 0.75rem;
              padding: 1rem 1.5rem; border-top: 1px solid var(--slate-100); background: var(--slate-50);
            ">
              ${this.footerHtml}
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  mount(targetContainer = document.body) {
    // Remove if already mounted
    this.unmount();

    const wrapper = document.createElement('div');
    wrapper.innerHTML = this.render();
    this.element = wrapper.firstElementChild;
    targetContainer.appendChild(this.element);

    // Event listeners
    const closeBtn = this.element.querySelector('.modal-close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.close());
    }

    // Backdrop click to close
    this.element.addEventListener('click', (e) => {
      if (e.target === this.element) {
        this.close();
      }
    });

    // Escape key
    window.addEventListener('keydown', this._handleKeyDown);
    return this.element;
  }

  _handleKeyDown(e) {
    if (e.key === 'Escape') {
      this.close();
    }
  }

  close() {
    this.unmount();
    if (typeof this.onClose === 'function') {
      this.onClose();
    }
  }

  unmount() {
    window.removeEventListener('keydown', this._handleKeyDown);
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    const existing = document.getElementById(this.id);
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    this.element = null;
  }
}
