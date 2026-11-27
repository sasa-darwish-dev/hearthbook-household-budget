import { bills, billForMonth, sampleToday } from '../data/sample.js';

const cents = value => Math.round(value * 100) / 100;
export const shiftDate = (date, days) => {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
};

export function paycheckPattern(transactions, day = 15) {
  // Repeat the latest ordinary payday for each earner, excluding the project bonus.
  return ['Alex · design studio', 'Jamie · community hospital'].map(merchant => ({
    merchant,
    amount: [...transactions].filter(row => row.category === 'income' && row.merchant === merchant && Number(row.date.slice(-2)) === day)
      .sort((a, b) => b.date.localeCompare(a.date))[0]?.amount || 0,
  }));
}

export function forecast(state, options = {}) {
  const start = options.start || sampleToday;
  const cushion = options.cushion ?? state.cushion ?? 1000;
  const opening = options.opening ?? state.assets?.checking ?? 3860;
  const endHistory = new Date(`${start.slice(0, 7)}-01T12:00:00Z`);
  endHistory.setUTCMonth(endHistory.getUTCMonth() - 3);
  const historyStart = endHistory.toISOString().slice(0, 10);
  const historyEnd = `${start.slice(0, 7)}-01`;
  const historyDays = Math.round((Date.parse(historyEnd) - Date.parse(historyStart)) / 86400000);
  const variable = state.transactions.filter(row => row.date >= historyStart && row.date < historyEnd
    && !row.billId && !['income', 'savings'].includes(row.category));
  const daily = variable.filter(row => !options.skipDining || row.category !== 'dining')
    .reduce((sum, row) => sum + row.amount, 0) / historyDays;
  let balance = opening;
  const days = [{ date: start, balance: cents(balance) }];
  const events = [];
  for (let index = 1; index <= 60; index++) {
    const date = shiftDate(start, index);
    const day = Number(date.slice(-2));
    if ([1, 15].includes(day)) paycheckPattern(state.transactions, day).forEach(paycheck => {
      balance += paycheck.amount;
      events.push({ date, name: paycheck.merchant, amount: paycheck.amount, balance: cents(balance), type: 'Paycheck' });
    });
    bills.filter(bill => bill.day === day && !state.paid[`${date.slice(0, 7)}:${bill.id}`]).forEach(bill => {
      const amount = billForMonth(bill, date.slice(0, 7)).amount;
      balance -= amount;
      events.push({ date, name: bill.name, amount: -amount, balance: cents(balance), type: bill.autopay ? 'Autopay' : 'Pay manually' });
    });
    if (index === 1 && options.expense > 0) {
      balance -= options.expense;
      events.push({ date, name: 'What-if expense', amount: -options.expense, balance: cents(balance), type: 'One-off' });
    }
    balance -= daily;
    days.push({ date, balance: cents(balance) });
  }
  const low = days.reduce((lowest, day) => day.balance < lowest.balance ? day : lowest);
  const nextPayday = events.find(event => event.type === 'Paycheck')?.date;
  const until = nextPayday ? Math.round((Date.parse(nextPayday) - Date.parse(start)) / 86400000) : 60;
  const reserved = events.filter(event => event.date < nextPayday && event.amount < 0)
    .reduce((sum, event) => sum - event.amount, 0);
  return { days, events, low, daily: cents(daily), nextPayday, cushion,
    safeDaily: cents(Math.max(0, (opening - reserved - cushion) / until)), opening, historyStart, historyEnd };
}
