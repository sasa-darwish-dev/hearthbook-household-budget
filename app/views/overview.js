import { months } from '../data/sample.js';
import { getState, totals, categoryTotals, monthBills, toggleBill, referenceDay } from '../store.js';
import { money, monthName, percent, dateLabel } from '../money.js';
import { icon, progress, heading, panelTitle, toast, escapeHtml } from '../lib/ui.js';
import { overviewAlerts } from '../lib/overview-alerts.js';
import { cashFlowBars } from '../charts/bars.js';
import { spendingDonut } from '../charts/donut.js';

export function render() {
  const state = getState();
  const summary = totals();
  const categories = categoryTotals();
  const spending = categories.filter(category => category.id !== 'savings');
  const upcoming = monthBills().filter(bill => !bill.paid);
  const groups = [
    { name: 'Needs', target: 50, color: '#315944', value: categories.filter(category => category.group === 'needs').reduce((sum, category) => sum + category.value, 0) },
    { name: 'Wants', target: 30, color: '#b87557', value: categories.filter(category => category.group === 'wants').reduce((sum, category) => sum + category.value, 0) },
    { name: 'Savings', target: 20, color: '#c09948', value: summary.saved },
  ];
  const topCategory = [...spending].sort((a, b) => b.value - a.value)[0];
  const dining = categories.find(category => category.id === 'dining');
  const diningLimit = state.budgets[state.month].dining;
  const monthShort = monthName(state.month, true);
  return `${heading('THE BIG PICTURE', `${monthName(state.month).split(' ')[0]}, at a glance.`, `${escapeHtml(state.householdName || 'The Morgan household')} · Through ${monthShort} ${referenceDay()} · Two incomes, one team.`, `<button class="button primary" data-add-transaction>${icon('plus')} Add transaction</button>`)}
    <section class="summary-grid" aria-label="Month summary">
      <article class="summary-card"><div class="summary-label">Household income<span class="metric-symbol">↙</span></div><strong>${money(summary.income)}</strong><span class="metric-note">Two incomes. One team.</span></article>
      <article class="summary-card"><div class="summary-label">Spent this month<span class="metric-symbol terracotta">↗</span></div><strong>${money(summary.spent)}</strong><span class="metric-note">${percent(summary.income ? summary.spent / summary.income * 100 : 0)} of household income</span></article>
      <article class="summary-card"><div class="summary-label">Tucked away<span class="metric-symbol ochre">↟</span></div><strong>${money(summary.saved)}</strong><span class="metric-note">${percent(summary.rate)} savings rate</span></article>
      <article class="summary-card highlight"><div class="summary-label">Left to spend${icon('check')}</div><strong>${money(summary.left)}</strong><span class="metric-note">After spending & savings</span></article>
    </section>
    ${overviewAlerts()}
    <div class="overview-main-grid"><section class="panel cash-panel">${panelTitle('The ebb & flow', 'Income, spending & savings · figures below show spending.', '<span class="period-label">LAST 6 MONTHS</span>')}${cashFlowBars(months.map(month => ({ month, ...totals(month) })))}<div class="chart-legend"><span><i class="income-key"></i>Income</span><span><i class="spent-key"></i>Spent</span><span><i class="saved-key"></i>Saved</span></div></section>
    <section class="panel">${panelTitle('Where it all goes', `${monthName(state.month).split(' ')[0]} spending, by envelope.`, '<a class="text-link" href="#/budget" aria-label="View budget envelopes">View budget ↗</a>')}${spendingDonut(spending)}</section></div>
    <div class="overview-bottom-grid"><section class="panel">${panelTitle('Coming up next', `${upcoming.length} unpaid ${upcoming.length === 1 ? 'bill' : 'bills'} this month`, '<a class="text-link" href="#/bills">All bills ↗</a>')}
      ${upcoming.length ? upcoming.slice(0, 3).map(bill => `<div class="bill-mini"><div class="date-chip"><span>${monthShort.toUpperCase()}</span><strong>${bill.day}</strong></div><div class="bill-info"><strong>${bill.short}</strong><span class="muted small">${bill.autopay ? 'Autopay scheduled' : 'A little reminder'}</span></div><strong>${money(bill.amount)}</strong><button class="icon-button paid-button" data-pay="${bill.id}" aria-label="Mark ${bill.short} paid">${icon('check')}</button></div>`).join('') : '<div class="all-clear">✓ All bills are paid. One less thing on your mind.</div>'}
      <div class="panel-foot"><span>Still to set aside</span><strong>${money(upcoming.reduce((sum, bill) => sum + bill.amount, 0))}</strong></div>
    </section><section class="panel">${panelTitle('Good things take tending', 'Your family’s savings goals.', '<a class="text-link" href="#/goals">All goals ↗</a>')}
      <div class="mini-goals">${state.goals.map(goal => `<a href="#/goals" class="mini-goal"><div class="mini-goal-heading"><span class="goal-symbol" style="color:${goal.color}">${icon(goal.icon)}</span><span>${goal.name}</span><strong>${Math.round(goal.saved / goal.target * 100)}%</strong></div>${progress(goal.saved / goal.target * 100, goal.color)}<div class="mini-goal-amount"><strong>${money(goal.saved)}</strong><span>of ${money(goal.target)}</span></div></a>`).join('')}</div></section></div>
    <div class="overview-lower-grid"><section class="panel balance-check">${panelTitle('A simple balance check', '50 / 30 / 20 is a guide, not a grade.', '<a class="text-link" href="#/guide">How it works ↗</a>')}<div class="balance-groups">${groups.map(group => {
      const share = summary.income ? group.value / summary.income * 100 : 0;
      return `<div><div class="row-between"><strong>${group.name}</strong><span>${percent(share)}</span></div>${progress(share, group.color)}<span class="tiny muted">${money(group.value)} · guide ${group.target}%</span></div>`;
    }).join('')}</div></section><section class="insight-panel"><p class="eyebrow">A FEW THINGS TO NOTICE</p><h2>This month, in plain English.</h2><ul class="insight-list"><li><strong>${money(Math.abs(summary.left))}</strong> ${summary.left >= 0 ? 'remains after spending and savings' : 'more has gone out than come in'}.</li><li><strong>${topCategory.name}</strong> is your largest envelope at ${money(topCategory.value)}.</li><li>Dining out is <strong>${money(Math.abs(diningLimit - dining.value))} ${dining.value <= diningLimit ? 'under' : 'over'}</strong> its ${money(diningLimit)} plan.</li></ul></section></div>
    <p class="data-note">A practice book for a real-life rhythm. All Morgan household figures are illustrative; current balances are through ${dateLabel(`${state.month}-${String(referenceDay()).padStart(2, '0')}`, { month: 'long', day: 'numeric', year: 'numeric' })}.</p>`;
}

export function bind(root, refresh) {
  root.querySelectorAll('[data-pay]').forEach(button => button.addEventListener('click', () => {
    toggleBill(button.dataset.pay);
    refresh();
    toast('Bill marked paid. Your ledger is up to date.');
  }));
}
