import { useEffect, useMemo, useState } from 'react';
import { getBudgetStatus } from '../utils/budget.js';
import { formatINR } from '../utils/format.js';
import { validateAmount } from '../utils/validation.js';
import FieldError from './FieldError.jsx';
import Icon from './Icon.jsx';

/**
 * Bonus feature: user-set monthly spending budget stored in localStorage
 * under its own key (`moneywise.budget.v1`), with progress bar and warning
 * alerts past 80% and 100%.
 */
export default function MonthlyBudgetCard({ records, budget, today, onSaveBudget, onRemoveBudget }) {
  const [isEditing, setIsEditing] = useState(budget === null);
  const [inputValue, setInputValue] = useState(budget !== null ? String(budget) : '');
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    if (budget !== null) {
      setIsEditing(false);
      setInputValue(String(budget));
    } else {
      setIsEditing(true);
      setInputValue('');
    }
  }, [budget]);

  const status = useMemo(
    () => getBudgetStatus({ records, budget, today }),
    [records, budget, today],
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = validateAmount(inputValue, 'Monthly budget');
    if (result.error) {
      setError(result.error);
      document.getElementById('monthly-budget-input')?.focus();
      return;
    }
    setError('');
    onSaveBudget(result.amount);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setInputValue(budget !== null ? String(budget) : '');
    setError('');
    setIsEditing(false);
  };

  const badgeTone =
    status.level === 'over' ? 'danger' : status.level === 'warning' ? 'warning' : 'primary';

  return (
    <section className="card budget-card" aria-labelledby="budget-title">
      <div className="card-heading">
        <span className="heading-icon heading-icon--rose">
          <Icon name="gauge" size={20} />
        </span>
        <div className="card-heading__text">
          <h2 id="budget-title">Monthly budget</h2>
          <p>
            {status.monthLabel
              ? `Track your spending limit for ${status.monthLabel}.`
              : 'Set a monthly spending limit with automatic alerts.'}
          </p>
        </div>
      </div>

      {!isEditing && status.hasBudget ? (
        <div className="budget-summary">
          <div className="budget-top">
            <p className="budget-amounts">
              <strong>{formatINR(status.spent)}</strong>
              <span> spent of {formatINR(status.limit)}</span>
            </p>
            <span className={`badge badge--${badgeTone}`}>{status.percentUsed}% used</span>
          </div>

          <div
            className={`progress progress--budget-${status.level}`}
            role="progressbar"
            aria-label="Monthly budget used"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow={Math.min(100, status.percentUsed)}
            aria-valuetext={`${status.percentUsed}% of monthly budget spent`}
          >
            <div className="progress__bar" style={{ width: `${status.barPercent}%` }} />
          </div>

          <div className="budget-meta">
            <span>
              {status.level === 'over' && status.overBy > 0
                ? `${formatINR(status.overBy)} over limit`
                : `${formatINR(status.remaining)} left this month`}
            </span>
          </div>

          {status.alertMessage && (
            <div
              className={`budget-alert budget-alert--${status.level}`}
              role="alert"
            >
              <Icon name="alert" size={16} />
              <span>{status.alertMessage}</span>
            </div>
          )}

          <div className="goal-actions">
            <button
              type="button"
              className="btn btn--soft"
              onClick={() => {
                setInputValue(String(budget));
                setError('');
                setIsEditing(true);
              }}
            >
              <Icon name="edit" size={16} />
              Edit limit
            </button>
            <button type="button" className="btn btn--ghost-danger" onClick={onRemoveBudget}>
              <Icon name="trash" size={16} />
              Remove
            </button>
          </div>
        </div>
      ) : (
        <form className="budget-form" onSubmit={handleSubmit} noValidate>
          <p className="budget-spent-note">
            Spent this month so far: <strong>{formatINR(status.spent)}</strong>
          </p>
          <div className="field">
            <label className="field__label" htmlFor="monthly-budget-input">
              Monthly spending limit
            </label>
            <div className={`amount-input${error ? ' input--invalid' : ''}`}>
              <span className="amount-input__prefix" aria-hidden="true">
                ₹
              </span>
              <input
                id="monthly-budget-input"
                name="budget"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="e.g. 2000"
                value={inputValue}
                onChange={(event) => {
                  setInputValue(event.target.value);
                  if (error) setError('');
                }}
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={error ? 'monthly-budget-error' : undefined}
              />
            </div>
            <FieldError id="monthly-budget-error" message={error} />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary btn--grow">
              <Icon name="check" size={17} />
              {budget !== null ? 'Save limit' : 'Set limit'}
            </button>
            {budget !== null && (
              <button type="button" className="btn btn--secondary" onClick={handleCancel}>
                Cancel
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
