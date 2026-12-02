/**
 * GarmentGrid Component
 * Renders garment catalog cards with dynamic service-multiplied pricing and piece indicators.
 */

export function renderGarmentsGrid({
  garments = [],
  activeCategory = 'All',
  activeService = { multiplier: 1.0 },
  onGarmentSelected
} = {}) {
  const filtered = activeCategory === 'All'
    ? garments
    : garments.filter(g => g.category && g.category.toLowerCase() === activeCategory.toLowerCase());

  if (filtered.length === 0) {
    return `<div style="grid-column: 1 / -1; padding: 3rem; text-align: center; color: var(--slate-400);">No garments in this category.</div>`;
  }

  return filtered.map(g => {
    const multiplier = activeService.multiplier || 1.0;
    const calculatedPrice = Math.round(g.base_price * multiplier);
    const isMultiPiece = (g.pcs_per_unit || 1) > 1;

    return `
      <div 
        class="garment-item-card" 
        data-garment-id="${g.id}"
        style="
          background: white; border: 1.5px solid var(--slate-200); border-radius: 0.625rem;
          padding: 0.625rem 0.75rem; cursor: pointer; display: flex; flex-direction: column;
          justify-content: space-between; height: 110px; box-shadow: var(--shadow-sm);
          transition: all 0.15s ease; position: relative;
        "
      >
        <div>
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.25rem;">
            <span style="font-size: 1.25rem;">${g.icon || '👕'}</span>
            ${isMultiPiece ? `
              <span style="font-size: 0.5625rem; font-weight: 800; background: var(--amber-50); color: var(--amber-800); border: 1px solid var(--amber-200); padding: 1px 5px; border-radius: 3px;">
                ${g.pcs_per_unit} Pcs/U
              </span>
            ` : `
              <span style="font-size: 0.5625rem; font-weight: 700; color: var(--slate-400);">1 Pc</span>
            `}
          </div>
          <div style="font-size: 0.75rem; font-weight: 800; color: var(--slate-900); line-height: 1.2; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">
            ${g.name}
          </div>
        </div>

        <div style="display: flex; align-items: baseline; justify-content: space-between; border-top: 1px solid var(--slate-100); padding-top: 0.25rem; margin-top: 0.25rem;">
          <div style="font-size: 0.875rem; font-weight: 900; color: var(--primary-700);">
            Rs. ${calculatedPrice}
          </div>
          <span style="font-size: 0.5625rem; font-weight: 700; color: var(--slate-400);">
            Base: ${g.base_price}
          </span>
        </div>
      </div>
    `;
  }).join('');
}

export function attachGarmentGridEvents(gridElement, garments = [], onGarmentSelected) {
  if (!gridElement) return;

  gridElement.querySelectorAll('.garment-item-card').forEach(card => {
    card.addEventListener('mouseenter', () => {
      card.style.borderColor = 'var(--primary-400)';
      card.style.transform = 'translateY(-2px)';
      card.style.boxShadow = 'var(--shadow-md)';
    });
    card.addEventListener('mouseleave', () => {
      card.style.borderColor = 'var(--slate-200)';
      card.style.transform = 'translateY(0)';
      card.style.boxShadow = 'var(--shadow-sm)';
    });
    card.addEventListener('click', () => {
      const gId = card.getAttribute('data-garment-id');
      const garment = garments.find(g => String(g.id) === String(gId));
      if (garment && typeof onGarmentSelected === 'function') {
        onGarmentSelected(garment);
        card.style.backgroundColor = 'var(--primary-50)';
        setTimeout(() => { card.style.backgroundColor = 'white'; }, 150);
      }
    });
  });
}
