import { CATEGORIES } from '../utils/constants.js';
import { pluralize } from '../utils/format.js';
import Icon from './Icon.jsx';

/** F4: category, date-range and note-search controls for the history list. */
export default function Filters({
  filters,
  onChange,
  onClear,
  filteredCount,
  totalCount,
  rangeError = '',
}) {
  const hasActiveFilters = Boolean(
    filters.query.trim() || filters.category || filters.from || filters.to,
  );

  const update = (name, value) => onChange({ ...filters, [name]: value });

  return (
    <div className="filters">
      <div className="field filters__search">
        <label className="field__label" htmlFor="filter-query">
          Search notes
        </label>
        <div className="search-input">
          <span className="search-input__icon" aria-hidden="true">
            <Icon name="search" size={18} />
          </span>
          <input
            id="filter-query"
            name="query"
            type="search"
            className="input search-input__field"
            placeholder="Search notes, e.g. canteen"
            autoComplete="off"
            value={filters.query}
            onChange={(event) => update('query', event.target.value)}
          />
          {filters.query && (
            <button
              type="button"
              className="search-input__clear"
              aria-label="Clear note search"
              onClick={() => update('query', '')}
            >
              <Icon name="x" size={16} />
            </button>
          )}
        </div>
      </div>

      <div className="filters__grid">
        <div className="field">
          <label className="field__label" htmlFor="filter-category">
            Category
          </label>
          <select
            id="filter-category"
            name="category"
            className="input select"
            value={filters.category}
            onChange={(event) => update('category', event.target.value)}
          >
            <option value="">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="filter-from">
            From date
          </label>
          <input
            id="filter-from"
            name="from"
            type="date"
            className={`input${rangeError ? ' input--invalid' : ''}`}
            value={filters.from}
            onChange={(event) => update('from', event.target.value)}
            aria-invalid={rangeError ? 'true' : undefined}
            aria-describedby={rangeError ? 'filter-range-error' : undefined}
          />
        </div>

        <div className="field">
          <label className="field__label" htmlFor="filter-to">
            To date
          </label>
          <input
            id="filter-to"
            name="to"
            type="date"
            className={`input${rangeError ? ' input--invalid' : ''}`}
            value={filters.to}
            onChange={(event) => update('to', event.target.value)}
            aria-invalid={rangeError ? 'true' : undefined}
            aria-describedby={rangeError ? 'filter-range-error' : undefined}
          />
        </div>
      </div>

      {rangeError && (
        <p className="field-error filters__error" id="filter-range-error" role="alert">
          <Icon name="alert" size={14} strokeWidth={2.1} />
          <span>{rangeError}</span>
        </p>
      )}

      <div className="filters__footer">
        <p className="filters__count" role="status" aria-live="polite">
          {hasActiveFilters
            ? `Showing ${filteredCount} of ${pluralize(totalCount, 'entry', 'entries')}`
            : `Showing all ${pluralize(totalCount, 'entry', 'entries')}`}
        </p>
        {hasActiveFilters && (
          <button type="button" className="btn-text filters__clear" onClick={onClear}>
            <Icon name="rotateCcw" size={15} />
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
