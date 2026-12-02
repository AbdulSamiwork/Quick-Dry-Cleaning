/**
 * KpiCard Component
 * Reusable metric card with icon, title, formatted value, and optional badge or subtext.
 */

export function renderKpiCard({
  title = '',
  value = '0',
  subtext = '',
  iconSvg = '',
  badge = null,
  colorScheme = 'emerald', // 'emerald', 'blue', 'amber', 'rose'
  id = ''
} = {}) {
  const schemeStyles = {
    emerald: {
      bg: 'var(--primary-50)',
      border: 'var(--primary-100)',
      iconColor: 'var(--primary-600)',
      valColor: 'var(--primary-900)'
    },
    blue: {
      bg: 'var(--blue-50)',
      border: 'var(--blue-100)',
      iconColor: 'var(--blue-600)',
      valColor: 'var(--blue-900)'
    },
    amber: {
      bg: 'var(--amber-50)',
      border: 'var(--amber-100)',
      iconColor: 'var(--amber-600)',
      valColor: 'var(--amber-900)'
    },
    rose: {
      bg: 'var(--rose-50)',
      border: 'var(--rose-100)',
      iconColor: 'var(--rose-600)',
      valColor: 'var(--rose-900)'
    }
  };

  const current = schemeStyles[colorScheme] || schemeStyles.emerald;

  return `
    <div ${id ? `id="${id}"` : ''} class="kpi-card" style="
      background: #ffffff;
      border: 1px solid var(--slate-200);
      border-radius: 0.75rem;
      padding: 1.125rem 1.25rem;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      min-width: 160px;
      flex: 1 1 0px;
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    ">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem;">
        <span style="font-size: 0.8125rem; font-weight: 600; color: var(--slate-500); text-transform: uppercase; letter-spacing: 0.04em;">
          ${title}
        </span>
        ${iconSvg ? `
          <div style="
            width: 34px; height: 34px; border-radius: 8px;
            background: ${current.bg}; border: 1px solid ${current.border};
            display: flex; align-items: center; justify-content: center;
            color: ${current.iconColor};
          ">
            ${iconSvg}
          </div>
        ` : ''}
      </div>

      <div style="display: flex; align-items: baseline; gap: 0.5rem; margin-top: 0.25rem;">
        <div style="font-size: 1.5rem; font-weight: 800; color: ${current.valColor}; line-height: 1.2;">
          ${value}
        </div>
        ${badge ? `<div>${badge}</div>` : ''}
      </div>

      ${subtext ? `
        <div style="margin-top: 0.5rem; font-size: 0.75rem; color: var(--slate-500); font-weight: 500;">
          ${subtext}
        </div>
      ` : ''}
    </div>
  `;
}
