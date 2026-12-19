import { describe, it } from 'node:test';
import { expect } from '../test/expect.js';
import { getLast30DaysCategoryAverages, simulateWhatIf } from './whatif.js';
import { createSampleData } from './sampleData.js';

const TODAY = '2026-12-19';

const rec = (overrides) => ({
  id: overrides.id || Math.random().toString(36).slice(2),
  date: TODAY,
  type: 'out',
  category: 'Food & snacks',
  amount: 300,
  ...overrides,
});

describe('What-if simulator pure functions', () => {
  it('handles empty data and no goal gracefully', () => {
    const result = simulateWhatIf({ records: [], goal: null, cuts: { 'Food & snacks': 50 }, today: TODAY });
    expect(result.hasData).toBe(false);
    expect(result.hasGoal).toBe(false);
    expect(result.currentDailySavingRate).toBe(0);
    expect(result.newDailySavingRate).toBe(0);
    expect(result.currentProjectedDate).toBeNull();
    expect(result.newProjectedDate).toBeNull();
    expect(result.daysSaved).toBeNull();
  });

  it('uses only the last 30 days including today for category averages', () => {
    const records = [
      rec({ date: '2026-11-19', category: 'Food & snacks', amount: 9999 }), // today-30 (excluded)
      rec({ date: '2026-11-20', category: 'Food & snacks', amount: 300 }), // today-29 (included)
      rec({ date: '2026-12-19', type: 'in', category: 'Pocket money', amount: 900 }), // today (included)
      rec({ date: '2026-12-20', category: 'Travel', amount: 600 }), // future (excluded)
    ];
    const baseline = getLast30DaysCategoryAverages(records, TODAY);
    expect(baseline.totalIn).toBe(900);
    expect(baseline.totalOut).toBe(300);
    expect(baseline.avgDailyIn).toBeCloseTo(30, 5);
    expect(baseline.avgDailyOut).toBeCloseTo(10, 5);
    expect(baseline.currentDailySavingRate).toBeCloseTo(20, 5);
    expect(baseline.byCategory.find((c) => c.category === 'Food & snacks').dailyAvg).toBeCloseTo(10, 5);
    expect(baseline.byCategory.find((c) => c.category === 'Travel').total30).toBe(0);
  });

  it('projects faster goal completion when cutting spending', () => {
    const records = [
      rec({ date: TODAY, type: 'in', category: 'Pocket money', amount: 1800 }), // +60/day
      rec({ date: TODAY, category: 'Food & snacks', amount: 900 }), // -30/day
    ];
    // balance = 900, target = 1800 -> shortfall = 900
    // current rate = 30/day -> 30 days (2027-01-18)
    // cut Food & snacks 100% -> new rate = 60/day -> 15 days (2027-01-03), saves 15 days
    const goal = { name: 'Headphones', targetAmount: 1800, targetDate: '2027-02-01' };
    const result = simulateWhatIf({
      records,
      goal,
      cuts: { 'Food & snacks': 100 },
      today: TODAY,
    });
    expect(result.currentDailySavingRate).toBeCloseTo(30, 5);
    expect(result.newDailySavingRate).toBeCloseTo(60, 5);
    expect(result.currentProjectedDays).toBe(30);
    expect(result.currentProjectedDate).toBe('2027-01-18');
    expect(result.newProjectedDays).toBe(15);
    expect(result.newProjectedDate).toBe('2027-01-03');
    expect(result.daysSaved).toBe(15);
    expect(result.dailySavedFromCuts).toBeCloseTo(30, 5);
    expect(result.monthlySavedFromCuts).toBeCloseTo(900, 5);
  });

  it('clamps cut percentages between 0 and 100 and handles reached goal', () => {
    const { records, goal } = createSampleData(TODAY);
    const clamped = simulateWhatIf({
      records,
      goal,
      cuts: { 'Food & snacks': 250, Travel: -20 },
      today: TODAY,
    });
    expect(clamped.categories.find((c) => c.category === 'Food & snacks').cutPercent).toBe(100);
    expect(clamped.categories.find((c) => c.category === 'Travel').cutPercent).toBe(0);

    const reached = simulateWhatIf({
      records: [rec({ type: 'in', category: 'Pocket money', amount: 3000 })],
      goal: { name: 'Book', targetAmount: 500, targetDate: '2027-01-01' },
      cuts: {},
      today: TODAY,
    });
    expect(reached.reached).toBe(true);
    expect(reached.currentProjectedDays).toBeNull();
  });

  it('shows improved rate even when current pace is negative', () => {
    const records = [
      rec({ date: TODAY, type: 'in', category: 'Pocket money', amount: 300 }), // 10/day
      rec({ date: TODAY, category: 'Food & snacks', amount: 900 }), // 30/day
    ];
    const goal = { name: 'Shoes', targetAmount: 1000, targetDate: '2027-03-01' };
    // current = -20/day (unreachable), cut 100% -> new = +10/day (reachable!)
    const result = simulateWhatIf({ records, goal, cuts: { 'Food & snacks': 100 }, today: TODAY });
    expect(result.currentProjectedDays).toBeNull();
    expect(result.newDailySavingRate).toBeCloseTo(10, 5);
    expect(result.newProjectedDays).toBe(160); // shortfall 1600 / 10
    expect(result.daysSaved).toBeNull();
  });
});
