import { getState, categoryTotals, envelopeLimit } from '../store.js';
import { debts } from '../data/sample.js';
import { defaultAssets } from '../data/networth.js';
import { forecast, shiftDate } from './forecast-sim.js';
import { money, dateLabel } from '../money.js';
import { panelTitle, escapeHtml } from './ui.js';

export function overviewAlerts() {
  const state = getState();
  const plan = forecast(state);
  const due = plan.events.filter(event => event.amount < 0 && event.date <= shiftDate(plan.days[0].date, 3));
  const over = categoryTotals().filter(category => category.value > envelopeLimit(category.id));
  const net = Object.values({ ...defaultAssets, ...state.assets }).reduce((sum, value) => sum + value, 0)
    - debts.reduce((sum, debt) => sum + debt.balance, 0);
  return `<div class="overview-alert-grid"><section class="panel alerts-card">${panelTitle('Alerts', 'A few things worth your attention', '<a class="text-link" href="#/forecast">Look ahead ↗</a>')}
    <ul class="alert-list"><li><span class="alert-marker">${due.length}</span><a href="#/bills"><strong>Bills due within 3 days</strong><span>${due.length ? due.map(event => `${escapeHtml(event.name)} · ${dateLabel(event.date)} · ${money(-event.amount)}`).join('; ') : 'No listed bills due in the next three days.'}</span></a></li>
    <li><span class="alert-marker">${over.length}</span><a href="#/budget"><strong>Envelopes over plan · ${state.month}</strong><span>${over.length ? over.map(category => `${category.name}: ${money(category.value - envelopeLimit(category.id))} over`).join(' · ') : 'All envelopes are within their limits.'}</span></a></li>
    <li><span class="alert-marker">↘</span><a href="#/forecast"><strong>Forecast low: ${money(plan.low.balance)} · ${dateLabel(plan.low.date)}</strong><span>${plan.low.balance < plan.cushion ? `${money(plan.cushion - plan.low.balance)} below your ${money(plan.cushion)} cushion.` : `Above your ${money(plan.cushion)} cushion.`} 60-day estimate from November 26.</span></a></li></ul>
    </section><a href="#/networth" class="panel networth-mini"><p class="eyebrow">NET WORTH</p><h2>A little more<br>for tomorrow.</h2><strong>${money(net)}</strong><span>Assets less ${money(debts.reduce((sum, debt) => sum + debt.balance, 0))} in debt</span><span class="text-link">See your whole picture ↗</span></a></div>`;
}
