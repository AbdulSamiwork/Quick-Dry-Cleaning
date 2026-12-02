/**
 * FormControls Component & Validation Utilities
 * Enforces LTR input direction, Pakistani mobile format, and currency bounds.
 */

export const PK_MOBILE_REGEX = /^03\d{9}$/;

export function sanitizePhoneNumber(phone = '') {
  if (!phone) return '';
  // Strip all non-digit characters
  const digits = String(phone).replace(/\D/g, '');
  return digits;
}

export function isValidPakistaniPhone(phone = '') {
  const cleaned = sanitizePhoneNumber(phone);
  return PK_MOBILE_REGEX.test(cleaned);
}

export function formatPakistaniPhone(phone = '') {
  const cleaned = sanitizePhoneNumber(phone);
  if (cleaned.length === 11 && cleaned.startsWith('03')) {
    return `${cleaned.substring(0, 4)}-${cleaned.substring(4)}`;
  }
  return phone;
}

export function clampValue(val, min = 0, max = Infinity) {
  const num = parseFloat(val) || 0;
  return Math.min(Math.max(num, min), max);
}

export function renderPhoneInputField({
  id = 'customer-phone-input',
  value = '',
  placeholder = '03001234567',
  required = true,
  disabled = false,
  label = 'Mobile Number (03xxxxxxxxx)',
  extraClasses = ''
} = {}) {
  return `
    <div class="form-group ${extraClasses}" style="display: flex; flex-direction: column; gap: 4px;">
      ${label ? `<label for="${id}" style="font-size: 0.8125rem; font-weight: 600; color: var(--slate-700);">${label} ${required ? '<span style="color: var(--rose-500);">*</span>' : ''}</label>` : ''}
      <div style="position: relative;">
        <input
          type="tel"
          id="${id}"
          name="${id}"
          dir="ltr"
          placeholder="${placeholder}"
          value="${value || ''}"
          maxlength="11"
          inputmode="numeric"
          pattern="[0-9]*"
          ${required ? 'required' : ''}
          ${disabled ? 'disabled' : ''}
          style="
            width: 100%;
            height: 38px;
            padding: 0.5rem 0.75rem;
            border-radius: 0.5rem;
            border: 1.5px solid var(--slate-200);
            background: #ffffff;
            color: var(--slate-800);
            font-size: 0.875rem;
            font-family: inherit;
            direction: ltr !important;
            text-align: left !important;
            transition: border-color 0.15s ease, box-shadow 0.15s ease;
          "
        />
      </div>
      <div id="${id}-error" style="display: none; font-size: 0.75rem; color: var(--rose-600); font-weight: 600; margin-top: 2px;">
        Must start with 03 and be exactly 11 digits (e.g. 03001234567).
      </div>
    </div>
  `;
}

/**
 * Strict live phone input enforcer:
 * - Automatically strips all non-digits (no alphabets, spaces, or special characters allowed).
 * - Hard caps input at strictly 11 digits (cannot type or paste a 12th digit).
 * - Real-time visual validation border and error hint.
 */
export function enforcePakistaniPhoneInput(inputElement, errorElement = null, onValidChange = null) {
  if (!inputElement) return;

  inputElement.setAttribute('maxlength', '11');
  inputElement.setAttribute('inputmode', 'numeric');
  inputElement.setAttribute('pattern', '[0-9]*');
  inputElement.setAttribute('dir', 'ltr');

  const handleInput = () => {
    // 1. Strip all non-digit characters
    let val = inputElement.value.replace(/\D/g, '');
    
    // 2. Hard clamp to maximum 11 digits
    if (val.length > 11) {
      val = val.slice(0, 11);
    }
    if (inputElement.value !== val) {
      inputElement.value = val;
    }

    // 3. Real-time validation check
    const isValid = PK_MOBILE_REGEX.test(val);

    if (val.length > 0) {
      if (isValid) {
        inputElement.style.borderColor = 'var(--primary-500)';
        if (errorElement) errorElement.style.display = 'none';
      } else {
        inputElement.style.borderColor = 'var(--rose-500)';
        if (errorElement) errorElement.style.display = 'block';
      }
    } else {
      inputElement.style.borderColor = 'var(--slate-200)';
      if (errorElement) errorElement.style.display = 'none';
    }

    if (typeof onValidChange === 'function') {
      onValidChange(isValid, val);
    }
  };

  // Immediate keydown block: blocks non-digits and blocks typing past 11 digits
  inputElement.addEventListener('keydown', (e) => {
    // Allow navigation & editing control keys
    const allowedControlKeys = [
      'Backspace', 'Delete', 'Tab', 'Enter', 'Escape',
      'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
      'Home', 'End'
    ];
    if (allowedControlKeys.includes(e.key)) return;

    // Allow standard keyboard shortcuts (Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X, Ctrl+Z)
    if (e.ctrlKey || e.metaKey) return;

    // Block any non-digit character immediately
    if (!/^\d$/.test(e.key)) {
      e.preventDefault();
      return;
    }

    // Block typing if already 11 digits and no text is selected to replace
    const selStart = inputElement.selectionStart ?? 0;
    const selEnd = inputElement.selectionEnd ?? 0;
    const selLen = selEnd - selStart;
    const currentDigits = inputElement.value.replace(/\D/g, '');
    if (currentDigits.length >= 11 && selLen === 0) {
      e.preventDefault();
      return;
    }
  });

  inputElement.addEventListener('input', handleInput);

  // Handle paste events to strip non-digits and cap at 11
  inputElement.addEventListener('paste', (e) => {
    e.preventDefault();
    const pasteText = (e.clipboardData || window.clipboardData)?.getData('text') || '';
    const digits = pasteText.replace(/\D/g, '');
    const currentVal = inputElement.value || '';
    const selStart = inputElement.selectionStart ?? currentVal.length;
    const selEnd = inputElement.selectionEnd ?? currentVal.length;
    const before = currentVal.slice(0, selStart).replace(/\D/g, '');
    const after = currentVal.slice(selEnd).replace(/\D/g, '');
    const combined = (before + digits + after).slice(0, 11);
    inputElement.value = combined;
    handleInput();
  });

  inputElement.addEventListener('blur', handleInput);

  // Initial pass if input already has value
  if (inputElement.value) {
    handleInput();
  }

  return handleInput;
}

export function attachPhoneInputValidator(inputElement, errorElement, onValidChange) {
  return enforcePakistaniPhoneInput(inputElement, errorElement, onValidChange);
}
