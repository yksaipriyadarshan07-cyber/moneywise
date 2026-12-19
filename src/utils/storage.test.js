import { describe, it } from 'node:test';
import { expect } from '../test/expect.js';
import { STORAGE_KEYS } from './constants.js';
import {
  loadBudget,
  loadGoal,
  loadRecords,
  loadTheme,
  saveBudget,
  saveGoal,
  saveRecords,
  saveTheme,
} from './storage.js';
import { createSampleData } from './sampleData.js';

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    _dump: () => map,
  };
}

const record = {
  id: 'abc',
  date: '2026-12-19',
  type: 'out',
  category: 'Food & snacks',
  amount: 120,
  note: 'Canteen lunch',
};

describe('records storage', () => {
  it('round-trips valid records and survives a fresh load', () => {
    const storage = makeMemoryStorage();
    expect(saveRecords([record], storage)).toBe(true);
    expect(loadRecords(storage)).toEqual([record]);
  });

  it('round-trips the sample data', () => {
    const storage = makeMemoryStorage();
    const { records, goal } = createSampleData('2026-12-19');
    expect(saveRecords(records, storage)).toBe(true);
    expect(saveGoal(goal, storage)).toBe(true);
    expect(loadRecords(storage)).toEqual(records);
    expect(loadGoal(storage)).toEqual(goal);
  });

  it('returns safe defaults for missing storage or missing keys', () => {
    expect(loadRecords(null)).toEqual([]);
    expect(loadGoal(null)).toBeNull();
    expect(loadRecords(makeMemoryStorage())).toEqual([]);
    expect(loadGoal(makeMemoryStorage())).toBeNull();
  });

  it('does not throw when storage methods throw', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadRecords(broken)).toEqual([]);
    expect(loadGoal(broken)).toBeNull();
    expect(saveRecords([record], broken)).toBe(false);
    expect(saveGoal({ name: 'X', targetAmount: 10, targetDate: '2027-01-01' }, broken)).toBe(false);
  });

  it('recovers from corrupt JSON and non-array data', () => {
    const storage = makeMemoryStorage();
    storage.setItem(STORAGE_KEYS.records, '{bad json');
    expect(loadRecords(storage)).toEqual([]);
    storage.setItem(STORAGE_KEYS.records, JSON.stringify({ nope: true }));
    expect(loadRecords(storage)).toEqual([]);
  });

  it('drops malformed records and duplicate ids while keeping valid ones', () => {
    const storage = makeMemoryStorage();
    const bad = [
      record,
      { ...record, id: 'abc', amount: 999 }, // duplicate id
      { ...record, id: 'b1', date: '2026-02-31' }, // impossible date
      { ...record, id: 'b2', amount: 0 },
      { ...record, id: 'b3', amount: 'free' },
      { ...record, id: 'b-bool', amount: true },
      { ...record, id: 'b-arr', amount: [10] },
      { ...record, id: 'b4', type: 'spent' },
      { ...record, id: 'b5', category: 'Crypto' },
      { ...record, id: 'b6', category: 'Pocket money', type: 'out' },
      { ...record, id: '', date: '2026-12-01' },
      null,
      'nope',
      { ...record, id: 'ok-in', type: 'in', category: 'Pocket money', amount: 500, note: '' },
    ];
    storage.setItem(STORAGE_KEYS.records, JSON.stringify(bad));
    expect(loadRecords(storage)).toEqual([
      record,
      { id: 'ok-in', date: '2026-12-19', type: 'in', category: 'Pocket money', amount: 500 },
    ]);
  });

  it('does not save non-array values', () => {
    const storage = makeMemoryStorage();
    expect(saveRecords('nope', storage)).toBe(false);
    expect(loadRecords(storage)).toEqual([]);
  });
});

describe('goal storage', () => {
  const goal = { name: 'Headphones', targetAmount: 2000, targetDate: '2027-01-16' };

  it('saves, loads and removes a goal', () => {
    const storage = makeMemoryStorage();
    expect(saveGoal(goal, storage)).toBe(true);
    expect(loadGoal(storage)).toEqual(goal);
    expect(saveGoal(null, storage)).toBe(true);
    expect(loadGoal(storage)).toBeNull();
  });

  it('keeps a goal whose target date is now in the past so it can be handled', () => {
    const storage = makeMemoryStorage();
    const passed = { ...goal, targetDate: '2020-01-01' };
    saveGoal(passed, storage);
    expect(loadGoal(storage)).toEqual(passed);
  });

  it('ignores corrupt or invalid goal data', () => {
    const storage = makeMemoryStorage();
    storage.setItem(STORAGE_KEYS.goal, '{oops');
    expect(loadGoal(storage)).toBeNull();
    storage.setItem(STORAGE_KEYS.goal, JSON.stringify({ ...goal, targetAmount: 0 }));
    expect(loadGoal(storage)).toBeNull();
    storage.setItem(STORAGE_KEYS.goal, JSON.stringify({ ...goal, targetDate: '2026-02-31' }));
    expect(loadGoal(storage)).toBeNull();
    storage.setItem(STORAGE_KEYS.goal, JSON.stringify({ ...goal, name: '   ' }));
    expect(loadGoal(storage)).toBeNull();
  });

  it('refuses to save an invalid goal', () => {
    const storage = makeMemoryStorage();
    expect(saveGoal({ ...goal, targetAmount: -1 }, storage)).toBe(false);
    expect(loadGoal(storage)).toBeNull();
  });
});

describe('budget and theme storage', () => {
  it('saves, loads, sanitises and removes the monthly budget', () => {
    const storage = makeMemoryStorage();
    expect(loadBudget(storage)).toBeNull();
    expect(saveBudget(1500.5, storage)).toBe(true);
    expect(loadBudget(storage)).toBe(1500.5);

    storage.setItem(STORAGE_KEYS.budget, '{bad');
    expect(loadBudget(storage)).toBeNull();
    storage.setItem(STORAGE_KEYS.budget, JSON.stringify(-100));
    expect(loadBudget(storage)).toBeNull();
    storage.setItem(STORAGE_KEYS.budget, JSON.stringify(true));
    expect(loadBudget(storage)).toBeNull();
    storage.setItem(STORAGE_KEYS.budget, JSON.stringify('0'));
    expect(loadBudget(storage)).toBeNull();

    expect(saveBudget(0, storage)).toBe(false);
    expect(saveBudget(null, storage)).toBe(true);
    expect(loadBudget(storage)).toBeNull();
  });

  it('saves and validates theme preference', () => {
    const storage = makeMemoryStorage();
    expect(loadTheme(storage)).toBeNull();
    expect(saveTheme('dark', storage)).toBe(true);
    expect(loadTheme(storage)).toBe('dark');
    expect(saveTheme('light', storage)).toBe(true);
    expect(loadTheme(storage)).toBe('light');
    expect(saveTheme('neon', storage)).toBe(false);
    storage.setItem(STORAGE_KEYS.theme, 'invalid');
    expect(loadTheme(storage)).toBeNull();
  });
});
