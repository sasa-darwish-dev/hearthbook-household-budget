import { money } from '../money.js';
import { escapeHtml } from '../lib/ui.js';

export function lineChart(series, labels, options = {}) {
  const width = 680;
  const height = options.compact ? 100 : (options.height || 230);
  const left = 62;
  const top = 17;
  const plotWidth = 592;
  const plotHeight = height - 56;
  const maximum = Math.max(1, ...series.flatMap(item => item.values));
  const count = Math.max(2, ...series.map(item => item.values.length));
  const x = index => left + index / (count - 1) * plotWidth;
  const y = value => top + plotHeight - value / maximum * plotHeight;
  const format = options.percent ? value => `${Math.round(value)}%` : value => money(value);
  return `<div class="line-chart"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(options.label || 'Trend chart')}">
    ${[0, 0.5, 1].map(fraction => `<line x1="${left}" y1="${y(maximum * fraction)}" x2="${width - 20}" y2="${y(maximum * fraction)}" class="grid-line"/><text x="${left - 10}" y="${y(maximum * fraction) + 4}" text-anchor="end">${format(maximum * fraction)}</text>`).join('')}
    ${series.map(item => {
      const endpointIndex = item.values.length - 1;
      const endpointX = x(endpointIndex);
      const endpointY = y(item.values[endpointIndex]);
      const labelY = endpointY - (item.endpointOffset || 24);
      return `<g class="chart-series" style="--series-color:${item.color}"><polyline points="${item.values.map((value, index) => `${x(index)},${y(value)}`).join(' ')}" fill="none" stroke="currentColor" stroke-width="${item.weight || 3}" vector-effect="non-scaling-stroke" stroke-linejoin="round" ${item.dashed ? 'stroke-dasharray="8 6"' : ''}/>${count <= 12 && !item.endpoint ? item.values.map((value, index) => `<circle cx="${x(index)}" cy="${y(value)}" r="4" fill="currentColor"><title>${escapeHtml(item.name)}: ${format(value)}</title></circle>`).join('') : ''}${item.endpoint ? `<g class="chart-endpoint"><path d="M${endpointX} ${endpointY} L${endpointX - 12} ${labelY + 4} H${endpointX - 120}" fill="none" stroke="currentColor" stroke-width="1"/>${item.dashed ? `<path d="M${endpointX} ${endpointY - 4}l4 4-4 4-4-4Z" fill="currentColor"/>` : `<circle class="endpoint-marker" cx="${endpointX}" cy="${endpointY}" r="6" fill="var(--surface)" stroke="currentColor" stroke-width="2"/>`}<text x="${endpointX - 16}" y="${labelY}" text-anchor="end">${escapeHtml(item.endpoint)}</text></g>` : ''}</g>`;
    }).join('')}
    ${labels.map((label, index) => `<text x="${left + index / Math.max(1, labels.length - 1) * plotWidth}" y="${height - 13}" text-anchor="middle">${escapeHtml(label)}</text>`).join('')}
  </svg>${options.hideLegend ? '' : `<div class="chart-legend">${series.map(item => `<span><i class="${item.dashed ? 'dashed-key' : ''}" style="background:${item.color}"></i>${escapeHtml(item.name)}</span>`).join('')}</div>`}</div>`;
}
