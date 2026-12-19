import { describe, it } from 'node:test';
import { expect } from '../test/expect.js';
import { calculateNoSpendStreak } from './streak.js';

const TODAY = '2026-12-19';

const rec = (overrides) => ({
  id: overrides.id || Math.random().toString(36).slice(2),
  date: TODAY,
  type: 'out',
  category: 'Food & snacks',
  amount: 50,
  ...overrides,
});

describe('calculateNoSpendStreak', () => {
  it('returns zeros with hasData=false for empty records or invalid today', () => {
    expect(calculateNoSpendStreak([], TODAY)).toEqual({
      hasData: false,
      currentStreak: 0,
      bestStreak: 0,
      spentToday: false,
      lastSpendDate: null,
      windowDays: 0,
    });
    expect(calculateNoSpendStreak([rec({})], 'not-a-date').hasData).toBe(false);
  });

  it('counts all days from earliest income when there are no expenses', () => {
    const records = [rec({ date: '2026-12-15', type: 'in', category: 'Pocket money', amount: 500 })];
    // 15, 16, 17, 18, 19 = 5 days
    expect(calculateNoSpendStreak(records, TODAY)).toMatchObject({
      hasData: true,
      currentStreak: 5,
      bestStreak: 5,
      spentToday: false,
      lastSpendDate: null,
      windowDays: 5,
    });
  });

  it('resets current streak to 0 when there is an expense today while keeping best streak', () => {
    const records = [
      rec({ date: '2026-12-10', amount: 100 }),
      rec({ date: '2026-12-15', amount: 50 }), // gap: 11, 12, 13, 14 (4 days)
      rec({ date: '2026-12-19', amount: 30 }), // gap: 16, 17, 18 (3 days)
    ];
    expect(calculateNoSpendStreak(records, TODAY)).toMatchObject({
      hasData: true,
      currentStreak: 0,
      bestStreak: 4,
      spentToday: true,
      lastSpendDate: '2026-12-19',
    });
  });

  it('computes current streak ending today and ignores income & future expenses', () => {
    const records = [
      rec({ date: '2026-12-10', amount: 100 }),
      rec({ date: '2026-12-13', amount: 100 }), // gap: 11, 12 (2 days)
      rec({ date: '2026-12-16', type: 'in', category: 'Pocket money', amount: 200 }),
      rec({ date: '2026-12-21', amount: 999 }), // future expense ignored
    ];
    // days since 2026-12-13 to 2026-12-19 = 6 (14, 15, 16, 17, 18, 19)
    expect(calculateNoSpendStreak(records, TODAY)).toMatchObject({
      hasData: true,
      currentStreak: 6,
      bestStreak: 6,
      spentToday: false,
      lastSpendDate: '2026-12-13',
    });
  });

  it('handles multiple expenses on the same day correctly', () => {
    const records = [
      rec({ date: '2026-12-15', amount: 50 }),
      rec({ date: '2026-12-15', amount: 80 }),
      rec({ date: '2026-12-17', amount: 40 }), // gap: 16 (1 day)
    ];
    // current: 18, 19 (2 days)
    expect(calculateNoSpendStreak(records, TODAY)).toMatchObject({
      currentStreak: 2,
      bestStreak: 2,
      spentToday: false,
    });
  });
});
