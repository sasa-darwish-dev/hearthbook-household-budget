export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
}

const paths = {
  forecast: '<path d="M3 3v18h18M5 15l5-5 4 3 7-9M16 4h5v5"/>',
  networth: '<path d="M3 21h18M5 21V11h4v10m2 0V6h4v15m2 0V3h4v18"/>',
  paycheck: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 10h18m-6 5h3M7 3v4"/>',
  settings: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="var(--surface)"/><circle cx="15" cy="17" r="3" fill="var(--surface)"/>',
  overview: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  transactions: '<path d="M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4"/>',
  budget: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="m3 6 9 7 9-7M8 3h8"/>',
  bills: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4m8-4v4M4 11h16M8 15h2m4 0h2m-8 3h2"/>',
  goals: '<path d="M12 21V4m0 0c4-4 6 3 10 0v10c-4 3-6-4-10 0M8 21h8"/>',
  debt: '<path d="m3 7 6 6 4-4 8 8m-6 0h6v-6M4 21h17"/>',
  reports: '<path d="M4 3v18h17M8 16v-5m5 5V6m5 10V9"/>',
  benchmarks: '<path d="M12 3v18M5 6h14M5 6l-4 8h8L5 6Zm14 0-4 8h8l-4-8ZM8 21h8"/>',
  guide: '<path d="M12 5C8 2 4 3 2 4v15c4-2 7-1 10 1 3-2 6-3 10-1V4c-3-1-6-2-10 1Zm0 0v15"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
  moon: '<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
  umbrella: '<path d="M2 12a10 10 0 0 1 20 0H2Zm10 0v7c0 4 5 4 5 0M12 2v1"/>',
  book: '<path d="M3 4h7l2 2 2-2h7v16h-7l-2 1-2-1H3V4Zm9 2v15"/>',
  car: '<path d="m4 10 2-6h12l2 6M3 10h18v9H3v-9Zm3 9v2m12-2v2M6 14h2m8 0h2"/>',
  leaf: '<path d="M20 3C6 1 1 10 8 16c6 6 14-1 12-13ZM4 21 16 8"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
};

export function icon(name, className = '') {
  return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.leaf}</svg>`;
}

export function progress(value, color = '') {
  return `<div class="progress" aria-hidden="true"><span style="width:${Math.min(100, Math.max(0, value))}%;${color ? `background:${color}` : ''}"></span></div>`;
}

export function heading(eyebrow, title, description, action = '') {
  return `<div class="page-heading"><div><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p class="page-description">${description}</p></div>${action}</div>`;
}

export function panelTitle(title, meta = '', action = '') {
  return `<div class="panel-title"><div><h2>${title}</h2>${meta ? `<p class="muted small">${meta}</p>` : ''}</div>${action}</div>`;
}

export function toast(message) {
  const element = document.querySelector('#toast');
  element.textContent = message;
  element.classList.add('visible');
  clearTimeout(toast.timeout);
  toast.timeout = setTimeout(() => element.classList.remove('visible'), 3300);
}

export const emptyState = text => `<div class="empty-state">${icon('leaf')}<h3>A little breathing room</h3><p>${text}</p></div>`;
