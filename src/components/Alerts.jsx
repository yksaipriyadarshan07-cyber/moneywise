import { useMemo } from 'react';
import { buildAlerts } from '../utils/calculations.js';
import Icon from './Icon.jsx';

function iconFor(alert) {
  if (alert.kind === 'goal') {
    if (alert.tone === 'success') return 'checkCircle';
    if (alert.tone === 'primary') return 'target';
    if (alert.tone === 'warning') return 'alert';
    return 'flag';
  }
  if (alert.kind === 'spending') return 'chart';
  if (alert.kind === 'inactivity') return 'bell';
  return 'calendar';
}

/**
 * F6: Smart alerts. Everything is derived from props on every render via
 * buildAlerts(), so alerts can never lag behind an add/edit/delete/goal change.
 */
export default function Alerts({ records, goal, today }) {
  const alerts = useMemo(() => buildAlerts({ records, goal, today }), [records, goal, today]);

  return (
    <section className="card alerts-card" aria-labelledby="alerts-title">
      <div className="card-heading">
        <span className="heading-icon heading-icon--rose">
          <Icon name="bell" size={20} />
        </span>
        <div className="card-heading__text">
          <h2 id="alerts-title">Smart alerts</h2>
          <p>Helpful nudges, recalculated whenever your data changes.</p>
        </div>
      </div>

      <ul className="alerts-list" aria-live="polite">
        {alerts.map((alert) => (
          <li key={alert.id} className={`alert-item alert-item--${alert.tone}`}>
            <span className="alert-item__icon">
              <Icon name={iconFor(alert)} size={18} />
            </span>
            <div className="alert-item__body">
              <p className="alert-item__title">{alert.title}</p>
              <p className="alert-item__message">{alert.message}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
