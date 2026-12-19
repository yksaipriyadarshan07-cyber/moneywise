import { useMemo } from 'react';
import { getGoalMilestones } from '../utils/milestones.js';
import { formatINR } from '../utils/format.js';
import Icon from './Icon.jsx';

/**
 * Bonus feature: Milestone badges at 25%, 50%, 75%, and 100% of the savings goal.
 */
export default function MilestoneBadges({ goal, balance, today }) {
  const data = useMemo(() => getGoalMilestones(goal, balance, today), [goal, balance, today]);

  return (
    <section className="card milestones-card" aria-labelledby="milestones-title">
      <div className="card-heading">
        <span className="heading-icon heading-icon--green">
          <Icon name="award" size={20} />
        </span>
        <div className="card-heading__text">
          <h2 id="milestones-title">Milestone badges</h2>
          <p>
            {data.hasGoal
              ? `${data.earnedCount} of ${data.totalCount} unlocked toward ${goal.name}.`
              : 'Set a savings goal to unlock 25%, 50%, 75% and 100% badges.'}
          </p>
        </div>
      </div>

      <ul className="milestones-grid" aria-label="Goal milestone badges">
        {data.milestones.map((item) => (
          <li
            key={item.id}
            className={`milestone-badge${item.earned ? ' is-earned' : ' is-locked'}`}
          >
            <span className="milestone-badge__icon" aria-hidden="true">
              <Icon name={item.earned ? 'trophy' : 'lock'} size={18} />
            </span>
            <span className="milestone-badge__pct">{item.threshold}%</span>
            <span className="milestone-badge__title">{item.title}</span>
            <span className="milestone-badge__status">
              {item.earned
                ? 'Earned'
                : data.hasGoal
                  ? `At ${formatINR(item.requiredAmount)}`
                  : 'Locked'}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
