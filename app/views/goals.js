import { getState, saveState, newId, referenceDay } from '../store.js';
import { money } from '../money.js';
import { heading, icon, progress, toast } from '../lib/ui.js';

function finishDate(goal, monthly) {
  if (goal.saved >= goal.target) return 'You’ve made it!';
  if (monthly <= 0) return 'Set a monthly amount to make a plan';
  const months = Math.ceil((goal.target - goal.saved) / monthly);
  const date = new Date(2026, 10 + months, 26);
  return `${date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })} · ${months} months away`;
}

export function render() {
  const goals = getState().goals;
  const saved = goals.reduce((sum, goal) => sum + goal.saved, 0);
  return `${heading('FOR THE THINGS THAT MATTER', 'Little by little, a life takes shape.', 'A cushion for the unexpected. A summer to remember. A future to look forward to.')}
    <div class="goal-summary"><div>${icon('leaf')}<span>Across your four family goals</span><strong>${money(saved)} <em>and growing</em></strong></div><p>These are lifetime balances as of November 26, 2026, plus your contributions. The month selector chooses where new contributions are recorded.</p></div>
    <section class="goals-grid">${goals.map((goal, index) => `<article class="goal-card"><div class="goal-art goal-art-${index}" aria-hidden="true"><span class="art-orbit"></span><span class="art-line"></span>${icon(goal.icon)}<span class="goal-number">0${index + 1} / SOMETHING WORTH SAVING FOR</span></div><div class="goal-card-content"><p class="eyebrow">${goal.note}</p><h2>${goal.name}</h2><div class="goal-amount"><strong>${money(goal.saved)}</strong><span>of ${money(goal.target)}</span><b>${Math.min(100, Math.round(goal.saved / goal.target * 100))}%</b></div>${progress(goal.saved / goal.target * 100, goal.color)}
      <div class="what-if"><label for="monthly-${goal.id}"><span>What if we save monthly?</span><strong id="monthly-value-${goal.id}">${money(goal.monthly)}</strong></label><input id="monthly-${goal.id}" type="range" min="0" max="2000" step="25" value="${goal.monthly}" data-goal-slider="${goal.id}"><p class="small muted">At this pace: <strong class="finish-date" id="finish-${goal.id}" aria-live="polite">${finishDate(goal, goal.monthly)}</strong></p></div>
      <form class="contribute-form" data-contribute="${goal.id}"><label class="sr-only" for="contribution-${goal.id}">Contribution to ${goal.name} (${getState().currency})</label><input id="contribution-${goal.id}" type="number" min="0.01" max="${Math.max(0.01, goal.target - goal.saved)}" step="0.01" placeholder="Amount" inputmode="decimal" name="amount" required ${goal.saved >= goal.target ? 'disabled' : ''}><button class="button secondary" ${goal.saved >= goal.target ? 'disabled' : ''}>${icon('plus')} Contribute</button></form></div></article>`).join('')}</section>
    <aside class="help-strip">${icon('guide')}<p><strong>Try a future on for size.</strong> Sliders are what-if estimates: no interest, investment growth, or automatic transfers. Contributions add a savings entry to the selected month and update your goal balance. Goal balances already include the illustrative ledger’s scheduled savings.</p></aside>`;
}

export function bind(root, refresh) {
  root.querySelectorAll('[data-goal-slider]').forEach(slider => slider.addEventListener('input', () => {
    const goal = getState().goals.find(item => item.id === slider.dataset.goalSlider);
    root.querySelector(`#monthly-value-${goal.id}`).textContent = money(Number(slider.value));
    root.querySelector(`#finish-${goal.id}`).textContent = finishDate(goal, Number(slider.value));
  }));
  root.querySelectorAll('[data-contribute]').forEach(form => form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const amount = Math.round(Number(new FormData(form).get('amount')) * 100) / 100;
    const state = getState();
    const goal = state.goals.find(item => item.id === form.dataset.contribute);
    if (!Number.isFinite(amount) || amount <= 0 || amount > goal.target - goal.saved + 0.001) return;
    goal.saved = Math.round((goal.saved + amount) * 100) / 100;
    state.transactions.push({
      id: newId(), date: `${state.month}-${String(referenceDay()).padStart(2, '0')}`,
      merchant: `Contribution · ${goal.name}`, amount, category: 'savings',
      account: 'Savings account', goalId: goal.id, goalContribution: true,
    });
    saveState();
    refresh();
    toast(`${money(amount)} closer to ${goal.name.toLowerCase()}.`);
  }));
}
