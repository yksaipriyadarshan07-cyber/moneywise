import { getCategoryMeta } from '../utils/constants.js';
import { formatDate, formatSignedINR } from '../utils/format.js';
import Icon from './Icon.jsx';

/**
 * F2 + F3 + F4: saved history, newest first, with edit/delete actions and
 * friendly empty / "no matches" states.
 */
export default function HistoryList({
  records,
  totalCount,
  hasActiveFilters,
  onClearFilters,
  onEdit,
  onDelete,
  editingId = null,
}) {
  if (totalCount === 0) {
    return (
      <div className="empty-state empty-state--history" role="status">
        <span className="empty-state__icon">
          <Icon name="inbox" size={26} />
        </span>
        <h3>No entries yet</h3>
        <p>
          Your money story starts here. Add your first pocket money or expense using the form, and
          it will appear in this list, newest first.
        </p>
      </div>
    );
  }

  if (records.length === 0) {
    return (
      <div className="empty-state empty-state--history" role="status">
        <span className="empty-state__icon empty-state__icon--blue">
          <Icon name="search" size={25} />
        </span>
        <h3>No matches found</h3>
        <p>No entries match your current search and filters. Try a different note, category or date range.</p>
        {hasActiveFilters && (
          <button type="button" className="btn btn--soft" onClick={onClearFilters}>
            <Icon name="rotateCcw" size={16} />
            Clear filters
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      <p className="sr-only" aria-live="polite">
        Showing {records.length} {records.length === 1 ? 'entry' : 'entries'}, newest first.
      </p>
      <ul className="history-list">
        {records.map((record) => {
          const meta = getCategoryMeta(record.category);
          const isEditing = editingId === record.id;
          const readableDate = formatDate(record.date);

          return (
            <li
              key={record.id}
              className={`history-item${isEditing ? ' history-item--editing' : ''}`}
            >
              <span
                className="history-item__icon"
                style={{ '--cat-soft': meta.soft, '--cat-color': meta.color }}
                aria-hidden="true"
              >
                <Icon name={meta.icon} size={19} />
              </span>

              <div className="history-item__content">
                <div className="history-item__top">
                  <span className="history-item__category">
                    {record.category}
                    {isEditing && <span className="history-item__editing-tag">Editing</span>}
                  </span>
                  <span className={`history-item__amount history-item__amount--${record.type}`}>
                    <span className="sr-only">
                      {record.type === 'in' ? 'Money in: ' : 'Money out: '}
                    </span>
                    {formatSignedINR(record.amount, record.type)}
                  </span>
                </div>

                {record.note && <p className="history-item__note">{record.note}</p>}

                <div className="history-item__meta">
                  <time className="history-item__date" dateTime={record.date}>
                    <Icon name="calendar" size={14} />
                    {readableDate}
                  </time>
                  <div className="history-item__actions">
                    <button
                      type="button"
                      className="btn-text btn-text--edit"
                      onClick={() => onEdit(record)}
                      aria-label={`Edit ${record.category} entry from ${readableDate}`}
                    >
                      <Icon name="edit" size={15} />
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn-text btn-text--danger"
                      onClick={() => onDelete(record)}
                      aria-label={`Delete ${record.category} entry from ${readableDate}`}
                    >
                      <Icon name="trash" size={15} />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
