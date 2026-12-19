import { describe, it } from 'node:test';
import { expect } from '../test/expect.js';
import {
  buildNextStepTip,
  buildTopCategoryTip,
  buildWeekComparisonTip,
  buildWeekendComparisonTip,
  generateCoachTips,
} from './coach.js';
import { createSampleData } from './sampleData.js';

const TODAY = '2026-12-19'; // Saturday

const rec = (overrides) => ({
  id: overrides.id || Math.random().toString(36).slice(2),
  date: TODAY,
  type: 'out',
  category: 'Food & snacks',
  amount: 100,
  ...overrides,
});

describe('Money Coach pure functions', () => {
  it('handles empty data and no goal gracefully with 3 friendly tips', () => {
    const tips = generateCoachTips({ records: [], goal: null, today: TODAY });
    expect(tips.length).toBe(3);
    expect(tips.every((t) => t.id && t.title && t.message)).toBe(true);
    expect(tips.find((t) => t.id === 'top-category-cut').message).toMatch(/Log a few expenses/);
    expect(tips.find((t) => t.id === 'goal-next-step').message).toMatch(/Set a savings goal/);
  });

  it('handles income-only records (no expenses) gracefully', () => {
    const records = [rec({ type: 'in', category: 'Pocket money', amount: 1000 })];
    const goal = { name: 'Headphones', targetAmount: 2000, targetDate: '2027-01-16' };
    const tips = generateCoachTips({ records, goal, today: TODAY });
    expect(tips.length).toBe(3);
    expect(tips.find((t) => t.id === 'weekend-weekday').message).toMatch(/No expenses yet/);
    expect(tips.find((t) => t.id === 'goal-next-step').message).toMatch(/Save ₹36 a day/);
  });

  it('handles a reached goal with a congratulatory tip', () => {
    const records = [
      rec({ type: 'in', category: 'Pocket money', amount: 2500 }),
      rec({ date: '2026-12-18', category: 'Food & snacks', amount: 200 }),
    ];
    const goal = { name: 'Headphones', targetAmount: 2000, targetDate: '2027-01-16' };
    const tip = buildNextStepTip(records, goal, TODAY);
    expect(tip.tone).toBe('success');
    expect(tip.message).toMatch(/already hit your/);
  });

  it('computes top category 20% weekly cut accurately', () => {
    // 14-day span: 2026-12-06 to 2026-12-19 (2 weeks)
    const records = [
      rec({ date: '2026-12-06', category: 'Food & snacks', amount: 500 }),
      rec({ date: '2026-12-19', category: 'Food & snacks', amount: 500 }),
      rec({ date: '2026-12-10', category: 'Travel', amount: 100 }),
    ];
    // weeklySpend = 1000 / 2 = 500; 20% = 100/week
    const tip = buildTopCategoryTip(records, TODAY);
    expect(tip.message).toMatch(/Food & snacks/);
    expect(tip.message).toMatch(/₹100\/week/);
  });

  it('compares weekend vs weekday daily averages', () => {
    // 2026-12-13 (Sun) to 2026-12-19 (Sat): 2 weekend days, 5 weekday days
    const records = [
      rec({ date: '2026-12-13', amount: 200 }), // Sun
      rec({ date: '2026-12-19', amount: 200 }), // Sat -> avg weekend = 200
      rec({ date: '2026-12-15', amount: 250 }), // Tue -> avg weekday = 50
    ];
    const tip = buildWeekendComparisonTip(records, TODAY);
    expect(tip.title).toBe('Heavier weekend spending');
    expect(tip.message).toMatch(/₹200\/day on weekends/);
    expect(tip.message).toMatch(/₹50\/day on weekdays/);
  });

  it('compares last 7 days including today against previous 7 days', () => {
    const records = [
      rec({ date: '2026-12-06', amount: 400 }), // prev week (today-13)
      rec({ date: '2026-12-12', amount: 100 }), // prev week (today-7) -> 500
      rec({ date: '2026-12-13', amount: 150 }), // this week (today-6)
      rec({ date: '2026-12-19', amount: 150 }), // this week (today) -> 300
    ];
    const tip = buildWeekComparisonTip(records, TODAY);
    expect(tip.tone).toBe('success');
    expect(tip.message).toMatch(/₹300/);
    expect(tip.message).toMatch(/₹200 less/);
    expect(tip.message).toMatch(/40%/);
  });

  it('generates 4 concrete tips for sample data without NaN or undefined', () => {
    const { records, goal } = createSampleData(TODAY);
    const tips = generateCoachTips({ records, goal, today: TODAY });
    expect(tips.length).toBe(4);
    for (const tip of tips) {
      expect(tip.message).not.toMatch(/NaN|undefined|Infinity/);
    }
    expect(tips.find((t) => t.id === 'goal-next-step').message).toMatch(/snacks/);
  });
});
