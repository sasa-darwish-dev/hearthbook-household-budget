import { getState, totals, categoryTotals } from '../store.js';
import { money } from '../money.js';
import { heading, panelTitle, icon, progress } from '../lib/ui.js';

let calculator = null;

function calculatorResult() {
  const target = calculator.expenses * calculator.months;
  const remaining = Math.max(0, target - calculator.saved);
  const covered = calculator.expenses ? calculator.saved / calculator.expenses : 0;
  return `<p class="eyebrow">YOUR CUSHION TO AIM FOR</p><strong class="calculator-number">${money(target)}</strong><p>${calculator.months} months × ${money(calculator.expenses)} in essentials</p>${progress(target ? calculator.saved / target * 100 : 100)}<div class="calculator-breakdown"><span>Already set aside<strong>${money(calculator.saved)}</strong></span><span>Still to build<strong>${money(remaining)}</strong></span></div><p class="small">${covered.toFixed(1)} months of essentials covered. ${remaining === 0 ? 'You have reached this cushion. Review it when your household changes.' : 'Start with a first milestone of one month, then build from there.'}</p>`;
}

export function render() {
  const income = totals().income;
  if (!calculator) calculator = {
    expenses: Math.round(categoryTotals().filter(category => category.group === 'needs').reduce((sum, category) => sum + category.value, 0)),
    saved: getState().goals.find(goal => goal.id === 'emergency').saved,
    months: 4,
  };
  return `${heading('THE HEARTHBOOK FIELD GUIDE', 'Good money habits. Real family life.', 'A few practical starting points for a household that’s figuring it out together.')}
    <div class="guide-layout"><div class="guide-articles"><article class="guide-article"><span class="article-number">01</span><div><p class="eyebrow">A STARTING FRAMEWORK</p><h2>Give 50 / 30 / 20 a little flexibility.</h2><p>Start with take-home income. Aim for 50% toward needs, 30% toward wants, and 20% toward savings and extra debt payments. It is a way to ask better questions, not a pass-or-fail test.</p><div class="rule-example"><span>Needs<strong>${money(income * 0.5)}</strong></span><span>Wants<strong>${money(income * 0.3)}</strong></span><span>Savings<strong>${money(income * 0.2)}</strong></span></div><p class="small muted">Based on the selected month’s ${money(income)} income. In Hearthbook, the overview’s savings check counts recorded savings transfers; debt payments stay in their spending envelopes, so the check is a simplified guide.</p><p>If rent and childcare push needs above 50%, protect the essentials first. Choose one flexible envelope to adjust, and agree on a realistic savings amount together.</p><a class="text-link" href="#/budget">Make room in your envelopes ↗</a></div></article>
    <article class="guide-article"><span class="article-number">02</span><div><p class="eyebrow">A CUSHION FOR REAL LIFE</p><h2>Size your emergency fund around essentials.</h2><p>Add housing, utilities, groceries, insurance, transport, minimum debt payments, and necessary childcare. Skip optional spending. Three to six months is a common planning range; irregular income or fewer backup options may call for more.</p><p>Begin with an attainable starter buffer, then work toward one month of essentials. Keep near-term emergency money accessible and separate from everyday spending. Revisit the amount after a move, new child, or job change.</p><p class="guide-tip"><strong>Try this together:</strong> Agree what counts as an emergency before you need to use the fund. A lost paycheck is different from a holiday you can plan for.</p></div></article>
    <article class="guide-article"><span class="article-number">03</span><div><p class="eyebrow">MAKE THE PREDICTABLE FEEL SMALLER</p><h2>Let sinking funds do the remembering.</h2><p>Annual insurance, school supplies, gifts, and car maintenance are not surprises. Divide an expected cost by the months until it is due, then set that amount aside each month.</p><p class="worked-example">A ${money(900)} back-to-school season, nine months away:<br><strong>${money(900)} ÷ 9 = ${money(100)} a month.</strong></p><p>Use a savings goal for the balance and a budget envelope for the monthly plan. Avoid counting both the transfer and the eventual purchase as new spending when you review your cash flow.</p><a class="text-link" href="#/goals">Tend your savings goals ↗</a></div></article>
    <article class="guide-article"><span class="article-number">04</span><div><p class="eyebrow">LESS DEBT, MORE CHOICE</p><h2>Pick the payoff method you’ll stick with.</h2><p><strong>Avalanche:</strong> pay minimums on everything, then send extra money to the highest APR. This generally minimizes interest. <strong>Snowball:</strong> send the extra to the smallest balance for an earlier win.</p><p>With either method, keep your total monthly payment steady as debts disappear. Roll each freed minimum into the next balance. Leave room for a small cash buffer so a car repair does not send you straight back to the card.</p><a class="text-link" href="#/debt">Compare the two paths with your figures ↗</a></div></article>
    <article class="guide-article"><span class="article-number">05</span><div><p class="eyebrow">A TEN-MINUTE HOUSEHOLD CHECK-IN</p><h2>Read the reports with curiosity.</h2><p>Start with the big picture: did income cover spending and savings? Then look at one category over several months. Separate recurring costs from one-off purchases, and compare a partial month fairly.</p><p>Pick one change for next month. Perhaps an extra ${money(25)} to a goal, or a bigger grocery envelope to match reality. Close the book by noticing something you did well together.</p><a class="text-link" href="#/reports">Find your household’s patterns ↗</a></div></article></div>
    <aside class="calculator panel">${panelTitle('Your rainy-day number', 'A small calculation for a softer landing.')}${icon('umbrella', 'calculator-icon')}<form id="emergency-calculator"><label for="essential-expenses">Monthly essentials (${getState().currency})<input id="essential-expenses" name="expenses" type="number" min="1" max="1000000" step="0.01" value="${calculator.expenses}" required></label><label for="fund-saved">Already saved (${getState().currency})<input id="fund-saved" name="saved" type="number" min="0" max="10000000" step="0.01" value="${calculator.saved}" required></label><label for="cushion-months" class="row-between">Months of breathing room <strong id="cushion-value">${calculator.months}</strong></label><input id="cushion-months" name="months" type="range" min="1" max="12" step="1" value="${calculator.months}"><div class="range-ends"><span>1 month</span><span>12 months</span></div></form><div class="calculator-result" id="emergency-result" aria-live="polite">${calculatorResult()}</div><p class="tiny muted">A planning estimate, excluding interest and inflation. Your edits here do not change your savings goals.</p></aside></div>`;
}

export function bind(root) {
  root.querySelector('#emergency-calculator').addEventListener('submit', event => event.preventDefault());
  root.querySelector('#emergency-calculator').addEventListener('input', event => {
    if (!event.target.checkValidity() || event.target.value === '') return;
    calculator[event.target.name] = Number(event.target.value);
    root.querySelector('#cushion-value').textContent = calculator.months;
    root.querySelector('#emergency-result').innerHTML = calculatorResult();
  });
}
