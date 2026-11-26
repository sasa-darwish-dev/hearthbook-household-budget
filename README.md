[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/sasa-darwish-dev/hearthbook-household-budget/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/sasa-darwish-dev/hearthbook-household-budget/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

# Hearthbook

A small, offline household budget book for a two-income family with children. Warm paper, green ink, and a little room to breathe. Built for make.fun’s household budget site bounty.

## Run

Use the supplied `node serve.ts`, then open `http://localhost:8080`. No install or build step is needed. All app assets live under `app/`; there are no frameworks, third-party libraries, web fonts, network requests, cookies, or analytics.

## What works

- **Overview:** selected-month income, spending, savings, remaining money, 50/30/20 check, six-month cash flow, spending donut, unpaid bills, goals, and computed insights.
- **Transactions:** search, category and account filters, four sort orders, validated additions, category edits, deletion, chronological month balances, filtered totals, and CSV download.
- **Budget envelopes:** 12 compact envelopes, limits beside spending figures, live usage bars, over-plan states, positive rollover from previous months, and a zero-based unassigned counter.
- **Bills:** eight recurring bills in a month calendar and checklist. Changing paid status adds or removes the corresponding transaction.
- **Goals:** four current savings balances, contributions recorded as savings transfers, projected completion dates, and monthly what-if sliders.
- **Debt payoff:** four debts, controls beside both balance paths, distinct solid/dashed strokes and payoff-date markers, selected-method annotation, an accumulated interest-difference chart, an extra-payment slider, interest saved against no extra payment, per-debt payoff dates for both methods, and an expandable full monthly schedule.
- **Reports:** category trends, top merchants, savings rate, and month-over-month spending changes.
- **Benchmarks:** 2024 US Consumer Expenditure Survey figures and spending-share comparisons, with each row’s mapped envelopes, household spending subtotal, two-decimal household percentage, source, and mapping limitations.
- **Field guide:** practical household money guides and an interactive emergency-fund calculator.

All nine pages have hash routes and navigation links. The desktop sidebar becomes a bottom tab bar on phones; More opens every remaining page. Display settings include light/dark mode and USD, EUR, GBP, or EGP using `Intl.NumberFormat`.

## Data and persistence

The Morgan household is explicitly illustrative. A deterministic fixed-seed generator in `app/data/sample.js` creates more than 275 ledger entries across June–November 2026, 12 categories, three accounts, eight bills, four goals, and four debts. Monthly overtime, a September bonus, a July car repair, August annual home insurance, increasing autumn utilities, November holiday purchases, groceries, and savings transfers give each month a different cash flow. All monthly totals come from the same ledger selectors. November is through the 26th; earlier sample months are complete. Savings goal balances include the sample transfers and opening savings. Debt balances are a separate November 26 snapshot; the calculator does not claim to synchronize lender balances.

State saves to `localStorage` on this device, with an in-memory fallback if storage is unavailable. CSV export preserves the current ledger filters. Clearing browser storage resets the sample book. Currency changes the display denomination, not purchasing power or exchange rates; source BLS dollar amounts always remain USD.

Existing books migrate to the revised sample without a reset: unchanged sample fields and untouched default limits update, personal entries and field edits remain, and deleted sample entries stay deleted. New sample savings reconcile with the current goal balances. Phone ledgers, reports, and payoff schedules stack into entries to avoid sideways tables.

Benchmark source: U.S. Bureau of Labor Statistics, Consumer Expenditure Surveys, 2024 annual averages, released December 19, 2025. The app links to the dated BLS release at `https://www.bls.gov/news.release/archives/cesan_12192025.htm`. The comparison explains that national expenditure definitions differ from a household cash-flow ledger.

## Source outline

- `app/main.js`: shell, settings, navigation, and boot.
- `app/router.js`: hash routing, on-demand view loading, and view rendering. Only the active page and its dependencies load at startup; imported modules are reused on return visits.
- `app/store.js`: persistence, ledger selectors, envelopes, and bill synchronization.
- `app/money.js`: dates, percentages, and currency formatting.
- `app/data/`: deterministic household data and sourced benchmark figures.
- `app/views/`: one module per page, with rendering and scoped event handlers.
- `app/charts/`: lightweight inline SVG and CSS charts with accessible descriptions.
- `app/lib/`: shared UI helpers, validated transaction form, and pure debt simulation.
- `app/styles/`: separate base, layout, component, chart, and dark-theme styles.

The app uses semantic landmarks, named controls, visible keyboard focus, reduced-motion support, native form validation, and live result announcements. No browser or server was run during authoring. The supplied entry files, vendor code, and `tools/shoot.sh` are unchanged.
