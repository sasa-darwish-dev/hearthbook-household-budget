import { categories } from '../data/sample.js';
import { getState, saveState, newId, removeTransaction } from '../store.js';
import { csvTransactions, transactionKey } from './csv.js';
import { ruledCategory } from './category-rules.js';
import { escapeHtml, toast } from './ui.js';
import { money } from '../money.js';

const options = () => [...categories, { id: 'income', name: 'Income' }]
  .map(category => `<option value="${category.id}">${category.name}</option>`).join('');

function rulesMarkup() {
  const rules = getState().rules || [];
  return rules.length ? rules.map((rule, index) => `<li><span>“${escapeHtml(rule.keyword)}” → ${categories.find(category => category.id === rule.category)?.name || 'Income'}</span><button class="button secondary" type="button" data-remove-rule="${index}" aria-label="Remove rule for ${escapeHtml(rule.keyword)}">Remove</button></li>`).join('') : '<li>No rules yet. Try “Green Basket” → Groceries.</li>';
}

export function ledgerToolsMarkup() {
  return `<div class="planning-grid ledger-tools">
    <details class="panel"><summary>Import transactions from CSV</summary><div class="planning-form">
      <p class="small muted">Columns: Date, Description, Category, Account, Amount. Use YYYY-MM-DD within June–November 2026, category IDs (e.g. groceries), and an existing account. Category determines income or spending; either amount sign is accepted. The CSV export uses this format.</p>
      <label>Choose a CSV file<input type="file" id="import-csv" accept=".csv,text/csv"></label><div id="csv-preview" aria-live="polite"></div>
    </div></details>
    <details class="panel"><summary>Category auto-rules <span class="muted" id="rule-count">· ${(getState().rules || []).length} saved</span></summary>
      <form id="rule-form" class="planning-form"><p class="small muted">The first matching keyword sets the category for new manual and CSV entries. Existing entries stay as they are.</p>
        <div class="form-grid"><label>Description contains<input name="keyword" required maxlength="80" placeholder="e.g. Green Basket"></label><label>Assign category<select name="category">${options()}</select></label></div>
        <button class="button secondary" type="submit">Save auto-rule</button><p id="rule-result" role="status"></p></form>
      <ul class="rule-list" id="saved-rules">${rulesMarkup()}</ul>
    </details></div>`;
}

export function bulkMarkup() {
  return `<div class="bulk-toolbar"><label class="check-label"><input id="select-visible" type="checkbox"> Select visible</label><span id="selection-count" role="status">0 selected</span>
    <label><span class="sr-only">Bulk category</span><select id="bulk-category">${options()}</select></label><button id="bulk-apply" class="button secondary" disabled>Re-categorize</button><button id="bulk-delete" class="button secondary" disabled>Delete selected</button><span class="small muted">Goal-linked entries keep their category.</span></div><div id="bulk-confirm" role="status"></div>`;
}

export function bindLedgerTools(root, redraw, visibleRows, refresh) {
  const selected = new Set();
  function sync() {
    const visible = visibleRows();
    for (const id of selected) if (!visible.some(row => row.id === id)) selected.delete(id);
    root.querySelectorAll('[data-select-row]').forEach(input => { input.checked = selected.has(input.dataset.selectRow); });
    root.querySelector('#selection-count').textContent = `${selected.size} selected`;
    root.querySelector('#bulk-apply').disabled = !selected.size;
    root.querySelector('#bulk-delete').disabled = !selected.size;
    const all = root.querySelector('#select-visible');
    all.checked = !!visible.length && selected.size === visible.length;
    all.indeterminate = selected.size > 0 && selected.size < visible.length;
  }
  root.addEventListener('change', event => {
    if (event.target.matches('[data-select-row]')) {
      if (event.target.checked) selected.add(event.target.dataset.selectRow);
      else selected.delete(event.target.dataset.selectRow);
      sync();
    }
  });
  root.querySelector('#select-visible').addEventListener('change', event => {
    selected.clear();
    if (event.target.checked) visibleRows().forEach(row => selected.add(row.id));
    sync();
  });
  root.querySelector('#bulk-apply').addEventListener('click', () => {
    let changed = 0;
    getState().transactions.forEach(row => {
      if (selected.has(row.id) && !row.goalId) { row.category = root.querySelector('#bulk-category').value; changed++; }
    });
    saveState();
    redraw();
    sync();
    toast(`${changed} entries re-categorized.`);
  });
  root.querySelector('#bulk-delete').addEventListener('click', () => {
    const ids = [...selected];
    const box = root.querySelector('#bulk-confirm');
    box.innerHTML = `<p>Delete ${ids.length} selected entries? Linked bill and savings totals will update.</p><div class="action-row"><button class="button primary" id="confirm-bulk-delete">Delete ${ids.length} entries</button><button class="button secondary" id="cancel-bulk-delete">Cancel</button></div>`;
    box.querySelector('#confirm-bulk-delete').focus();
    box.querySelector('#cancel-bulk-delete').addEventListener('click', () => { box.innerHTML = ''; root.querySelector('#bulk-delete').focus(); });
    box.querySelector('#confirm-bulk-delete').addEventListener('click', () => {
      ids.forEach(removeTransaction);
      selected.clear();
      box.innerHTML = '';
      redraw();
      sync();
      toast(`${ids.length} entries deleted.`);
    });
  });
  root.querySelector('#rule-form').addEventListener('submit', event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const keyword = data.get('keyword').trim();
    const state = getState();
    state.rules ||= [];
    if (!keyword || state.rules.length >= 100) {
      root.querySelector('#rule-result').textContent = 'Enter a keyword. You can save up to 100 rules.';
      return;
    }
    state.rules.push({ keyword, category: data.get('category') });
    saveState();
    form.reset();
    root.querySelector('#saved-rules').innerHTML = rulesMarkup();
    root.querySelector('#rule-count').textContent = `· ${state.rules.length} saved`;
    root.querySelector('#rule-result').textContent = `Rule saved for “${keyword}”.`;
  });
  root.querySelector('#saved-rules').addEventListener('click', event => {
    const button = event.target.closest('[data-remove-rule]');
    if (!button) return;
    getState().rules.splice(Number(button.dataset.removeRule), 1);
    saveState();
    root.querySelector('#saved-rules').innerHTML = rulesMarkup();
    root.querySelector('#rule-count').textContent = `· ${getState().rules.length} saved`;
    root.querySelector('#rule-result').textContent = 'Rule removed.';
  });
  let csvSequence = 0;
  root.querySelector('#import-csv').addEventListener('change', async event => {
    const sequence = ++csvSequence;
    const preview = root.querySelector('#csv-preview');
    const file = event.target.files[0];
    preview.textContent = '';
    if (!file) return;
    try {
      if (file.size > 5000000) throw new Error('Choose a CSV smaller than 5 MB.');
      const parsed = csvTransactions(await file.text());
      if (sequence !== csvSequence) return;
      const known = new Set(getState().transactions.map(transactionKey));
      const pending = parsed.filter(row => {
        const key = transactionKey(row);
        if (known.has(key)) return false;
        known.add(key);
        return true;
      });
      preview.innerHTML = `<p><strong>${pending.length} new entries</strong> · ${parsed.length - pending.length} exact duplicates skipped. Rules apply when added.</p><ul class="csv-sample">${pending.slice(0, 5).map(row => `<li>${row.date} · ${escapeHtml(row.merchant)} · ${money(row.amount, 2)}</li>`).join('')}</ul>${pending.length ? `<button class="button primary" id="confirm-csv">Add ${pending.length} transactions</button>` : ''}`;
      preview.querySelector('#confirm-csv')?.addEventListener('click', () => {
        getState().transactions.push(...pending.map(row => ({ ...row, id: newId(), category: ruledCategory(row.merchant, row.category) })));
        getState().month = pending[0].date.slice(0, 7);
        saveState();
        refresh();
        toast(`${pending.length} transactions imported.`);
      }, { once: true });
    } catch (error) { if (sequence === csvSequence) preview.textContent = error.message; }
  });
  return sync;
}
