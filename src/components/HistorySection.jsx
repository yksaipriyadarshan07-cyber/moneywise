import { useEffect, useMemo, useState } from 'react';
import { filterRecords, sortRecordsNewestFirst } from '../utils/calculations.js';
import { validateDateRange } from '../utils/validation.js';
import Filters from './Filters.jsx';
import HistoryList from './HistoryList.jsx';
import Icon from './Icon.jsx';

const EMPTY_FILTERS = { query: '', category: '', from: '', to: '' };

/**
 * Combines the filter controls and the history list, keeping filter state
 * local. Remounting this component (via a key from App) resets filters.
 */
export default function HistorySection({ records, editingId, onEdit, onDelete }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  // If every entry is deleted, drop any stale filters before new entries arrive.
  useEffect(() => {
    if (records.length === 0) setFilters(EMPTY_FILTERS);
  }, [records.length]);

  const rangeError = validateDateRange(filters.from, filters.to);
  const hasActiveFilters = Boolean(
    filters.query.trim() || filters.category || filters.from || filters.to,
  );

  const filteredRecords = useMemo(() => {
    if (rangeError) return [];
    return sortRecordsNewestFirst(filterRecords(records, filters));
  }, [records, filters, rangeError]);

  const clearFilters = () => setFilters(EMPTY_FILTERS);

  return (
    <section className="card history-card" aria-labelledby="history-title">
      <div className="card-heading">
        <span className="heading-icon heading-icon--slate">
          <Icon name="inbox" size={20} />
        </span>
        <div className="card-heading__text">
          <h2 id="history-title">History</h2>
          <p>All your money in and out, newest first.</p>
        </div>
      </div>

      {records.length > 0 && (
        <Filters
          filters={filters}
          onChange={setFilters}
          onClear={clearFilters}
          filteredCount={filteredRecords.length}
          totalCount={records.length}
          rangeError={rangeError}
        />
      )}

      <HistoryList
        records={filteredRecords}
        totalCount={records.length}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        onEdit={onEdit}
        onDelete={onDelete}
        editingId={editingId}
      />
    </section>
  );
}
