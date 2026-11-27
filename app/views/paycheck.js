import { categories, sampleToday } from '../data/sample.js';
import { getState, saveState } from '../store.js';
import { forecast } from '../lib/forecast-sim.js';
import { money, dateLabel } from '../money.js';
import { heading, panelTitle, escapeHtml, toast } from '../lib/ui.js';

let selected = '';
function suggestedSplit(amount) {
  const state = getState();
  const limits = state.budgets[state.month];
  const total = categories.reduce((sum, category) => sum + limits[category.id], 0);
  const paycheckCents = Math.round(amount * 100);
  let left = paycheckCents;
  return Object.fromEntries(categories.map((category, index) => {
    // Assign the rounding remainder to the last envelope so every cent reconciles.
    const cents = index === categories.length - 1 ? left
      : Math.floor(paycheckCents * (total ? limits[category.id] / total : 1 / categories.length));
    left -= cents;
    return [category.id, (cents / 100).toFixed(2)];
  }));
}

function paydays() {
  const events = forecast(getState()).events.filter(event => event.type === 'Paycheck');
  return [...new Set(events.map(event => event.date))].map(date => ({
    date,
    amount: events.filter(event => event.date === date).reduce((sum, event) => sum + event.amount, 0),
    earners: events.filter(event => event.date === date),
  }));
}

export function render() {
  const state = getState();
  const checks = paydays();
  if (!checks.some(check => check.date === selected)) selected = checks[0].date;
  const check = checks.find(item => item.date === selected);
  const next = checks.find(item => item.date > selected)?.date;
  const upcoming = forecast(state).events.filter(event => event.amount < 0 && event.date >= selected && (!next || event.date < next));
  const saved = state.allocations?.[selected];
  const values = saved?.values || suggestedSplit(check.amount);
  return `${heading('GIVE EVERY PAYCHECK A PURPOSE', 'Payday, with a plan.', 'Bring both incomes together, then set each envelope up for the days ahead.')}
    <div class="planning-grid paycheck-layout"><section class="panel"><label class="planning-form">Choose a combined payday<select id="payday">${checks.slice(0, -1).map(item => `<option value="${item.date}" ${selected === item.date ? 'selected' : ''}>${dateLabel(item.date)} · ${money(item.amount)}</option>`).join('')}</select></label>
      <div class="payday-breakdown">${check.earners.map(earner => `<div class="row-between"><span>${escapeHtml(earner.name)}</span><strong>${money(earner.amount)}</strong></div>`).join('')}</div>
      <div class="allocation-total"><span>Still to allocate</span><strong id="unallocated" aria-live="polite"></strong><small id="allocation-status"></small></div>
      <button class="button secondary" id="split-plan">Split by plan</button><p class="small muted">Proportional to ${state.month} envelope limits. Adjust for bills before saving.</p>
      <hr><h2>Bills before next payday</h2><p class="small muted">${dateLabel(selected)}–${dateLabel(next || forecast(state).days.at(-1).date)} · ${money(upcoming.reduce((sum, event) => sum - event.amount, 0))} to reserve</p>
      <ol class="event-list compact-events">${upcoming.map(event => `<li><time>${dateLabel(event.date)}</time><div><strong>${escapeHtml(event.name)}</strong><span>${event.type}</span></div><strong>${money(-event.amount)}</strong></li>`).join('') || '<li>No listed bills fall in this pay period.</li>'}</ol>
    </section><section class="panel"><form id="allocation-form" class="planning-form">${panelTitle('Fill your envelopes', saved ? 'Saved plan loaded. Edit and save to replace it.' : 'Suggested split · based on your budget. Edit any amount, then save.')}
      <div class="allocation-fields">${categories.map(category => `<label for="allocate-${category.id}"><span>${category.name}<small>Monthly plan ${money(state.budgets[state.month][category.id])}</small></span><input id="allocate-${category.id}" name="${category.id}" type="number" inputmode="decimal" min="0" max="1000000" step="0.01" required value="${values[category.id] ?? 0}"></label>`).join('')}</div>
      <p id="save-plan-result" role="status"></p><button class="button primary" type="submit">Save paycheck allocation</button></form></section></div>
    <p class="data-note">Future pay repeats the latest regular income in the sample ledger, as of ${dateLabel(sampleToday)}. Saving reserves a plan; it does not create transactions or change envelope limits.</p>`;
}

export function bind(root, refresh) {
  const check = paydays().find(item => item.date === selected);
  const form = root.querySelector('#allocation-form');
  const inputs = [...form.querySelectorAll('input')];
  function update() {
    const allocated = inputs.reduce((sum, input) => sum + Number(input.value || 0), 0);
    const remaining = Math.round((check.amount - allocated) * 100) / 100;
    root.querySelector('#unallocated').textContent = money(remaining, 2);
    root.querySelector('#allocation-status').textContent = remaining < 0 ? 'Overallocated — reduce an envelope to save.' : remaining === 0 ? 'Every dollar has a place.' : 'You can save some money unallocated.';
    return remaining;
  }
  update();
  form.addEventListener('input', update);
  root.querySelector('#payday').addEventListener('change', event => { selected = event.target.value; refresh(); });
  root.querySelector('#split-plan').addEventListener('click', () => {
    const values = suggestedSplit(check.amount);
    inputs.forEach(input => { input.value = values[input.name]; });
    update();
    root.querySelector('#save-plan-result').textContent = 'Split applied. Review the envelopes, then save.';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (update() < 0) {
      root.querySelector('#save-plan-result').textContent = 'This plan exceeds your paycheck. Reduce the allocation first.';
      return;
    }
    const state = getState();
    state.allocations ||= {};
    state.allocations[selected] = { amount: check.amount, month: state.month, values: Object.fromEntries(inputs.map(input => [input.name, Number(input.value)])) };
    saveState();
    root.querySelector('#save-plan-result').textContent = `Allocation saved for ${dateLabel(selected)}.`;
    toast('Paycheck plan saved on this device.');
  });
}
