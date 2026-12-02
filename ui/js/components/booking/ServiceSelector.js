/**
 * ServiceSelector Component
 * Dynamically renders service rate multiplier cards from SQLite services catalog.
 */

export function getServiceIcon(name = '') {
  const n = String(name).toLowerCase();
  if (n.includes('dry') || n.includes('clean')) return '🧴';
  if (n.includes('wash') || n.includes('laundry')) return '👕';
  if (n.includes('iron') || n.includes('press') || n.includes('steam')) return '🔥';
  if (n.includes('dye') || n.includes('color')) return '🎨';
  if (n.includes('alter') || n.includes('tailor') || n.includes('stitch')) return '✂️';
  if (n.includes('shoe') || n.includes('boot')) return '👞';
  if (n.includes('carpet') || n.includes('rug')) return '🛋️';
  return '🧺';
}

export function renderServicesTabs(services = [], currentActive = {}, mountElement, onSelect) {
  if (!mountElement) return;

  if (!services || services.length === 0) {
    mountElement.innerHTML = `<div style="grid-column: 1 / -1; padding: 0.5rem; text-align: center; color: var(--slate-400); font-size: 0.75rem;">No services found in SQLite catalog.</div>`;
    return;
  }

  mountElement.innerHTML = services.map(svc => {
    const isActive = svc.id === currentActive.id;
    const icon = getServiceIcon(svc.name);
    const multVal = parseFloat(svc.multiplier) || 1.0;
    const multStr = Number.isInteger(multVal) ? `${multVal}.0x` : `${multVal}x`;

    return `
      <div 
        class="service-tab-card ${isActive ? 'active' : ''}" 
        data-service-id="${svc.id}"
        style="
          background: ${isActive ? 'linear-gradient(135deg, var(--primary-50) 0%, #f0fdf8 100%)' : 'white'};
          border: ${isActive ? '2px solid var(--primary-500)' : '1.5px solid var(--slate-200)'};
          border-radius: 0.625rem; padding: 0.5rem 0.65rem; cursor: pointer;
          display: flex; align-items: center; justify-content: space-between; gap: 0.35rem;
          box-shadow: ${isActive ? '0 2px 8px rgba(16,185,129,0.12)' : 'var(--shadow-sm)'};
          transition: all 0.15s ease;
        "
        title="${svc.description || svc.name}"
      >
        <div style="display: flex; align-items: center; gap: 0.375rem; min-width: 0;">
          <span style="font-size: 1.35rem; line-height: 1; flex-shrink: 0;">${icon}</span>
          <div style="min-width: 0;">
            <div style="font-size: 0.8125rem; font-weight: 900; color: ${isActive ? 'var(--primary-800)' : 'var(--slate-800)'}; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
              ${svc.name}
            </div>
            <div style="font-size: 0.5625rem; color: var(--slate-500); margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
              ${svc.description || `${svc.code || ''} Service`}
            </div>
          </div>
        </div>
        <div style="text-align: center; background: ${isActive ? 'var(--primary-600)' : 'var(--slate-600)'}; color: white; border-radius: 0.375rem; padding: 0.15rem 0.4rem; flex-shrink: 0; min-width: 36px;">
          <div style="font-size: 0.875rem; font-weight: 900; line-height: 1;">${multStr}</div>
          <div style="font-size: 0.4375rem; font-weight: 700; opacity: 0.9; text-transform: uppercase;">Rate</div>
        </div>
      </div>
    `;
  }).join('');

  mountElement.querySelectorAll('.service-tab-card').forEach(tab => {
    tab.addEventListener('click', () => {
      const sId = tab.getAttribute('data-service-id');
      const selected = services.find(s => s.id === sId);
      if (selected && typeof onSelect === 'function') {
        onSelect(selected);
      }
    });
  });
}
