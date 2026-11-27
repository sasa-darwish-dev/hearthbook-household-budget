import { accounts, months } from '../data/sample.js';
import { validDate, categoryIds } from './data-transfer.js';

// A small state machine handles escaped quotes, commas and newlines inside cells.
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  let closed = false;
  text = text.replace(/^\uFEFF/, '');
  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') { cell += '"'; index++; }
      else if (character === '"') { quoted = false; closed = true; }
      else cell += character;
    } else if (character === ',' || character === '\n' || character === '\r') {
      row.push(cell.trim());
      cell = '';
      closed = false;
      if (character !== ',') {
        if (row.some(value => value)) rows.push(row);
        row = [];
        if (character === '\r' && text[index + 1] === '\n') index++;
      }
    } else if (character === '"' && !cell && !closed) quoted = true;
    else {
      if (closed && character.trim()) throw new Error('Unexpected text after a closing quote.');
      if (character === '"') throw new Error('Put quotes around the whole cell, and double any quotes inside it.');
      cell += character;
    }
  }
  if (quoted) throw new Error('A quoted CSV cell was not closed.');
  row.push(cell.trim());
  if (row.some(value => value)) rows.push(row);
  return rows;
}

export function csvTransactions(text) {
  const [headers, ...rows] = parseCsv(text);
  if (!headers || !rows.length) throw new Error('Choose a CSV with a header and at least one transaction.');
  if (rows.length > 10000) throw new Error('Import at most 10,000 entries at a time.');
  const normalized = headers.map(header => header.toLowerCase().replace(/\s*\([^)]*\)/g, '').trim());
  const required = ['date', 'description', 'category', 'account', 'amount'];
  if (required.some(name => !normalized.includes(name))) throw new Error('Required columns: Date, Description, Category, Account, Amount.');
  return rows.map((cells, index) => {
    const field = name => cells[normalized.indexOf(name)] || '';
    const value = Number(field('amount'));
    if (cells.length !== headers.length || !validDate(field('date')) || !months.includes(field('date').slice(0, 7))
      || !field('description') || field('description').length > 200 || !categoryIds.includes(field('category'))
      || !accounts.includes(field('account')) || !field('amount') || !Number.isFinite(value) || !value || Math.abs(value) > 1000000) {
      throw new Error(`Row ${index + 2}: check the date (June–November 2026), description, category ID, account and numeric amount.`);
    }
    return { date: field('date'), merchant: field('description'), category: field('category'), account: field('account'), amount: Math.abs(value) };
  });
}

export const transactionKey = row => JSON.stringify([row.date, row.merchant, row.category, row.account, row.amount]);
