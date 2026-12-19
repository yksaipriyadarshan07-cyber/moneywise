import { useMemo } from 'react';
import { calculateNoSpendStreak } from '../utils/streak.js';
import { formatDate, pluralize } from '../utils/format.js';
import Icon from './Icon.jsx';

/**
 * Bonus feature: No-spend streak — consecutive days up to today with no
 * expense entries, showing both current and best streak.
 */
export default function StreakCard({ records, today }) {
  const streak = useMemo(() => calculateNoSpendStreak(records, today), [records, today]);

  const statusText = !streak.hasData
    ? 'Add entries to start tracking no-spend days.'
    : streak.spentToday
      ? 'You logged an expense today — tomorrow starts a fresh streak.'
      : streak.currentStreak === 1
        ? 'No spending logged today! Keep it going.'
        : `${pluralize(streak.currentStreak, 'day')} in a row without spending.`;

  return (
    <section className="card streak-card" aria-labelledby="streak-title">
      <div className="card-heading">
        <span className="heading-icon heading-icon--amber">
          <Icon name="flame" size={20} />
        </span>
        <div className="card-heading__text">
          <h2 id="streak-title">No-spend streak</h2>
          <p>{statusText}</p>
        </div>
      </div>

      <div className="streak-grid">
        <div className={`streak-stat${streak.currentStreak > 0 ? ' streak-stat--active' : ''}`}>
          <span className="streak-stat__label">Current streak</span>
          <strong className="streak-stat__value">
            {streak.currentStreak}
            <span className="streak-stat__unit">
              {streak.currentStreak === 1 ? 'day' : 'days'}
            </span>
          </strong>
        </div>

        <div className="streak-stat">
          <span className="streak-stat__label">Best streak</span>
          <strong className="streak-stat__value">
            {streak.bestStreak}
            <span className="streak-stat__unit">{streak.bestStreak === 1 ? 'day' : 'days'}</span>
          </strong>
        </div>
      </div>

      {streak.hasData && streak.lastSpendDate && (
        <p className="streak-footnote">
          <Icon name="calendar" size={14} />
          Last expense: {formatDate(streak.lastSpendDate)}
        </p>
      )}
    </section>
  );
}
