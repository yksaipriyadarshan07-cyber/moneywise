import { useEffect } from 'react';
import Icon from './Icon.jsx';

/** Small status message that fades away on its own. */
export default function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onDismiss, 3200);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  return (
    <div className="toast" role="status" aria-live="polite">
      <span className="toast__icon">
        <Icon name="check" size={16} strokeWidth={2.4} />
      </span>
      <span>{toast.message}</span>
      <button
        type="button"
        className="toast__close"
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        <Icon name="x" size={16} />
      </button>
    </div>
  );
}
