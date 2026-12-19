import { useMemo } from 'react';
import { calculateTotals, summarizeLast7Days } from '../utils/calculations.js';
import { formatINR, pluralize } from '../utils/format.js';
import Icon from './Icon.jsx';

/** Top-level money overview: balance, total received, total spent, this week. */
export default function Dashboard({ records, today }) {
  const totals = useMemo(() => calculateTotals(records), [records]);
  const week = useMemo(() => summarizeLast7Days(records, today), [records, today]);

  const balanceHint =
    totals.balance < 0
      ? "You've spent more than you received so far."
      : totals.count === 0
        ? 'Add money in to start building your balance.'
        : totals.balance === 0
          ? "You're at zero right now. Every rupee counts."
          : 'What you have available right now.';

  return (
    <section className="dashboard" aria-label="Money overview">
      <div className="stats-grid">
        <article className="stat-card stat-card--balance">
          <div className="stat-card__head">
            <span className="stat-card__icon">
              <Icon name="wallet" size={19} />
            </span>
            <span className="stat-card__label">Current balance</span>
          </div>
          <p className="stat-card__value stat-card__value--balance">{formatINR(totals.balance)}</p>
          <p className="stat-card__hint">{balanceHint}</p>

          <div className="week-summary" aria-label="This week, the last 7 days including today">
            <div className="week-summary__head">
              <span className="week-summary__label">This week</span>
              <span className="week-summary__note">Last 7 days</span>
            </div>
            <div className="week-summary__chips">
              <span className="week-chip week-chip--in">
                <Icon name="arrowDownLeft" size={14} strokeWidth={2.2} />
                {formatINR(week.totalIn)} in
              </span>
              <span className="week-chip week-chip--out">
                <Icon name="arrowUpRight" size={14} strokeWidth={2.2} />
                {formatINR(week.totalOut)} out
              </span>
            </div>
          </div>
        </article>

        <article className="stat-card stat-card--in">
          <div className="stat-card__head">
            <span className="stat-card__icon stat-card__icon--in">
              <Icon name="arrowDownLeft" size={19} />
            </span>
            <span className="stat-card__label">Total received</span>
          </div>
          <p className="stat-card__value">{formatINR(totals.totalIn)}</p>
          <p className="stat-card__hint">
            {totals.inCount === 0
              ? 'No money in yet'
              : `Across ${pluralize(totals.inCount, 'entry', 'entries')}`}
          </p>
        </article>

        <article className="stat-card stat-card--out">
          <div className="stat-card__head">
            <span className="stat-card__icon stat-card__icon--out">
              <Icon name="arrowUpRight" size={19} />
            </span>
            <span className="stat-card__label">Total spent</span>
          </div>
          <p className="stat-card__value">{formatINR(totals.totalOut)}</p>
          <p className="stat-card__hint">
            {totals.outCount === 0
              ? 'Nothing spent yet'
              : `Across ${pluralize(totals.outCount, 'entry', 'entries')}`}
          </p>
        </article>
      </div>
    </section>
  );
}
