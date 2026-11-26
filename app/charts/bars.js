import { money, monthName } from '../money.js';
import { escapeHtml } from '../lib/ui.js';

export function cashFlowBars(series) {
  const maximum = Math.max(1, ...series.map(item => Math.max(item.income, item.spent + item.saved)));
  return `<div class="cash-chart" role="img" aria-label="Six-month cash flow. ${series.map(item => `${monthName(item.month)}: income ${money(item.income)}, spending ${money(item.spent)}, savings ${money(item.saved)}`).join('. ')}">
    <div class="chart-scale"><span>${money(maximum)}</span><span>${money(maximum / 2)}</span><span>0</span></div>
    <div class="cash-columns">${series.map(item => `<div class="cash-column">
      <div class="column-bars"><span class="bar-income" style="height:${item.income / maximum * 100}%" title="Income ${money(item.income)}"></span><span class="bar-spent" style="height:${item.spent / maximum * 100}%" title="Spent ${money(item.spent)}"></span><span class="bar-saved" style="height:${item.saved / maximum * 100}%" title="Saved ${money(item.saved)}"></span></div>
      <span class="axis-label">${monthName(item.month, true)}<strong class="cash-value">${money(item.spent)}</strong></span></div>`).join('')}</div>
  </div>`;
}

export function horizontalBars(rows) {
  const maximum = Math.max(1, ...rows.map(row => row.value));
  return `<div class="horizontal-bars">${rows.map(row => `<div class="horizontal-row"><div><span>${escapeHtml(row.name)}</span><strong>${money(row.value)}</strong></div><div class="progress"><span style="width:${row.value / maximum * 100}%;background:${row.color || 'var(--green)'}"></span></div></div>`).join('')}</div>`;
}
