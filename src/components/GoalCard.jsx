import { useEffect, useRef, useState } from 'react';
import { MAX_GOAL_DAYS, MAX_GOAL_NAME_LENGTH } from '../utils/constants.js';
import { addDaysISO, getGoalStatus } from '../utils/calculations.js';
import { formatDate, formatINR } from '../utils/format.js';
import { validateGoal } from '../utils/validation.js';
import FieldError from './FieldError.jsx';
import Icon from './Icon.jsx';

const FIELD_IDS = {
  name: 'goal-name',
  targetAmount: 'goal-target-amount',
  targetDate: 'goal-target-date',
};

function blankForm() {
  return { name: '', targetAmount: '', targetDate: '' };
}

function formFromGoal(goal) {
  if (!goal) return blankForm();
  return {
    name: goal.name,
    targetAmount: String(goal.targetAmount),
    targetDate: goal.targetDate,
  };
}

/**
 * F5: create/edit a savings goal and see live progress toward it.
 * Props: goal, balance, today, onSaveGoal(goal), onRemoveGoal().
 */
export default function GoalCard({ goal, balance, today, onSaveGoal, onRemoveGoal }) {
  const [isEditing, setIsEditing] = useState(!goal);
  const [form, setForm] = useState(() => formFromGoal(goal));
  const [errors, setErrors] = useState({});
  const todayRef = useRef(today);
  todayRef.current = today;
  const nameRef = useRef(null);

  // React to external goal changes (saved, removed, sample loaded, cleared).
  useEffect(() => {
    setErrors({});
    if (goal) {
      setIsEditing(false);
    } else {
      setIsEditing(true);
      setForm(blankForm());
    }
  }, [goal]);

  useEffect(() => {
    if (isEditing && goal) nameRef.current?.focus({ preventScroll: true });
  }, [isEditing, goal]);

  const updateField = (name, value) => {
    setForm((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => {
      if (!previous[name]) return previous;
      const next = { ...previous };
      delete next[name];
      return next;
    });
  };

  const startEditing = () => {
    setForm(formFromGoal(goal));
    setErrors({});
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setForm(formFromGoal(goal));
    setErrors({});
    setIsEditing(!goal);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = validateGoal(form, todayRef.current);
    if (!result.valid) {
      setErrors(result.errors);
      const firstInvalid = ['name', 'targetAmount', 'targetDate'].find(
        (field) => result.errors[field],
      );
      if (firstInvalid) document.getElementById(FIELD_IDS[firstInvalid])?.focus();
      return;
    }

    onSaveGoal(result.value);
    setIsEditing(false);
    setErrors({});
  };

  const status = goal ? getGoalStatus(goal, balance, today) : null;
  const maxDate = addDaysISO(today, MAX_GOAL_DAYS);
  const progressRounded = status ? Math.round(status.progressPercent) : 0;
  const savedAmount = status ? Math.max(status.balance, 0) : 0;

  let badge = null;
  if (status) {
    if (status.reached) {
      badge = { label: 'Goal reached!', tone: 'success', icon: 'checkCircle' };
    } else if (status.targetDatePassed) {
      badge = { label: 'Date passed', tone: 'warning', icon: 'alert' };
    } else if (status.isTargetToday) {
      badge = { label: 'Due today', tone: 'warning', icon: 'calendar' };
    } else {
      badge = {
        label: `${status.daysRemaining} ${status.daysRemaining === 1 ? 'day' : 'days'} left`,
        tone: 'primary',
        icon: 'calendar',
      };
    }
  }

  return (
    <section className="card goal-card" aria-labelledby="goal-title">
      <div className="card-heading">
        <span className="heading-icon heading-icon--amber">
          <Icon name="target" size={21} />
        </span>
        <div className="card-heading__text">
          <h2 id="goal-title">Savings goal</h2>
          <p>
            {goal && !isEditing
              ? 'Keep going — every rupee saved counts.'
              : 'Give your saving a purpose and a deadline.'}
          </p>
        </div>
      </div>

      {goal && !isEditing && status ? (
        <div className="goal-summary">
          <div className="goal-top">
            <div className="goal-top__name">
              <p className="eyebrow">Saving for</p>
              <h3 className="goal-name">{goal.name}</h3>
            </div>
            <span className={`badge badge--${badge.tone}`}>
              <Icon name={badge.icon} size={14} strokeWidth={2.1} />
              {badge.label}
            </span>
          </div>

          <div className="goal-amounts">
            <p className="goal-amounts__saved">
              <strong>{formatINR(savedAmount)}</strong>
              <span> saved of {formatINR(goal.targetAmount)}</span>
            </p>
            <span className="goal-percent" aria-hidden="true">
              {progressRounded}%
            </span>
          </div>

          <div
            className={`progress${status.reached ? ' progress--complete' : ''}`}
            role="progressbar"
            aria-label={`Progress toward ${goal.name}`}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow={progressRounded}
            aria-valuetext={`${progressRounded}% saved`}
          >
            <div className="progress__bar" style={{ width: `${status.progressPercent}%` }} />
          </div>

          <div className="goal-meta">
            <span className="goal-meta__item">
              <Icon name="calendar" size={15} />
              Target: {formatDate(goal.targetDate)}
            </span>
            <span className="goal-meta__item goal-meta__item--strong">
              {status.reached
                ? status.balance > status.targetAmount
                  ? `${formatINR(status.balance - status.targetAmount)} over target`
                  : 'Target met'
                : `${formatINR(status.shortfall)} to go`}
            </span>
          </div>

          <div className="goal-actions">
            <button type="button" className="btn btn--soft" onClick={startEditing}>
              <Icon name="edit" size={16} />
              Edit goal
            </button>
            <button type="button" className="btn btn--ghost-danger" onClick={onRemoveGoal}>
              <Icon name="trash" size={16} />
              Remove
            </button>
          </div>
        </div>
      ) : (
        <form className="goal-form" onSubmit={handleSubmit} noValidate>
          {!goal && (
            <p className="goal-intro">
              What are you saving for? Set a target and a date, and MoneyWise will work out how
              much to put aside each day.
            </p>
          )}

          <div className="field">
            <label className="field__label" htmlFor="goal-name">
              What are you saving for? <span className="req" aria-hidden="true">*</span>
              <span className="sr-only">(required)</span>
            </label>
            <input
              id="goal-name"
              name="name"
              type="text"
              className={`input${errors.name ? ' input--invalid' : ''}`}
              placeholder="e.g. Headphones"
              maxLength={MAX_GOAL_NAME_LENGTH}
              autoComplete="off"
              value={form.name}
              onChange={(event) => updateField('name', event.target.value)}
              aria-invalid={errors.name ? 'true' : undefined}
              aria-describedby={errors.name ? 'goal-name-error' : undefined}
              ref={nameRef}
            />
            <FieldError id="goal-name-error" message={errors.name} />
          </div>

          <div className="form-grid form-grid--two">
            <div className="field">
              <label className="field__label" htmlFor="goal-target-amount">
                Target amount <span className="req" aria-hidden="true">*</span>
                <span className="sr-only">(required)</span>
              </label>
              <div className={`amount-input${errors.targetAmount ? ' input--invalid' : ''}`}>
                <span className="amount-input__prefix" aria-hidden="true">
                  ₹
                </span>
                <input
                  id="goal-target-amount"
                  name="targetAmount"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="2000"
                  value={form.targetAmount}
                  onChange={(event) => updateField('targetAmount', event.target.value)}
                  aria-invalid={errors.targetAmount ? 'true' : undefined}
                  aria-describedby={errors.targetAmount ? 'goal-target-amount-error' : undefined}
                />
              </div>
              <FieldError id="goal-target-amount-error" message={errors.targetAmount} />
            </div>

            <div className="field">
              <label className="field__label" htmlFor="goal-target-date">
                Target date <span className="req" aria-hidden="true">*</span>
                <span className="sr-only">(required)</span>
              </label>
              <input
                id="goal-target-date"
                name="targetDate"
                type="date"
                className={`input${errors.targetDate ? ' input--invalid' : ''}`}
                min={today}
                max={maxDate}
                value={form.targetDate}
                onChange={(event) => updateField('targetDate', event.target.value)}
                aria-invalid={errors.targetDate ? 'true' : undefined}
                aria-describedby={errors.targetDate ? 'goal-target-date-error' : undefined}
              />
              <FieldError id="goal-target-date-error" message={errors.targetDate} />
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn--primary btn--grow">
              <Icon name={goal ? 'check' : 'target'} size={18} />
              {goal ? 'Save goal' : 'Set goal'}
            </button>
            {goal && (
              <button type="button" className="btn btn--secondary" onClick={cancelEditing}>
                Cancel
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
