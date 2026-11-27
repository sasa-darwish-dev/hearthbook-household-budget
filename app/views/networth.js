import { debts } from '../data/sample.js';
import { defaultAssets, assetNames, netWorthHistory } from '../data/networth.js';
import { getState, saveState } from '../store.js';
import { money } from '../money.js';
import { heading, panelTitle, toast } from '../lib/ui.js';
import { lineChart } from '../charts/line.js';

function output() {
  const assets = { ...defaultAssets, ...getState().assets };
  const totalAssets = Object.values(assets).reduce((sum, value) => sum + value, 0);
  const liabilities = debts.reduce((sum, debt) => sum + debt.balance, 0);
  const net = totalAssets - liabilities;
  const history = netWorthHistory(net);
  return `<section class="summary-grid planning-stats">
    <article class="summary-card highlight"><div class="summary-label">Household net worth</div><strong>${money(net)}</strong><span class="metric-note">Assets minus liabilities</span></article>
    <article class="summary-card"><div class="summary-label">Since last month</div><strong>${money(net - history.at(-2).value)}</strong><span class="metric-note">October closing comparison</span></article>
    <article class="summary-card"><div class="summary-label">Since last year</div><strong>${money(net - 75400)}</strong><span class="metric-note">November 2025 · ${money(75400)}</span></article>
  </section><section class="panel">${panelTitle('The bigger picture', 'December 2025–November 2026 · illustrative monthly closing values')}
  ${lineChart([{ name: 'Net worth', color: 'var(--green)', values: history.map(point => point.value) }], [history[0].month, history[5].month, history[11].month], { fitRange: true, label: `12-month net worth trend, ending at ${money(net)}. Vertical axis fits the data range.` })}</section>
  <div class="planning-grid"><section class="panel">${panelTitle('What you own', 'Values today · checking is shared with your forecast', `<strong>${money(totalAssets)}</strong>`)}
    <dl class="balance-list">${Object.entries(assetNames).map(([key, name]) => `<div><dt>${name}</dt><dd>${money(assets[key])}</dd></div>`).join('')}</dl><p class="small muted">This household rents: home equity starts at zero. If you own, enter home value minus mortgage here.</p></section>
  <section class="panel">${panelTitle('What you owe', 'Same current balances as the debt payoff plan', `<strong>${money(liabilities)}</strong>`)}
    <dl class="balance-list">${debts.map(debt => `<div><dt>${debt.name}<small>${debt.apr}% APR</small></dt><dd>${money(debt.balance)}</dd></div>`).join('')}</dl><a class="text-link" href="#/debt">Make a debt payoff plan ↗</a></section></div>`;
}

export function render() {
  const assets = { ...defaultAssets, ...getState().assets };
  return `${heading('MORE THAN THIS MONTH', 'See what you’re building.', 'A home for your whole financial picture, through November 26, 2026.')}
    <div id="networth-output" aria-live="polite">${output()}</div>
    <section class="panel"><form id="asset-form" class="planning-form">${panelTitle('Bring your values up to date', 'Editing today’s values changes the final point; earlier illustrative months stay fixed.')}
    <div class="asset-fields">${Object.entries(assetNames).map(([key, name]) => `<label>${name} (${getState().currency})<input name="${key}" type="number" min="0" max="100000000" step="0.01" required value="${assets[key]}"></label>`).join('')}</div>
    <button class="button primary" type="submit">Save asset values</button></form></section>`;
}

export function bind(root) {
  root.querySelector('#asset-form').addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    getState().assets = Object.fromEntries(Object.keys(assetNames).map(key => [key, Number(data.get(key))]));
    saveState();
    root.querySelector('#networth-output').innerHTML = output();
    toast('Asset values saved. Your forecast opening balance is updated too.');
  });
}
