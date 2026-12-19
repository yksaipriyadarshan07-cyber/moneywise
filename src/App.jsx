import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Alerts from './components/Alerts.jsx';
import CategoryChart from './components/CategoryChart.jsx';
import Coach from './components/Coach.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import Dashboard from './components/Dashboard.jsx';
import EntryForm from './components/EntryForm.jsx';
import GoalCard from './components/GoalCard.jsx';
import HistorySection from './components/HistorySection.jsx';
import Icon from './components/Icon.jsx';
import MilestoneBadges from './components/MilestoneBadges.jsx';
import MonthlyBudgetCard from './components/MonthlyBudgetCard.jsx';
import StreakCard from './components/StreakCard.jsx';
import Toast from './components/Toast.jsx';
import WhatIf from './components/WhatIf.jsx';
import { calculateTotals, toISODate } from './utils/calculations.js';
import { formatDate, formatINR, pluralize } from './utils/format.js';
import { createSampleData } from './utils/sampleData.js';
import {
  loadBudget,
  loadGoal,
  loadRecords,
  loadTheme,
  saveBudget,
  saveGoal,
  saveRecords,
  saveTheme,
} from './utils/storage.js';

function getInitialTheme() {
  const saved = loadTheme();
  if (saved) return saved;
  try {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
  } catch {
    // Default to light theme if matchMedia is unavailable.
  }
  return 'light';
}

/** Today's local date (YYYY-MM-DD), kept fresh across midnight and tab focus. */
function useToday() {
  const [today, setToday] = useState(() => toISODate());

  useEffect(() => {
    const sync = () => {
      const next = toISODate();
      setToday((previous) => (previous === next ? previous : next));
    };
    const timer = window.setInterval(sync, 30000);
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  return today;
}

function makeRecordId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // Fall through to the timestamp-based id below.
  }
  return `entry-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function getConfirmCopy(confirm, records, goal, budget) {
  if (!confirm) return null;

  if (confirm.type === 'delete') {
    const { record } = confirm;
    const description = record.note
      ? `“${record.note}” (${record.category}, ${formatINR(record.amount)}, ${formatDate(record.date)})`
      : `${record.category} (${formatINR(record.amount)}, ${formatDate(record.date)})`;
    return {
      title: 'Delete this entry?',
      message: `${description} will be permanently removed from your history. Your totals, chart, goal progress and alerts will update right away.`,
      confirmLabel: 'Delete entry',
      tone: 'danger',
      icon: 'trash',
    };
  }

  if (confirm.type === 'clear') {
    const parts = [];
    if (records.length > 0) parts.push(pluralize(records.length, 'entry', 'entries'));
    if (goal) parts.push('your savings goal');
    if (budget !== null) parts.push('your monthly budget');
    const what = parts.length > 0 ? parts.join(', ') : 'all saved data';
    return {
      title: 'Clear all data?',
      message: `This permanently deletes ${what} from this browser. It can't be undone.`,
      confirmLabel: 'Clear everything',
      tone: 'danger',
      icon: 'trash',
    };
  }

  if (confirm.type === 'sample') {
    return {
      title: 'Replace data with sample data?',
      message:
        'Loading the sample will replace your current entries and goal with 25 fictional entries over 5 weeks and a ₹2,000 Headphones goal.',
      confirmLabel: 'Load sample data',
      tone: 'primary',
      icon: 'sparkles',
    };
  }

  if (confirm.type === 'remove-goal') {
    return {
      title: 'Remove your savings goal?',
      message: `Your entries and balance stay untouched. Only the “${goal?.name || 'savings'}” goal will be removed.`,
      confirmLabel: 'Remove goal',
      tone: 'danger',
      icon: 'trash',
    };
  }

  if (confirm.type === 'remove-budget') {
    return {
      title: 'Remove your monthly budget?',
      message: `Your entries stay untouched. Only your ${formatINR(budget)} monthly spending limit will be removed.`,
      confirmLabel: 'Remove budget',
      tone: 'danger',
      icon: 'trash',
    };
  }

  return null;
}

export default function App() {
  const today = useToday();
  const [records, setRecords] = useState(() => loadRecords());
  const [goal, setGoal] = useState(() => loadGoal());
  const [budget, setBudget] = useState(() => loadBudget());
  const [theme, setTheme] = useState(() => getInitialTheme());
  const [editingId, setEditingId] = useState(null);
  const [formResetSignal, setFormResetSignal] = useState(0);
  const [historyKey, setHistoryKey] = useState(0);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);
  const [storageError, setStorageError] = useState(false);
  const toastIdRef = useRef(0);

  const totals = useMemo(() => calculateTotals(records), [records]);
  const editingRecord = useMemo(
    () => records.find((record) => record.id === editingId) || null,
    [records, editingId],
  );

  // Persist every change. If storage is blocked or full, tell the user honestly.
  useEffect(() => {
    const recordsSaved = saveRecords(records);
    const goalSaved = saveGoal(goal);
    const budgetSaved = saveBudget(budget);
    setStorageError(!(recordsSaved && goalSaved && budgetSaved));
  }, [records, goal, budget]);

  // Sync theme to document root, browser theme-color meta, and localStorage.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0b1411' : '#f2f6f3');
    }
    saveTheme(theme);
  }, [theme]);

  const showToast = useCallback((message) => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, message });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);
  const closeConfirm = useCallback(() => setConfirm(null), []);

  const toggleTheme = () => {
    setTheme((previous) => (previous === 'dark' ? 'light' : 'dark'));
  };

  const resetFormAndEdit = () => {
    setEditingId(null);
    setFormResetSignal((value) => value + 1);
  };

  const handleSaveEntry = (values, id) => {
    if (id) {
      setRecords((previous) =>
        previous.map((record) => (record.id === id ? { id: record.id, ...values } : record)),
      );
      resetFormAndEdit();
      showToast('Entry updated. Totals and alerts are refreshed.');
      return;
    }

    const newRecord = { id: makeRecordId(), ...values };
    setRecords((previous) => [newRecord, ...previous]);
    showToast('Entry added.');
  };

  const handleEdit = (record) => {
    setEditingId(record.id);
  };

  const handleCancelEdit = () => {
    resetFormAndEdit();
  };

  const handleDeleteRequest = (record) => {
    setConfirm({ type: 'delete', record });
  };

  const applySampleData = () => {
    const sample = createSampleData(today);
    setRecords(sample.records);
    setGoal(sample.goal);
    resetFormAndEdit();
    setHistoryKey((value) => value + 1);
    setConfirm(null);
    showToast('Sample data loaded: 25 entries and a Headphones goal.');
  };

  const handleLoadSampleRequest = () => {
    if (records.length > 0 || goal) {
      setConfirm({ type: 'sample' });
    } else {
      applySampleData();
    }
  };

  const applyClearAll = () => {
    setRecords([]);
    setGoal(null);
    setBudget(null);
    resetFormAndEdit();
    setHistoryKey((value) => value + 1);
    setConfirm(null);
    showToast('All data cleared from this browser.');
  };

  const handleClearRequest = () => {
    if (records.length === 0 && !goal && budget === null) return;
    setConfirm({ type: 'clear' });
  };

  const handleRemoveGoalRequest = () => {
    if (goal) setConfirm({ type: 'remove-goal' });
  };

  const handleSaveGoal = (nextGoal) => {
    setGoal(nextGoal);
    showToast('Savings goal saved.');
  };

  const handleSaveBudget = (limit) => {
    setBudget(limit);
    showToast('Monthly budget saved.');
  };

  const handleRemoveBudgetRequest = () => {
    if (budget !== null) setConfirm({ type: 'remove-budget' });
  };

  const handleConfirm = () => {
    if (!confirm) return;

    if (confirm.type === 'delete') {
      const { record } = confirm;
      setRecords((previous) => previous.filter((item) => item.id !== record.id));
      if (editingId === record.id) resetFormAndEdit();
      setConfirm(null);
      showToast('Entry deleted. Totals and alerts are refreshed.');
      return;
    }

    if (confirm.type === 'clear') {
      applyClearAll();
      return;
    }

    if (confirm.type === 'sample') {
      applySampleData();
      return;
    }

    if (confirm.type === 'remove-goal') {
      setGoal(null);
      setConfirm(null);
      showToast('Savings goal removed.');
      return;
    }

    if (confirm.type === 'remove-budget') {
      setBudget(null);
      setConfirm(null);
      showToast('Monthly budget removed.');
    }
  };

  const hasAnyData = records.length > 0 || Boolean(goal) || budget !== null;
  const confirmCopy = getConfirmCopy(confirm, records, goal, budget);

  return (
    <div className="app">
      <nav className="side-nav" aria-label="Main sections">
        <div className="brand side-nav__brand" aria-hidden="true">
          <span className="brand__mark"><Icon name="rupee" size={20} strokeWidth={2.4} /></span>
          <div className="brand__text"><strong>MoneyWise</strong><p>Pocket money, made clear.</p></div>
        </div>
        <ul className="side-nav__links">
          {[['overview','wallet','Overview'],['add','plus','Add entry'],['goals','target','Goals'],['insights','sparkles','Insights'],['history','inbox','History']].map(([id,icon,label]) => (
            <li key={id}><a href={`#${id}`}><Icon name={icon} size={19} /><span>{label}</span></a></li>
          ))}
        </ul>
        <p className="side-nav__note"><Icon name="lock" size={14} /> Private by design. Your data never leaves this browser.</p>
      </nav>
      <header className="app-header">
        <div className="app-header__inner">
          <div className="brand">
            <span className="brand__mark" aria-hidden="true">
              <Icon name="rupee" size={22} strokeWidth={2.4} />
            </span>
            <div className="brand__text">
              <h1>MoneyWise</h1>
              <p>Pocket money, made clear.</p>
            </div>
          </div>

          <div className="header-actions" role="group" aria-label="App actions">
            <a href="#add" className="btn btn--primary cta-add"><Icon name="plus" size={16} /> Add entry</a>
            <button
              type="button"
              className="btn btn--header btn--theme"
              onClick={toggleTheme}
              aria-pressed={theme === 'dark'}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} />
              <span className="btn--theme__label">{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
            <button type="button" className="btn btn--header" onClick={handleLoadSampleRequest}>
              <Icon name="sparkles" size={16} />
              Load sample data
            </button>
            <button
              type="button"
              className="btn btn--header btn--header-danger"
              onClick={handleClearRequest}
              disabled={!hasAnyData}
              title={hasAnyData ? undefined : 'Nothing to clear yet'}
            >
              <Icon name="trash" size={16} />
              Clear all data
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        {storageError && (
          <div className="storage-banner" role="alert">
            <Icon name="alert" size={18} />
            <p>
              <strong>Storage unavailable.</strong> Your browser blocked local storage or it is
              full, so changes may not survive a refresh.
            </p>
          </div>
        )}

        <div id="overview"><Dashboard records={records} today={today} /></div>

        <div className="layout">
          <div className="layout__side">
            <div id="goals"><GoalCard
              goal={goal}
              balance={totals.balance}
              today={today}
              onSaveGoal={handleSaveGoal}
              onRemoveGoal={handleRemoveGoalRequest}
            /></div>
            <MilestoneBadges goal={goal} balance={totals.balance} today={today} />
            <MonthlyBudgetCard
              records={records}
              budget={budget}
              today={today}
              onSaveBudget={handleSaveBudget}
              onRemoveBudget={handleRemoveBudgetRequest}
            />
            <StreakCard records={records} today={today} />
            <div id="insights"><Alerts records={records} goal={goal} today={today} /></div>
            <CategoryChart records={records} />
          </div>

          <div className="layout__main">
            <div id="add"><EntryForm
              editingRecord={editingRecord}
              today={today}
              onSave={handleSaveEntry}
              onCancel={handleCancelEdit}
              resetSignal={formResetSignal}
            /></div>
            <Coach records={records} goal={goal} today={today} />
            <WhatIf records={records} goal={goal} today={today} />
            <div id="history"><HistorySection
              key={historyKey}
              records={records}
              editingId={editingId}
              onEdit={handleEdit}
              onDelete={handleDeleteRequest}
            /></div>
          </div>
        </div>
      </main>

      <footer className="app-footer">
        <div className="app-footer__inner">
          <span className="app-footer__privacy">
            <Icon name="lock" size={14} />
            100% private
          </span>
          <span>
            Everything stays in this browser&apos;s local storage. No account, no servers, no
            tracking.
          </span>
        </div>
      </footer>

      {confirmCopy && (
        <ConfirmDialog
          title={confirmCopy.title}
          message={confirmCopy.message}
          confirmLabel={confirmCopy.confirmLabel}
          tone={confirmCopy.tone}
          icon={confirmCopy.icon}
          onConfirm={handleConfirm}
          onCancel={closeConfirm}
        />
      )}

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
