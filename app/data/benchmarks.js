// BLS Consumer Expenditure Surveys, 2024 annual averages.
// Released December 19, 2025. Dollar figures remain USD in every display currency.
export const benchmarkSource = {
  year: 2024,
  release: 'December 19, 2025',
  url: 'https://www.bls.gov/news.release/archives/cesan_12192025.htm',
  total: 78535,
  income: 104207,
};

export const benchmarks = [
  { name: 'Housing', share: 33.4, amount: 26266, categories: ['housing', 'utilities'] },
  { name: 'Transportation', share: 17.0, amount: 13318, categories: ['transport'] },
  { name: 'Food', share: 12.9, amount: 10169, categories: ['groceries', 'dining'] },
  { name: 'Personal insurance and pensions', share: 12.5, amount: 9797, categories: ['insurance'] },
  { name: 'Healthcare', share: 7.9, amount: 6197, categories: ['health'] },
  { name: 'Entertainment', share: 4.6, amount: 3609, categories: ['fun'] },
  { name: 'Cash contributions', share: 2.9, amount: 2292, categories: ['giving'] },
  { name: 'Apparel and services', share: 2.5, amount: 2001, categories: ['shopping'] },
  { name: 'Education', share: 2.0, amount: 1569, categories: ['kids'] },
  { name: 'Miscellaneous', share: 1.6, amount: 1218, categories: [] },
  { name: 'Personal care', share: 1.2, amount: 978, categories: [] },
  { name: 'Alcoholic beverages', share: 0.8, amount: 643, categories: [] },
  { name: 'Tobacco', share: 0.4, amount: 352, categories: [] },
  { name: 'Reading', share: 0.2, amount: 125, categories: [] },
];
