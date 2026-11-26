import { getState } from './store.js';

// Currency is a display denomination, deliberately not a live exchange-rate conversion.
export function money(value, decimals = 0, currency = getState().currency) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency, minimumFractionDigits: decimals, maximumFractionDigits: decimals,
  }).format(value);
}

export function monthName(month, short = false) {
  return new Intl.DateTimeFormat('en-US', { month: short ? 'short' : 'long', year: short ? undefined : 'numeric' })
    .format(new Date(`${month}-01T12:00:00`));
}

export function dateLabel(date, options = { month: 'short', day: 'numeric' }) {
  return new Intl.DateTimeFormat('en-US', options).format(new Date(`${date}T12:00:00`));
}

export const percent = value => `${Number.isFinite(value) ? value.toFixed(1) : '0.0'}%`;
export const roundMoney = value => Math.round(value * 100) / 100;
