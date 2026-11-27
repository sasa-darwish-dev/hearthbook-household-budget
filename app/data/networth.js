// Illustrative balances at the sample book's reference date; home equity is net of mortgage.
export const defaultAssets = {
  checking: 3860, savings: 27240, retirement: 68400, car: 14800, homeEquity: 0,
};
export const assetNames = {
  checking: 'Combined checking', savings: 'Savings', retirement: 'Retirement',
  car: 'Family car', homeEquity: 'Home equity',
};

export function netWorthHistory(current) {
  // Fixed monthly movements retain history when today's valuations are edited.
  const offsets = [-16480, -15120, -13650, -11800, -10420, -8870, -7540, -6210, -5020, -3180, -1540, 0];
  return offsets.map((offset, index) => ({
    month: new Date(2025, 11 + index, 1).toLocaleDateString('en-US', { month: 'short' }),
    value: 93630 + offset + (index === 11 ? current - 93630 : 0),
  }));
}
