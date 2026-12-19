import { useEffect, useRef, useState } from 'react';
import {
  MAX_FUTURE_DAYS,
  MAX_NOTE_LENGTH,
  getCategoriesForType,
  getDefaultCategory,
} from '../utils/constants.js';
import { addDaysISO } from '../utils/calculations.js';
import { formatDate, formatINR } from '../utils/format.js';
import { isCategoryAllowedForType, validateEntry } from '../utils/validation.js';
import FieldError from './FieldError.jsx';
import Icon from './Icon.jsx';

function buildFormState(record, today) {
  if (record) {
    return {
      date: record.date,
      type: record.type,
      category: record.category,
      amount: String(record.amount),
      note: record.note || '',
    };
  }
  return {
    date: today,
    type: 'out',
    category: 'Food & snacks',
    amount: '',
    note: '',
  };
}

/**
 * F1 + F3: add a new entry or edit the selected record with full inline
 * validation. Calls onSave(cleanValues, id) only when validation passes.
 */
export default function EntryForm({ editingRecord = null, today, onSave, onCancel, resetSignal = 0 }) {
  const isEditing = Boolean(editingRecord);
  const todayRef = useRef(today);
  todayRef.current = today;

  const [form, setForm] = useState(() => buildFormState(editingRecord, today));
  const [errors, setErrors] = useState({});
  const cardRef = useRef(null);
  const amountRef = useRef(null);

  // Load the selected record (or a fresh blank form) into the fields.
  useEffect(() => {
    setForm(buildFormState(editingRecord, todayRef.current));
    setErrors({});

    if (!editingRecord) return undefined;

    cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const focusTimer = window.setTimeout(() => {
      amountRef.current?.focus({ preventScroll: true });
    }, 120);
    return () => window.clearTimeout(focusTimer);
  }, [editingRecord, resetSignal]);

  const updateField = (name, value) => {
    setForm((previous) => {
      if (name === 'type') {
        const nextCategory = isCategoryAllowedForType(previous.category, value)
          ? previous.category
          : getDefaultCategory(value);
        return { ...previous, type: value, category: nextCategory };
      }
      return { ...previous, [name]: value };
    });

    setErrors((previous) => {
      if (name === 'type') {
        if (!previous.type && !previous.category) return previous;
        const next = { ...previous };
        delete next.type;
        delete next.category;
        return next;
      }
      if (!previous[name]) return previous;
      const next = { ...previous };
      delete next[name];
      return next;
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = validateEntry(form, todayRef.current);

    if (!result.valid) {
      setErrors(result.errors);
      const firstInvalid = ['date', 'type', 'category', 'amount', 'note'].find(
        (field) => result.errors[field],
      );
      if (firstInvalid === 'type') {
        const target =
          document.querySelector('input[name="entry-type"]:checked') ||
          document.querySelector('input[name="entry-type"]');
        target?.focus();
      } else if (firstInvalid) {
        document.getElementById(`entry-${firstInvalid}`)?.focus();
      }
      return;
    }

    onSave(result.value, editingRecord?.id ?? null);

    if (!isEditing) {
      // Ready for the next entry.
      setForm(buildFormState(null, todayRef.current));
      setErrors({});
    }
  };

  const categories = getCategoriesForType(form.type);
  const maxDate = addDaysISO(today, MAX_FUTURE_DAYS);

  return (
    <section
      className={`card entry-card${isEditing ? ' entry-card--editing' : ''}`}
      aria-labelledby="entry-form-title"
      ref={cardRef}
    >
      <div className="card-heading">
        <span className={`heading-icon ${isEditing ? 'heading-icon--amber' : 'heading-icon--green'}`}>
          <Icon name={isEditing ? 'edit' : 'plus'} size={21} />
        </span>
        <div className="card-heading__text">
          <h2 id="entry-form-title">{isEditing ? 'Edit entry' : 'Add an entry'}</h2>
          <p>
            {isEditing
              ? 'Change the details, then save to update everything.'
              : 'Log pocket money or something you spent on.'}
          </p>
        </div>
      </div>

      {isEditing && editingRecord && (
        <div className="editing-banner">
          <Icon name="edit" size={15} />
          <span>
            Editing <strong>{editingRecord.category}</strong> · {formatINR(editingRecord.amount)} on{' '}
            {formatDate(editingRecord.date)}
          </span>
        </div>
      )}

      <form className="entry-form" onSubmit={handleSubmit} noValidate>
        <div className="form-grid form-grid--two">
          <div className="field">
            <label className="field__label" htmlFor="entry-date">
              Date <span className="req" aria-hidden="true">*</span>
              <span className="sr-only">(required)</span>
            </label>
            <input
              id="entry-date"
              name="date"
              type="date"
              className={`input${errors.date ? ' input--invalid' : ''}`}
              value={form.date}
              max={maxDate}
              onChange={(event) => updateField('date', event.target.value)}
              aria-invalid={errors.date ? 'true' : undefined}
              aria-describedby={errors.date ? 'entry-date-error' : undefined}
            />
            <FieldError id="entry-date-error" message={errors.date} />
          </div>

          <fieldset
            className="field type-field"
            aria-invalid={errors.type ? 'true' : undefined}
            aria-describedby={errors.type ? 'entry-type-error' : undefined}
          >
            <legend className="field__label">
              Money in or out <span className="req" aria-hidden="true">*</span>
            </legend>
            <div className="type-toggle">
              <label className={`type-option type-option--in${form.type === 'in' ? ' is-active' : ''}`}>
                <input
                  type="radio"
                  name="entry-type"
                  value="in"
                  checked={form.type === 'in'}
                  onChange={() => updateField('type', 'in')}
                />
                <span className="type-option__content">
                  <Icon name="arrowDownLeft" size={17} strokeWidth={2.2} />
                  Money in
                </span>
              </label>
              <label
                className={`type-option type-option--out${form.type === 'out' ? ' is-active' : ''}`}
              >
                <input
                  type="radio"
                  name="entry-type"
                  value="out"
                  checked={form.type === 'out'}
                  onChange={() => updateField('type', 'out')}
                />
                <span className="type-option__content">
                  <Icon name="arrowUpRight" size={17} strokeWidth={2.2} />
                  Money out
                </span>
              </label>
            </div>
            <FieldError id="entry-type-error" message={errors.type} />
          </fieldset>
        </div>

        <div className="form-grid form-grid--two">
          <div className="field">
            <label className="field__label" htmlFor="entry-category">
              Category <span className="req" aria-hidden="true">*</span>
              <span className="sr-only">(required)</span>
            </label>
            <select
              id="entry-category"
              name="category"
              className={`input select${errors.category ? ' input--invalid' : ''}`}
              value={form.category}
              onChange={(event) => updateField('category', event.target.value)}
              aria-invalid={errors.category ? 'true' : undefined}
              aria-describedby={errors.category ? 'entry-category-error' : undefined}
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            <FieldError id="entry-category-error" message={errors.category} />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="entry-amount">
              Amount <span className="req" aria-hidden="true">*</span>
              <span className="sr-only">(required)</span>
            </label>
            <div className={`amount-input${errors.amount ? ' input--invalid' : ''}`}>
              <span className="amount-input__prefix" aria-hidden="true">
                ₹
              </span>
              <input
                id="entry-amount"
                name="amount"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                value={form.amount}
                onChange={(event) => updateField('amount', event.target.value)}
                aria-invalid={errors.amount ? 'true' : undefined}
                aria-describedby={errors.amount ? 'entry-amount-error' : undefined}
                ref={amountRef}
              />
            </div>
            <FieldError id="entry-amount-error" message={errors.amount} />
          </div>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="entry-note">
            Note <span className="field__optional">Optional</span>
          </label>
          <input
            id="entry-note"
            name="note"
            type="text"
            className={`input${errors.note ? ' input--invalid' : ''}`}
            placeholder="e.g. Canteen lunch with friends"
            maxLength={MAX_NOTE_LENGTH}
            autoComplete="off"
            value={form.note}
            onChange={(event) => updateField('note', event.target.value)}
            aria-invalid={errors.note ? 'true' : undefined}
            aria-describedby={errors.note ? 'entry-note-error' : undefined}
          />
          <FieldError id="entry-note-error" message={errors.note} />
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn--primary btn--grow">
            <Icon name={isEditing ? 'check' : 'plus'} size={18} strokeWidth={2.3} />
            {isEditing ? 'Save changes' : 'Add entry'}
          </button>
          {isEditing && (
            <button type="button" className="btn btn--secondary" onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
