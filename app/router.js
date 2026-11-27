const views = {
  overview: () => import('./views/overview.js'),
  transactions: () => import('./views/transactions.js'),
  budget: () => import('./views/budget.js'),
  bills: () => import('./views/bills.js'),
  goals: () => import('./views/goals.js'),
  debt: () => import('./views/debt.js'),
  reports: () => import('./views/reports.js'),
  benchmarks: () => import('./views/benchmarks.js'),
  guide: () => import('./views/guide.js'),
  forecast: () => import('./views/forecast.js'),
  networth: () => import('./views/networth.js'),
  paycheck: () => import('./views/paycheck.js'),
  settings: () => import('./views/settings.js'),
};
const loadedViews = new Map();
let renderSequence = 0;

export function currentRoute() {
  const path = location.hash.replace(/^#\/?/, '').split('?')[0] || 'overview';
  return Object.hasOwn(views, path) ? path : 'overview';
}

export async function renderRoute(refresh) {
  const sequence = ++renderSequence;
  const route = currentRoute();
  const root = document.querySelector('#main');
  root.dataset.route = route;
  if (!loadedViews.has(route)) {
    root.setAttribute('aria-busy', 'true');
    root.innerHTML = '<p class="route-loading" role="status">Opening your household book…</p>';
  }
  try {
    const view = loadedViews.get(route) || await views[route]();
    loadedViews.set(route, view);
    if (sequence !== renderSequence) return;
    root.innerHTML = view.render();
    view.bind?.(root, refresh);
    document.title = `${route === 'debt' ? 'Debt payoff' : route[0].toUpperCase() + route.slice(1)} · Hearthbook`;
  } catch {
    if (sequence !== renderSequence) return;
    root.innerHTML = '<div class="empty-state"><h1>This page needs another moment.</h1><p>Check that all app files are available, then try again.</p><button class="button secondary" id="retry-route">Try again</button></div>';
    root.querySelector('#retry-route').addEventListener('click', refresh);
  } finally {
    if (sequence === renderSequence) root.removeAttribute('aria-busy');
  }
}
