import {
  CATEGORIES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  MAX_AMOUNT,
  MAX_GOAL_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  STORAGE_KEYS,
} from './constants.js';
import { parseISODate, roundMoney } from './calculations.js';

function parseStoredAmount(raw) {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : NaN;
  }
  if (typeof raw === 'string' && raw.trim() !== '') {
    const parsed = Number(raw.trim());
    return Number.isFinite(parsed) ? parsed : NaN;
  }
  return NaN;
}

/**
 * Return the browser's localStorage, or null when it is unavailable
 * (for example during server rendering, in tests, or with blocked storage).
 */
export function getBrowserStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function resolveStorage(storage) {
  return storage === undefined ? getBrowserStorage() : storage;
}

/** Keep only well-formed records, dropping anything corrupted or tampered with. */
function sanitizeRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  if (!id) return null;

  const date = typeof raw.date === 'string' ? raw.date.trim() : '';
  if (!parseISODate(date)) return null;

  const type = raw.type;
  if (type !== 'in' && type !== 'out') return null;

  const category = raw.category;
  if (!CATEGORIES.includes(category)) return null;
  // Pocket money is money in; the other spending categories are money out.
  if (type === 'in' && !INCOME_CATEGORIES.includes(category)) return null;
  if (type === 'out' && !EXPENSE_CATEGORIES.includes(category)) return null;

  const amount = parseStoredAmount(raw.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) return null;

  const note = typeof raw.note === 'string' ? raw.note.trim().slice(0, MAX_NOTE_LENGTH) : '';

  return {
    id,
    date,
    type,
    category,
    amount: roundMoney(amount),
    ...(note ? { note } : {}),
  };
}

function sanitizeGoal(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!name || name.length > MAX_GOAL_NAME_LENGTH) return null;

  const targetAmount = parseStoredAmount(raw.targetAmount);
  if (!Number.isFinite(targetAmount) || targetAmount <= 0 || targetAmount > MAX_AMOUNT) {
    return null;
  }

  const targetDate = typeof raw.targetDate === 'string' ? raw.targetDate.trim() : '';
  // A goal date may legitimately be in the past by the time it is reloaded.
  if (!parseISODate(targetDate)) return null;

  return { name, targetAmount: roundMoney(targetAmount), targetDate };
}

/** Load saved entries. Never throws; returns [] when storage is missing or corrupt. */
export function loadRecords(storage) {
  try {
    const store = resolveStorage(storage);
    if (!store) return [];
    const raw = store.getItem(STORAGE_KEYS.records);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const seen = new Set();
    const records = [];
    for (const item of parsed) {
      const clean = sanitizeRecord(item);
      if (clean && !seen.has(clean.id)) {
        seen.add(clean.id);
        records.push(clean);
      }
    }
    return records;
  } catch {
    return [];
  }
}

/** Save entries. Returns true on success, false if storage is unavailable or full. */
export function saveRecords(records, storage) {
  try {
    const store = resolveStorage(storage);
    if (!store || !Array.isArray(records)) return false;
    const clean = records.map(sanitizeRecord).filter(Boolean);
    store.setItem(STORAGE_KEYS.records, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}

/** Load the savings goal, or null when none is saved / storage is unusable. */
export function loadGoal(storage) {
  try {
    const store = resolveStorage(storage);
    if (!store) return null;
    const raw = store.getItem(STORAGE_KEYS.goal);
    if (!raw) return null;
    return sanitizeGoal(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** Save the goal, or remove it when `goal` is null. Returns true on success. */
export function saveGoal(goal, storage) {
  try {
    const store = resolveStorage(storage);
    if (!store) return false;
    if (goal === null || goal === undefined) {
      store.removeItem(STORAGE_KEYS.goal);
      return true;
    }
    const clean = sanitizeGoal(goal);
    if (!clean) return false;
    store.setItem(STORAGE_KEYS.goal, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}

/** Sanitise a monthly budget limit: finite positive number up to MAX_AMOUNT, or null. */
export function sanitizeBudget(raw) {
  const numeric = parseStoredAmount(raw);
  if (!Number.isFinite(numeric) || numeric <= 0 || numeric > MAX_AMOUNT) return null;
  return roundMoney(numeric);
}

/** Load the monthly spending budget limit, or null when unset or invalid. */
export function loadBudget(storage) {
  try {
    const store = resolveStorage(storage);
    if (!store) return null;
    const raw = store.getItem(STORAGE_KEYS.budget);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return sanitizeBudget(parsed);
  } catch {
    return null;
  }
}

/** Save the monthly budget limit, or remove it when null/undefined. */
export function saveBudget(budget, storage) {
  try {
    const store = resolveStorage(storage);
    if (!store) return false;
    if (budget === null || budget === undefined) {
      store.removeItem(STORAGE_KEYS.budget);
      return true;
    }
    const clean = sanitizeBudget(budget);
    if (clean === null) return false;
    store.setItem(STORAGE_KEYS.budget, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}

/** Load saved theme preference ('light' or 'dark'), or null when unset/invalid. */
export function loadTheme(storage) {
  try {
    const store = resolveStorage(storage);
    if (!store) return null;
    const raw = store.getItem(STORAGE_KEYS.theme);
    if (raw === 'light' || raw === 'dark') return raw;
    return null;
  } catch {
    return null;
  }
}

/** Save theme preference ('light' or 'dark'). */
export function saveTheme(theme, storage) {
  try {
    const store = resolveStorage(storage);
    if (!store) return false;
    if (theme !== 'light' && theme !== 'dark') return false;
    store.setItem(STORAGE_KEYS.theme, theme);
    return true;
  } catch {
    return false;
  }
}
