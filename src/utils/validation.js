import {
  CATEGORIES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  MAX_AMOUNT,
  MAX_FUTURE_DAYS,
  MAX_GOAL_DAYS,
  MAX_GOAL_NAME_LENGTH,
  MAX_NOTE_LENGTH,
} from './constants.js';
import {
  addDaysISO,
  parseISODate,
  roundMoney,
  toISODate,
} from './calculations.js';
import { formatINR } from './format.js';

const AMOUNT_PATTERN = /^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/;

function isBlank(value) {
  return value === null || value === undefined || String(value).trim() === '';
}

/**
 * Validate a positive rupee amount entered as text or a number.
 * Accepts whole rupees or up to two decimal places; rejects zero,
 * negatives, non-numbers, scientific notation and over-precise values.
 * Returns { amount, error }.
 */
export function validateAmount(raw, label = 'Amount') {
  if (isBlank(raw)) {
    return { amount: null, error: `${label} is required.` };
  }

  const text = String(raw).trim();
  const numeric = Number(text);

  if (!Number.isFinite(numeric)) {
    return {
      amount: null,
      error: 'Enter a valid amount, like 120 or 45.50.',
    };
  }

  if (numeric <= 0) {
    return { amount: null, error: `${label} must be greater than 0.` };
  }

  if (!AMOUNT_PATTERN.test(text)) {
    if (/^(?:\d+\.\d+|\.\d+)$/.test(text)) {
      return {
        amount: null,
        error: `${label} can have at most 2 decimal places.`,
      };
    }
    return {
      amount: null,
      error: 'Enter a valid amount, like 120 or 45.50.',
    };
  }

  if (numeric > MAX_AMOUNT) {
    return {
      amount: null,
      error: `${label} cannot be more than ${formatINR(MAX_AMOUNT)}.`,
    };
  }

  return { amount: roundMoney(numeric), error: '' };
}

/** Validate an entry date: required, real calendar date, not too far ahead. */
export function validateEntryDate(raw, today = toISODate()) {
  if (isBlank(raw)) return 'Date is required.';
  const text = String(raw).trim();
  if (!parseISODate(text)) {
    return 'Enter a real calendar date in YYYY-MM-DD format.';
  }

  const maxDate = addDaysISO(today, MAX_FUTURE_DAYS);
  if (maxDate && text > maxDate) {
    return `Date cannot be more than ${MAX_FUTURE_DAYS} days (1 year) in the future.`;
  }
  return '';
}

/** Validate a goal target date: required, real, not in the past, not absurdly far. */
export function validateGoalDate(raw, today = toISODate()) {
  if (isBlank(raw)) return 'Target date is required.';
  const text = String(raw).trim();
  if (!parseISODate(text)) {
    return 'Enter a real calendar date in YYYY-MM-DD format.';
  }
  if (text < today) {
    return "Target date can't be in the past.";
  }
  const maxDate = addDaysISO(today, MAX_GOAL_DAYS);
  if (maxDate && text > maxDate) {
    return `Target date cannot be more than ${MAX_GOAL_DAYS} days (10 years) away.`;
  }
  return '';
}

/** True when the category is one of the six known categories for this type. */
export function isCategoryAllowedForType(category, type) {
  if (type === 'in') return INCOME_CATEGORIES.includes(category);
  if (type === 'out') return EXPENSE_CATEGORIES.includes(category);
  return false;
}

/**
 * Validate a new or edited entry (F1/F3).
 * Returns { valid, errors, value }. `value` is the clean, normalised record
 * data (without an id) and is only meant to be saved when `valid` is true.
 */
export function validateEntry(values = {}, today = toISODate()) {
  const errors = {};
  const raw = values || {};

  const date = isBlank(raw.date) ? '' : String(raw.date).trim();
  const type = isBlank(raw.type) ? '' : String(raw.type).trim();
  const category = isBlank(raw.category) ? '' : String(raw.category).trim();
  const note = isBlank(raw.note) ? '' : String(raw.note).trim();

  // Date
  const dateError = validateEntryDate(date, today);
  if (dateError) errors.date = dateError;

  // Money in / out
  if (!type) {
    errors.type = 'Choose money in or money out.';
  } else if (type !== 'in' && type !== 'out') {
    errors.type = 'Choose money in or money out.';
  }

  // Category
  if (!category) {
    errors.category = 'Category is required.';
  } else if (!CATEGORIES.includes(category)) {
    errors.category = 'Choose a valid category.';
  } else if ((type === 'in' || type === 'out') && !isCategoryAllowedForType(category, type)) {
    errors.category =
      type === 'in'
        ? 'Choose Pocket money or Other for money in.'
        : 'Pocket money can only be used for money in.';
  }

  // Amount
  const amountResult = validateAmount(raw.amount, 'Amount');
  if (amountResult.error) errors.amount = amountResult.error;

  // Optional note
  if (note.length > MAX_NOTE_LENGTH) {
    errors.note = `Note must be ${MAX_NOTE_LENGTH} characters or fewer.`;
  }

  const value = {
    date,
    type,
    category,
    amount: amountResult.amount,
  };
  if (note) value.note = note;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value,
  };
}

/**
 * Validate the savings goal form.
 * Returns { valid, errors, value } where value is { name, targetAmount, targetDate }.
 */
export function validateGoal(values = {}, today = toISODate()) {
  const errors = {};
  const raw = values || {};

  const name = isBlank(raw.name) ? '' : String(raw.name).trim();
  const targetDate = isBlank(raw.targetDate) ? '' : String(raw.targetDate).trim();

  // Goal name
  if (!name) {
    errors.name = 'Goal name is required.';
  } else if (name.length > MAX_GOAL_NAME_LENGTH) {
    errors.name = `Goal name must be ${MAX_GOAL_NAME_LENGTH} characters or fewer.`;
  }

  // Target amount
  const amountResult = validateAmount(raw.targetAmount, 'Target amount');
  if (amountResult.error) errors.targetAmount = amountResult.error;

  // Target date (must be a real date and not already in the past)
  const dateError = validateGoalDate(targetDate, today);
  if (dateError) errors.targetDate = dateError;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: {
      name,
      targetAmount: amountResult.amount,
      targetDate,
    },
  };
}

/** Validate optional filter dates. Returns an error string or ''. */
export function validateDateRange(from, to) {
  if (from && !parseISODate(from)) return 'Choose a valid start date.';
  if (to && !parseISODate(to)) return 'Choose a valid end date.';
  if (from && to && from > to) {
    return 'Start date must be on or before the end date.';
  }
  return '';
}
