import { createSampleState, months, categories, bills, billForMonth, sampleToday } from './data/sample.js';

const storageKey = 'hearthbook.household.v1';
let storageAvailable = true;
let state;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
  state = saved?.version === 1 && Array.isArray(saved.transactions) && saved.budgets && saved.goals && saved.paid
    ? saved : createSampleState();
} catch {
  storageAvailable = false;
  state = createSampleState();
}

// Upgrade demo rows in an existing book without clearing personal entries or edits.
if ((state.sampleRevision || 1) < 2) {
  const previous = createSampleState(1);
  const revised = createSampleState();
  const previousRows = new Map(previous.transactions.map(row => [row.id, row]));
  const revisedRows = new Map(revised.transactions.map(row => [row.id, row]));
  const beforeSavings = new Map(state.goals.map(goal => [goal.id, state.transactions.filter(row => row.goalId === goal.id).reduce((sum, row) => sum + row.amount, 0)]));
  state.transactions = state.transactions.map(row => {
    const original = previousRows.get(row.id);
    const replacement = revisedRows.get(row.id);
    if (!original || !replacement) return row;
    const updated = { ...row };
    Object.keys(original).forEach(key => {
      if (row[key] === original[key]) updated[key] = replacement[key];
    });
    return updated;
  });
  revised.transactions.filter(row => !previousRows.has(row.id)).forEach(row => {
    if (!state.transactions.some(existing => existing.id === row.id)) state.transactions.push(row);
  });
  state.goals.forEach(goal => {
    const afterSavings = state.transactions.filter(row => row.goalId === goal.id).reduce((sum, row) => sum + row.amount, 0);
    goal.saved = Math.round((goal.saved + afterSavings - beforeSavings.get(goal.id)) * 100) / 100;
  });
  months.forEach(month => categories.forEach(category => {
    if (state.budgets[month]?.[category.id] === previous.budgets[month][category.id]) {
      state.budgets[month][category.id] = revised.budgets[month][category.id];
    }
  }));
  state.sampleRevision = 2;
  saveState();
}

export const getState = () => state;
export const isPersistent = () => storageAvailable;

export function replaceState(next) {
  state = next;
  saveState();
}

export function saveState() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    storageAvailable = false;
  }
}

export function monthTransactions(month = state.month) {
  return state.transactions.filter(transaction => transaction.date.startsWith(month));
}

export function totals(month = state.month) {
  const rows = monthTransactions(month);
  const sum = predicate => rows.filter(predicate).reduce((total, row) => total + row.amount, 0);
  const income = sum(row => row.category === 'income');
  const saved = sum(row => row.category === 'savings');
  const spent = sum(row => !['income', 'savings'].includes(row.category));
  return { income, saved, spent, left: income - spent - saved, rate: income ? saved / income * 100 : 0 };
}

export function categoryTotals(month = state.month) {
  const rows = monthTransactions(month);
  return categories.map(category => ({
    ...category,
    value: rows.filter(row => row.category === category.id).reduce((total, row) => total + row.amount, 0),
  }));
}

export function envelopeLimit(categoryId, month = state.month) {
  const base = state.budgets[month]?.[categoryId] || 0;
  const index = months.indexOf(month);
  if (!state.rollover || index < 1) return base;
  const previous = months[index - 1];
  const previousSpent = categoryTotals(previous).find(category => category.id === categoryId)?.value || 0;
  return base + Math.max(0, envelopeLimit(categoryId, previous) - previousSpent);
}

export function monthBills(month = state.month) {
  return bills.map(bill => ({
    ...billForMonth(bill, month),
    date: `${month}-${String(bill.day).padStart(2, '0')}`,
    paid: !!state.paid[`${month}:${bill.id}`],
  }));
}

export function toggleBill(billId) {
  const bill = billForMonth(bills.find(item => item.id === billId), state.month);
  const key = `${state.month}:${billId}`;
  const existing = state.transactions.find(row => row.billId === billId && row.date.startsWith(state.month));
  if (state.paid[key]) {
    state.transactions = state.transactions.filter(row => row.id !== existing?.id);
    state.paid[key] = false;
  } else {
    state.paid[key] = true;
    if (!existing) state.transactions.push({
      id: newId(), date: `${state.month}-${String(bill.day).padStart(2, '0')}`,
      merchant: bill.name, amount: bill.amount, category: bill.category,
      account: 'Joint checking', billId,
    });
  }
  saveState();
}

let idSequence = 0;
export function newId() {
  return `entry-${Date.now()}-${++idSequence}`;
}

export function removeTransaction(id) {
  const transaction = state.transactions.find(row => row.id === id);
  if (!transaction) return;
  if (transaction.billId) state.paid[`${transaction.date.slice(0, 7)}:${transaction.billId}`] = false;
  if (transaction.goalId) {
    const goal = state.goals.find(item => item.id === transaction.goalId);
    if (goal) goal.saved = Math.max(0, goal.saved - transaction.amount);
  }
  state.transactions = state.transactions.filter(row => row.id !== id);
  saveState();
}

export function referenceDay(month = state.month) {
  return month === sampleToday.slice(0, 7) ? 26 : new Date(`${month}-01T12:00:00`).getMonth() >= 0
    ? new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate() : 1;
}
