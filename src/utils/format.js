const inrWhole = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const inrPaise = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const MINUS = '\u2212';

/**
 * Format an amount as Indian rupees, e.g. 1500 -> "₹1,500".
 * Paise are shown only when the amount has a fractional part.
 * Negative values use a proper minus sign before the rupee symbol.
 */
export function formatINR(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '₹0';
  const absolute = Math.abs(amount);
  const rounded = Math.round((absolute + Number.EPSILON) * 100) / 100;
  const hasPaise = Math.abs(rounded - Math.round(rounded)) > 0.000001;
  const formatted = hasPaise
    ? inrPaise.format(rounded)
    : inrWhole.format(Math.round(rounded));
  const sign = amount < 0 && rounded !== 0 ? MINUS : '';
  return `${sign}${formatted}`;
}

/** Format an entry amount with an explicit + or − sign. */
export function formatSignedINR(amount, type) {
  return `${type === 'in' ? '+' : MINUS}${formatINR(Math.abs(amount))}`;
}

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Format a YYYY-MM-DD date string without timezone drift, e.g. "19 Dec 2026". */
export function formatDate(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate || '');
  if (!match) return '';
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return dateFormatter.format(date);
}

/** "1 entry" / "3 entries" */
export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}
