import { getState, saveState } from '../store.js';
import { forecast } from '../lib/forecast-sim.js';
import { money, dateLabel } from '../money.js';
import { heading, panelTitle, escapeHtml } from '../lib/ui.js';

let skipDining = false;
let expense = 0;

function chart(plan) {
  const min = Math.min(0, plan.low.balance, plan.cushion);
  const max = Math.max(plan.cushion, ...plan.days.map(day => day.balance)) * 1.08 + 1;
  const x = index => 78 + index / 60 * 590;
  const y = value => 230 - (value - min) / (max - min) * 200;
  const lowIndex = plan.days.indexOf(plan.low);
  return `<div class="line-chart forecast-chart"><svg viewBox="0 0 700 280" role="img" aria-label="60-day checking forecast. Low point ${escapeHtml(money(plan.low.balance))} on ${dateLabel(plan.low.date)}.">
    <path d="M78 ${y(plan.cushion)}H668" stroke="var(--terracotta)" stroke-dasharray="5 5"/><text x="660" y="${y(plan.cushion) - 7}" text-anchor="end">Cushion ${money(plan.cushion)}</text>
    <path d="M${plan.days.map((day, index) => `${x(index)},${y(day.balance)}`).join(' L')} L668,230 L78,230Z" fill="var(--green-soft)" opacity=".55"/>
    ${[0, 0.25, 0.5, 0.75, 1].map(fraction => {
      const value = min + (max - min) * fraction;
      return `<line class="grid-line" x1="78" x2="668" y1="${y(value)}" y2="${y(value)}"/><text x="68" y="${y(value) + 4}" text-anchor="end">${money(value)}</text>`;
    }).join('')}
    <polyline points="${plan.days.map((day, index) => `${x(index)},${y(day.balance)}`).join(' ')}" fill="none" stroke="var(--green)" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="${x(lowIndex)}" cy="${y(plan.low.balance)}" r="6" fill="var(--terracotta)" stroke="var(--surface)" stroke-width="2"/>
    ${[0, 15, 30, 45, 60].map(index => `<text x="${x(index)}" y="262" text-anchor="middle">${dateLabel(plan.days[index].date)}</text>`).join('')}
    </svg></div>`;
}

function output() {
  const plan = forecast(getState(), { skipDining, expense });
  return `<section class="summary-grid planning-stats" aria-label="Forecast results">
    <article class="summary-card highlight"><div class="summary-label">Safe to spend / day</div><strong>${money(plan.safeDaily)}</strong><span class="metric-note">Until ${dateLabel(plan.nextPayday)} · after bills & cushion</span></article>
    <article class="summary-card"><div class="summary-label">Lowest projected balance</div><strong>${money(plan.low.balance)}</strong><span class="metric-note">Marked on chart · ${dateLabel(plan.low.date)}</span></article>
    <article class="summary-card"><div class="summary-label">Typical variable spending</div><strong>${money(plan.daily, 2)}</strong><span class="metric-note">Per day · August–October average</span></article>
  </section>
  <section class="panel forecast-paper">${panelTitle('The next 60 days', `Opening checking ${money(plan.opening)} · November 26, 2026`, `<span class="status-chip ${plan.low.balance < plan.cushion ? 'warning' : ''}">${plan.low.balance < plan.cushion ? 'Below cushion' : 'Cushion protected'}</span>`)}${chart(plan)}
    <p class="small muted">Low point: <strong>${money(plan.low.balance)} on ${dateLabel(plan.low.date)}</strong>. ${plan.low.balance < plan.cushion ? `${money(plan.cushion - plan.low.balance)} below your cushion. Consider reducing spending before then.` : 'Your projected balance stays above the cushion.'}</p></section>
  <section class="panel">${panelTitle('What happens next', 'Next 10 dated events · balances before that day’s variable spending')}
    <ol class="event-list">${plan.events.slice(0, 10).map(event => `<li><time datetime="${event.date}">${dateLabel(event.date)}</time><div><strong>${escapeHtml(event.name)}</strong><span>${event.type}</span></div><div class="event-money"><strong>${event.amount > 0 ? '+' : '−'}${money(Math.abs(event.amount))}</strong><span>Balance ${money(event.balance)}</span></div></li>`).join('')}</ol></section>`;
}

export function render() {
  return `${heading('LOOK A LITTLE AHEAD', 'A steadier path to payday.', 'Your checking balance, day by day. Make a little room before life happens.', '<a class="button secondary" href="#/paycheck">Plan a paycheck ↗</a>')}
    <section class="panel planning-controls"><label>Keep a checking cushion (${getState().currency})<input id="forecast-cushion" type="number" min="0" max="1000000" step="1" value="${getState().cushion ?? 1000}"></label>
    <label class="check-label"><input id="skip-dining" type="checkbox" ${skipDining ? 'checked' : ''}> What if we skip dining out?</label>
    <label>Add a one-off expense tomorrow (${getState().currency})<input id="forecast-expense" type="number" min="0" max="1000000" step="0.01" value="${expense}"></label></section>
    <div id="forecast-output" aria-live="polite">${output()}</div>
    <aside class="help-strip"><p><strong>A planning estimate.</strong> Repeats Alex’s and Jamie’s latest regular paychecks on the 1st and 15th. All listed bills are reserved, including manual payments. Variable spending includes card purchases and non-bill debt payments; savings transfers and new income are excluded from the spending average. Future savings transfers are not projected. Balances are illustrative and independent of the month selector.</p></aside>`;
}

export function bind(root) {
  const update = () => { root.querySelector('#forecast-output').innerHTML = output(); };
  root.querySelector('#forecast-cushion').addEventListener('input', event => {
    if (!event.target.checkValidity() || event.target.value === '') return;
    getState().cushion = Number(event.target.value);
    saveState();
    update();
  });
  root.querySelector('#skip-dining').addEventListener('change', event => { skipDining = event.target.checked; update(); });
  root.querySelector('#forecast-expense').addEventListener('input', event => {
    if (!event.target.checkValidity() || event.target.value === '') return;
    expense = Number(event.target.value);
    update();
  });
}
