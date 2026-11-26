import { debts } from '../data/sample.js';
import { money } from '../money.js';
import { heading, panelTitle, icon } from '../lib/ui.js';
import { simulatePayoff } from '../lib/debt-sim.js';
import { lineChart } from '../charts/line.js';

let extraPayment = 250;
let method = 'avalanche';
let expanded = false;

function payoffDate(months) {
  return new Date(2026, 10 + months, 26).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function payoffPlans() {
  const snowball = simulatePayoff(debts, extraPayment, 'snowball');
  const avalanche = simulatePayoff(debts, extraPayment, 'avalanche');
  const chosen = method === 'snowball' ? snowball : avalanche;
  const baseline = simulatePayoff(debts, 0, method);
  return { snowball, avalanche, chosen, baseline };
}

function chartMarkup({ snowball, avalanche, baseline, chosen }) {
  const maxMonths = Math.max(snowball.months, avalanche.months);
  let snowballInterest = 0;
  let avalancheInterest = 0;
  const interestGap = [0];
  for (let month = 0; month < maxMonths; month++) {
    snowballInterest += snowball.schedule[month]?.interest || 0;
    avalancheInterest += avalanche.schedule[month]?.interest || 0;
    interestGap.push(Math.round((snowballInterest - avalancheInterest) * 100) / 100);
  }
  const timeLabels = ['Today', `Month ${Math.round(maxMonths / 2)}`, `Month ${maxMonths}`];
  return `${panelTitle('Two paths to a lighter load', 'Balance remaining · same payment budget.', `<span class="badge">${baseline.months - chosen.months} months sooner</span>`)}<p class="selected-method" aria-live="polite"><strong>Selected: ${method === 'avalanche' ? 'Avalanche' : 'Snowball'}</strong><span>${chosen.months} payments · debt-free ${payoffDate(chosen.months)}</span></p>${lineChart([
      { name: 'Avalanche · solid', color: '#315944', values: avalanche.balances, weight: 5, endpoint: `Avalanche · ${payoffDate(avalanche.months)}`, endpointOffset: 42 },
      { name: 'Snowball · dashed', color: '#bf7054', values: snowball.balances, weight: 2.5, dashed: true, endpoint: `Snowball · ${payoffDate(snowball.months)}`, endpointOffset: 18 },
    ], timeLabels, { height: 190, label: `Debt balance over time. Avalanche pays off in ${avalanche.months} months with ${money(avalanche.interest)} interest. Snowball pays off in ${snowball.months} months with ${money(snowball.interest)} interest. Close paths are drawn as a wide solid line with a narrow dashed line above it.` })}<div class="interest-gap"><div class="row-between"><h3>Snowball’s extra interest, accumulated</h3><strong>${money(interestGap.at(-1), 2)}</strong></div>${lineChart([{ name: 'Snowball interest minus avalanche interest', color: '#bf7054', values: interestGap, weight: 2 }], timeLabels, { compact: true, hideLegend: true, label: `Cumulative interest difference: snowball minus avalanche. Final additional interest ${money(interestGap.at(-1), 2)}.` })}<p class="tiny muted">${interestGap.every(value => value === 0) ? 'At this payment amount, both methods have the same interest cost.' : 'The balances track closely. This dollar difference makes the interest trade-off visible.'}</p></div>`;
}

function resultsMarkup({ snowball, avalanche, chosen, baseline }) {
  const rows = expanded ? chosen.schedule : chosen.schedule.slice(0, 4);
  return `<div class="payoff-results" aria-live="polite"><article><span>Debt-free by</span><strong>${payoffDate(chosen.months)}</strong><small>${chosen.months} monthly payments</small></article><article><span>Interest saved</span><strong class="positive">${money(Math.max(0, baseline.interest - chosen.interest))}</strong><small>vs. no extra payment, same method</small></article><article><span>Total interest</span><strong>${money(chosen.interest)}</strong><small>${money(chosen.monthlyBudget)} monthly payment budget</small></article></div>
    <div class="debt-detail-grid"><section class="panel payoff-milestones">${panelTitle('One debt lighter', 'Payoff dates, in your selected method’s order.')}<table><thead><tr><th>Debt</th><th class="numeric">Avalanche</th><th class="numeric">Snowball</th></tr></thead><tbody>${chosen.milestones.map(item => `<tr><td>${item.name}</td><td class="numeric ${method === 'avalanche' ? 'positive' : 'muted'}">${payoffDate(avalanche.milestones.find(milestone => milestone.id === item.id).month)}</td><td class="numeric ${method === 'snowball' ? 'positive' : 'muted'}">${payoffDate(snowball.milestones.find(milestone => milestone.id === item.id).month)}</td></tr>`).join('')}</tbody></table><p class="small muted">Keep the payment steady as each balance disappears.</p></section>
    <section class="panel schedule-panel">${panelTitle('One month at a time', `${method === 'snowball' ? 'Snowball' : 'Avalanche'} · ${expanded ? 'full schedule' : 'first four payments'}`)}<div class="table-scroll"><table><thead><tr><th>Payment month</th><th class="numeric">Payment</th><th class="numeric">Interest</th><th class="numeric">Balance left</th></tr></thead><tbody>${rows.map(row => `<tr><td>${payoffDate(row.month)}</td><td class="numeric">${money(row.payment, 2)}</td><td class="numeric muted">${money(row.interest, 2)}</td><td class="numeric">${money(row.balance, 2)}</td></tr>`).join('')}</tbody></table></div>${chosen.months > 4 ? `<button id="expand-schedule" class="button secondary">${expanded ? 'Show first four months' : `Show full schedule · ${chosen.months} months`}</button>` : ''}</section></div>`;
}

export function render() {
  const plans = payoffPlans();
  return `${heading('A LIGHTER LOAD AHEAD', 'Make a plan. Find your momentum.', 'Two ways forward. One goal: more of your money, back in your life.')}
    <section class="debt-cards" aria-label="Illustrative debt balances">${debts.map(debt => `<article><span class="small muted">${debt.type}</span><h2>${debt.name}</h2><strong>${money(debt.balance)}</strong><div><span>${debt.apr}% APR</span><span>${money(debt.minimum)} / mo min.</span></div></article>`).join('')}</section>
    <div class="payoff-workbench"><section class="panel payoff-controls"><div><p class="eyebrow">CHOOSE YOUR APPROACH</p><fieldset class="segmented"><legend class="sr-only">Payoff method</legend><label><input type="radio" name="payoff-method" value="avalanche" ${method === 'avalanche' ? 'checked' : ''}><span>Avalanche</span></label><label><input type="radio" name="payoff-method" value="snowball" ${method === 'snowball' ? 'checked' : ''}><span>Snowball</span></label></fieldset><p class="small muted" id="method-description">${method === 'avalanche' ? 'Highest interest first. Usually the lowest overall cost.' : 'Smallest balance first. Early wins can build motivation.'}</p></div><div class="extra-control"><label for="extra-payment"><span>Extra each month</span><strong id="extra-value">${money(extraPayment)}</strong></label><input id="extra-payment" type="range" min="0" max="1500" step="25" value="${extraPayment}"><div class="range-ends"><span>${money(0)}</span><span>${money(1500)}</span></div></div><p class="small muted">${money(debts.reduce((sum, debt) => sum + debt.minimum, 0))} in minimums + your extra payment. Freed minimums roll forward.</p></section><section class="panel debt-chart-panel" id="payoff-chart">${chartMarkup(plans)}</section></div>
    <div id="payoff-output">${resultsMarkup(plans)}</div><aside class="help-strip">${icon('guide')}<p><strong>A plan, not a promise.</strong> Illustrative November 26, 2026 balances, independent of the month selector. Fixed APRs, monthly interest before payment, no new charges or fees, and a constant payment budget. Actual lender calculations and dates may differ.</p></aside>`;
}

export function bind(root) {
  function update() {
    const plans = payoffPlans();
    root.querySelector('#payoff-chart').innerHTML = chartMarkup(plans);
    root.querySelector('#payoff-output').innerHTML = resultsMarkup(plans);
  }
  root.querySelector('#extra-payment').addEventListener('input', event => {
    extraPayment = Number(event.target.value);
    root.querySelector('#extra-value').textContent = money(extraPayment);
    update();
  });
  root.querySelectorAll('[name="payoff-method"]').forEach(input => input.addEventListener('change', () => {
    method = input.value;
    root.querySelector('#method-description').textContent = method === 'avalanche' ? 'Highest interest first. Usually the lowest overall cost.' : 'Smallest balance first. Early wins can build motivation.';
    update();
  }));
  root.querySelector('#payoff-output').addEventListener('click', event => {
    if (!event.target.closest('#expand-schedule')) return;
    expanded = !expanded;
    update();
  });
}
