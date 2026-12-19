import { useMemo } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { getCategoryMeta } from '../utils/constants.js';
import { calculateTotals, getSpendingByCategory } from '../utils/calculations.js';
import { formatINR } from '../utils/format.js';
import Icon from './Icon.jsx';

/** Donut chart + accessible legend showing all-time spending by category. */
export default function CategoryChart({ records }) {
  const breakdown = useMemo(() => getSpendingByCategory(records), [records]);
  const totals = useMemo(() => calculateTotals(records), [records]);

  return (
    <section className="card chart-card" aria-labelledby="chart-title">
      <div className="card-heading">
        <span className="heading-icon heading-icon--blue">
          <Icon name="chart" size={20} />
        </span>
        <div className="card-heading__text">
          <h2 id="chart-title">Spending by category</h2>
          <p>Where your money goes, across all entries.</p>
        </div>
      </div>

      {breakdown.length === 0 ? (
        <div className="empty-state empty-state--compact">
          <span className="empty-state__icon empty-state__icon--blue">
            <Icon name="chart" size={24} />
          </span>
          <h3>No spending to chart yet</h3>
          <p>Add an expense and you&apos;ll see exactly where your money goes.</p>
        </div>
      ) : (
        <>
          <div className="donut">
            <div className="donut__chart">
              <ResponsiveContainer width="100%" height={216}>
                <PieChart>
                  <Pie
                    data={breakdown}
                    dataKey="amount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={64}
                    outerRadius={92}
                    startAngle={90}
                    endAngle={-270}
                    paddingAngle={breakdown.length > 1 ? 2 : 0}
                    stroke="var(--surface)"
                    strokeWidth={2}
                    isAnimationActive={false}
                  >
                    {breakdown.map((item) => (
                      <Cell key={item.category} fill={getCategoryMeta(item.category).color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => [formatINR(Number(value)), name]}
                    contentStyle={{
                      borderRadius: 12,
                      background: 'var(--surface-elevated)',
                      color: 'var(--ink)',
                      border: '1px solid var(--line)',
                      boxShadow: 'var(--shadow-popover)',
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                    itemStyle={{ color: 'var(--ink)' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="donut__center" aria-hidden="true">
              <span>Total spent</span>
              <strong>{formatINR(totals.totalOut)}</strong>
            </div>
          </div>

          <ul className="chart-legend" aria-label="Spending by category breakdown">
            {breakdown.map((item) => {
              const meta = getCategoryMeta(item.category);
              return (
                <li key={item.category} className="chart-legend__item">
                  <span
                    className="chart-legend__dot"
                    style={{ backgroundColor: meta.color }}
                    aria-hidden="true"
                  />
                  <span className="chart-legend__name">{item.category}</span>
                  <span className="chart-legend__value">{formatINR(item.amount)}</span>
                  <span className="chart-legend__share">{item.percent}%</span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
