export const months = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
export const sampleToday = '2026-11-26';
export const accounts = ['Joint checking', 'Family card', 'Savings account'];

// Month-specific rhythms are shared by the ledger, bills, and envelope plans.
const monthlyPatterns = [
  { overtime: [64, 112], electric: 118, groceries: 108, savings: 0.85 },
  { overtime: [168, 96], electric: 136, groceries: 132, savings: 1 },
  { overtime: [48, 80], electric: 129, groceries: 141, savings: 0.65 },
  { overtime: [124, 192], electric: 142, groceries: 116, savings: 1.7 },
  { overtime: [88, 136], electric: 184, groceries: 126, savings: 1 },
  { overtime: [176, 224], electric: 226, groceries: 158, savings: 1.2 },
];

export function billForMonth(bill, month) {
  const pattern = monthlyPatterns[months.indexOf(month)];
  return { ...bill, amount: bill.id === 'electric' && pattern ? pattern.electric : bill.amount };
}

export const categories = [
  { id: 'housing', name: 'Housing', color: '#315944', group: 'needs', limit: 2050, symbol: '⌂' },
  { id: 'groceries', name: 'Groceries', color: '#80936a', group: 'needs', limit: 720, symbol: '◒' },
  { id: 'transport', name: 'Transport', color: '#d09a47', group: 'needs', limit: 520, symbol: '↗' },
  { id: 'utilities', name: 'Utilities', color: '#748c91', group: 'needs', limit: 380, symbol: 'ϟ' },
  { id: 'kids', name: 'Kids & school', color: '#b77859', group: 'needs', limit: 650, symbol: '✎' },
  { id: 'dining', name: 'Dining out', color: '#bf7054', group: 'wants', limit: 260, symbol: '♧' },
  { id: 'health', name: 'Health', color: '#8d809b', group: 'needs', limit: 180, symbol: '+' },
  { id: 'shopping', name: 'Shopping', color: '#a58c68', group: 'wants', limit: 300, symbol: '◇' },
  { id: 'fun', name: 'Fun & family', color: '#668d85', group: 'wants', limit: 240, symbol: '☼' },
  { id: 'insurance', name: 'Insurance', color: '#717f56', group: 'needs', limit: 210, symbol: '▱' },
  { id: 'giving', name: 'Giving', color: '#a06b78', group: 'wants', limit: 90, symbol: '♡' },
  { id: 'savings', name: 'Savings', color: '#426f57', group: 'savings', limit: 1400, symbol: '↟' },
];

export const bills = [
  { id: 'rent', name: 'Maple House · rent', short: 'Rent', amount: 2050, day: 2, category: 'housing', autopay: true },
  { id: 'school', name: 'Little Oaks after-school', short: 'After-school', amount: 480, day: 5, category: 'kids', autopay: true },
  { id: 'electric', name: 'City Electric', short: 'Electric', amount: 145, day: 8, category: 'utilities', autopay: false },
  { id: 'insurance', name: 'Evergreen Insurance', short: 'Insurance', amount: 190, day: 12, category: 'insurance', autopay: true },
  { id: 'car', name: 'Family car payment', short: 'Car payment', amount: 310, day: 18, category: 'transport', autopay: true },
  { id: 'internet', name: 'Neighborhood Internet', short: 'Internet', amount: 65, day: 24, category: 'utilities', autopay: true },
  { id: 'mobile', name: 'Family mobile plan', short: 'Mobile plan', amount: 85, day: 27, category: 'utilities', autopay: true },
  { id: 'water', name: 'City Water', short: 'Water', amount: 48, day: 29, category: 'utilities', autopay: false },
];

export const goals = [
  { id: 'emergency', name: 'Our rainy-day fund', note: 'A little peace of mind', target: 18000, saved: 12450, monthly: 700, icon: 'umbrella', color: '#315944' },
  { id: 'vacation', name: 'A week by the sea', note: 'Summer, with sandy toes', target: 4500, saved: 2340, monthly: 300, icon: 'sun', color: '#b77845' },
  { id: 'college', name: 'Their next chapter', note: 'College fund for the kids', target: 30000, saved: 8600, monthly: 250, icon: 'book', color: '#7c7f9a' },
  { id: 'car', name: 'The next family car', note: 'Saving for the road ahead', target: 12000, saved: 3850, monthly: 150, icon: 'car', color: '#a35f49' },
];

export const debts = [
  { id: 'card', name: 'Everyday card', balance: 2450, apr: 22.9, minimum: 90, type: 'Credit card' },
  { id: 'store', name: 'Home store card', balance: 1180, apr: 17.9, minimum: 65, type: 'Credit card' },
  { id: 'auto', name: 'Family car loan', balance: 9840, apr: 5.4, minimum: 310, type: 'Auto loan' },
  { id: 'student', name: 'Student loan', balance: 7200, apr: 4.3, minimum: 145, type: 'Education loan' },
];

// A fixed-seed generator gives every installation the same six-month ledger.
// Integer cents prevent gradual rounding drift. Nothing is randomized at render time.
export function createSampleState(sampleRevision = 2) {
  let seed = 4137;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const transactions = [];
  const paid = {};
  let sequence = 0;
  function add(month, day, merchant, amount, category, account = 'Joint checking', extra = {}) {
    const date = `${month}-${String(day).padStart(2, '0')}`;
    if (date > sampleToday) return;
    transactions.push({ id: `sample-${++sequence}`, date, merchant, amount: Math.round(amount * 100) / 100, category, account, ...extra });
  }
  months.forEach((month, index) => {
    const pattern = monthlyPatterns[index];
    [1, 15].forEach((day, payday) => {
      add(month, day, 'Alex · design studio', 2400, 'income');
      add(month, day, 'Jamie · community hospital', 1800 + (sampleRevision > 1 ? pattern.overtime[payday] : 0), 'income');
      goals.forEach(goal => add(month, day + 1, goal.name, goal.monthly * (sampleRevision > 1 ? pattern.savings : 1) / 2, 'savings', 'Savings account', { goalId: goal.id }));
    });
    bills.forEach(bill => {
      if (`${month}-${String(bill.day).padStart(2, '0')}` <= sampleToday) {
        const amount = sampleRevision > 1 ? billForMonth(bill, month).amount : bill.amount;
        add(month, bill.day, bill.name, amount, bill.category, 'Joint checking', { billId: bill.id });
        paid[`${month}:${bill.id}`] = true;
      }
    });
    [3, 9, 16, 23].forEach(day => {
      add(month, day, 'Green Basket Market', (sampleRevision > 1 ? pattern.groceries : 120) + Math.floor(next() * 65) + index * 2, 'groceries', 'Family card');
      add(month, day + 1, 'Corner bakery', 8 + Math.floor(next() * 15), 'groceries', 'Family card');
    });
    [6, 13, 21].forEach(day => {
      add(month, day, 'Maple Street Kitchen', 35 + Math.floor(next() * 32), 'dining', 'Family card');
      add(month, day + 1, 'Oak Avenue Fuel', 36 + Math.floor(next() * 19), 'transport', 'Family card');
    });
    add(month, 10, 'Friday pizza night', 42, 'dining', 'Family card');
    add(month, 19, 'The little coffee cart', 18, 'dining', 'Family card');
    add(month, 7, 'School lunches', 62, 'kids');
    add(month, 20, 'Art club & supplies', 45 + Math.floor(next() * 30), 'kids', 'Family card');
    add(month, 11, 'Community Pharmacy', 24 + Math.floor(next() * 30), 'health', 'Family card');
    add(month, 22, 'Family dental copay', 45, 'health');
    add(month, 14, 'Second Story Books & Clothes', 60 + Math.floor(next() * 70), 'shopping', 'Family card');
    add(month, 17, 'Everyday card payment', 90, 'shopping');
    add(month, 18, 'Home store card payment', 65, 'shopping');
    add(month, 4, 'Student loan payment', 145, 'kids');
    add(month, 9, 'Family movie membership', 24, 'fun', 'Family card');
    add(month, 25, 'Weekend at the science museum', 48 + Math.floor(next() * 25), 'fun', 'Family card');
    add(month, 21, 'Neighborhood food pantry', 60, 'giving');
  });
  // Append one-off events after recurring entries to keep existing sample IDs stable.
  if (sampleRevision > 1) {
    add('2026-07', 22, 'Oak Garage · brakes & service', 685, 'transport');
    add('2026-08', 6, 'Evergreen · annual home coverage', 720, 'insurance');
    add('2026-08', 19, 'New school year · shoes & backpacks', 186, 'shopping', 'Family card');
    add('2026-09', 15, 'Alex · project completion bonus', 1800, 'income');
    add('2026-10', 23, 'Autumn fair · family afternoon', 96, 'fun', 'Family card');
    add('2026-11', 19, 'Holiday gifts · family wish lists', 368, 'shopping', 'Family card');
    add('2026-11', 22, 'Gathering around the table · holiday food', 124, 'groceries', 'Family card');
    add('2026-11', 23, 'Winter coats for the kids', 142, 'shopping', 'Family card');
  }
  return {
    version: 1,
    sampleRevision,
    month: '2026-11',
    currency: 'USD',
    theme: 'light',
    householdName: 'The Morgan household',
    cushion: 1000,
    assets: { checking: 3860, savings: 27240, retirement: 68400, car: 14800, homeEquity: 0 },
    rules: [],
    allocations: {},
    transactions,
    paid,
    goals: goals.map(goal => ({
      ...goal,
      saved: Math.round((goal.saved - goal.monthly * 6 + transactions.filter(row => row.goalId === goal.id).reduce((sum, row) => sum + row.amount, 0)) * 100) / 100,
    })),
    budgets: Object.fromEntries(months.map((month, index) => [month, Object.fromEntries(categories.map(category => {
      let limit = category.limit;
      if (sampleRevision > 1) {
        if (category.id === 'savings') limit = Math.round(1400 * monthlyPatterns[index].savings);
        if (category.id === 'utilities') limit = monthlyPatterns[index].electric + 218;
        if (category.id === 'transport' && index === 1) limit = 1180;
        if (category.id === 'insurance' && index === 2) limit = 930;
        if (category.id === 'shopping' && index === 5) limit = 750;
        if (category.id === 'groceries' && index === 5) limit = 960;
      }
      return [category.id, limit];
    }))])),
    rollover: false,
  };
}
