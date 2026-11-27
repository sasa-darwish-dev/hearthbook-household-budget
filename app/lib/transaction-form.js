import { accounts, categories, months } from '../data/sample.js';
import { getState, saveState, newId, referenceDay } from '../store.js';
import { escapeHtml, icon, toast } from './ui.js';
import { ruledCategory } from './category-rules.js';

export function openTransactionForm(onSave) {
  const state = getState();
  const dialog = document.querySelector('#transaction-dialog');
  dialog.innerHTML = `<form id="add-transaction" class="entry-form">
    <div class="panel-title"><div><p class="eyebrow">A new line in your ledger</p><h2 id="transaction-title">Add a transaction</h2></div><button type="button" class="icon-button close-dialog" aria-label="Close transaction form">×</button></div>
    <label>Merchant or description<input name="merchant" required maxlength="80" autocomplete="off" placeholder="e.g. Saturday groceries"></label>
    <div class="form-grid"><label>Amount (${state.currency})<input name="amount" type="number" inputmode="decimal" min="0.01" max="1000000" step="0.01" required placeholder="0.00"></label><label>Date<input name="date" type="date" min="${months[0]}-01" max="2026-11-30" value="${state.month}-${referenceDay().toString().padStart(2, '0')}" required></label></div>
    <div class="form-grid"><label>Category<select name="category"><option value="groceries">Groceries</option>${categories.filter(category => category.id !== 'groceries').map(category => `<option value="${category.id}">${category.name}</option>`).join('')}<option value="income">Income</option></select></label><label>Account<select name="account">${accounts.map(account => `<option>${escapeHtml(account)}</option>`).join('')}</select></label></div>
    <p class="small muted">Enter a positive amount. The category determines income, spending, or savings. A matching auto-rule overrides the chosen category when saved. Savings entries do not allocate to a goal automatically.</p>
    <p class="form-error" role="alert"></p><button class="button primary" type="submit">${icon('plus')} Save transaction</button>
  </form>`;
  dialog.querySelector('.close-dialog').addEventListener('click', () => dialog.close());
  dialog.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const merchant = data.get('merchant').trim();
    const amount = Number(data.get('amount'));
    const date = data.get('date');
    if (!merchant || !Number.isFinite(amount) || amount <= 0 || amount > 1000000 || !months.includes(date.slice(0, 7))) {
      form.querySelector('.form-error').textContent = 'Please enter a description, a valid amount, and a date within June–November 2026.';
      return;
    }
    state.transactions.push({ id: newId(), date, merchant, amount: Math.round(amount * 100) / 100, category: ruledCategory(merchant, data.get('category')), account: data.get('account') });
    state.month = date.slice(0, 7);
    saveState();
    dialog.close();
    onSave();
    toast('Transaction added to your household ledger.');
  });
  dialog.showModal();
}
