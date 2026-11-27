import { getState, saveState, isPersistent } from './store.js';
import { months } from './data/sample.js';
import { monthName } from './money.js';
import { icon, escapeHtml } from './lib/ui.js';
import { openTransactionForm } from './lib/transaction-form.js';
import { currentRoute, renderRoute } from './router.js';

const navigation = [
  ['overview', 'Overview'], ['transactions', 'Transactions'], ['budget', 'Budget envelopes'],
  ['bills', 'Bills & calendar'], ['goals', 'Savings goals'], ['debt', 'Debt payoff'],
  ['forecast', 'Cash-flow forecast'], ['networth', 'Net worth'], ['paycheck', 'Paycheck planner'],
  ['reports', 'Reports'], ['benchmarks', 'Benchmarks'], ['guide', 'The field guide'], ['settings', 'Settings & data'],
];

function navLink(route, title, mobile = false) {
  const active = currentRoute() === route;
  return `<a href="#/${route === 'overview' ? '' : route}" class="nav-link ${active ? 'active' : ''}" ${active ? 'aria-current="page"' : ''}>${icon(route)}<span>${mobile ? ({ transactions: 'Ledger', budget: 'Budget', bills: 'Bills' }[route] || title) : title}</span>${!mobile && active ? '<span class="nav-dot"></span>' : ''}</a>`;
}

function renderShell() {
  const state = getState();
  document.documentElement.dataset.theme = state.theme;
  document.querySelector('#sidebar').innerHTML = `
    <a class="brand" href="#/" aria-label="Hearthbook home"><img src="./hearth.svg" alt="" width="43" height="43"><span>hearthbook<small>A little more together.</small></span></a>
    <div class="household"><span class="household-avatar">${escapeHtml((state.householdName || 'The Morgan household').replace(/^The /, '')[0])}</span><div><strong>${escapeHtml(state.householdName || 'The Morgan household')}</strong><span>Our family budget book</span></div><span class="household-dot" title="Offline and private"></span></div>
    <p class="nav-caption">YOUR HOUSEHOLD</p><nav aria-label="All pages">${navigation.slice(0, 6).map(([route, title]) => navLink(route, title)).join('')}<p class="nav-caption second">A LITTLE PERSPECTIVE</p>${navigation.slice(6).map(([route, title]) => navLink(route, title)).join('')}</nav>
    <div class="sidebar-bottom"><div class="sidebar-note">${icon('leaf')}<p>Small steps.<br><em>A steadier tomorrow.</em></p></div><div class="private-label"><span class="status-dot"></span>${isPersistent() ? 'Private, and right at home' : 'In-memory mode · not saved'}</div><span class="tiny muted">Illustrative data · June–November 2026</span></div>`;
  document.querySelector('#topbar').innerHTML = `<div class="topbar-note"><span class="status-dot"></span>Our household, in balance</div>
    <a class="mobile-brand" href="#/"><img src="./hearth.svg" width="29" height="29" alt="">hearthbook</a>
    <div class="header-controls"><div class="month-switcher"><button class="month-prev" aria-label="Previous month" ${state.month === months[0] ? 'disabled' : ''}>‹</button><label class="sr-only" for="active-month">Budget month</label><select id="active-month">${months.map(month => `<option value="${month}" ${month === state.month ? 'selected' : ''}>${monthName(month)}</option>`).join('')}</select><button class="month-next" aria-label="Next month" ${state.month === months.at(-1) ? 'disabled' : ''}>›</button></div>
    <label class="sr-only" for="currency">Display currency</label><select id="currency" title="Display denomination only; no exchange conversion">${['USD', 'EUR', 'GBP', 'EGP'].map(currency => `<option ${currency === state.currency ? 'selected' : ''}>${currency}</option>`).join('')}</select><button class="icon-button theme-toggle" aria-label="Switch to ${state.theme === 'dark' ? 'light' : 'dark'} mode">${icon(state.theme === 'dark' ? 'sun' : 'moon')}</button></div>`;
  document.querySelector('#mobile-nav').innerHTML = navigation.filter(([route]) => ['overview', 'transactions', 'budget', 'bills'].includes(route)).map(([route, title]) => navLink(route, title, true)).join('') + `<button class="more-nav ${!['overview', 'transactions', 'budget', 'bills'].includes(currentRoute()) ? 'active' : ''}" aria-label="More pages" aria-controls="sidebar" aria-expanded="${document.body.classList.contains('menu-open')}">${icon('more')}<span>More</span></button>`;
  document.querySelector('#active-month').addEventListener('change', event => changeMonth(event.target.value));
  document.querySelector('.month-prev').addEventListener('click', () => changeMonth(months[months.indexOf(state.month) - 1]));
  document.querySelector('.month-next').addEventListener('click', () => changeMonth(months[months.indexOf(state.month) + 1]));
  document.querySelector('#currency').addEventListener('change', event => {
    state.currency = event.target.value;
    saveState();
    renderApp();
  });
  document.querySelector('.theme-toggle').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    saveState();
    renderApp();
  });
  document.querySelector('.more-nav').addEventListener('click', event => {
    const open = document.body.classList.toggle('menu-open');
    event.currentTarget.setAttribute('aria-expanded', String(open));
    if (open) document.querySelector('#sidebar .nav-link[aria-current]')?.focus();
  });
}

function changeMonth(month) {
  if (!months.includes(month)) return;
  getState().month = month;
  saveState();
  renderApp();
}

export function renderApp() {
  renderShell();
  renderRoute(renderApp);
}

window.addEventListener('hashchange', () => {
  document.body.classList.remove('menu-open');
  renderApp();
  document.querySelector('#main').focus({ preventScroll: true });
  window.scrollTo(0, 0);
});
document.addEventListener('click', event => {
  if (event.target.closest('[data-add-transaction]')) openTransactionForm(renderApp);
  if (event.target.closest('#sidebar a')) {
    document.body.classList.remove('menu-open');
    document.querySelector('.more-nav').setAttribute('aria-expanded', 'false');
  }
  if (document.body.classList.contains('menu-open') && event.target.closest('.workspace')) {
    document.body.classList.remove('menu-open');
    document.querySelector('.more-nav').setAttribute('aria-expanded', 'false');
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    const wasOpen = document.body.classList.contains('menu-open');
    document.body.classList.remove('menu-open');
    document.querySelector('.more-nav')?.setAttribute('aria-expanded', 'false');
    if (wasOpen) document.querySelector('.more-nav')?.focus();
  }
  if (event.key === 'Tab' && document.body.classList.contains('menu-open') && matchMedia('(max-width: 760px)').matches) {
    const links = [...document.querySelectorAll('#sidebar .nav-link'), document.querySelector('.more-nav')];
    const index = links.indexOf(document.activeElement);
    event.preventDefault();
    links[(index + (event.shiftKey ? -1 : 1) + links.length) % links.length].focus();
  }
});
renderApp();
