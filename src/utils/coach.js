import {
  addDaysISO,
  calculateTotals,
  differenceInCalendarDays,
  getDateRangeForLastDays,
  getGoalStatus,
  getTopExpenseCategory,
  parseISODate,
  roundMoney,
  summarizeLast7Days,
  toISODate,
} from './calculations.js';
import { formatINR } from './format.js';

function dayWord(count) {
  return Math.abs(count) === 1 ? 'day' : 'days';
}

function friendlyCategoryLabel(category) {
  if (category === 'Food & snacks') return 'snacks';
  return String(category || 'spending').toLowerCase();
}

function filterUpToToday(records = [], today) {
  if (!parseISODate(today)) return [];
  return records.filter(
    (record) =>
      record &&
      typeof record === 'object' &&
      record.date &&
      parseISODate(record.date) &&
      record.date <= today &&
      Number.isFinite(Number(record.amount)) &&
      Number(record.amount) > 0,
  );
}

/**
 * Pure tip 1: biggest spending category and what a 20% cut saves per week.
 */
export function buildTopCategoryTip(records = [], today = toISODate()) {
  const valid = filterUpToToday(records, today);
  const expenses = valid.filter((record) => record.type === 'out');
  const top = getTopExpenseCategory(expenses);

  if (!top) {
    return {
      id: 'top-category-cut',
      icon: 'chart',
      tone: 'neutral',
      title: 'Start tracking expenses',
      message:
        'Log a few expenses and Money Coach will spotlight your biggest category and easy weekly savings.',
    };
  }

  let earliest = expenses[0].date;
  for (const record of expenses) {
    if (record.date < earliest) earliest = record.date;
  }
  const spanDays = Math.max(7, (differenceInCalendarDays(earliest, today) ?? 0) + 1);
  const weeklySpend = top.amount / (spanDays / 7);
  const weeklyCut = Math.max(1, Math.round(weeklySpend * 0.2));

  return {
    id: 'top-category-cut',
    icon: 'scissors',
    tone: 'primary',
    title: 'Biggest category opportunity',
    message: `${top.category} is your top spend (${formatINR(top.amount)}, ${top.percent}%). Cutting it by 20% saves about ${formatINR(weeklyCut)}/week.`,
  };
}

/**
 * Pure tip 2: compare average daily spending on weekends (Sat–Sun) vs weekdays (Mon–Fri).
 */
export function buildWeekendComparisonTip(records = [], today = toISODate()) {
  const expenses = filterUpToToday(records, today).filter((record) => record.type === 'out');
  if (expenses.length === 0) {
    return {
      id: 'weekend-weekday',
      icon: 'calendar',
      tone: 'neutral',
      title: 'Weekend vs weekday pace',
      message: 'No expenses yet to compare your weekend and weekday spending habits.',
    };
  }

  let earliest = expenses[0].date;
  let weekendTotal = 0;
  let weekdayTotal = 0;

  for (const record of expenses) {
    if (record.date < earliest) earliest = record.date;
    const date = parseISODate(record.date);
    const day = date.getUTCDay();
    if (day === 0 || day === 6) {
      weekendTotal += Number(record.amount);
    } else {
      weekdayTotal += Number(record.amount);
    }
  }

  const totalDays = Math.max(1, (differenceInCalendarDays(earliest, today) ?? 0) + 1);
  let weekendDays = 0;
  let weekdayDays = 0;
  for (let i = 0; i < totalDays; i += 1) {
    const iso = addDaysISO(earliest, i);
    const dow = parseISODate(iso).getUTCDay();
    if (dow === 0 || dow === 6) weekendDays += 1;
    else weekdayDays += 1;
  }

  if (weekendDays === 0 || weekdayDays === 0) {
    const avg = Math.round((weekendTotal + weekdayTotal) / totalDays);
    return {
      id: 'weekend-weekday',
      icon: 'calendar',
      tone: 'info',
      title: 'Weekend vs weekday pace',
      message: `You average ${formatINR(avg)}/day so far. Add entries across a full week to compare weekends vs weekdays.`,
    };
  }

  const avgWeekend = Math.round(weekendTotal / weekendDays);
  const avgWeekday = Math.round(weekdayTotal / weekdayDays);

  if (avgWeekend === 0 && avgWeekday === 0) {
    return {
      id: 'weekend-weekday',
      icon: 'calendar',
      tone: 'neutral',
      title: 'Weekend vs weekday pace',
      message: 'Your average daily spending is too small to compare weekends and weekdays yet.',
    };
  }

  if (avgWeekend > avgWeekday) {
    const pct =
      avgWeekday > 0 ? Math.round(((avgWeekend - avgWeekday) / avgWeekday) * 100) : null;
    const detail = pct !== null ? ` (${pct}% more)` : '';
    return {
      id: 'weekend-weekday',
      icon: 'calendar',
      tone: 'warning',
      title: 'Heavier weekend spending',
      message: `You spend ${formatINR(avgWeekend)}/day on weekends vs ${formatINR(avgWeekday)}/day on weekdays${detail}. Planning weekend treats helps.`,
    };
  }

  if (avgWeekday > avgWeekend) {
    const pct =
      avgWeekend > 0 ? Math.round(((avgWeekday - avgWeekend) / avgWeekend) * 100) : null;
    const detail = pct !== null ? ` (${pct}% more)` : '';
    return {
      id: 'weekend-weekday',
      icon: 'calendar',
      tone: 'info',
      title: 'Heavier weekday spending',
      message: `You spend ${formatINR(avgWeekday)}/day on weekdays vs ${formatINR(avgWeekend)}/day on weekends${detail}. Small daily buys add up fast.`,
    };
  }

  return {
    id: 'weekend-weekday',
    icon: 'calendar',
    tone: 'success',
    title: 'Steady daily pace',
    message: `Your spending is balanced: about ${formatINR(avgWeekend)}/day on weekends and ${formatINR(avgWeekday)}/day on weekdays.`,
  };
}

/**
 * Pure tip 3: compare this week (last 7 days including today) vs the previous 7 days.
 */
export function buildWeekComparisonTip(records = [], today = toISODate()) {
  if (!parseISODate(today)) {
    return {
      id: 'week-compare',
      icon: 'trendingDown',
      tone: 'neutral',
      title: 'Week-over-week trend',
      message: 'Week-over-week spending comparison is unavailable right now.',
    };
  }

  const thisWeek = summarizeLast7Days(records, today);
  const prevEnd = addDaysISO(today, -7);
  const prevStart = addDaysISO(today, -13);
  const prevRecords = records.filter(
    (record) => record?.date && record.date >= prevStart && record.date <= prevEnd,
  );
  const prevWeek = calculateTotals(prevRecords);

  if (thisWeek.totalOut === 0 && prevWeek.totalOut === 0) {
    return {
      id: 'week-compare',
      icon: 'trendingDown',
      tone: 'neutral',
      title: 'Week-over-week trend',
      message: 'No spending logged in the last 14 days. Check back once you add expenses.',
    };
  }

  if (prevWeek.totalOut === 0 && thisWeek.totalOut > 0) {
    return {
      id: 'week-compare',
      icon: 'trendingUp',
      tone: 'info',
      title: 'Week-over-week trend',
      message: `You spent ${formatINR(thisWeek.totalOut)} this week (last 7 days), with nothing logged in the 7 days before that.`,
    };
  }

  const diff = roundMoney(thisWeek.totalOut - prevWeek.totalOut);
  const pct = Math.round((Math.abs(diff) / prevWeek.totalOut) * 100);

  if (diff < 0) {
    return {
      id: 'week-compare',
      icon: 'trendingDown',
      tone: 'success',
      title: 'Spending is down this week',
      message: `You spent ${formatINR(thisWeek.totalOut)} in the last 7 days — ${formatINR(Math.abs(diff))} less (${pct}%) than the previous 7 days (${formatINR(prevWeek.totalOut)}).`,
    };
  }

  if (diff > 0) {
    return {
      id: 'week-compare',
      icon: 'trendingUp',
      tone: 'warning',
      title: 'Spending is up this week',
      message: `You spent ${formatINR(thisWeek.totalOut)} in the last 7 days — ${formatINR(diff)} more (${pct}%) than the previous 7 days (${formatINR(prevWeek.totalOut)}).`,
    };
  }

  return {
    id: 'week-compare',
    icon: 'calendar',
    tone: 'info',
    title: 'Flat week-over-week',
    message: `You spent ${formatINR(thisWeek.totalOut)} in the last 7 days — the same as the previous 7 days.`,
  };
}

/**
 * Pure tip 4: one concrete daily step toward the savings goal.
 */
export function buildNextStepTip(records = [], goal = null, today = toISODate()) {
  const { balance } = calculateTotals(records);
  const status = getGoalStatus(goal, balance, today);

  if (!status.hasGoal) {
    return {
      id: 'goal-next-step',
      icon: 'target',
      tone: 'neutral',
      title: 'Next step toward a goal',
      message: 'Set a savings goal above to get a concrete daily action that speeds it up.',
    };
  }

  if (status.reached) {
    return {
      id: 'goal-next-step',
      icon: 'trophy',
      tone: 'success',
      title: 'Goal achieved!',
      message: `You already hit your ${formatINR(status.targetAmount)} goal for ${goal.name}. Pick a fresh goal to keep your momentum going.`,
    };
  }

  const valid = filterUpToToday(records, today);
  const expenses = valid.filter((record) => record.type === 'out');
  const top = getTopExpenseCategory(expenses);

  if (!top) {
    const planText =
      status.dailySaving !== null
        ? `Save ${formatINR(status.dailySaving)} a day to hit ${goal.name} in ${status.daysRemaining} ${dayWord(status.daysRemaining)}.`
        : `You still need ${formatINR(status.shortfall)} to reach ${goal.name}.`;
    return {
      id: 'goal-next-step',
      icon: 'target',
      tone: 'primary',
      title: 'Next step toward your goal',
      message: `${planText} Log expenses too so Money Coach can spot quick cuts.`,
    };
  }

  // Last 30 days net pace (including today)
  const { startDate } = getDateRangeForLastDays(today, 30);
  const last30 = valid.filter((record) => record.date >= startDate && record.date <= today);
  const last30Totals = calculateTotals(last30);
  const currentDailyNet = (last30Totals.totalIn - last30Totals.totalOut) / 30;

  let earliest = expenses[0].date;
  for (const record of expenses) {
    if (record.date < earliest) earliest = record.date;
  }
  const spanDays = Math.max(7, (differenceInCalendarDays(earliest, today) ?? 0) + 1);
  const topDailyAvg = top.amount / spanDays;
  const rawCut = Math.min(topDailyAvg, Math.max(5, Math.round((topDailyAvg * 0.25) / 5) * 5));
  const dailyCut = Math.max(1, Math.round(rawCut));
  const label = friendlyCategoryLabel(top.category);

  if (currentDailyNet > 0) {
    const currentDays = Math.ceil(status.shortfall / currentDailyNet);
    const newDays = Math.ceil(status.shortfall / (currentDailyNet + dailyCut));
    const daysSooner = currentDays - newDays;
    if (daysSooner > 0 && currentDays <= 3650) {
      return {
        id: 'goal-next-step',
        icon: 'sparkles',
        tone: 'primary',
        title: 'Concrete next step',
        message: `Skip ${formatINR(dailyCut)} of ${label} per day and you reach ${goal.name} ${daysSooner} ${dayWord(daysSooner)} sooner (in ${newDays} ${dayWord(newDays)} instead of ${currentDays}).`,
      };
    }
  }

  const weeklyBoost = dailyCut * 7;
  return {
    id: 'goal-next-step',
    icon: 'sparkles',
    tone: 'primary',
    title: 'Concrete next step',
    message: `Trim ${formatINR(dailyCut)} of ${label} per day to put an extra ${formatINR(weeklyBoost)}/week toward ${goal.name}.`,
  };
}

/**
 * Build 3–4 short, practical Money Coach tips strictly from the user's own
 * records and goal. No network calls, no API keys.
 */
export function generateCoachTips({ records = [], goal = null, today = toISODate() } = {}) {
  const safeRecords = Array.isArray(records) ? records : [];
  const hasExpenses = filterUpToToday(safeRecords, today).some((record) => record.type === 'out');

  if (safeRecords.length === 0) {
    return [
      buildTopCategoryTip(safeRecords, today),
      buildWeekComparisonTip(safeRecords, today),
      buildNextStepTip(safeRecords, goal, today),
    ];
  }

  if (!hasExpenses) {
    return [
      buildTopCategoryTip(safeRecords, today),
      buildWeekendComparisonTip(safeRecords, today),
      buildNextStepTip(safeRecords, goal, today),
    ];
  }

  return [
    buildTopCategoryTip(safeRecords, today),
    buildWeekendComparisonTip(safeRecords, today),
    buildWeekComparisonTip(safeRecords, today),
    buildNextStepTip(safeRecords, goal, today),
  ];
}
