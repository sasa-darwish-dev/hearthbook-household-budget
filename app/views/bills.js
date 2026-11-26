import { getState, monthBills, toggleBill, referenceDay } from '../store.js';
import { money, monthName } from '../money.js';
import { heading, panelTitle, icon, toast } from '../lib/ui.js';

export function render() {
  const state = getState();
  const bills = monthBills();
  const pending = bills.filter(bill => !bill.paid);
  const currentDay = referenceDay();
  const [year, month] = state.month.split('-').map(Number);
  const firstWeekday = new Date(year, month - 1, 1).getDay();
  const days = new Date(year, month, 0).getDate();
  const dueSoon = pending.filter(bill => bill.day >= currentDay && bill.day <= currentDay + 7);
  const overdue = pending.filter(bill => bill.day < currentDay);
  return `${heading('ONE LESS THING TO REMEMBER', 'Keep the lights on. And the calm.', 'A simple rhythm for the bills that keep your home running.')}
    <div class="three-stats"><article><span>Total monthly bills</span><strong>${money(bills.reduce((sum, bill) => sum + bill.amount, 0))}</strong><small>8 recurring household bills</small></article><article><span>Still to pay</span><strong>${money(pending.reduce((sum, bill) => sum + bill.amount, 0))}</strong><small>${pending.length} unpaid · ${overdue.length} overdue</small></article><article><span>Due in the next 7 days</span><strong>${money(dueSoon.reduce((sum, bill) => sum + bill.amount, 0))}</strong><small>From ${monthName(state.month, true)} ${currentDay} · sample timeline</small></article></div>
    <div class="bills-layout"><section class="panel calendar-panel">${panelTitle(monthName(state.month), 'Your household’s monthly rhythm.', '<span class="badge">● Bill day</span>')}<div class="calendar-weekdays" aria-hidden="true">${['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map(day => `<span>${day}</span>`).join('')}</div><div class="calendar-grid" role="list" aria-label="Bill calendar for ${monthName(state.month)}">${Array.from({ length: firstWeekday }, () => '<div class="calendar-blank" aria-hidden="true"></div>').join('')}${Array.from({ length: days }, (_, index) => {
      const day = index + 1;
      const todayBills = bills.filter(bill => bill.day === day);
      return `<div role="listitem" class="calendar-day ${day === currentDay ? 'today' : ''} ${todayBills.length ? 'has-bill' : ''}"><span class="day-number">${day}</span>${todayBills.map(bill => `<button class="calendar-bill ${bill.paid ? 'is-paid' : ''}" data-bill="${bill.id}" aria-label="${bill.short}, ${money(bill.amount)}, ${bill.paid ? 'paid, mark unpaid' : 'unpaid, mark paid'}"><span>${bill.paid ? '✓ ' : ''}${bill.short}</span><strong>${money(bill.amount)}</strong></button>`).join('')}</div>`;
    }).join('')}</div><p class="tiny muted calendar-tip">Select a bill to mark it paid or unpaid. Paid bills are also recorded in your ledger.</p></section>
    <section class="panel bill-list-panel">${panelTitle('The monthly checklist', 'Autopay flags are reminders, not bank connections.')}<div class="bill-list">${bills.map(bill => `<div class="bill-list-item ${bill.paid ? 'is-paid' : ''}"><button class="bill-checkbox ${bill.paid ? 'checked' : ''}" data-bill="${bill.id}" aria-pressed="${bill.paid}" aria-label="${bill.short}: mark ${bill.paid ? 'unpaid' : 'paid'}">${bill.paid ? icon('check') : ''}</button><div class="bill-info"><strong>${bill.short}</strong><span class="small muted">${monthName(state.month, true)} ${bill.day}${bill.autopay ? ' · Autopay' : ' · Manual'}${!bill.paid && bill.day < currentDay ? ' · Overdue' : !bill.paid && bill.day <= currentDay + 7 ? ' · Due soon' : ''}</span></div><div class="bill-amount"><strong>${money(bill.amount)}</strong><span class="tiny ${bill.paid ? 'positive' : 'muted'}">${bill.paid ? 'Paid & settled' : 'To pay'}</span></div></div>`).join('')}</div></section></div>`;
}

export function bind(root, refresh) {
  root.querySelectorAll('[data-bill]').forEach(button => button.addEventListener('click', () => {
    toggleBill(button.dataset.bill);
    refresh();
    toast('Bill status and ledger updated together.');
  }));
}
