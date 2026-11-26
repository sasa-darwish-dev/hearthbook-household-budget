import { money } from '../money.js';
import { escapeHtml } from '../lib/ui.js';

export function spendingDonut(categories) {
  const total = categories.reduce((sum, category) => sum + category.value, 0);
  const sorted = [...categories].filter(category => category.value > 0).sort((a, b) => b.value - a.value);
  const circumference = 2 * Math.PI * 68;
  let position = 0;
  const segments = sorted.map(category => {
    const length = category.value / Math.max(1, total) * circumference;
    const segment = `<circle cx="94" cy="94" r="68" fill="none" stroke="${category.color}" stroke-width="21" stroke-dasharray="${Math.max(0, length - 3)} ${circumference}" stroke-dashoffset="${-position}" transform="rotate(-90 94 94)"><title>${escapeHtml(category.name)}: ${money(category.value)}</title></circle>`;
    position += length;
    return segment;
  }).join('');
  const legend = sorted.slice(0, 4);
  const other = sorted.slice(4).reduce((sum, category) => sum + category.value, 0);
  return `<div class="donut-layout"><div class="donut-wrap"><svg viewBox="0 0 188 188" role="img" aria-label="Spending by category, total ${money(total)}"><circle cx="94" cy="94" r="68" fill="none" stroke="var(--line)" stroke-width="21"/>${segments}</svg><div class="donut-center"><span class="small muted">Total spent</span><strong>${money(total)}</strong><span class="tiny muted">12 envelopes, one home</span></div></div>
    <div class="donut-legend">${legend.map(category => `<div><span class="legend-label"><i style="background:${category.color}"></i>${escapeHtml(category.name)}</span><strong>${Math.round(category.value / Math.max(1, total) * 100)}%</strong></div>`).join('')}${other ? `<div><span class="legend-label"><i style="background:#a9a899"></i>Everything else</span><strong>${Math.round(other / total * 100)}%</strong></div>` : ''}</div></div>`;
}
