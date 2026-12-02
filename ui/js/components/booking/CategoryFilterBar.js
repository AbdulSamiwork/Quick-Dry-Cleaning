/**
 * CategoryFilterBar Component
 * Category pills, garment color swatches, and workshop custom remarks.
 */

export const GARMENT_COLORS = [
  { name: 'White', hex: '#ffffff', border: true },
  { name: 'Black', hex: '#0f172a' },
  { name: 'Navy Blue', hex: '#1e3a8a' },
  { name: 'Sky Blue', hex: '#38bdf8' },
  { name: 'Charcoal', hex: '#475569' },
  { name: 'Beige / Cream', hex: '#fef08a', border: true },
  { name: 'Red', hex: '#ef4444' },
  { name: 'Maroon', hex: '#881337' },
  { name: 'Dark Green', hex: '#15803d' }
];

export const COMMON_REMARKS = [
  'Medium Starch',
  'No Starch',
  'Hard Collar Starch',
  'Hanger Pack',
  'Flat Pressing',
  'Stain on front',
  'Stain on collar',
  'Missing button',
  'Delicate fabric'
];

export function renderCategoryFilterBar({
  activeCategory = 'All',
  activeColor = 'White',
  activeRemark = 'Medium Starch',
  urgentSettings = {}
} = {}) {
  const categories = ['All', 'Men', 'Women', 'Household', 'Special'];
  const disableColor = Boolean(urgentSettings.disableColor);
  const freeformColor = Boolean(urgentSettings.freeformColor);
  const disableDefects = Boolean(urgentSettings.disableDefects);
  const freeformDefects = Boolean(urgentSettings.freeformDefects);
  const showCustomizerBar = !(disableColor && disableDefects);

  return `
    <div class="card-modern" style="padding: 0.625rem 0.875rem; flex-shrink: 0;">
      <!-- Category Pills -->
      <div style="display: flex; gap: 0.375rem; ${showCustomizerBar ? 'margin-bottom: 0.625rem;' : ''} overflow-x: auto; padding-bottom: 0.15rem;">
        ${categories.map(cat => `
          <button 
            type="button"
            class="cat-pill-btn ${cat === activeCategory ? 'active' : ''}" 
            data-cat="${cat}"
            style="
              padding: 0.25rem 0.75rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 700;
              cursor: pointer; transition: all 0.15s ease;
              border: 1px solid ${cat === activeCategory ? 'var(--primary-500)' : 'var(--slate-200)'};
              background: ${cat === activeCategory ? 'var(--primary-500)' : 'white'};
              color: ${cat === activeCategory ? 'white' : 'var(--slate-700)'};
            "
          >
            ${cat}
          </button>
        `).join('')}
      </div>

      ${showCustomizerBar ? `
      <!-- Active Customizer Bar (Colors & Remarks) -->
      <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.625rem; padding-top: 0.5rem; border-top: 1px solid var(--slate-100);">
        
        ${!disableColor ? `
        <!-- Color Swatches & Custom Color Input -->
        <div style="display: flex; align-items: center; gap: 0.375rem; flex-wrap: wrap;">
          <span style="font-size: 0.625rem; font-weight: 800; color: var(--slate-400); text-transform: uppercase;">Color:</span>
          ${!freeformColor ? `
          <div style="display: flex; gap: 0.25rem; align-items: center;">
            ${GARMENT_COLORS.map(c => `
              <div 
                class="color-swatch-circle ${c.name === activeColor ? 'active' : ''}" 
                data-color="${c.name}"
                title="${c.name}"
                style="
                  width: 1.25rem; height: 1.25rem; border-radius: 9999px; background-color: ${c.hex};
                  cursor: pointer; box-shadow: 0 0 0 2px ${c.name === activeColor ? 'var(--primary-500)' : 'transparent'};
                  border: 1px solid ${c.border ? 'var(--slate-300)' : 'transparent'};
                "
              ></div>
            `).join('')}
          </div>
          ` : ''}
          <input 
            type="text" 
            id="custom-color-input" 
            placeholder="${freeformColor ? 'Type color...' : 'Custom color...'}" 
            value="${activeColor}" 
            dir="ltr"
            style="
              width: ${freeformColor ? '130px' : '90px'}; height: 1.5rem; font-size: 0.6875rem; padding: 0 0.375rem; border-radius: 4px;
              border: 1px solid var(--slate-300); direction: ltr !important; text-align: left !important;
            "
          />
        </div>
        ` : ''}

        ${!disableDefects ? `
        <!-- Remarks / Instructions -->
        <div style="display: flex; align-items: center; gap: 0.375rem;">
          <span style="font-size: 0.625rem; font-weight: 800; color: var(--slate-400); text-transform: uppercase;">Remark:</span>
          ${!freeformDefects ? `
          <select id="remark-select-bar" style="height: 1.5rem; font-size: 0.6875rem; padding: 0 0.375rem; border-radius: 4px; border: 1px solid var(--slate-300); background: white; max-width: 130px;">
            ${COMMON_REMARKS.map(rem => `
              <option value="${rem}" ${rem === activeRemark ? 'selected' : ''}>${rem}</option>
            `).join('')}
            <option value="__custom__">+ Custom...</option>
          </select>
          <div id="remark-custom-wrap" style="display: none; align-items: center; gap: 2px;">
            <input 
              type="text" 
              id="remark-custom-input" 
              placeholder="e.g. Iron only" 
              dir="ltr"
              style="width: 110px; height: 1.5rem; font-size: 0.6875rem; padding: 0 0.375rem; border-radius: 4px; border: 1px solid var(--primary-500); direction: ltr !important; text-align: left !important;"
            />
            <button id="btn-cancel-custom-remark" type="button" style="height: 1.5rem; padding: 0 4px; font-size: 0.625rem; border: 1px solid var(--slate-300); background: white; border-radius: 4px; cursor: pointer;">✕</button>
          </div>
          ` : `
          <input 
            type="text" 
            id="remark-custom-input" 
            placeholder="Type defect / remark..." 
            value="${activeRemark === 'Medium Starch' ? '' : activeRemark}" 
            dir="ltr"
            style="width: 150px; height: 1.5rem; font-size: 0.6875rem; padding: 0 0.375rem; border-radius: 4px; border: 1px solid var(--slate-300); direction: ltr !important; text-align: left !important;"
          />
          `}
        </div>
        ` : ''}

      </div>
      ` : ''}
    </div>
  `;
}

export function attachCategoryFilterBarEvents(container, { onCategoryChange, onColorChange, onRemarkChange } = {}) {
  // Category Pills
  const catPills = container.querySelectorAll('.cat-pill-btn');
  catPills.forEach(pill => {
    pill.addEventListener('click', () => {
      catPills.forEach(p => {
        p.style.backgroundColor = 'white';
        p.style.borderColor = 'var(--slate-200)';
        p.style.color = 'var(--slate-700)';
      });
      pill.style.backgroundColor = 'var(--primary-500)';
      pill.style.borderColor = 'var(--primary-500)';
      pill.style.color = 'white';

      const cat = pill.getAttribute('data-cat');
      if (typeof onCategoryChange === 'function') onCategoryChange(cat);
    });
  });

  // Color Swatches
  const swatches = container.querySelectorAll('.color-swatch-circle');
  const customColorInput = container.querySelector('#custom-color-input');

  swatches.forEach(sw => {
    sw.addEventListener('click', () => {
      swatches.forEach(s => s.style.boxShadow = '0 0 0 2px transparent');
      sw.style.boxShadow = '0 0 0 2px var(--primary-500)';
      const color = sw.getAttribute('data-color');
      if (customColorInput) customColorInput.value = color;
      if (typeof onColorChange === 'function') onColorChange(color);
    });
  });

  if (customColorInput) {
    customColorInput.addEventListener('input', (e) => {
      const val = e.target.value.trim() || 'White';
      swatches.forEach(s => {
        if (s.getAttribute('data-color').toLowerCase() === val.toLowerCase()) {
          s.style.boxShadow = '0 0 0 2px var(--primary-500)';
        } else {
          s.style.boxShadow = '0 0 0 2px transparent';
        }
      });
      if (typeof onColorChange === 'function') onColorChange(val);
    });
  }

  // Remarks
  const remarkSelect = container.querySelector('#remark-select-bar');
  const remarkCustomWrap = container.querySelector('#remark-custom-wrap');
  const remarkCustomInput = container.querySelector('#remark-custom-input');
  const cancelCustomRemarkBtn = container.querySelector('#btn-cancel-custom-remark');

  if (remarkSelect) {
    remarkSelect.addEventListener('change', (e) => {
      if (e.target.value === '__custom__') {
        remarkSelect.style.display = 'none';
        if (remarkCustomWrap) {
          remarkCustomWrap.style.display = 'flex';
          if (remarkCustomInput) remarkCustomInput.focus();
        }
      } else {
        if (typeof onRemarkChange === 'function') onRemarkChange(e.target.value);
      }
    });
  }

  if (remarkCustomInput) {
    remarkCustomInput.addEventListener('input', (e) => {
      if (typeof onRemarkChange === 'function') onRemarkChange(e.target.value.trim() || 'Standard');
    });
  }

  if (cancelCustomRemarkBtn) {
    cancelCustomRemarkBtn.addEventListener('click', () => {
      if (remarkCustomWrap) remarkCustomWrap.style.display = 'none';
      if (remarkSelect) {
        remarkSelect.style.display = 'inline-block';
        remarkSelect.value = 'Medium Starch';
        if (typeof onRemarkChange === 'function') onRemarkChange('Medium Starch');
      }
    });
  }
}
