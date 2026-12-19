import { EXPENSE_CATEGORIES } from './constants.js';
import { formatINR } from './format.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/* ------------------------------------------------------------------ */
/* Pure date helpers (all calendar maths is done in UTC)               */
/* ------------------------------------------------------------------ */

/** Round a rupee amount to two decimal places, avoiding float noise. */
export function roundMoney(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return 0;
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Parse a strict YYYY-MM-DD string into a UTC-midnight Date.
 * Returns null for impossible calendar dates such as 2026-02-31.
 */
export function parseISODate(value) {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

/** Format a local Date object as YYYY-MM-DD using its local calendar day. */
export function toISODate(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Add (or subtract) whole calendar days to a YYYY-MM-DD string. */
export function addDaysISO(isoDate, days) {
  const date = parseISODate(isoDate);
  if (!date || !Number.isFinite(Number(days))) return null;
  const shifted = new Date(date.getTime() + Math.trunc(Number(days)) * DAY_MS);
  const year = String(shifted.getUTCFullYear()).padStart(4, '0');
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Whole calendar days from `fromISO` to `toISO`.
 * Positive means `toISO` is later. Returns null for invalid dates.
 */
export function differenceInCalendarDays(fromISO, toISO) {
  const from = parseISODate(fromISO);
  const to = parseISODate(toISO);
  if (!from || !to) return null;
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

/** Inclusive list of the last `days` dates ending on `today`. */
export function getDateRangeForLastDays(today, days) {
  const count = Math.max(1, Math.trunc(Number(days) || 1));
  const startDate = addDaysISO(today, -(count - 1));
  return { startDate, endDate: today };
}

/* ------------------------------------------------------------------ */
/* Totals, sorting and filtering                                       */
/* ------------------------------------------------------------------ */

/**
 * Sum all money in, money out and the resulting balance.
 * Works on the full history (not affected by list filters).
 */
export function calculateTotals(records = []) {
  let totalIn = 0;
  let totalOut = 0;
  let inCount = 0;
  let outCount = 0;

  for (const record of records) {
    const amount = Number(record?.amount);
    if (!Number.isFinite(amount) || amount <= 0) continue;
    if (record.type === 'in') {
      totalIn += amount;
      inCount += 1;
    } else if (record.type === 'out') {
      totalOut += amount;
      outCount += 1;
    }
  }

  totalIn = roundMoney(totalIn);
  totalOut = roundMoney(totalOut);
  return {
    totalIn,
    totalOut,
    balance: roundMoney(totalIn - totalOut),
    count: inCount + outCount,
    inCount,
    outCount,
  };
}

/**
 * Return records newest first by date without mutating the input.
 * Records sharing the same date keep their original order, and new
 * records are prepended to the stored array, so the most recently
 * added record appears first among same-day entries.
 */
export function sortRecordsNewestFirst(records = []) {
  return records
    .map((record, index) => ({ record, index }))
    .sort((a, b) => {
      const byDate = String(b.record.date).localeCompare(String(a.record.date));
      return byDate !== 0 ? byDate : a.index - b.index;
    })
    .map((item) => item.record);
}

/**
 * Filter records by note text, category and inclusive date range.
 * `query` searches notes only, case-insensitively.
 */
export function filterRecords(records = [], { query = '', category = '', from = '', to = '' } = {}) {
  const needle = String(query).trim().toLowerCase();
  if (from && to && from > to) return [];

  return records.filter((record) => {
    if (!record || typeof record !== 'object') return false;
    if (category && record.category !== category) return false;
    if (from && (!record.date || record.date < from)) return false;
    if (to && (!record.date || record.date > to)) return false;
    if (needle) {
      const note = String(record.note || '').toLowerCase();
      if (!note.includes(needle)) return false;
    }
    return true;
  });
}

/* ------------------------------------------------------------------ */
/* Spending by category                                                */
/* ------------------------------------------------------------------ */

/**
 * Group all expenses by category and attach each category's share of
 * total spending. Only categories with spending are returned, sorted
 * from highest to lowest spend. Ties follow the canonical category order.
 */
export function getSpendingByCategory(records = []) {
  const totals = new Map();
  for (const record of records) {
    if (record?.type !== 'out') continue;
    const amount = Number(record.amount);
    if (!Number.isFinite(amount) || amount <= 0) continue;
    const category = record.category || 'Other';
    totals.set(category, (totals.get(category) || 0) + amount);
  }

  const totalOut = roundMoney(
    Array.from(totals.values()).reduce((sum, value) => sum + value, 0),
  );
  if (totalOut <= 0) return [];

  const order = new Map(EXPENSE_CATEGORIES.map((category, index) => [category, index]));
  return Array.from(totals.entries())
    .map(([category, rawAmount]) => {
      const amount = roundMoney(rawAmount);
      const share = amount / totalOut;
      return {
        category,
        amount,
        share,
        percent: Math.round(share * 100),
      };
    })
    .sort((a, b) => {
      if (b.amount !== a.amount) return b.amount - a.amount;
      const orderA = order.has(a.category) ? order.get(a.category) : 99;
      const orderB = order.has(b.category) ? order.get(b.category) : 99;
      return orderA - orderB || a.category.localeCompare(b.category);
    });
}

/** The expense category with the largest total, or null when nothing was spent. */
export function getTopExpenseCategory(records = []) {
  return getSpendingByCategory(records)[0] || null;
}

/* ------------------------------------------------------------------ */
/* "This week" = last 7 days including today + the 6 days before       */
/* ------------------------------------------------------------------ */

/** Records whose date falls in the inclusive window today-6 … today. */
export function getLast7Days(records = [], today = toISODate()) {
  const { startDate, endDate } = getDateRangeForLastDays(today, 7);
  if (!startDate) return [];
  return sortRecordsNewestFirst(
    records.filter((record) => record?.date && record.date >= startDate && record.date <= endDate),
  );
}

/** Totals and metadata for the rolling 7-day window ending today. */
export function summarizeLast7Days(records = [], today = toISODate()) {
  const { startDate, endDate } = getDateRangeForLastDays(today, 7);
  const weekRecords = startDate ? getLast7Days(records, today) : [];
  const totals = calculateTotals(weekRecords);
  return {
    startDate,
    endDate: startDate ? endDate : null,
    records: weekRecords,
    ...totals,
  };
}

/* ------------------------------------------------------------------ */
/* Inactivity                                                          */
/* ------------------------------------------------------------------ */

/**
 * True when at least one entry is dated within the last `days` calendar
 * days, where that window includes today and the `days - 1` days before it.
 * Future-dated entries do not count as recent activity.
 */
export function hasRecentEntries(records = [], today = toISODate(), days = 3) {
  const { startDate, endDate } = getDateRangeForLastDays(today, days);
  if (!startDate) return false;
  return records.some(
    (record) => record?.date && record.date >= startDate && record.date <= endDate,
  );
}

/** Days since the most recent entry on or before today, or null if there is none. */
export function getDaysSinceLastEntry(records = [], today = toISODate()) {
  let latest = null;
  for (const record of records) {
    if (!record?.date || record.date > today) continue;
    if (!latest || record.date > latest) latest = record.date;
  }
  return latest ? differenceInCalendarDays(latest, today) : null;
}

/* ------------------------------------------------------------------ */
/* Goal progress and daily-saving maths                                */
/* ------------------------------------------------------------------ */

const EMPTY_GOAL_STATUS = Object.freeze({
  hasGoal: false,
  reached: false,
  shortfall: 0,
  targetAmount: 0,
  balance: 0,
  daysRemaining: null,
  dailySaving: null,
  targetDatePassed: false,
  isTargetToday: false,
  progressPercent: 0,
});

/**
 * Work out everything the goal card and alerts need.
 *  - shortfall: how much is still needed (0 once reached)
 *  - dailySaving: ceil(shortfall / daysRemaining) when days remain
 *  - daysRemaining: 0 on the target date, negative after it has passed
 *  - progressPercent: clamped 0–100
 */
export function getGoalStatus(goal, balance = 0, today = toISODate()) {
  const currentBalance = roundMoney(balance);
  const targetAmount = roundMoney(goal?.targetAmount);

  if (!goal || !goal.name || !Number.isFinite(targetAmount) || targetAmount <= 0) {
    return { ...EMPTY_GOAL_STATUS, balance: currentBalance };
  }

  const daysRemaining = differenceInCalendarDays(today, goal.targetDate);
  if (daysRemaining === null) {
    return { ...EMPTY_GOAL_STATUS, balance: currentBalance };
  }

  const reached = currentBalance >= targetAmount;
  const shortfall = reached ? 0 : roundMoney(targetAmount - currentBalance);
  const rawProgress = (Math.max(currentBalance, 0) / targetAmount) * 100;
  const progressPercent = reached ? 100 : Math.min(100, Math.max(0, rawProgress));

  let dailySaving = null;
  if (!reached && daysRemaining > 0) {
    dailySaving = Math.ceil(shortfall / daysRemaining);
  }

  return {
    hasGoal: true,
    reached,
    shortfall,
    targetAmount,
    balance: currentBalance,
    daysRemaining,
    dailySaving,
    targetDatePassed: daysRemaining < 0,
    isTargetToday: daysRemaining === 0,
    progressPercent,
  };
}

/* ------------------------------------------------------------------ */
/* Smart alerts                                                        */
/* ------------------------------------------------------------------ */

function dayWord(count) {
  return Math.abs(count) === 1 ? 'day' : 'days';
}

/** Goal-based alert: daily saving plan, reached, deadline today, passed, or no goal. */
export function getGoalAlert(goal, balance, today = toISODate()) {
  const status = getGoalStatus(goal, balance, today);

  if (!status.hasGoal) {
    return {
      id: 'goal',
      kind: 'goal',
      tone: 'neutral',
      title: 'No goal set yet',
      message: 'No goal set yet. Set a savings goal to get your daily saving plan.',
    };
  }

  if (status.reached) {
    return {
      id: 'goal',
      kind: 'goal',
      tone: 'success',
      title: 'Goal reached',
      message: `Goal reached! Your balance of ${formatINR(status.balance)} covers your ${formatINR(status.targetAmount)} target.`,
    };
  }

  if (status.daysRemaining > 0) {
    return {
      id: 'goal',
      kind: 'goal',
      tone: 'primary',
      title: 'Daily saving plan',
      message: `Save ${formatINR(status.dailySaving)} a day to reach your goal in ${status.daysRemaining} ${dayWord(status.daysRemaining)}.`,
    };
  }

  if (status.daysRemaining === 0) {
    return {
      id: 'goal',
      kind: 'goal',
      tone: 'warning',
      title: 'Goal date is today',
      message: `Your goal date is today. You still need ${formatINR(status.shortfall)} to reach your goal.`,
    };
  }

  return {
    id: 'goal',
    kind: 'goal',
    tone: 'warning',
    title: 'Goal date has passed',
    message: `Your goal date has passed ${Math.abs(status.daysRemaining)} ${dayWord(status.daysRemaining)} ago. You are ${formatINR(status.shortfall)} short of your goal.`,
  };
}

/** Top-category alert, e.g. "Food & snacks is 28% of your spending." */
export function getSpendingAlert(records = []) {
  const top = getTopExpenseCategory(records);
  if (!top) {
    return {
      id: 'top-category',
      kind: 'spending',
      tone: 'neutral',
      title: 'No spending yet',
      message: 'No spending yet, so there is no top spending category.',
    };
  }
  return {
    id: 'top-category',
    kind: 'spending',
    tone: 'info',
    title: 'Top spending category',
    message: `${top.category} is ${top.percent}% of your spending.`,
  };
}

/** Inactivity reminder shown when nothing is dated in the last 3 days. */
export function getInactivityAlert(records = [], today = toISODate()) {
  if (hasRecentEntries(records, today, 3)) return null;
  return {
    id: 'inactivity',
    kind: 'inactivity',
    tone: 'warning',
    title: 'Inactivity reminder',
    message:
      records.length === 0
        ? 'No entries in the last 3 days. Add your first pocket money or expense to get started.'
        : 'No entries in the last 3 days. Add an entry to keep your tracker up to date.',
  };
}

/** Rolling weekly snapshot covering today and the 6 days before it. */
export function getWeeklyAlert(records = [], today = toISODate()) {
  const week = summarizeLast7Days(records, today);
  if (week.count === 0) {
    return {
      id: 'this-week',
      kind: 'week',
      tone: 'neutral',
      title: 'This week',
      message: 'This week (last 7 days): no money in or out yet.',
    };
  }
  return {
    id: 'this-week',
    kind: 'week',
    tone: 'info',
    title: 'This week',
    message: `This week you received ${formatINR(week.totalIn)} and spent ${formatINR(week.totalOut)}.`,
  };
}

/**
 * Build every smart alert from the current data. Pure and synchronous,
 * so calling it on each render guarantees alerts update immediately.
 */
export function buildAlerts({ records = [], goal = null, today = toISODate() } = {}) {
  const { balance } = calculateTotals(records);
  const alerts = [
    getGoalAlert(goal, balance, today),
    getSpendingAlert(records),
  ];

  const inactivity = getInactivityAlert(records, today);
  if (inactivity) alerts.push(inactivity);

  alerts.push(getWeeklyAlert(records, today));
  return alerts;
}
