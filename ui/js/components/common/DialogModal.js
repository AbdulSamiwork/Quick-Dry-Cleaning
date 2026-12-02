/**
 * QDC Desktop App - DialogModal Component
 * Elegant, theme-consistent Confirmation and Alert dialogs matching the QDC Emerald / Slate system design.
 * Replaces ugly browser-native confirm() and alert() popups.
 */

export function showConfirmDialog({
  title = 'Please Confirm',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  type = 'danger', // 'danger' | 'warning' | 'info' | 'primary'
  icon = null
} = {}) {
  return new Promise((resolve) => {
    // Remove any existing active dialog
    const existing = document.getElementById('qdc-system-dialog-backdrop');
    if (existing) existing.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'qdc-system-dialog-backdrop';
    backdrop.className = 'modal-backdrop';
    backdrop.style.cssText = `
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6);
      backdrop-filter: blur(4px); display: flex; align-items: center;
      justify-content: center; z-index: 100000; padding: 1rem;
      animation: fadeIn 0.15s ease-out;
    `;

    // Visual theme palette
    let iconEmoji = icon || '⚠️';
    let iconBg = '#fef3c7';
    let iconColor = '#d97706';
    let iconBorder = '#fde68a';
    let confirmBtnBg = 'var(--primary-600)';
    let confirmBtnBorder = 'var(--primary-700)';

    if (type === 'danger') {
      iconEmoji = icon || '🗑️';
      iconBg = '#fee2e2';
      iconColor = '#dc2626';
      iconBorder = '#fca5a5';
      confirmBtnBg = '#dc2626';
      confirmBtnBorder = '#b91c1c';
    } else if (type === 'warning') {
      iconEmoji = icon || '⚠️';
      iconBg = '#fef3c7';
      iconColor = '#d97706';
      iconBorder = '#fde68a';
      confirmBtnBg = '#d97706';
      confirmBtnBorder = '#b45309';
    } else if (type === 'info' || type === 'primary') {
      iconEmoji = icon || '📦';
      iconBg = '#ecfdf5';
      iconColor = '#059669';
      iconBorder = '#a7f3d0';
      confirmBtnBg = 'var(--primary-600)';
      confirmBtnBorder = 'var(--primary-700)';
    }

    backdrop.innerHTML = `
      <div class="qdc-dialog-card" style="
        background: #ffffff; width: 100%; max-width: 440px; border-radius: 0.875rem;
        box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
        border: 1.5px solid var(--slate-200); overflow: hidden;
        animation: scaleUp 0.18s cubic-bezier(0.16, 1, 0.3, 1);
      ">
        <div style="padding: 1.5rem 1.5rem 1.25rem 1.5rem;">
          <div style="display: flex; align-items: flex-start; gap: 1rem;">
            <div style="
              width: 3rem; height: 3rem; border-radius: 0.75rem; flex-shrink: 0;
              background: ${iconBg}; color: ${iconColor}; border: 1.5px solid ${iconBorder};
              display: flex; align-items: center; justify-content: center; font-size: 1.35rem;
            ">
              ${iconEmoji}
            </div>
            <div style="flex: 1; min-width: 0;">
              <h3 style="font-size: 1.0625rem; font-weight: 800; color: var(--slate-900); margin: 0; line-height: 1.3;">
                ${title}
              </h3>
              <div style="font-size: 0.8125rem; color: var(--slate-600); margin-top: 0.5rem; line-height: 1.5; word-break: break-word;">
                ${message}
              </div>
            </div>
          </div>
        </div>

        <div style="
          padding: 0.875rem 1.5rem; background: var(--slate-50); border-top: 1px solid var(--slate-100);
          display: flex; align-items: center; justify-content: flex-end; gap: 0.625rem;
        ">
          <button id="qdc-dialog-cancel-btn" type="button" style="
            padding: 0.5rem 1rem; font-size: 0.8125rem; font-weight: 700; color: var(--slate-700);
            background: #ffffff; border: 1.5px solid var(--slate-300); border-radius: 0.5rem;
            cursor: pointer; transition: all 0.15s ease; outline: none;
          ">
            ${cancelText}
          </button>
          <button id="qdc-dialog-confirm-btn" type="button" style="
            padding: 0.5rem 1.25rem; font-size: 0.8125rem; font-weight: 800; color: #ffffff;
            background: ${confirmBtnBg}; border: 1px solid ${confirmBtnBorder}; border-radius: 0.5rem;
            cursor: pointer; box-shadow: var(--shadow-sm); transition: all 0.15s ease; outline: none;
          ">
            ${confirmText}
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    const cancelBtn = backdrop.querySelector('#qdc-dialog-cancel-btn');
    const confirmBtn = backdrop.querySelector('#qdc-dialog-confirm-btn');

    // Auto-focus confirm for convenience (or cancel for danger)
    if (type === 'danger') {
      setTimeout(() => cancelBtn.focus(), 50);
    } else {
      setTimeout(() => confirmBtn.focus(), 50);
    }

    const cleanup = (result) => {
      window.removeEventListener('keydown', handleKey);
      backdrop.remove();
      resolve(result);
    };

    const handleKey = (e) => {
      if (e.key === 'Escape') {
        cleanup(false);
      } else if (e.key === 'Enter') {
        cleanup(true);
      }
    };

    window.addEventListener('keydown', handleKey);
    cancelBtn.onclick = () => cleanup(false);
    confirmBtn.onclick = () => cleanup(true);
    backdrop.onclick = (e) => {
      if (e.target === backdrop) cleanup(false);
    };
  });
}

export function showAlertDialog({
  title = 'System Notice',
  message = '',
  buttonText = 'Understood',
  type = 'info', // 'info' | 'warning' | 'danger' | 'success'
  icon = null
} = {}) {
  return new Promise((resolve) => {
    const existing = document.getElementById('qdc-system-dialog-backdrop');
    if (existing) existing.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'qdc-system-dialog-backdrop';
    backdrop.className = 'modal-backdrop';
    backdrop.style.cssText = `
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6);
      backdrop-filter: blur(4px); display: flex; align-items: center;
      justify-content: center; z-index: 100000; padding: 1rem;
      animation: fadeIn 0.15s ease-out;
    `;

    let iconEmoji = icon || 'ℹ️';
    let iconBg = '#eff6ff';
    let iconColor = '#2563eb';
    let iconBorder = '#bfdbfe';
    let btnBg = 'var(--primary-600)';
    let btnBorder = 'var(--primary-700)';

    if (type === 'danger') {
      iconEmoji = icon || '❌';
      iconBg = '#fee2e2';
      iconColor = '#dc2626';
      iconBorder = '#fca5a5';
      btnBg = '#dc2626';
      btnBorder = '#b91c1c';
    } else if (type === 'warning') {
      iconEmoji = icon || '⚠️';
      iconBg = '#fef3c7';
      iconColor = '#d97706';
      iconBorder = '#fde68a';
      btnBg = '#d97706';
      btnBorder = '#b45309';
    } else if (type === 'success') {
      iconEmoji = icon || '✅';
      iconBg = '#ecfdf5';
      iconColor = '#059669';
      iconBorder = '#a7f3d0';
      btnBg = 'var(--primary-600)';
      btnBorder = 'var(--primary-700)';
    }

    backdrop.innerHTML = `
      <div class="qdc-dialog-card" style="
        background: #ffffff; width: 100%; max-width: 440px; border-radius: 0.875rem;
        box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
        border: 1.5px solid var(--slate-200); overflow: hidden;
        animation: scaleUp 0.18s cubic-bezier(0.16, 1, 0.3, 1);
      ">
        <div style="padding: 1.5rem 1.5rem 1.25rem 1.5rem;">
          <div style="display: flex; align-items: flex-start; gap: 1rem;">
            <div style="
              width: 3rem; height: 3rem; border-radius: 0.75rem; flex-shrink: 0;
              background: ${iconBg}; color: ${iconColor}; border: 1.5px solid ${iconBorder};
              display: flex; align-items: center; justify-content: center; font-size: 1.35rem;
            ">
              ${iconEmoji}
            </div>
            <div style="flex: 1; min-width: 0;">
              <h3 style="font-size: 1.0625rem; font-weight: 800; color: var(--slate-900); margin: 0; line-height: 1.3;">
                ${title}
              </h3>
              <div style="font-size: 0.8125rem; color: var(--slate-600); margin-top: 0.5rem; line-height: 1.5; word-break: break-word;">
                ${message}
              </div>
            </div>
          </div>
        </div>

        <div style="
          padding: 0.875rem 1.5rem; background: var(--slate-50); border-top: 1px solid var(--slate-100);
          display: flex; align-items: center; justify-content: flex-end;
        ">
          <button id="qdc-dialog-ok-btn" type="button" style="
            padding: 0.5rem 1.35rem; font-size: 0.8125rem; font-weight: 800; color: #ffffff;
            background: ${btnBg}; border: 1px solid ${btnBorder}; border-radius: 0.5rem;
            cursor: pointer; box-shadow: var(--shadow-sm); transition: all 0.15s ease; outline: none;
          ">
            ${buttonText}
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    const okBtn = backdrop.querySelector('#qdc-dialog-ok-btn');
    setTimeout(() => okBtn.focus(), 50);

    const cleanup = () => {
      window.removeEventListener('keydown', handleKey);
      backdrop.remove();
      resolve();
    };

    const handleKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        cleanup();
      }
    };

    window.addEventListener('keydown', handleKey);
    okBtn.onclick = cleanup;
    backdrop.onclick = (e) => {
      if (e.target === backdrop) cleanup();
    };
  });
}
