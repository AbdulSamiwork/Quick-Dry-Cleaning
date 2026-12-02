/**
 * Pagination Component
 * Reusable client-side and server-side pagination controls with responsive page buttons.
 */

export function paginate(items = [], currentPage = 1, pageSize = 15) {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const pageItems = items.slice(startIndex, endIndex);

  return {
    items: pageItems,
    currentPage: safePage,
    totalPages,
    pageSize,
    startIndex: totalItems === 0 ? 0 : startIndex + 1,
    endIndex,
    totalItems
  };
}

export function renderPagination({ currentPage = 1, totalPages = 1, totalItems = 0, startIndex = 0, endIndex = 0, idPrefix = 'pager' }) {
  if (totalPages <= 1 && totalItems <= 15) {
    return `
      <div class="pagination-bar" style="display: flex; justify-content: space-between; align-items: center; padding: 0.75rem 1rem; border-top: 1px solid var(--slate-200); background: #ffffff; font-size: 0.8125rem; color: var(--slate-500);">
        <span>Showing <strong>${totalItems}</strong> entries</span>
        <span style="color: var(--slate-400);">Page 1 of 1</span>
      </div>
    `;
  }

  // Generate page numbers with ellipsis
  const pages = [];
  const delta = 1;
  const left = currentPage - delta;
  const right = currentPage + delta + 1;
  let l;

  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= left && i < right)) {
      pages.push(i);
    }
  }

  const pageButtons = [];
  for (const i of pages) {
    if (l) {
      if (i - l === 2) {
        pageButtons.push(`<button type="button" class="pager-btn" data-page="${l + 1}">${l + 1}</button>`);
      } else if (i - l !== 1) {
        pageButtons.push(`<span class="pager-ellipsis" style="padding: 0 4px; color: var(--slate-400);">...</span>`);
      }
    }
    const isActive = i === currentPage;
    pageButtons.push(`
      <button type="button" class="pager-btn ${isActive ? 'active' : ''}" data-page="${i}" style="
        min-width: 32px; height: 32px; padding: 0 6px; border-radius: 6px; font-weight: 600; font-size: 0.8125rem;
        cursor: pointer; border: 1px solid ${isActive ? 'var(--primary-500)' : 'var(--slate-200)'};
        background: ${isActive ? 'var(--primary-500)' : '#ffffff'};
        color: ${isActive ? '#ffffff' : 'var(--slate-700)'};
        transition: all 0.15s ease;
      ">${i}</button>
    `);
    l = i;
  }

  return `
    <div class="pagination-bar" style="display: flex; flex-wrap: wrap; gap: 0.75rem; justify-content: space-between; align-items: center; padding: 0.75rem 1.25rem; border-top: 1px solid var(--slate-200); background: #ffffff; font-size: 0.8125rem;">
      <div style="color: var(--slate-600);">
        Showing <strong style="color: var(--slate-900);">${startIndex}</strong> to <strong style="color: var(--slate-900);">${endIndex}</strong> of <strong style="color: var(--slate-900);">${totalItems}</strong> entries
      </div>
      <div style="display: flex; align-items: center; gap: 6px;">
        <button type="button" class="pager-btn pager-prev" data-page="${currentPage - 1}" ${currentPage <= 1 ? 'disabled' : ''} style="
          padding: 6px 12px; height: 32px; border-radius: 6px; font-weight: 600; font-size: 0.8125rem;
          border: 1px solid var(--slate-200); background: #ffffff; color: var(--slate-700);
          cursor: ${currentPage <= 1 ? 'not-allowed' : 'pointer'};
          opacity: ${currentPage <= 1 ? '0.45' : '1'};
          transition: all 0.15s ease;
        ">← Prev</button>
        <div style="display: flex; align-items: center; gap: 4px;">
          ${pageButtons.join('')}
        </div>
        <button type="button" class="pager-btn pager-next" data-page="${currentPage + 1}" ${currentPage >= totalPages ? 'disabled' : ''} style="
          padding: 6px 12px; height: 32px; border-radius: 6px; font-weight: 600; font-size: 0.8125rem;
          border: 1px solid var(--slate-200); background: #ffffff; color: var(--slate-700);
          cursor: ${currentPage >= totalPages ? 'not-allowed' : 'pointer'};
          opacity: ${currentPage >= totalPages ? '0.45' : '1'};
          transition: all 0.15s ease;
        ">Next →</button>
      </div>
    </div>
  `;
}

export function setupPaginationHandlers(container, onPageChange) {
  if (!container) return;
  const buttons = container.querySelectorAll('.pager-btn[data-page]:not([disabled])');
  buttons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const page = parseInt(btn.getAttribute('data-page'), 10);
      if (page && typeof onPageChange === 'function') {
        onPageChange(page);
      }
    });
  });
}
