import { accounts, categories, months, createSampleState } from '../data/sample.js';

const record = value => value && typeof value === 'object' && !Array.isArray(value);
const amount = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100000000;
export function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) === value;
}
export const categoryIds = [...categories.map(category => category.id), 'income'];

export function validateBook(value) {
  const fail = () => { throw new Error('This is not a valid Hearthbook backup. Check its version, entries, budgets and settings.'); };
  if (!record(value) || value.version !== 1 || !months.includes(value.month)
    || !['USD', 'EUR', 'GBP', 'EGP'].includes(value.currency) || !['light', 'dark'].includes(value.theme)
    || !Array.isArray(value.transactions) || value.transactions.length > 50000 || !record(value.budgets)
    || !record(value.paid) || !Array.isArray(value.goals)) fail();
  const ids = new Set();
  value.transactions.forEach(row => {
    if (!record(row) || typeof row.id !== 'string' || !/^[\w-]{1,100}$/.test(row.id) || ids.has(row.id)
      || !validDate(row.date) || !months.includes(row.date.slice(0, 7))
      || typeof row.merchant !== 'string' || !row.merchant.trim() || row.merchant.length > 200
      || !amount(row.amount) || !categoryIds.includes(row.category) || !accounts.includes(row.account)) fail();
    ids.add(row.id);
  });
  months.forEach(month => {
    if (!record(value.budgets[month]) || categories.some(category => !amount(value.budgets[month][category.id]))) fail();
  });
  const defaults = createSampleState();
  if (value.goals.length !== defaults.goals.length || defaults.goals.some(goal => {
    const item = value.goals.find(entry => entry?.id === goal.id);
    return !item || !amount(item.saved) || !amount(item.target) || !item.target || !amount(item.monthly);
  })) fail();
  if (Object.values(value.paid).some(item => typeof item !== 'boolean')) fail();
  if (value.householdName !== undefined && (typeof value.householdName !== 'string' || !value.householdName.trim() || value.householdName.length > 60)) fail();
  if (value.cushion !== undefined && !amount(value.cushion)) fail();
  if (value.assets !== undefined && (!record(value.assets) || Object.keys(defaults.assets).some(key => !amount(value.assets[key])) || Object.keys(value.assets).some(key => !Object.hasOwn(defaults.assets, key)))) fail();
  if (value.rollover !== undefined && typeof value.rollover !== 'boolean') fail();
  if (value.rules !== undefined && (!Array.isArray(value.rules) || value.rules.length > 100 || value.rules.some(rule => !record(rule) || typeof rule.keyword !== 'string' || !rule.keyword.trim() || rule.keyword.length > 80 || !categoryIds.includes(rule.category)))) fail();
  if (value.allocations !== undefined && (!record(value.allocations) || Object.entries(value.allocations).some(([date, plan]) =>
    !validDate(date) || !record(plan) || !amount(plan.amount) || !months.includes(plan.month) || !record(plan.values)
    || categories.some(category => !amount(plan.values[category.id]))))) fail();
  // Keep trusted descriptive metadata, and accept only the editable goal fields.
  return { ...defaults, ...value,
    budgets: Object.fromEntries(months.map(month => [month, Object.fromEntries(categories.map(category => [category.id, value.budgets[month][category.id]]))])),
    goals: defaults.goals.map(goal => {
      const item = value.goals.find(entry => entry.id === goal.id);
      return { ...goal, saved: item.saved, target: item.target, monthly: item.monthly };
    }),
  };
}

export function downloadJson(state) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `hearthbook-${state.month}-backup.json`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
