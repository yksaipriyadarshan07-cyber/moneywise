import { describe, it } from 'node:test';
import { expect } from '../test/expect.js';
import {
  addDaysISO,
  buildAlerts,
  calculateTotals,
  differenceInCalendarDays,
  filterRecords,
  getDaysSinceLastEntry,
  getGoalAlert,
  getGoalStatus,
  getInactivityAlert,
  getLast7Days,
  getSpendingAlert,
  getSpendingByCategory,
  getTopExpenseCategory,
  hasRecentEntries,
  parseISODate,
  roundMoney,
  sortRecordsNewestFirst,
  summarizeLast7Days,
  toISODate,
} from './calculations.js';
import { createSampleData } from './sampleData.js';

const TODAY = '2026-12-19';

const rec = (overrides) => ({
  id: overrides.id || Math.random().toString(36).slice(2),
  date: '2026-12-19',
  type: 'out',
  category: 'Food & snacks',
  amount: 100,
  ...overrides,
});

describe('date helpers', () => {
  it('accepts real calendar dates and rejects impossible ones', () => {
    expect(parseISODate('2026-12-19')).not.toBeNull();
    expect(parseISODate('2028-02-29')).not.toBeNull(); // leap year
    expect(parseISODate('2026-02-29')).toBeNull(); // not a leap year
    expect(parseISODate('2026-02-31')).toBeNull();
    expect(parseISODate('2026-04-31')).toBeNull();
    expect(parseISODate('2026-13-01')).toBeNull();
    expect(parseISODate('2026-00-10')).toBeNull();
    expect(parseISODate('19-12-2026')).toBeNull();
    expect(parseISODate('')).toBeNull();
    expect(parseISODate(null)).toBeNull();
  });

  it('formats local dates as YYYY-MM-DD with zero padding', () => {
    expect(toISODate(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(toISODate(new Date(2026, 11, 19))).toBe('2026-12-19');
    expect(toISODate(new Date('not a date'))).toBe('');
  });

  it('adds and subtracts calendar days across month and year boundaries', () => {
    expect(addDaysISO('2026-12-19', 1)).toBe('2026-12-20');
    expect(addDaysISO('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysISO('2028-03-01', -1)).toBe('2028-02-29');
    expect(addDaysISO('2026-01-01', -1)).toBe('2025-12-31');
    expect(addDaysISO('2026-12-19', -6)).toBe('2026-12-13');
    expect(addDaysISO('bad', 2)).toBeNull();
  });

  it('computes whole calendar day differences', () => {
    expect(differenceInCalendarDays('2026-12-19', '2026-12-19')).toBe(0);
    expect(differenceInCalendarDays('2026-12-19', '2027-01-18')).toBe(30);
    expect(differenceInCalendarDays('2026-12-19', '2026-12-16')).toBe(-3);
    expect(differenceInCalendarDays('2026-12-19', 'bad')).toBeNull();
  });
});

describe('calculateTotals', () => {
  it('returns zeros for no records', () => {
    expect(calculateTotals([])).toEqual({
      totalIn: 0,
      totalOut: 0,
      balance: 0,
      count: 0,
      inCount: 0,
      outCount: 0,
    });
  });

  it('sums money in and out and handles paise without float noise', () => {
    const records = [
      rec({ type: 'in', category: 'Pocket money', amount: 0.1 }),
      rec({ type: 'in', category: 'Pocket money', amount: 0.2 }),
      rec({ type: 'out', amount: 0.05 }),
    ];
    expect(calculateTotals(records)).toMatchObject({
      totalIn: 0.3,
      totalOut: 0.05,
      balance: 0.25,
    });
  });

  it('can return a negative balance', () => {
    const records = [
      rec({ type: 'in', category: 'Pocket money', amount: 500 }),
      rec({ type: 'out', amount: 720 }),
    ];
    expect(calculateTotals(records)).toMatchObject({
      totalIn: 500,
      totalOut: 720,
      balance: -220,
    });
  });

  it('uses the sample data totals', () => {
    const { records } = createSampleData(TODAY);
    expect(calculateTotals(records)).toMatchObject({
      totalIn: 2900,
      totalOut: 2180,
      balance: 720,
    });
  });

  it('excludes invalid records from count so count matches inCount + outCount', () => {
    const records = [
      rec({ type: 'in', category: 'Pocket money', amount: 200 }),
      rec({ type: 'out', amount: 0 }),
      rec({ type: 'out', amount: -50 }),
      rec({ type: 'out', amount: 75 }),
    ];
    expect(calculateTotals(records)).toEqual({
      totalIn: 200,
      totalOut: 75,
      balance: 125,
      count: 2,
      inCount: 1,
      outCount: 1,
    });
  });
});

describe('sortRecordsNewestFirst', () => {
  it('orders by date descending and keeps insertion order for ties', () => {
    const input = [
      rec({ id: 'new-today', date: '2026-12-18' }),
      rec({ id: 'older', date: '2026-12-10' }),
      rec({ id: 'oldest', date: '2026-11-01' }),
      rec({ id: 'newer-today', date: '2026-12-18' }),
    ];
    const snapshot = input.map((r) => r.id);
    expect(sortRecordsNewestFirst(input).map((r) => r.id)).toEqual([
      'new-today',
      'newer-today',
      'older',
      'oldest',
    ]);
    expect(input.map((r) => r.id)).toEqual(snapshot); // input untouched
  });
});

describe('getSpendingByCategory', () => {
  it('computes sorted category totals and shares', () => {
    const result = getSpendingByCategory(createSampleData(TODAY).records);
    expect(result.map((item) => [item.category, item.amount, item.percent])).toEqual([
      ['Food & snacks', 600, 28],
      ['Books', 530, 24],
      ['Other', 470, 22],
      ['Entertainment', 350, 16],
      ['Travel', 230, 11],
    ]);
    expect(result.reduce((sum, item) => sum + item.share, 0)).toBeCloseTo(1, 10);
  });

  it('ignores money in and returns an empty list when there are no expenses', () => {
    expect(
      getSpendingByCategory([
        rec({ type: 'in', category: 'Pocket money', amount: 500 }),
      ]),
    ).toEqual([]);
    expect(getSpendingByCategory([])).toEqual([]);
    expect(getTopExpenseCategory([])).toBeNull();
  });

  it('breaks ties using the canonical category order', () => {
    const result = getSpendingByCategory([
      rec({ category: 'Travel', amount: 100 }),
      rec({ category: 'Food & snacks', amount: 100 }),
    ]);
    expect(result.map((item) => item.category)).toEqual(['Food & snacks', 'Travel']);
    expect(result[0].percent).toBe(50);
  });
});

describe('filterRecords', () => {
  const records = [
    rec({ id: 'a', date: '2026-12-01', category: 'Food & snacks', note: 'Canteen lunch' }),
    rec({ id: 'b', date: '2026-12-10', category: 'Travel', note: 'Auto to tuition' }),
    rec({ id: 'c', date: '2026-12-19', category: 'Food & snacks', note: 'Cold coffee' }),
    rec({ id: 'd', date: '2026-12-15', category: 'Books', amount: 250 }),
  ];

  it('filters by category', () => {
    expect(filterRecords(records, { category: 'Food & snacks' }).map((r) => r.id)).toEqual([
      'a',
      'c',
    ]);
  });

  it('filters by an inclusive date range', () => {
    expect(
      filterRecords(records, { from: '2026-12-10', to: '2026-12-15' }).map((r) => r.id),
    ).toEqual(['b', 'd']);
    expect(filterRecords(records, { from: '2026-12-19' }).map((r) => r.id)).toEqual(['c']);
    expect(filterRecords(records, { to: '2026-12-01' }).map((r) => r.id)).toEqual(['a']);
  });

  it('searches notes case-insensitively and ignores non-note text', () => {
    expect(filterRecords(records, { query: '  COFFEE ' }).map((r) => r.id)).toEqual(['c']);
    expect(filterRecords(records, { query: 'Books' })).toEqual([]); // category is not a note
    expect(filterRecords(records, { query: 'zzz' })).toEqual([]);
  });

  it('combines filters and returns nothing for an inverted range', () => {
    expect(
      filterRecords(records, {
        query: 'canteen',
        category: 'Food & snacks',
        from: '2026-11-01',
        to: '2026-12-31',
      }).map((r) => r.id),
    ).toEqual(['a']);
    expect(filterRecords(records, { from: '2026-12-20', to: '2026-12-01' })).toEqual([]);
  });
});

describe('"This week" = last 7 days including today and the 6 days before', () => {
  const records = [
    rec({ id: 'too-old', date: '2026-12-12', amount: 999 }), // 7 days before
    rec({ id: 'first-day', date: '2026-12-13', type: 'in', category: 'Pocket money', amount: 500 }),
    rec({ id: 'middle', date: '2026-12-16', amount: 100 }),
    rec({ id: 'today', date: '2026-12-19', amount: 50 }),
    rec({ id: 'future', date: '2026-12-20', amount: 700 }),
  ];

  it('includes exactly today and the six previous days', () => {
    expect(getLast7Days(records, TODAY).map((r) => r.id)).toEqual(['today', 'middle', 'first-day']);
    expect(summarizeLast7Days(records, TODAY)).toMatchObject({
      startDate: '2026-12-13',
      endDate: '2026-12-19',
      totalIn: 500,
      totalOut: 150,
      balance: 350,
      count: 3,
    });
  });

  it('summarises the sample week as ₹900 in and ₹490 out', () => {
    const summary = summarizeLast7Days(createSampleData(TODAY).records, TODAY);
    expect(summary).toMatchObject({ totalIn: 900, totalOut: 490, count: 8 });
  });

  it('returns null window dates when today is invalid', () => {
    expect(summarizeLast7Days(records, 'bad-date')).toMatchObject({
      startDate: null,
      endDate: null,
      records: [],
      count: 0,
    });
  });
});

describe('inactivity detection', () => {
  it('counts today and the two days before as the last 3 days', () => {
    expect(hasRecentEntries([rec({ date: '2026-12-17' })], TODAY)).toBe(true);
    expect(hasRecentEntries([rec({ date: '2026-12-18' })], TODAY)).toBe(true);
    expect(hasRecentEntries([rec({ date: '2026-12-19' })], TODAY)).toBe(true);
    expect(hasRecentEntries([rec({ date: '2026-12-16' })], TODAY)).toBe(false);
    expect(hasRecentEntries([rec({ date: '2026-12-20' })], TODAY)).toBe(false); // future only
    expect(hasRecentEntries([], TODAY)).toBe(false);
  });

  it('reports days since the latest entry on or before today', () => {
    expect(getDaysSinceLastEntry([], TODAY)).toBeNull();
    expect(getDaysSinceLastEntry([rec({ date: '2026-12-16' })], TODAY)).toBe(3);
    expect(
      getDaysSinceLastEntry(
        [rec({ date: '2026-12-10' }), rec({ date: '2026-12-18' }), rec({ date: '2026-12-25' })],
        TODAY,
      ),
    ).toBe(1);
  });

  it('shows a reminder only when there are no entries in the last 3 days', () => {
    expect(getInactivityAlert([rec({ date: '2026-12-17' })], TODAY)).toBeNull();
    expect(getInactivityAlert([rec({ date: '2026-12-16' })], TODAY)).toMatchObject({
      id: 'inactivity',
      tone: 'warning',
    });
    expect(getInactivityAlert([], TODAY).message).toMatch(/No entries in the last 3 days/);
    expect(getInactivityAlert(createSampleData(TODAY).records, TODAY)).toBeNull();
  });
});

describe('getGoalStatus and daily-saving maths', () => {
  const goal = { name: 'Headphones', targetAmount: 2000, targetDate: '2027-01-16' }; // 28 days

  it('handles no goal', () => {
    expect(getGoalStatus(null, 720, TODAY)).toMatchObject({
      hasGoal: false,
      reached: false,
      dailySaving: null,
      progressPercent: 0,
    });
  });

  it('rounds the daily saving up with Math.ceil', () => {
    const status = getGoalStatus(goal, 720, TODAY);
    expect(status).toMatchObject({
      hasGoal: true,
      reached: false,
      shortfall: 1280,
      daysRemaining: 28,
      dailySaving: 46, // ceil(1280 / 28) = ceil(45.714…) = 46
      targetDatePassed: false,
      isTargetToday: false,
    });
    expect(status.progressPercent).toBeCloseTo(36, 10);
  });

  it('handles exact multiples, paise and a one-day horizon', () => {
    expect(getGoalStatus({ ...goal, targetAmount: 1300 }, 720, TODAY).dailySaving).toBe(21); // ceil(580/28)=21
    expect(getGoalStatus({ ...goal, targetAmount: 1000.5 }, 500, TODAY).dailySaving).toBe(18); // ceil(500.5/28)=18
    expect(
      getGoalStatus({ name: 'Book', targetAmount: 1100, targetDate: '2026-12-20' }, 1000, TODAY)
        .dailySaving,
    ).toBe(100);
  });

  it('handles an already reached goal, including when its date has passed', () => {
    expect(getGoalStatus(goal, 2000, TODAY)).toMatchObject({
      reached: true,
      shortfall: 0,
      dailySaving: null,
      progressPercent: 100,
    });
    expect(getGoalStatus({ ...goal, targetDate: '2026-12-01' }, 2500, TODAY)).toMatchObject({
      reached: true,
      dailySaving: null,
      progressPercent: 100,
      shortfall: 0,
    });
  });

  it('handles daysRemaining = 0 and a passed target date', () => {
    const todayGoal = { ...goal, targetDate: TODAY };
    expect(getGoalStatus(todayGoal, 720, TODAY)).toMatchObject({
      daysRemaining: 0,
      isTargetToday: true,
      dailySaving: null,
      shortfall: 1280,
    });
    const passedGoal = { ...goal, targetDate: '2026-12-17' };
    expect(getGoalStatus(passedGoal, 720, TODAY)).toMatchObject({
      daysRemaining: -2,
      targetDatePassed: true,
      dailySaving: null,
      progressPercent: 36,
    });
  });

  it('clamps progress for negative balances and balances above the target', () => {
    expect(getGoalStatus(goal, -150, TODAY).progressPercent).toBe(0);
    expect(getGoalStatus(goal, 5000, TODAY).progressPercent).toBe(100);
    expect(getGoalStatus(goal, -150, TODAY).shortfall).toBe(2150);
  });
});

describe('smart alert messages', () => {
  const goal = { name: 'Headphones', targetAmount: 2000, targetDate: '2027-01-16' };

  it('formats the daily saving plan', () => {
    expect(getGoalAlert(goal, 720, TODAY).message).toBe(
      'Save ₹46 a day to reach your goal in 28 days.',
    );
    expect(
      getGoalAlert({ name: 'Book', targetAmount: 1100, targetDate: '2026-12-20' }, 1000, TODAY)
        .message,
    ).toBe('Save ₹100 a day to reach your goal in 1 day.');
  });

  it('handles reached, target today, target passed and no goal', () => {
    expect(getGoalAlert(goal, 2100, TODAY)).toMatchObject({ tone: 'success', title: 'Goal reached' });
    expect(getGoalAlert(goal, 2100, TODAY).message).toMatch(/^Goal reached!/);

    expect(getGoalAlert({ ...goal, targetDate: TODAY }, 720, TODAY)).toMatchObject({
      tone: 'warning',
      title: 'Goal date is today',
    });
    expect(getGoalAlert({ ...goal, targetDate: TODAY }, 720, TODAY).message).toBe(
      'Your goal date is today. You still need ₹1,280 to reach your goal.',
    );

    const passed = getGoalAlert({ ...goal, targetDate: '2026-12-17' }, 720, TODAY);
    expect(passed).toMatchObject({ tone: 'warning', title: 'Goal date has passed' });
    expect(passed.message).toBe(
      'Your goal date has passed 2 days ago. You are ₹1,280 short of your goal.',
    );

    expect(getGoalAlert(null, 720, TODAY)).toMatchObject({ tone: 'neutral', title: 'No goal set yet' });
    expect(getGoalAlert(null, 720, TODAY).message).toMatch(/No goal set yet/);
  });

  it('uses the top expense category share and handles zero spending', () => {
    expect(getSpendingAlert(createSampleData(TODAY).records).message).toBe(
      'Food & snacks is 28% of your spending.',
    );
    expect(getSpendingAlert([]).message).toBe(
      'No spending yet, so there is no top spending category.',
    );
    expect(
      getSpendingAlert([rec({ type: 'in', category: 'Pocket money', amount: 500 })]).message,
    ).toMatch(/No spending yet/);
  });

  it('builds all alerts from sample data, including the weekly snapshot', () => {
    const { records, goal: sampleGoal } = createSampleData(TODAY);
    const alerts = buildAlerts({ records, goal: sampleGoal, today: TODAY });
    expect(alerts.map((a) => a.id)).toEqual(['goal', 'top-category', 'this-week']);
    expect(alerts[0].message).toBe('Save ₹46 a day to reach your goal in 28 days.');
    expect(alerts[1].message).toBe('Food & snacks is 28% of your spending.');
    expect(alerts[2].message).toBe('This week you received ₹900 and spent ₹490.');
  });

  it('shows the inactivity reminder and friendly messages for empty data', () => {
    const alerts = buildAlerts({ records: [], goal: null, today: TODAY });
    expect(alerts.map((a) => a.id)).toEqual(['goal', 'top-category', 'inactivity', 'this-week']);
    expect(alerts.every((a) => typeof a.message === 'string' && a.message.length > 0)).toBe(true);
  });

  it('recalculates immediately when data changes', () => {
    const { records, goal: sampleGoal } = createSampleData(TODAY);
    const moreSpending = [
      ...records,
      rec({ date: TODAY, category: 'Books', amount: 1000, note: 'Textbooks' }),
    ];
    const before = buildAlerts({ records, goal: sampleGoal, today: TODAY });
    const after = buildAlerts({ records: moreSpending, goal: sampleGoal, today: TODAY });
    expect(before[0].message).toBe('Save ₹46 a day to reach your goal in 28 days.');
    expect(after[0].message).toBe('Save ₹82 a day to reach your goal in 28 days.'); // shortfall 2,280
    expect(after[1].message).toBe('Books is 48% of your spending.'); // 1,530 of 3,180
    expect(after.find((a) => a.id === 'inactivity')).toBeUndefined();
  });
});

describe('roundMoney', () => {
  it('rounds to paise safely', () => {
    expect(roundMoney(0.1 + 0.2)).toBe(0.3);
    expect(roundMoney('12.345')).toBe(12.35);
    expect(roundMoney(Infinity)).toBe(0);
  });
});
