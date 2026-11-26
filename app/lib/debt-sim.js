// Fixed monthly budget. Minimums on retired debts roll into the next debt.
// Interest accrues monthly before payment, using APR / 12, rounded to cents.
export function simulatePayoff(debts, extra = 0, method = 'avalanche') {
  const cents = value => Math.round(value * 100) / 100;
  const loans = debts.map(debt => ({ ...debt, balance: cents(debt.balance) }));
  const monthlyBudget = cents(loans.reduce((sum, loan) => sum + loan.minimum, 0) + extra);
  const schedule = [];
  const balances = [cents(loans.reduce((sum, loan) => sum + loan.balance, 0))];
  const order = [];
  const milestones = [];
  let interest = 0;
  for (let month = 1; month <= 600 && loans.some(loan => loan.balance > 0); month++) {
    let monthlyInterest = 0;
    let remaining = monthlyBudget;
    let payment = 0;
    loans.forEach(loan => {
      const charge = cents(loan.balance * loan.apr / 1200);
      loan.balance = cents(loan.balance + charge);
      monthlyInterest += charge;
    });
    loans.forEach(loan => {
      const paid = cents(Math.min(loan.minimum, loan.balance, remaining));
      loan.balance = cents(loan.balance - paid);
      remaining = cents(remaining - paid);
      payment += paid;
    });
    const priority = loans.filter(loan => loan.balance > 0).sort((a, b) => method === 'snowball'
      ? a.balance - b.balance || b.apr - a.apr : b.apr - a.apr || a.balance - b.balance);
    priority.forEach(loan => {
      const paid = cents(Math.min(remaining, loan.balance));
      loan.balance = cents(loan.balance - paid);
      remaining = cents(remaining - paid);
      payment += paid;
    });
    loans.filter(loan => loan.balance === 0 && !order.includes(loan.name)).forEach(loan => {
      order.push(loan.name);
      milestones.push({ id: loan.id, name: loan.name, month });
    });
    const balance = cents(loans.reduce((sum, loan) => sum + loan.balance, 0));
    interest = cents(interest + monthlyInterest);
    balances.push(balance);
    schedule.push({ month, payment: cents(payment), interest: cents(monthlyInterest), balance });
  }
  return { months: schedule.length, interest, monthlyBudget, schedule, balances, order, milestones, paidOff: balances.at(-1) === 0 };
}
