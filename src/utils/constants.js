export const CATEGORIES = [
  'Pocket money',
  'Food & snacks',
  'Travel',
  'Books',
  'Entertainment',
  'Other',
];

/** Categories that make sense for money coming in. */
export const INCOME_CATEGORIES = ['Pocket money', 'Other'];

/** Categories that make sense for money going out. */
export const EXPENSE_CATEGORIES = [
  'Food & snacks',
  'Travel',
  'Books',
  'Entertainment',
  'Other',
];

export const ENTRY_TYPES = {
  IN: 'in',
  OUT: 'out',
};

/** Display metadata (colour + icon key) for every category. */
export const CATEGORY_META = {
  'Pocket money': {
    color: '#12805c',
    soft: '#e2f2ea',
    icon: 'wallet',
    type: 'in',
  },
  'Food & snacks': {
    color: '#c2740c',
    soft: '#fdf0da',
    icon: 'cup',
    type: 'out',
  },
  Travel: {
    color: '#2563eb',
    soft: '#e5edfd',
    icon: 'pin',
    type: 'out',
  },
  Books: {
    color: '#7c3aed',
    soft: '#efe8fd',
    icon: 'book',
    type: 'out',
  },
  Entertainment: {
    color: '#db2777',
    soft: '#fce5f0',
    icon: 'ticket',
    type: 'out',
  },
  Other: {
    color: '#5b6b78',
    soft: '#e9eef2',
    icon: 'dots',
    type: 'out',
  },
};

export function getCategoryMeta(category) {
  return (
    CATEGORY_META[category] || {
      color: '#5b6b78',
      soft: '#e9eef2',
      icon: 'dots',
      type: 'out',
    }
  );
}

export function getCategoriesForType(type) {
  return type === ENTRY_TYPES.IN ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

export function getDefaultCategory(type) {
  return type === ENTRY_TYPES.IN ? 'Pocket money' : 'Food & snacks';
}

/** Maximum number of days into the future an entry date may be. */
export const MAX_FUTURE_DAYS = 365;

/** Maximum number of days ahead a goal target date may be set. */
export const MAX_GOAL_DAYS = 3650;

export const MAX_AMOUNT = 999999999.99;
export const MAX_NOTE_LENGTH = 120;
export const MAX_GOAL_NAME_LENGTH = 60;

export const STORAGE_KEYS = {
  records: 'moneywise.records.v1',
  goal: 'moneywise.goal.v1',
  budget: 'moneywise.budget.v1',
  theme: 'moneywise.theme.v1',
};
