import { describe, it } from 'node:test';
import { expect } from '../test/expect.js';
import {
  isCategoryAllowedForType,
  validateAmount,
  validateDateRange,
  validateEntry,
  validateEntryDate,
  validateGoal,
  validateGoalDate,
} from './validation.js';

const TODAY = '2026-12-19';

const validEntry = {
  date: '2026-12-19',
  type: 'out',
  category: 'Food & snacks',
  amount: '120',
  note: '  Canteen lunch  ',
};

describe('validateAmount', () => {
  it('accepts positive whole rupees and up to two decimals', () => {
    expect(validateAmount('120')).toEqual({ amount: 120, error: '' });
    expect(validateAmount('45.5')).toEqual({ amount: 45.5, error: '' });
    expect(validateAmount('0.99')).toEqual({ amount: 0.99, error: '' });
    expect(validateAmount('.5')).toEqual({ amount: 0.5, error: '' });
    expect(validateAmount(' 007 ')).toEqual({ amount: 7, error: '' });
    expect(validateAmount(250)).toEqual({ amount: 250, error: '' });
  });

  it('rejects blank, zero and negative amounts', () => {
    expect(validateAmount('').error).toBe('Amount is required.');
    expect(validateAmount('   ').error).toBe('Amount is required.');
    expect(validateAmount(null).error).toBe('Amount is required.');
    expect(validateAmount('0').error).toBe('Amount must be greater than 0.');
    expect(validateAmount('0.00').error).toBe('Amount must be greater than 0.');
    expect(validateAmount('-50').error).toBe('Amount must be greater than 0.');
    expect(validateAmount(-5).error).toBe('Amount must be greater than 0.');
  });

  it('rejects non-numbers, scientific notation and too many decimals', () => {
    expect(validateAmount('abc').error).toMatch(/valid amount/);
    expect(validateAmount('12abc').error).toMatch(/valid amount/);
    expect(validateAmount('1,000').error).toMatch(/valid amount/);
    expect(validateAmount('1e3').error).toMatch(/valid amount/);
    expect(validateAmount('Infinity').error).toMatch(/valid amount/);
    expect(validateAmount('12.345').error).toBe('Amount can have at most 2 decimal places.');
    expect(validateAmount('.500').error).toBe('Amount can have at most 2 decimal places.');
    expect(validateAmount('12.').error).toMatch(/valid amount/);
  });

  it('uses a custom label and enforces the maximum', () => {
    expect(validateAmount('', 'Target amount').error).toBe('Target amount is required.');
    expect(validateAmount('999999999999', 'Target amount').error).toMatch(
      /Target amount cannot be more than/,
    );
  });
});

describe('date validation', () => {
  it('accepts today, past dates and dates up to 365 days ahead', () => {
    expect(validateEntryDate('2026-12-19', TODAY)).toBe('');
    expect(validateEntryDate('2020-01-01', TODAY)).toBe('');
    expect(validateEntryDate('2027-12-19', TODAY)).toBe(''); // exactly 365 days ahead
    expect(validateEntryDate('2027-12-20', TODAY)).toMatch(/cannot be more than 365 days/);
    expect(validateEntryDate('2028-02-29', TODAY)).toMatch(/cannot be more than 365 days/);
  });

  it('rejects blank, malformed, impossible and far-future dates', () => {
    expect(validateEntryDate('', TODAY)).toBe('Date is required.');
    expect(validateEntryDate('2026-02-31', TODAY)).toMatch(/real calendar date/);
    expect(validateEntryDate('2026-02-29', TODAY)).toMatch(/real calendar date/);
    expect(validateEntryDate('31-02-2026', TODAY)).toMatch(/real calendar date/);
    expect(validateEntryDate('2027-12-20', TODAY)).toMatch(/cannot be more than 365 days/);
    expect(validateEntryDate('2099-01-01', TODAY)).toMatch(/cannot be more than 365 days/);
  });

  it('validates goal dates: real, not in the past, not over 10 years away', () => {
    expect(validateGoalDate(TODAY, TODAY)).toBe('');
    expect(validateGoalDate('2026-12-18', TODAY)).toBe("Target date can't be in the past.");
    expect(validateGoalDate('2026-02-31', TODAY)).toMatch(/real calendar date/);
    expect(validateGoalDate('2036-12-16', TODAY)).toBe(''); // exactly 3650 days
    expect(validateGoalDate('2036-12-17', TODAY)).toMatch(/10 years/);
  });
});

describe('validateEntry', () => {
  it('accepts a valid entry and trims the note', () => {
    const result = validateEntry(validEntry, TODAY);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({});
    expect(result.value).toEqual({
      date: '2026-12-19',
      type: 'out',
      category: 'Food & snacks',
      amount: 120,
      note: 'Canteen lunch',
    });
  });

  it('omits the note when it is left blank', () => {
    const result = validateEntry({ ...validEntry, note: '   ' }, TODAY);
    expect(result.valid).toBe(true);
    expect(result.value).not.toHaveProperty('note');
  });

  it('accepts money in with Pocket money or Other', () => {
    expect(
      validateEntry({ ...validEntry, type: 'in', category: 'Pocket money', amount: 500 }, TODAY)
        .valid,
    ).toBe(true);
    expect(
      validateEntry({ ...validEntry, type: 'in', category: 'Other', amount: 500 }, TODAY).valid,
    ).toBe(true);
  });

  it('reports every blank required field', () => {
    const result = validateEntry({ date: '', type: '', category: '', amount: '', note: '' }, TODAY);
    expect(result.valid).toBe(false);
    expect(result.errors).toEqual({
      date: 'Date is required.',
      type: 'Choose money in or money out.',
      category: 'Category is required.',
      amount: 'Amount is required.',
    });
  });

  it('rejects an impossible date, zero amount, bad type and unknown category', () => {
    const badDate = validateEntry({ ...validEntry, date: '2026-02-31' }, TODAY);
    expect(badDate.valid).toBe(false);
    expect(badDate.errors.date).toMatch(/real calendar date/);

    const zero = validateEntry({ ...validEntry, amount: '0' }, TODAY);
    expect(zero.valid).toBe(false);
    expect(zero.errors.amount).toBe('Amount must be greater than 0.');

    const badType = validateEntry({ ...validEntry, type: 'spent' }, TODAY);
    expect(badType.errors.type).toBe('Choose money in or money out.');

    const badCategory = validateEntry({ ...validEntry, category: 'Crypto' }, TODAY);
    expect(badCategory.errors.category).toBe('Choose a valid category.');
  });

  it('rejects category/type mismatches', () => {
    const pocketMoneyOut = validateEntry(
      { ...validEntry, type: 'out', category: 'Pocket money' },
      TODAY,
    );
    expect(pocketMoneyOut.errors.category).toBe('Pocket money can only be used for money in.');

    const foodIn = validateEntry({ ...validEntry, type: 'in', category: 'Food & snacks' }, TODAY);
    expect(foodIn.errors.category).toBe('Choose Pocket money or Other for money in.');
  });

  it('rejects notes longer than 120 characters', () => {
    const result = validateEntry({ ...validEntry, note: 'a'.repeat(121) }, TODAY);
    expect(result.valid).toBe(false);
    expect(result.errors.note).toBe('Note must be 120 characters or fewer.');
  });

  it('allows exactly 120 characters in a note', () => {
    expect(validateEntry({ ...validEntry, note: 'a'.repeat(120) }, TODAY).valid).toBe(true);
  });

  it('checks category/type compatibility helper', () => {
    expect(isCategoryAllowedForType('Pocket money', 'in')).toBe(true);
    expect(isCategoryAllowedForType('Food & snacks', 'in')).toBe(false);
    expect(isCategoryAllowedForType('Food & snacks', 'out')).toBe(true);
    expect(isCategoryAllowedForType('Pocket money', 'out')).toBe(false);
    expect(isCategoryAllowedForType('Other', 'nonsense')).toBe(false);
  });
});

describe('validateGoal', () => {
  const validGoal = { name: '  Headphones ', targetAmount: '2000', targetDate: '2027-01-16' };

  it('accepts and normalises a valid goal', () => {
    const result = validateGoal(validGoal, TODAY);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({});
    expect(result.value).toEqual({
      name: 'Headphones',
      targetAmount: 2000,
      targetDate: '2027-01-16',
    });
  });

  it('allows a target date of today', () => {
    expect(validateGoal({ ...validGoal, targetDate: TODAY }, TODAY).valid).toBe(true);
  });

  it('reports all blank required fields', () => {
    const result = validateGoal({ name: '', targetAmount: '', targetDate: '' }, TODAY);
    expect(result.valid).toBe(false);
    expect(result.errors).toEqual({
      name: 'Goal name is required.',
      targetAmount: 'Target amount is required.',
      targetDate: 'Target date is required.',
    });
  });

  it('rejects invalid amounts, past dates, impossible dates and long names', () => {
    expect(validateGoal({ ...validGoal, targetAmount: '0' }, TODAY).errors.targetAmount).toBe(
      'Target amount must be greater than 0.',
    );
    expect(validateGoal({ ...validGoal, targetAmount: 'abc' }, TODAY).errors.targetAmount).toMatch(
      /valid amount/,
    );
    expect(validateGoal({ ...validGoal, targetDate: '2026-12-18' }, TODAY).errors.targetDate).toBe(
      "Target date can't be in the past.",
    );
    expect(validateGoal({ ...validGoal, targetDate: '2026-02-31' }, TODAY).errors.targetDate).toMatch(
      /real calendar date/,
    );
    expect(validateGoal({ ...validGoal, name: 'x'.repeat(61) }, TODAY).errors.name).toBe(
      'Goal name must be 60 characters or fewer.',
    );
  });
});

describe('validateDateRange', () => {
  it('accepts empty, partial and ordered ranges', () => {
    expect(validateDateRange('', '')).toBe('');
    expect(validateDateRange('2026-12-01', '')).toBe('');
    expect(validateDateRange('', '2026-12-31')).toBe('');
    expect(validateDateRange('2026-12-01', '2026-12-01')).toBe('');
    expect(validateDateRange('2026-12-01', '2026-12-31')).toBe('');
  });

  it('rejects inverted and invalid dates', () => {
    expect(validateDateRange('2026-12-31', '2026-12-01')).toBe(
      'Start date must be on or before the end date.',
    );
    expect(validateDateRange('2026-02-31', '')).toMatch(/valid start date/);
    expect(validateDateRange('', 'nope')).toMatch(/valid end date/);
  });
});
