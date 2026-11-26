import { getState, totals, categoryTotals, envelopeLimit, saveState } from '../store.js';
import { money, monthName } from '../money.js';
import { heading, progress, icon } from '../lib/ui.js';

function envelopeCards() {
  const state = getState();
  return categoryTotals().map(category => {
    const limit = envelopeLimit(category.id);
    const remaining = limit - category.value;
    const ratio = limit ? category.value / limit * 100 : category.value ? 100 : 0;
    return `<article class="envelope-card ${remaining < 0 ? 'over-budget' : ''}" data-envelope="${category.id}">
      <div class="envelope-heading"><span class="category-symbol" style="color:${category.color}">${category.symbol}</span><h2>${category.name}</h2><span class="envelope-status">${remaining < 0 ? 'Over plan' : 'On track'}</span></div>
      <div class="envelope-values"><strong>${money(category.value)}</strong><span>of <b data-limit-label>${money(limit)}</b></span><label class="limit-field" for="limit-${category.id}"><span>Limit · ${state.currency}</span><input id="limit-${category.id}" aria-label="${category.name} monthly limit in ${state.currency}" data-limit="${category.id}" type="number" inputmode="decimal" min="0" max="1000000" step="0.01" value="${state.budgets[state.month][category.id]}"></label></div>
      <div data-progress>${progress(ratio, remaining < 0 ? 'var(--terracotta)' : category.color)}</div><p class="remaining-label" aria-live="polite">${money(Math.abs(remaining))} ${remaining < 0 ? 'over the envelope' : 'left in the envelope'}</p>${state.rollover ? `<span class="rollover-note tiny muted">+ ${money(limit - state.budgets[state.month][category.id])} carried from earlier months</span>` : ''}
    </article>`;
  }).join('');
}

function assignedSummary() {
  const state = getState();
  const allocated = Object.values(state.budgets[state.month]).reduce((sum, limit) => sum + limit, 0);
  const income = totals().income;
  const unassigned = income - allocated;
  return `<div><span class="eyebrow">GIVE EVERY DOLLAR A HOME</span><h2>${money(Math.abs(unassigned))} <em>${unassigned < 0 ? 'overassigned' : unassigned === 0 ? '— all assigned' : 'still unassigned'}</em></h2><p>${money(income)} income − ${money(allocated)} planned across 12 envelopes</p></div><span class="assignment-mark">${icon(unassigned === 0 ? 'check' : 'budget')}</span>`;
}

export function render() {
  return `${heading('A PLAN WITH ROOM TO LIVE', 'A place for every dollar.', `Shape your ${monthName(getState().month).split(' ')[0]} envelopes. Adjust a limit and see the balance change.`)}
    <section class="assignment-banner" id="assignment-summary" aria-live="polite">${assignedSummary()}</section><div class="section-toolbar"><p class="muted small">Spending and savings both have a home here.</p><label class="toggle-label"><input type="checkbox" role="switch" id="rollover-toggle" ${getState().rollover ? 'checked' : ''}><span>Carry unused money forward</span></label></div><p class="small muted rollover-explainer">Rollover adds positive unused balances from earlier sample months to each envelope. The unassigned counter uses this month’s new income and base limits only.</p><section class="envelope-grid" aria-label="Editable budget envelopes">${envelopeCards()}</section>`;
}

export function bind(root) {
  root.querySelector('#rollover-toggle').addEventListener('change', event => {
    getState().rollover = event.target.checked;
    saveState();
    root.querySelector('.envelope-grid').innerHTML = envelopeCards();
  });
  root.querySelector('.envelope-grid').addEventListener('input', event => {
    const id = event.target.dataset.limit;
    if (!id || !event.target.checkValidity() || event.target.value === '') return;
    const state = getState();
    state.budgets[state.month][id] = Math.round(Number(event.target.value) * 100) / 100;
    saveState();
    const category = categoryTotals().find(item => item.id === id);
    const limit = envelopeLimit(id);
    const remaining = limit - category.value;
    const card = event.target.closest('.envelope-card');
    card.classList.toggle('over-budget', remaining < 0);
    card.querySelector('[data-limit-label]').textContent = money(limit);
    card.querySelector('[data-progress]').innerHTML = progress(limit ? category.value / limit * 100 : category.value ? 100 : 0, remaining < 0 ? 'var(--terracotta)' : category.color);
    card.querySelector('.remaining-label').textContent = `${money(Math.abs(remaining))} ${remaining < 0 ? 'over the envelope' : 'left in the envelope'}`;
    card.querySelector('.envelope-status').textContent = remaining < 0 ? 'Over plan' : 'On track';
    root.querySelector('#assignment-summary').innerHTML = assignedSummary();
  });
}
