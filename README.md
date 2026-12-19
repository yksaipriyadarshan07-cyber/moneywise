# MoneyWise

MoneyWise is a simple, private, browser-only pocket money and savings tracker designed for students in India (₹). Log income and expenses, filter your history, set a savings goal, track smart alerts and budgets, and explore what-if savings scenarios — with zero backend, no accounts, no analytics, and no API keys.

**Live demo:** https://deploy-project-a4ef13.netlify.app

## Screenshots

| Dashboard | Mobile (360px) | History & Filters |
| --- | --- | --- |
| ![MoneyWise dashboard](docs/dashboard.png) | ![MoneyWise mobile view](docs/mobile.png) | ![MoneyWise history view](docs/history.png) |

## Tools used

> **AI disclosure:** AI tools (including OpenCode, Google Gemini, GitHub Copilot, Claude by Anthropic, and ChatGPT) were used to help build, plan, review, and polish this app.

- **OpenCode** (AI coding assistant) — model: `Nemotron 3 Ultra`
- **Google Gemini** (AI assistant)
- **GitHub Copilot** (AI assistant, used for git and commit help)
- **Claude by Anthropic** (AI assistant, used for planning, prompts, code review, the video script and the final UI redesign)
- **ChatGPT by OpenAI** (AI assistant, used for an earlier UI draft)
- **Playwright** (used only to capture the screenshots, not a project dependency)
- **React** — UI library
- **Vite** — dev server and production bundler
- **Recharts** — spending-by-category donut chart
- **Node's built-in test runner (`node:test`)** — zero-dependency unit tests
- **Netlify** — static hosting
- **Plus Jakarta Sans** and **Inter** — fonts (Google Fonts, with system-font fallbacks)

## Run it

Requires **Node 20.19+**.

```bash
cd moneywise
npm install
npm run dev       # start the dev server (Vite prints the local URL)
npm run build     # production build into dist/
npm run preview   # serve the production build
npm test          # unit tests (Node's built-in test runner)
```

## How each of the six required features is met

- [x] **F1 — Add an entry:** `EntryForm.jsx` + `src/utils/validation.js` collect Date, Money in / Money out, category, amount, and optional note. Inline errors appear for every invalid field, errors clear as you fix them, and invalid input is never saved.
- [x] **F2 — History:** `HistoryList.jsx` + `sortRecordsNewestFirst()` display all entries newest first by date (most recently added first on same-day ties). Data persists in `localStorage` across refreshes, tab closes, and browser restarts.
- [x] **F3 — Edit & delete:** Clicking **Edit** loads the record into the form with an amber editing banner. Clicking **Delete** (and every other destructive action) opens an accessible `ConfirmDialog`. Totals, chart, goal progress, and alerts recalculate immediately.
- [x] **F4 — Filters:** `Filters.jsx` + `HistorySection.jsx` + `filterRecords()` support case-insensitive note search, category filtering, and an inclusive From/To date range. Displays "Showing X of Y entries", a distinct **No matches found** state with **Clear filters**, and an inline error for inverted date ranges. Filters never change totals.
- [x] **F5 — Savings goal:** `GoalCard.jsx` + `Dashboard.jsx` + `CategoryChart.jsx` let you set a goal (name, target amount, target date) and show balance, total received, total spent, a spending-by-category donut chart, and a progress bar with saved amount, percent, shortfall, days left, and target date.
- [x] **F6 — Smart alerts:** `Alerts.jsx` + `buildAlerts()` recompute alerts on every render from the current data — daily saving plan (`ceil((target − balance) / daysRemaining)`), goal reached / due today / passed, top spending category share, 3-day inactivity reminder (ignoring future dates), and the rolling 7-day "This week" summary.

## Bonus features

All bonus feature calculations live in pure functions under `src/utils/` with unit tests and zero network calls or API keys:

- **Money Coach** (`Coach.jsx`, `src/utils/coach.js`) — 3–4 practical tips derived solely from your records and goal (top category 20% weekly cut, weekend vs weekday comparison, last 7 days vs previous 7 days, and a concrete daily cut next step).
- **What-if simulator** (`WhatIf.jsx`, `src/utils/whatif.js`) — 0–100% category spending-cut sliders using your last-30-day average daily spend to live-preview your new daily saving rate and projected goal date vs current pace.
- **No-spend streak** (`StreakCard.jsx`, `src/utils/streak.js`) — consecutive days up to today with no expense entries, showing both current and best streak.
- **Milestone badges** (`MilestoneBadges.jsx`, `src/utils/milestones.js`) — earned/locked badges at 25%, 50%, 75%, and 100% of your savings goal.
- **Monthly budget** (`MonthlyBudgetCard.jsx`, `src/utils/budget.js`) — user-set monthly spending limit stored in `localStorage` under `moneywise.budget.v1` (sanitized on load), with a progress bar and warning alerts past 80% and 100%.
- **Dark mode toggle** — saved in `localStorage` under `moneywise.theme.v1`, respects `prefers-reduced-motion`, 44px minimum tap targets, and clean 360px mobile layout.

Extras:

- **Load sample data** — 25 fictional entries across 5 weeks plus a ₹2,000 "Headphones" goal 28 days from today (received ₹2,900, spent ₹2,180, balance ₹720). On an empty app it loads straight away; if data already exists it asks before replacing it.
- **Clear all data** — confirmation dialog, disabled when there is nothing to clear.
- Accessible confirmation dialogs (focus moves to Cancel, Tab is trapped, Escape cancels, focus returns to the trigger), toast confirmations, and a visible warning if storage is blocked/full.

## Alert rules

All core alerts are produced by pure functions in `src/utils/calculations.js`.

- **Goal alert**
  - No goal: friendly prompt to set one.
  - Balance ≥ target: "Goal reached! Your balance of ₹X covers your ₹Y target." (reached takes precedence even if the target date has passed).
  - Not reached, `daysRemaining > 0`: `Save ₹ceil((target − balance) / daysRemaining) a day to reach your goal in N days.`
  - Not reached, `daysRemaining === 0`: "Your goal date is today. You still need ₹X to reach your goal."
  - Not reached, target date already passed: "Your goal date has passed N days ago. You are ₹X short of your goal."
- **Top spending category** — `"<Category> is P% of your spending."` where `P` is the category's share of all-time expenses rounded to the nearest whole percent. With no expenses an info message is shown instead.
- **Inactivity reminder** — shown when no entry is dated today or the two days before it. Future-dated entries do not count as recent activity.
- **This week** — a rolling window of **today plus the previous 6 days** (not a Mon–Sun week). It appears in the balance card and as a weekly alert with money in / money out for that window.

## Rules & assumptions

- **Record shape:** `{ id, date: "YYYY-MM-DD", type: "in" | "out", category, amount: number, note? }`.
  **Goal shape:** `{ name, targetAmount, targetDate }`.
- **Categories:** `Pocket money`, `Food & snacks`, `Travel`, `Books`, `Entertainment`, `Other`.
  - Money in → `Pocket money` or `Other`.
  - Money out → `Food & snacks`, `Travel`, `Books`, `Entertainment`, `Other`.
  - Switching Money in/out automatically picks a valid category if the current one no longer fits.
- **Validation limits:** amount > 0, at most 2 decimal places, up to ₹99,99,99,999.99; entry date must be a real calendar date no more than 365 days ahead; note ≤ 120 characters; goal name ≤ 60 characters; goal target date must be today or later when saved and at most 10 years ahead. A goal loaded later after its date has passed is kept and reported as "Date passed".
- **Dates** are local calendar dates. All date arithmetic is done in UTC internally so there are no timezone or DST surprises.
- **Persistence:** `localStorage` keys `moneywise.records.v1`, `moneywise.goal.v1`, `moneywise.budget.v1`, and `moneywise.theme.v1`. Data read from storage is sanitised; corrupt or tampered values are dropped instead of crashing the app. If saving fails, the app keeps working in memory and shows a "Storage unavailable" banner.

## Project structure

```
moneywise/
├─ docs/
│  └─ .gitkeep
├─ index.html
├─ package.json
├─ vite.config.js
├─ public/
│  └─ favicon.svg
└─ src/
   ├─ main.jsx                 # React entry point
   ├─ App.jsx                  # State, persistence, theme toggle, confirm dialogs, layout
   ├─ styles.css               # Fintech design system, dark mode & responsive layout
   ├─ components/
   │  ├─ Dashboard.jsx         # Balance, total received, total spent, "This week" strip
   │  ├─ EntryForm.jsx         # Add / edit form with inline validation (F1, F3)
   │  ├─ HistorySection.jsx    # Holds filter state, derives the visible list (F4)
   │  ├─ HistoryList.jsx       # Rows, empty state, "no matches" state (F2–F4)
   │  ├─ Filters.jsx           # Note search, category, From/To date
   │  ├─ GoalCard.jsx          # Goal summary/progress + goal form (F5)
   │  ├─ Alerts.jsx            # Smart alerts list (F6)
   │  ├─ CategoryChart.jsx     # Recharts donut + accessible legend (F5)
   │  ├─ Coach.jsx             # Money Coach tips (bonus)
   │  ├─ WhatIf.jsx            # What-if savings simulator (bonus)
   │  ├─ StreakCard.jsx        # No-spend streak tracker (bonus)
   │  ├─ MilestoneBadges.jsx   # Goal milestone badges (bonus)
   │  ├─ MonthlyBudgetCard.jsx # Monthly spending budget & warnings (bonus)
   │  ├─ ConfirmDialog.jsx     # Accessible confirmation dialog
   │  └─ Toast.jsx, FieldError.jsx, Icon.jsx
   ├─ utils/
   │  ├─ constants.js          # Categories, limits, category colours/icons, storage keys
   │  ├─ calculations.js       # Pure totals, sorting, filtering, chart data, goal + alert logic
   │  ├─ validation.js         # Pure validation for entries, goals, budgets and filter ranges
   │  ├─ storage.js            # Safe localStorage load/save with sanitisation
   │  ├─ coach.js              # Pure Money Coach tip generator
   │  ├─ whatif.js             # Pure 30-day average & what-if goal projection logic
   │  ├─ streak.js             # Pure no-spend streak logic
   │  ├─ milestones.js         # Pure 25/50/75/100% milestone badge logic
   │  ├─ budget.js             # Pure monthly spending budget & alert logic
   │  ├─ format.js             # INR, signed INR, dates, pluralisation
   │  ├─ sampleData.js         # Fictional 5-week sample data
   │  └─ *.test.js             # Unit tests (node:test)
   └─ test/
      └─ expect.js             # Tiny matcher helper for node:test
```

All money maths, validation, storage handling, alerts, and bonus features live in pure functions under `src/utils/` so they can be unit-tested without a browser.

## Tests

```bash
npm test
```

- Uses Node's built-in `node:test` runner (no extra test dependencies).
- Covers date parsing and arithmetic (including rejecting impossible dates such as 31 Feb), totals, sorting ties, filters, spending breakdown, the 7-day window, inactivity edge cases, goal maths (reached, target today, passed, daysRemaining = 0, ceil rounding), alert messages, validation limits, storage sanitisation/failure handling, Money Coach, What-if simulator, no-spend streak, milestone badges, and monthly budget rules.

## Privacy

Everything stays on the device in `localStorage`. There are no network requests at runtime, no accounts, no API keys, and no tracking. All data is fictional and no real personal details are used.
