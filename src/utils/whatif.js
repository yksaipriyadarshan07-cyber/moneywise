import { EXPENSE_CATEGORIES } from './constants.js';
import {
  addDaysISO,
  calculateTotals,
  getDateRangeForLastDays,
  getGoalStatus,
  parseISODate,
  roundMoney,
  toISODate,
} from './calculations.js';

const WINDOW_DAYS = 30;
const MAX_PROJECTION_DAYS = 36500; // 100 years safety cap

function clampCut(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.min(100, Math.max(0, Math.round(num)));
}

/**
 * Compute average daily income, spending, and per-category daily spending
 * across the last 30 calendar days including `today`.
 */
export function getLast30DaysCategoryAverages(records = [], today = toISODate()) {
  if (!parseISODate(today)) {
    return {
      startDate: null,
      endDate: null,
      days: WINDOW_DAYS,
      totalIn: 0,
      totalOut: 0,
      avgDailyIn: 0,
      avgDailyOut: 0,
      currentDailySavingRate: 0,
      byCategory: EXPENSE_CATEGORIES.map((category) => ({
        category,
        total30: 0,
        dailyAvg: 0,
      })),
      hasData: false,
      hasExpenses: false,
    };
  }

  const { startDate, endDate } = getDateRangeForLastDays(today, WINDOW_DAYS);
  const safeRecords = Array.isArray(records) ? records : [];
  const windowRecords = safeRecords.filter(
    (record) =>
      record &&
      typeof record === 'object' &&
      record.date &&
      record.date >= startDate &&
      record.date <= endDate &&
      Number.isFinite(Number(record.amount)) &&
      Number(record.amount) > 0,
  );

  let totalIn = 0;
  let totalOut = 0;
  const catTotals = new Map(EXPENSE_CATEGORIES.map((cat) => [cat, 0]));

  for (const record of windowRecords) {
    const amount = Number(record.amount);
    if (record.type === 'in') {
      totalIn += amount;
    } else if (record.type === 'out') {
      totalOut += amount;
      const cat = catTotals.has(record.category) ? record.category : 'Other';
      catTotals.set(cat, catTotals.get(cat) + amount);
    }
  }

  totalIn = roundMoney(totalIn);
  totalOut = roundMoney(totalOut);
  const avgDailyIn = totalIn / WINDOW_DAYS;
  const avgDailyOut = totalOut / WINDOW_DAYS;

  const byCategory = EXPENSE_CATEGORIES.map((category) => {
    const total30 = roundMoney(catTotals.get(category) || 0);
    return {
      category,
      total30,
      dailyAvg: total30 / WINDOW_DAYS,
    };
  });

  return {
    startDate,
    endDate,
    days: WINDOW_DAYS,
    totalIn,
    totalOut,
    avgDailyIn,
    avgDailyOut,
    currentDailySavingRate: avgDailyIn - avgDailyOut,
    byCategory,
    hasData: windowRecords.length > 0,
    hasExpenses: totalOut > 0,
  };
}

function projectGoalDate(shortfall, dailyRate, today) {
  if (!Number.isFinite(dailyRate) || dailyRate <= 0 || !parseISODate(today)) {
    return { days: null, date: null, unreachable: true };
  }
  const days = Math.ceil(shortfall / dailyRate);
  if (!Number.isFinite(days) || days > MAX_PROJECTION_DAYS) {
    return { days: null, date: null, unreachable: true };
  }
  return {
    days,
    date: addDaysISO(today, days),
    unreachable: false,
  };
}

/**
 * Pure What-if simulator: apply 0–100% cuts per expense category over the
 * last-30-day baseline and compare projected goal completion vs current pace.
 */
export function simulateWhatIf({ records = [], goal = null, cuts = {}, today = toISODate() } = {}) {
  const safeRecords = Array.isArray(records) ? records : [];
  const safeCuts = cuts && typeof cuts === 'object' ? cuts : {};
  const baseline = getLast30DaysCategoryAverages(safeRecords, today);
  const { balance } = calculateTotals(safeRecords);
  const goalStatus = getGoalStatus(goal, balance, today);

  let dailySavedFromCuts = 0;
  const categories = baseline.byCategory.map((item) => {
    const cutPercent = clampCut(safeCuts[item.category]);
    const dailyCut = item.dailyAvg * (cutPercent / 100);
    dailySavedFromCuts += dailyCut;
    return {
      ...item,
      cutPercent,
      dailyCut,
      newDailyAvg: Math.max(0, item.dailyAvg - dailyCut),
    };
  });

  const newDailyOut = Math.max(0, baseline.avgDailyOut - dailySavedFromCuts);
  const newDailySavingRate = baseline.avgDailyIn - newDailyOut;
  const weeklySavedFromCuts = dailySavedFromCuts * 7;
  const monthlySavedFromCuts = dailySavedFromCuts * 30;

  let currentProjection = { days: null, date: null, unreachable: true };
  let newProjection = { days: null, date: null, unreachable: true };
  let daysSaved = null;

  if (goalStatus.hasGoal && !goalStatus.reached) {
    currentProjection = projectGoalDate(goalStatus.shortfall, baseline.currentDailySavingRate, today);
    newProjection = projectGoalDate(goalStatus.shortfall, newDailySavingRate, today);
    if (currentProjection.days !== null && newProjection.days !== null) {
      daysSaved = currentProjection.days - newProjection.days;
    }
  }

  return {
    startDate: baseline.startDate,
    endDate: baseline.endDate,
    days: baseline.days,
    hasData: baseline.hasData,
    hasExpenses: baseline.hasExpenses,
    avgDailyIn: baseline.avgDailyIn,
    avgDailyOut: baseline.avgDailyOut,
    currentDailySavingRate: baseline.currentDailySavingRate,
    dailySavedFromCuts,
    weeklySavedFromCuts,
    monthlySavedFromCuts,
    newDailyOut,
    newDailySavingRate,
    categories,
    hasGoal: goalStatus.hasGoal,
    reached: goalStatus.reached,
    shortfall: goalStatus.shortfall,
    currentProjectedDays: currentProjection.days,
    currentProjectedDate: currentProjection.date,
    newProjectedDays: newProjection.days,
    newProjectedDate: newProjection.date,
    daysSaved,
  };
}
