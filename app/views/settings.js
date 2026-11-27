import { getState, saveState, replaceState, totals, categoryTotals, monthBills } from '../store.js';
import { createSampleState } from '../data/sample.js';
import { validateBook, downloadJson } from '../lib/data-transfer.js';
import { money, monthName } from '../money.js';
import { heading, panelTitle, escapeHtml, toast } from '../lib/ui.js';

export function render() {
  const state = getState();
  const summary = totals();
  return `${heading('MAKE YOURSELF AT HOME', 'Your household. Your book.', 'Preferences, a fresh start, and a copy to keep. Everything stays on this device.')}
  <div class="planning-grid settings-screen"><section class="panel"><form id="settings-form" class="planning-form">${panelTitle('The way you like it')}
    <label>Household name<input name="householdName" maxlength="60" required value="${escapeHtml(state.householdName || 'The Morgan household')}"></label>
    <div class="form-grid"><label>Currency<select name="currency">${['USD', 'EUR', 'GBP', 'EGP'].map(currency => `<option ${state.currency === currency ? 'selected' : ''}>${currency}</option>`).join('')}</select></label>
    <label>Theme<select name="theme"><option value="light" ${state.theme === 'light' ? 'selected' : ''}>Warm paper</option><option value="dark" ${state.theme === 'dark' ? 'selected' : ''}>Evening ink</option></select></label></div>
    <label>Default checking cushion (${state.currency})<input type="number" name="cushion" min="0" max="1000000" step="1" required value="${state.cushion ?? 1000}"></label>
    <p class="small muted">Currency changes the denomination only; amounts are not converted. Your cushion is shared with the forecast.</p><button class="button primary" type="submit">Save preferences</button></form></section>
  <section class="panel planning-form">${panelTitle('A copy, for peace of mind', 'Backups include all entries, goals, budgets, rules and saved paycheck plans.')}
    <button class="button secondary" id="export-json">Export all data as JSON</button>
    <label>Import JSON backup<input id="import-json" type="file" accept=".json,application/json"></label><p class="small muted">A valid import replaces this book. Export a copy first if you want to keep it.</p>
    <p id="import-result" role="status" aria-live="polite"></p><div id="import-confirm"></div>
    <hr><h2>Start a new practice book</h2><p class="small muted">Reset removes edits and restores the Morgan household sample.</p><button class="button secondary" id="reset-book">Reset to sample data</button><div id="reset-confirm"></div>
  </section></div>
  <section class="panel monthly-summary" id="monthly-summary">${panelTitle('Monthly summary', `${escapeHtml(state.householdName || 'The Morgan household')} · ${monthName(state.month)}`, '<button class="button secondary settings-screen" id="print-summary">Print monthly summary</button>')}
    <dl class="balance-list"><div><dt>Income</dt><dd>${money(summary.income, 2)}</dd></div><div><dt>Spending</dt><dd>${money(summary.spent, 2)}</dd></div><div><dt>Savings transfers</dt><dd>${money(summary.saved, 2)}</dd></div><div><dt>Left after spending & savings</dt><dd>${money(summary.left, 2)}</dd></div></dl>
    <table><caption>Envelope spending and plan</caption><thead><tr><th scope="col">Envelope</th><th scope="col" class="numeric">Actual</th><th scope="col" class="numeric">Plan</th></tr></thead><tbody>${categoryTotals().map(category => `<tr><td>${category.name}</td><td class="numeric">${money(category.value, 2)}</td><td class="numeric">${money(state.budgets[state.month][category.id], 2)}</td></tr>`).join('')}</tbody></table>
    <p class="small muted">Unpaid bills: ${money(monthBills().filter(bill => !bill.paid).reduce((sum, bill) => sum + bill.amount, 0))}. Illustrative household figures. Currency is a display denomination.</p></section>`;
}

export function bind(root, refresh) {
  root.querySelector('#settings-form').addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = data.get('householdName').trim();
    if (!name) return;
    Object.assign(getState(), { householdName: name, currency: data.get('currency'), theme: data.get('theme'), cushion: Number(data.get('cushion')) });
    saveState();
    refresh();
    toast('Household preferences saved.');
  });
  root.querySelector('#export-json').addEventListener('click', () => { downloadJson(getState()); toast('Household backup exported.'); });
  let pending;
  let importSequence = 0;
  root.querySelector('#import-json').addEventListener('change', async event => {
    const sequence = ++importSequence;
    pending = undefined;
    const result = root.querySelector('#import-result');
    root.querySelector('#import-confirm').innerHTML = '';
    const file = event.target.files[0];
    if (!file) return;
    try {
      if (file.size > 10000000) throw new Error('Please choose a backup smaller than 10 MB.');
      const imported = validateBook(JSON.parse(await file.text()));
      if (sequence !== importSequence) return;
      pending = imported;
      result.textContent = `Valid backup: ${pending.transactions.length} transactions. Ready to replace this book.`;
      root.querySelector('#import-confirm').innerHTML = '<button class="button primary" id="confirm-import">Replace book with this backup</button>';
      root.querySelector('#confirm-import').addEventListener('click', () => { replaceState(pending); refresh(); toast('Backup imported.'); });
    } catch (error) {
      if (sequence !== importSequence) return;
      result.textContent = error instanceof SyntaxError ? 'That file is not valid JSON. Choose a Hearthbook JSON export.' : error.message;
    }
  });
  root.querySelector('#reset-book').addEventListener('click', () => {
    root.querySelector('#reset-confirm').innerHTML = '<p>Remove all edits and restore sample data?</p><div class="action-row"><button class="button primary" id="confirm-reset">Yes, reset this book</button><button class="button secondary" id="cancel-reset">Keep my data</button></div>';
    root.querySelector('#confirm-reset').focus();
    root.querySelector('#confirm-reset').addEventListener('click', () => { replaceState(createSampleState()); refresh(); toast('Sample household restored.'); });
    root.querySelector('#cancel-reset').addEventListener('click', () => { root.querySelector('#reset-confirm').innerHTML = ''; root.querySelector('#reset-book').focus(); });
  });
  root.querySelector('#print-summary').addEventListener('click', () => window.print());
}
