import { parseISODate, roundMoney, toISODate } from './calculations.js';
import { formatINR } from './format.js';

const MONTH_LABEL_FMT = new Intl.DateTimeFormat('en-IN', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Return the inclusive start/end ISO dates for the calendar month containing `today`. */
export function getMonthRange(today = toISODate()) {
  const parsed = parseISODate(today);
  if (!parsed) {
    return { yearMonth: '', label: '', startDate: null, endDate: null };
  }
  const year = parsed.getUTCFullYear();
  const monthIndex = parsed.getUTCMonth(); // 0-11
  const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const mm = String(monthIndex + 1).padStart(2, '0');
  const yyyy = String(year).padStart(4, '0');
  const dd = String(lastDay).padStart(2, '0');

  return {
    yearMonth: `${yyyy}-${mm}`,
    label: MONTH_LABEL_FMT.format(new Date(Date.UTC(year, monthIndex, 1))),
    startDate: `${yyyy}-${mm}-01`,
    endDate: `${yyyy}-${mm}-${dd}`,
  };
}

/** Sum all expense ('out') records falling in the calendar month containing `today`. */
export function getMonthlySpending(records = [], today = toISODate()) {
  const { startDate, endDate } = getMonthRange(today);
  if (!startDate || !Array.isArray(records)) return 0;

  let total = 0;
  for (const record of records) {
    if (!record || record.type !== 'out') continue;
    if (!record.date || record.date < startDate || record.date > endDate) continue;
    const amount = Number(record.amount);
    if (!Number.isFinite(amount) || amount <= 0) continue;
    total += amount;
  }
  return roundMoney(total);
}

/**
 * Pure status for the user's monthly spending budget.
 * Alert levels:
 *   - 'none': no budget set
 *   - 'ok': spending <= 80% of budget
 *   - 'warning': spending passed 80% (80% < spent <= 100%)
 *   - 'over': spending passed 100% (spent > budget)
 */
export function getBudgetStatus({ records = [], budget = null, today = toISODate() } = {}) {
  const month = getMonthRange(today);
  const spent = getMonthlySpending(records, today);
  const limit = Number(budget);
  const hasBudget = Number.isFinite(limit) && limit > 0;

  if (!hasBudget) {
    return {
      hasBudget: false,
      monthLabel: month.label,
      yearMonth: month.yearMonth,
      spent,
      limit: null,
      remaining: null,
      overBy: 0,
      percentUsed: 0,
      barPercent: 0,
      level: 'none',
      alertMessage: '',
    };
  }

  const cleanLimit = roundMoney(limit);
  const remaining = roundMoney(Math.max(0, cleanLimit - spent));
  const overBy = roundMoney(Math.max(0, spent - cleanLimit));
  const rawPercent = (spent / cleanLimit) * 100;
  const percentUsed = Math.round(rawPercent);
  const barPercent = Math.min(100, Math.max(0, rawPercent));

  let level = 'ok';
  let alertMessage = '';

  if (spent > cleanLimit) {
    level = 'over';
    alertMessage = `Over budget! You've passed 100% of your ${formatINR(cleanLimit)} limit by ${formatINR(overBy)}.`;
  } else if (spent === cleanLimit) {
    level = 'over';
    alertMessage = `You've reached 100% of your ${formatINR(cleanLimit)} monthly budget.`;
  } else if (spent > cleanLimit * 0.8) {
    level = 'warning';
    alertMessage = `Heads up: you've passed 80% of your monthly budget (${percentUsed}% used, ${formatINR(remaining)} left).`;
  }

  return {
    hasBudget: true,
    monthLabel: month.label,
    yearMonth: month.yearMonth,
    spent,
    limit: cleanLimit,
    remaining,
    overBy,
    percentUsed,
    barPercent,
    level,
    alertMessage,
  };
}
