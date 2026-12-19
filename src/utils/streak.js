import { differenceInCalendarDays, parseISODate, toISODate } from './calculations.js';

/**
 * Pure no-spend streak calculation.
 * Counts consecutive calendar days up to `today` with no expense ('out') entries,
 * plus the longest no-spend run starting from the user's earliest entry <= today.
 * Future-dated entries are ignored.
 */
export function calculateNoSpendStreak(records = [], today = toISODate()) {
  if (!parseISODate(today) || !Array.isArray(records)) {
    return {
      hasData: false,
      currentStreak: 0,
      bestStreak: 0,
      spentToday: false,
      lastSpendDate: null,
      windowDays: 0,
    };
  }

  let earliestDate = null;
  const expenseDateSet = new Set();

  for (const record of records) {
    if (!record || typeof record !== 'object') continue;
    if (!record.date || !parseISODate(record.date) || record.date > today) continue;
    const amount = Number(record.amount);
    if (!Number.isFinite(amount) || amount <= 0) continue;

    if (!earliestDate || record.date < earliestDate) {
      earliestDate = record.date;
    }
    if (record.type === 'out') {
      expenseDateSet.add(record.date);
    }
  }

  if (!earliestDate) {
    return {
      hasData: false,
      currentStreak: 0,
      bestStreak: 0,
      spentToday: false,
      lastSpendDate: null,
      windowDays: 0,
    };
  }

  const windowDays = (differenceInCalendarDays(earliestDate, today) ?? 0) + 1;
  const expenseDates = Array.from(expenseDateSet).sort();

  if (expenseDates.length === 0) {
    return {
      hasData: true,
      currentStreak: windowDays,
      bestStreak: windowDays,
      spentToday: false,
      lastSpendDate: null,
      windowDays,
    };
  }

  let bestStreak = differenceInCalendarDays(earliestDate, expenseDates[0]) ?? 0;

  for (let i = 0; i < expenseDates.length - 1; i += 1) {
    const gap = (differenceInCalendarDays(expenseDates[i], expenseDates[i + 1]) ?? 1) - 1;
    if (gap > bestStreak) bestStreak = gap;
  }

  const lastSpendDate = expenseDates[expenseDates.length - 1];
  const currentStreak = Math.max(0, differenceInCalendarDays(lastSpendDate, today) ?? 0);
  if (currentStreak > bestStreak) bestStreak = currentStreak;

  return {
    hasData: true,
    currentStreak,
    bestStreak,
    spentToday: lastSpendDate === today,
    lastSpendDate,
    windowDays,
  };
}
