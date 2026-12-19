import { useMemo, useState } from 'react';
import { getCategoryMeta } from '../utils/constants.js';
import { formatDate, formatINR } from '../utils/format.js';
import { simulateWhatIf } from '../utils/whatif.js';
import Icon from './Icon.jsx';

function formatDailyRate(amount) {
  const rounded = Math.round(amount);
  return `${formatINR(rounded)}/day`;
}

/**
 * Bonus feature: What-if simulator — sliders (0–100%) to cut each expense
 * category using the last 30 days' average daily spending.
 */
export default function WhatIf({ records, goal, today }) {
  const [cuts, setCuts] = useState({});

  const sim = useMemo(
    () => simulateWhatIf({ records, goal, cuts, today }),
    [records, goal, cuts, today],
  );

  const hasAnyCut = useMemo(
    () => Object.values(cuts).some((val) => Number(val) > 0),
    [cuts],
  );

  const handleSliderChange = (category, value) => {
    setCuts((previous) => ({ ...previous, [category]: Number(value) }));
  };

  const handleReset = () => setCuts({});

  const activeCategories = sim.categories.filter((item) => item.total30 > 0);

  return (
    <section className="card whatif-card" aria-labelledby="whatif-title">
      <div className="card-heading">
        <span className="heading-icon heading-icon--blue">
          <Icon name="sliders" size={20} />
        </span>
        <div className="card-heading__text">
          <h2 id="whatif-title">What-if simulator</h2>
          <p>Slide to cut categories based on your last 30 days and preview your goal date.</p>
        </div>
      </div>

      {!sim.hasExpenses ? (
        <div className="empty-state empty-state--compact">
          <span className="empty-state__icon empty-state__icon--blue">
            <Icon name="sliders" size={24} />
          </span>
          <h3>No recent expenses yet</h3>
          <p>
            Add expenses from the last 30 days to test spending cuts and see how fast you can reach
            your goal.
          </p>
        </div>
      ) : (
        <div className="whatif-body">
          <div className="whatif-results" aria-live="polite">
            <div className="whatif-metric">
              <span className="whatif-metric__label">Daily saving rate</span>
              <strong className="whatif-metric__value">
                {formatDailyRate(sim.newDailySavingRate)}
              </strong>
              <span className="whatif-metric__sub">
                {sim.dailySavedFromCuts > 0.01
                  ? `Was ${formatDailyRate(sim.currentDailySavingRate)} (+${formatINR(Math.round(sim.monthlySavedFromCuts))}/mo saved)`
                  : `Current 30-day pace`}
              </span>
            </div>

            <div className="whatif-metric whatif-metric--accent">
              <span className="whatif-metric__label">Projected goal date</span>
              {!sim.hasGoal ? (
                <>
                  <strong className="whatif-metric__value whatif-metric__value--sm">
                    No goal set
                  </strong>
                  <span className="whatif-metric__sub">Set a goal to see a projected date.</span>
                </>
              ) : sim.reached ? (
                <>
                  <strong className="whatif-metric__value whatif-metric__value--sm">
                    Goal reached!
                  </strong>
                  <span className="whatif-metric__sub">You already cover your target amount.</span>
                </>
              ) : sim.newProjectedDate ? (
                <>
                  <strong className="whatif-metric__value whatif-metric__value--sm">
                    {formatDate(sim.newProjectedDate)}
                  </strong>
                  <span className="whatif-metric__sub">
                    {sim.daysSaved !== null && sim.daysSaved > 0
                      ? `${sim.daysSaved} ${sim.daysSaved === 1 ? 'day' : 'days'} sooner (was ${formatDate(sim.currentProjectedDate)})`
                      : sim.currentProjectedDate
                        ? `In ${sim.newProjectedDays} ${sim.newProjectedDays === 1 ? 'day' : 'days'} at this pace`
                        : `Reachable in ${sim.newProjectedDays} ${sim.newProjectedDays === 1 ? 'day' : 'days'}!`}
                  </span>
                </>
              ) : (
                <>
                  <strong className="whatif-metric__value whatif-metric__value--sm">
                    Not yet on pace
                  </strong>
                  <span className="whatif-metric__sub">
                    Cut a little more or log income to project a date.
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="whatif-sliders">
            {activeCategories.map((item) => {
              const meta = getCategoryMeta(item.category);
              const sliderId = `whatif-${item.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
              return (
                <div key={item.category} className="whatif-row">
                  <div className="whatif-row__top">
                    <label className="whatif-row__label" htmlFor={sliderId}>
                      <span
                        className="chart-legend__dot"
                        style={{ backgroundColor: meta.color }}
                        aria-hidden="true"
                      />
                      <span>{item.category}</span>
                    </label>
                    <span className="whatif-row__cut">
                      Cut <strong>{item.cutPercent}%</strong>
                      {item.dailyCut > 0.05 && (
                        <span className="whatif-row__saved">
                          {' '}
                          (−{formatINR(Math.round(item.dailyCut))}/day)
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="whatif-row__control">
                    <input
                      id={sliderId}
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={item.cutPercent}
                      className="slider"
                      style={{ '--slider-accent': meta.color }}
                      onChange={(event) => handleSliderChange(item.category, event.target.value)}
                    />
                  </div>
                  <p className="whatif-row__meta">
                    Avg {formatINR(Math.round(item.dailyAvg))}/day ({formatINR(item.total30)} in 30
                    days)
                  </p>
                </div>
              );
            })}
          </div>

          {hasAnyCut && (
            <button type="button" className="btn btn--secondary whatif-reset" onClick={handleReset}>
              <Icon name="rotateCcw" size={16} />
              Reset sliders
            </button>
          )}
        </div>
      )}
    </section>
  );
}
