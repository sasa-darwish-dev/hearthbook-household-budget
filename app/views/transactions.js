import { accounts, categories } from '../data/sample.js';
import { getState, monthTransactions, saveState, removeTransaction } from '../store.js';
import { money, dateLabel, monthName } from '../money.js';
import { escapeHtml, icon, heading, emptyState, toast } from '../lib/ui.js';
import { ledgerToolsMarkup, bulkMarkup, bindLedgerTools } from '../lib/ledger-tools.js';

let filters = { search: '', category: '', account: '', sort: 'newest' };

function filteredRows() {
  const rows = monthTransactions().filter(row =>
    row.merchant.toLowerCase().includes(filters.search.toLowerCase()) &&
    (!filters.category || row.category === filters.category) &&
    (!filters.account || row.account === filters.account));
  return rows.sort((a, b) => {
    if (filters.sort === 'largest') return b.amount - a.amount;
    if (filters.sort === 'merchant') return a.merchant.localeCompare(b.merchant);
    return filters.sort === 'oldest' ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date);
  });
}

function categoryOptions(selected, includeAll = false) {
  return `${includeAll ? '<option value="">All categories</option>' : ''}${[...categories, { id: 'income', name: 'Income' }].map(category => `<option value="${category.id}" ${selected === category.id ? 'selected' : ''}>${category.name}</option>`).join('')}`;
}

function ledgerMarkup() {
  const rows = filteredRows();
  const chronological = [...monthTransactions()].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const running = {};
  let balance = 0;
  chronological.forEach(row => {
    balance += row.category === 'income' ? row.amount : -row.amount;
    running[row.id] = balance;
  });
  const sum = predicate => rows.filter(predicate).reduce((total, row) => total + row.amount, 0);
  const income = sum(row => row.category === 'income');
  const saved = sum(row => row.category === 'savings');
  const spent = sum(row => !['income', 'savings'].includes(row.category));
  return `<div class="ledger-totals" aria-live="polite"><span><strong>${rows.length}</strong> entries</span><span>Income <strong class="positive">${money(income)}</strong></span><span>Spent <strong>${money(spent)}</strong></span><span>Saved <strong>${money(saved)}</strong></span><span>Net <strong>${money(income - spent - saved)}</strong></span></div>
    ${rows.length ? `<div class="table-scroll"><table class="ledger-table"><thead><tr><th scope="col">Select / date</th><th scope="col">Description / account</th><th scope="col">Category <span class="tiny">↕ editable</span></th><th scope="col" class="numeric">Amount</th><th scope="col" class="numeric">Month balance</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead><tbody>${rows.map(row => `<tr>
      <td class="ledger-date"><label class="row-selector"><input type="checkbox" data-select-row="${row.id}" aria-label="Select ${escapeHtml(row.merchant)} on ${dateLabel(row.date)}">${dateLabel(row.date)}</label></td>
      <td><strong>${escapeHtml(row.merchant)}</strong><span class="subcell">${escapeHtml(row.account)}</span></td>
      <td><label class="sr-only" for="cat-${row.id}">Category for ${escapeHtml(row.merchant)}</label><select id="cat-${row.id}" class="category-select" data-category="${row.id}" ${row.goalId ? 'disabled title="Linked to a savings goal"' : ''}>${categoryOptions(row.category)}</select></td>
      <td class="numeric amount ${row.category === 'income' ? 'positive' : ''}">${row.category === 'income' ? '+' : '−'}${money(row.amount, 2)}</td>
      <td class="numeric muted small">${money(running[row.id], 2)}</td><td><button class="icon-button delete-transaction" data-delete="${row.id}" aria-label="Delete ${escapeHtml(row.merchant)} on ${dateLabel(row.date)}">${icon('trash')}</button></td></tr>`).join('')}</tbody></table></div>` : emptyState('No entries match these filters. Try another category or search.')}<p class="small muted ledger-note">Month balance starts at zero and follows all entries by date. Filter totals reflect only the entries shown. Savings are transfers, separate from spending.</p>`;
}

export function render() {
  return `${heading('THE HOUSEHOLD LEDGER', 'Every little thing, accounted for.', `Your ${monthName(getState().month).split(' ')[0]} ins and outs, all in one place.`, `<button class="button primary" data-add-transaction>${icon('plus')} Add transaction</button>`)}
    ${ledgerToolsMarkup()}
    <section class="panel ledger-panel"><div class="ledger-toolbar"><label class="search-field">${icon('search')}<span class="sr-only">Search transactions</span><input type="search" id="transaction-search" placeholder="Find a merchant or a moment…" value="${escapeHtml(filters.search)}"></label>
      <label><span class="sr-only">Filter category</span><select id="filter-category">${categoryOptions(filters.category, true)}</select></label><label><span class="sr-only">Filter account</span><select id="filter-account"><option value="">All accounts</option>${accounts.map(account => `<option ${filters.account === account ? 'selected' : ''}>${account}</option>`).join('')}</select></label>
      <label><span class="sr-only">Sort transactions</span><select id="sort-transactions">${[['newest', 'Newest first'], ['oldest', 'Oldest first'], ['largest', 'Largest first'], ['merchant', 'Merchant A–Z']].map(([value, label]) => `<option value="${value}" ${filters.sort === value ? 'selected' : ''}>${label}</option>`).join('')}</select></label><button class="button secondary" id="export-csv">${icon('download')}<span>Export CSV</span></button></div>${bulkMarkup()}<div id="ledger-results">${ledgerMarkup()}</div></section>
    <aside class="help-strip">${icon('book')}<p><strong>A ledger that stays with you.</strong> Changes save on this device. Use CSV export to keep a copy; clearing browser storage clears this book. ${getState().currency !== 'USD' ? 'Currency changes the display denomination, not exchange rates.' : ''}</p></aside>`;
}

export function bind(root, refresh) {
  const results = root.querySelector('#ledger-results');
  let syncSelection;
  function update() {
    results.innerHTML = ledgerMarkup();
    syncSelection?.();
  }
  syncSelection = bindLedgerTools(root, update, filteredRows, refresh);
  root.querySelector('#transaction-search').addEventListener('input', event => {
    filters.search = event.target.value;
    update();
  });
  [['filter-category', 'category'], ['filter-account', 'account'], ['sort-transactions', 'sort']].forEach(([id, key]) => {
    root.querySelector(`#${id}`).addEventListener('change', event => {
      filters[key] = event.target.value;
      update();
    });
  });
  results.addEventListener('change', event => {
    const id = event.target.dataset.category;
    if (!id) return;
    const transaction = getState().transactions.find(row => row.id === id);
    if (!transaction) return;
    transaction.category = event.target.value;
    saveState();
    update();
    toast('Category updated. Budget totals recalculated.');
  });
  results.addEventListener('click', event => {
    const button = event.target.closest('[data-delete]');
    if (!button) return;
    removeTransaction(button.dataset.delete);
    update();
    toast('Transaction deleted.');
  });
  root.querySelector('#export-csv').addEventListener('click', () => {
    const cell = value => `"${String(value).replace(/"/g, '""')}"`;
    // A leading apostrophe keeps user-entered spreadsheet formulas as plain text.
    const safeText = value => /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    const rows = [['Date', 'Description', 'Category', 'Account', `Amount (${getState().currency})`], ...filteredRows().map(row => [row.date, safeText(row.merchant), row.category, row.account, row.category === 'income' ? row.amount : -row.amount])];
    const blob = new Blob(['\uFEFF', rows.map(row => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `hearthbook-${getState().month}.csv`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('CSV exported with your current filters.');
  });
}
