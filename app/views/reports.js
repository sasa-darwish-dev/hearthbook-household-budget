import { categories, months } from '../data/sample.js';
import { categoryTotals, monthTransactions, totals } from '../store.js';
import { money, monthName, percent } from '../money.js';
import { heading, panelTitle, icon } from '../lib/ui.js';
import { lineChart } from '../charts/line.js';
import { horizontalBars } from '../charts/bars.js';

let trendCategory = 'groceries';

function categoryTrend() {
  const category = categories.find(item => item.id === trendCategory);
  const values = months.map(month => categoryTotals(month).find(item => item.id === trendCategory).value);
  return `${lineChart([{ name: category.name, color: category.color, values }], months.map(month => monthName(month, true)), { label: `${category.name} by month: ${values.map((value, index) => `${monthName(months[index], true)} ${money(value)}`).join(', ')}` })}<div class="trend-values">${values.map((value, index) => `<span>${monthName(months[index], true)} <strong>${money(value)}</strong></span>`).join('')}</div>`;
}

export function render() {
  const series = months.map(month => ({ month, ...totals(month) }));
  const merchants = new Map();
  months.flatMap(month => monthTransactions(month)).filter(row => !['income', 'savings'].includes(row.category)).forEach(row => merchants.set(row.merchant, (merchants.get(row.merchant) || 0) + row.amount));
  const topMerchants = [...merchants].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 5);
  const totalSaved = series.reduce((sum, month) => sum + month.saved, 0);
  const averageSpent = series.reduce((sum, month) => sum + month.spent, 0) / series.length;
  return `${heading('PATTERNS, NOT PRESSURE', 'See the story behind the numbers.', 'Six months of small choices, seen from a little further back.')}
    <div class="three-stats"><article><span>Saved over six months</span><strong>${money(totalSaved)}</strong><small>A steady habit adds up</small></article><article><span>Average monthly spending</span><strong>${money(averageSpent)}</strong><small>Excludes savings transfers</small></article><article><span>Average savings rate</span><strong>${percent(series.reduce((sum, month) => sum + month.rate, 0) / 6)}</strong><small>Mean of six monthly rates</small></article></div>
    <div class="report-grid"><section class="panel">${panelTitle('The shape of an envelope', 'Monthly category totals across the sample.')}<label class="inline-field" for="trend-category">Envelope<select id="trend-category">${categories.map(category => `<option value="${category.id}" ${trendCategory === category.id ? 'selected' : ''}>${category.name}</option>`).join('')}</select></label><div id="category-trend">${categoryTrend()}</div></section><section class="panel">${panelTitle('Your savings rhythm', 'Savings transfers ÷ household income.')}${lineChart([{ name: 'Savings rate', color: '#426f57', values: series.map(month => month.rate) }], months.map(month => monthName(month, true)), { percent: true, label: `Monthly savings rates: ${series.map(month => `${monthName(month.month, true)} ${percent(month.rate)}`).join(', ')}` })}<p class="small muted">The 20% rule is a starting point. Your season of life matters more than a perfect percentage.</p></section></div>
    <div class="report-bottom"><section class="panel">${panelTitle('Where you return', 'Top merchants by six-month outflow, including recurring bills.')}${horizontalBars(topMerchants)}</section><section class="panel">${panelTitle('Month by month', 'November is through the 26th; other months are complete.')}<div class="table-scroll"><table><thead><tr><th>Month</th><th class="numeric">Income</th><th class="numeric">Spent</th><th class="numeric">Saved</th><th class="numeric">Spending change</th></tr></thead><tbody>${series.map((month, index) => `<tr><td>${monthName(month.month, true)}</td><td class="numeric">${money(month.income)}</td><td class="numeric">${money(month.spent)}</td><td class="numeric positive">${money(month.saved)}</td><td class="numeric muted">${index && series[index - 1].spent ? `${month.spent >= series[index - 1].spent ? '+' : '−'}${percent(Math.abs(month.spent - series[index - 1].spent) / series[index - 1].spent * 100)}` : '—'}</td></tr>`).join('')}</tbody></table></div></section></div>
    <aside class="help-strip">${icon('book')}<p><strong>Read a pattern, then ask a question.</strong> A rising grocery line might mean more meals at home. Compare dining out before cutting the food budget. Reports always show the full June–November 2026 sample, plus your edits.</p></aside>`;
}

export function bind(root) {
  root.querySelector('#trend-category').addEventListener('change', event => {
    trendCategory = event.target.value;
    root.querySelector('#category-trend').innerHTML = categoryTrend();
  });
}
