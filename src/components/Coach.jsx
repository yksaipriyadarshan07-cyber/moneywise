import { useMemo } from 'react';
import { generateCoachTips } from '../utils/coach.js';
import Icon from './Icon.jsx';

/**
 * Bonus feature: Money Coach — 3–4 practical, local-only tips computed
 * strictly from the user's own records and savings goal.
 */
export default function Coach({ records, goal, today }) {
  const tips = useMemo(
    () => generateCoachTips({ records, goal, today }),
    [records, goal, today],
  );

  return (
    <section className="card coach-card" aria-labelledby="coach-title">
      <div className="card-heading">
        <span className="heading-icon heading-icon--teal">
          <Icon name="sparkles" size={20} />
        </span>
        <div className="card-heading__text">
          <h2 id="coach-title">Money Coach</h2>
          <p>Quick, practical tips from your own numbers — calculated locally.</p>
        </div>
      </div>

      <ul className="coach-list" aria-live="polite">
        {tips.map((tip) => (
          <li key={tip.id} className={`coach-tip coach-tip--${tip.tone}`}>
            <span className="coach-tip__icon">
              <Icon name={tip.icon} size={17} />
            </span>
            <div className="coach-tip__body">
              <p className="coach-tip__title">{tip.title}</p>
              <p className="coach-tip__message">{tip.message}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
