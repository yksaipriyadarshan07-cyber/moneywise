import { describe, it } from 'node:test';
import { expect } from '../test/expect.js';
import { getBudgetStatus, getMonthRange, getMonthlySpending } from './budget.js';

const TODAY = '2026-12-19';

const rec = (overrides) => ({
  id: overrides.id || Math.random().toString(36).slice(2),
  date: TODAY,
  type: 'out',
  category: 'Food & snacks',
  amount: 100,
  ...overrides,
});

describe('monthly budget pure functions', () => {
  it('computes month start and end dates including leap years', () => {
    expect(getMonthRange('2026-12-19')).toMatchObject({
      yearMonth: '2026-12',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });
    expect(getMonthRange('2028-02-10')).toMatchObject({
      yearMonth: '2028-02',
      startDate: '2028-02-01',
      endDate: '2028-02-29',
    });
    expect(getMonthRange('invalid').startDate).toBeNull();
  });

  it('sums only expenses in the current calendar month', () => {
    const records = [
      rec({ date: '2026-11-30', amount: 500 }), // previous month
      rec({ date: '2026-12-01', amount: 250 }),
      rec({ date: '2026-12-19', type: 'in', category: 'Pocket money', amount: 1000 }), // income
      rec({ date: '2026-12-31', amount: 150 }),
      rec({ date: '2027-01-01', amount: 900 }), // next month
    ];
    expect(getMonthlySpending(records, TODAY)).toBe(400);
  });

  it('handles no budget set gracefully', () => {
    const status = getBudgetStatus({ records: [rec({ amount: 300 })], budget: null, today: TODAY });
    expect(status).toMatchObject({
      hasBudget: false,
      spent: 300,
      limit: null,
      level: 'none',
      alertMessage: '',
    });
  });

  it('returns ok up to 80%, warning above 80%, and over at/above 100%', () => {
    const at80 = getBudgetStatus({ records: [rec({ amount: 800 })], budget: 1000, today: TODAY });
    expect(at80).toMatchObject({
      level: 'ok',
      percentUsed: 80,
      barPercent: 80,
      remaining: 200,
      overBy: 0,
      alertMessage: '',
    });

    const at85 = getBudgetStatus({ records: [rec({ amount: 850 })], budget: 1000, today: TODAY });
    expect(at85).toMatchObject({
      level: 'warning',
      percentUsed: 85,
      barPercent: 85,
      remaining: 150,
    });
    expect(at85.alertMessage).toMatch(/passed 80%/);

    const at100 = getBudgetStatus({ records: [rec({ amount: 1000 })], budget: 1000, today: TODAY });
    expect(at100).toMatchObject({ level: 'over', percentUsed: 100, remaining: 0, overBy: 0 });
    expect(at100.alertMessage).toMatch(/100%/);

    const at125 = getBudgetStatus({ records: [rec({ amount: 1250 })], budget: 1000, today: TODAY });
    expect(at125).toMatchObject({
      level: 'over',
      percentUsed: 125,
      barPercent: 100,
      remaining: 0,
      overBy: 250,
    });
    expect(at125.alertMessage).toMatch(/Over budget/);
  });
});
