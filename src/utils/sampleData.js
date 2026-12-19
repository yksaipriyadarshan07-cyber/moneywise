import { addDaysISO, parseISODate, sortRecordsNewestFirst, toISODate } from './calculations.js';

/**
 * Fictional five-week sample: 25 entries (6 money in, 19 expenses) and a
 * ₹2,000 "Headphones" goal 28 days from today. All names/notes are made up.
 *
 * Totals with this data: received ₹2,900, spent ₹2,180, balance ₹720.
 * Food & snacks is the top category (₹600, about 28% of spending).
 */
const SAMPLE_ENTRIES = [
  // Money in
  { offset: -34, type: 'in', category: 'Pocket money', amount: 1000, note: 'Monthly pocket money from parents' },
  { offset: -26, type: 'in', category: 'Other', amount: 200, note: 'Cash gift from grandparents' },
  { offset: -19, type: 'in', category: 'Pocket money', amount: 300, note: 'Pocket money for pet-sitting for a neighbour' },
  { offset: -12, type: 'in', category: 'Pocket money', amount: 500, note: 'Weekly pocket money' },
  { offset: -5, type: 'in', category: 'Pocket money', amount: 500, note: 'Weekly pocket money' },
  { offset: -1, type: 'in', category: 'Other', amount: 400, note: 'Refund from a cancelled school trip' },

  // Food & snacks — ₹600
  { offset: -33, type: 'out', category: 'Food & snacks', amount: 120, note: 'Canteen lunch with friends' },
  { offset: -22, type: 'out', category: 'Food & snacks', amount: 80, note: 'Samosa and chai after class' },
  { offset: -15, type: 'out', category: 'Food & snacks', amount: 150, note: 'Birthday treat for friends' },
  { offset: -9, type: 'out', category: 'Food & snacks', amount: 60, note: 'Cold coffee' },
  { offset: -4, type: 'out', category: 'Food & snacks', amount: 100, note: 'Canteen snacks' },
  { offset: -2, type: 'out', category: 'Food & snacks', amount: 90, note: 'Pav bhaji after school' },

  // Travel — ₹230
  { offset: -30, type: 'out', category: 'Travel', amount: 40, note: 'Bus fare to school' },
  { offset: -18, type: 'out', category: 'Travel', amount: 60, note: 'Auto ride to tuition' },
  { offset: -8, type: 'out', category: 'Travel', amount: 50, note: 'Metro card top-up' },
  { offset: -3, type: 'out', category: 'Travel', amount: 80, note: 'Auto home after sports practice' },

  // Books — ₹530
  { offset: -24, type: 'out', category: 'Books', amount: 350, note: 'Maths reference book' },
  { offset: -10, type: 'out', category: 'Books', amount: 180, note: 'Notebooks and pens' },

  // Entertainment — ₹350
  { offset: -16, type: 'out', category: 'Entertainment', amount: 200, note: 'Movie ticket with cousin' },
  { offset: -6, type: 'out', category: 'Entertainment', amount: 150, note: 'Arcade games with friends' },

  // Other — ₹470
  { offset: -28, type: 'out', category: 'Other', amount: 120, note: 'Art supplies for school project' },
  { offset: -21, type: 'out', category: 'Other', amount: 250, note: 'School picnic contribution' },
  { offset: -17, type: 'out', category: 'Other', amount: 30, note: 'Photocopying notes' },
  { offset: -3, type: 'out', category: 'Other', amount: 30, note: 'Stationery: eraser and sharpener' },
  { offset: 0, type: 'out', category: 'Other', amount: 40, note: 'School charity drive donation' },
];

export function createSampleData(today = toISODate()) {
  const baseDate = parseISODate(today) ? today : toISODate();

  const dated = SAMPLE_ENTRIES.map(({ offset, ...entry }) => ({
    ...entry,
    date: addDaysISO(baseDate, offset),
  }));

  // Store newest first (same-day records keep the order above).
  const records = sortRecordsNewestFirst(dated).map((record, index) => ({
    id: `sample-${String(index + 1).padStart(2, '0')}`,
    ...record,
  }));

  return {
    records,
    goal: {
      name: 'Headphones',
      targetAmount: 2000,
      targetDate: addDaysISO(baseDate, 28),
    },
  };
}
