import { Calendar } from 'lucide-react';
import { useState } from 'react';
import { useTheme } from '../../hooks/useTheme';
import { formatDisplayDate } from '../../services/followUpService';
import { Card } from '../ui/Card';

const HEATMAP_PERIODS = [
  { id: '12w', label: '12 Weeks' },
  { id: '6m', label: '6 Months' },
  { id: '12m', label: '12 Months' },
];

function getCellColor(count, isFuture, isDark) {
  if (isFuture) return 'transparent';
  if (count <= 0) return isDark ? '#222738' : '#ECEEF6';
  if (count === 1) return isDark ? 'rgba(150, 120, 255, 0.28)' : '#DDD6FE';
  if (count === 2) return isDark ? 'rgba(150, 120, 255, 0.5)' : '#B79DFF';
  if (count === 3) return isDark ? 'rgba(150, 120, 255, 0.76)' : '#8E6CFF';
  return isDark ? '#9678FF' : '#6D4AFF';
}

export function AnalyticsConsistencyHeatmap({ heatmap, periodKey, onChangePeriod }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [hoveredCell, setHoveredCell] = useState(null);

  return (
    <Card className="p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[var(--cq-brand)]" />
            <h3 className="cq-section-title">Application Consistency Heatmap</h3>
          </div>
          <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
            Daily recorded application submissions (timezone-safe calendar dates)
          </p>
        </div>

        <div
          role="group"
          aria-label="Heatmap window"
          className="inline-flex self-start rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] p-0.5"
        >
          {HEATMAP_PERIODS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangePeriod(opt.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                periodKey === opt.id
                  ? 'bg-[var(--cq-surface)] text-[var(--cq-brand-deep)] shadow-[var(--cq-shadow-xs)] dark:text-[#DDD6FE]'
                  : 'text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/50 px-3.5 py-2.5">
          <p className="text-[11px] font-medium text-[var(--cq-text-secondary)]">
            Total Submissions
          </p>
          <p className="font-display mt-0.5 text-lg font-bold tabular-nums text-[var(--cq-text)]">
            {heatmap.totalSubmissions}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/50 px-3.5 py-2.5">
          <p className="text-[11px] font-medium text-[var(--cq-text-secondary)]">Active Days</p>
          <p className="font-display mt-0.5 text-lg font-bold tabular-nums text-[var(--cq-text)]">
            {heatmap.activeDays}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/50 px-3.5 py-2.5">
          <p className="text-[11px] font-medium text-[var(--cq-text-secondary)]">Most Active Day</p>
          <p className="font-display mt-0.5 truncate text-sm font-bold text-[var(--cq-text)]">
            {heatmap.mostActiveDay
              ? `${formatDisplayDate(heatmap.mostActiveDay.date)} (${heatmap.mostActiveDay.count})`
              : 'No submissions yet'}
          </p>
        </div>
      </div>

      {/* Scrollable Contribution Grid */}
      <div className="mt-4 overflow-x-auto pb-1">
        <div className="inline-flex min-w-full flex-col gap-1">
          {/* Month Headers */}
          <div className="flex items-center pl-8">
            {heatmap.weeks.map((week, wIdx) => {
              const showMonth =
                week[0]?.monthLabel &&
                (wIdx === 0 || heatmap.weeks[wIdx - 1]?.[0]?.monthLabel !== week[0].monthLabel);
              return (
                <span
                  key={`m-${wIdx}`}
                  className="mr-1 w-3.5 shrink-0 text-[10px] font-medium text-[var(--cq-text-muted)]"
                >
                  {showMonth ? week[0].monthLabel : ''}
                </span>
              );
            })}
          </div>

          <div className="flex items-start">
            {/* Weekday Labels */}
            <div className="mr-2 flex w-6 shrink-0 flex-col gap-1 text-[10px] text-[var(--cq-text-muted)]">
              <span className="h-3.5 leading-[14px]" />
              <span className="h-3.5 leading-[14px]">Mon</span>
              <span className="h-3.5 leading-[14px]" />
              <span className="h-3.5 leading-[14px]">Wed</span>
              <span className="h-3.5 leading-[14px]" />
              <span className="h-3.5 leading-[14px]">Fri</span>
              <span className="h-3.5 leading-[14px]" />
            </div>

            {/* Week Columns */}
            <div className="flex gap-1" role="grid" aria-label="Daily submission activity calendar">
              {heatmap.weeks.map((week, wIdx) => (
                <div key={`w-${wIdx}`} className="flex flex-col gap-1">
                  {week.map((cell) => {
                    const label = `${formatDisplayDate(cell.iso)}: ${cell.count} ${
                      cell.count === 1 ? 'application' : 'applications'
                    }`;
                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        disabled={cell.isFuture}
                        title={cell.isFuture ? undefined : label}
                        aria-label={cell.isFuture ? undefined : label}
                        onMouseEnter={() => !cell.isFuture && setHoveredCell(cell)}
                        onFocus={() => !cell.isFuture && setHoveredCell(cell)}
                        onMouseLeave={() => setHoveredCell(null)}
                        onBlur={() => setHoveredCell(null)}
                        className={`h-3.5 w-3.5 rounded-[3px] transition ${
                          cell.isFuture
                            ? 'pointer-events-none opacity-0'
                            : 'hover:ring-2 hover:ring-[var(--cq-brand)] focus-visible:ring-2 focus-visible:ring-[var(--cq-brand)]'
                        }`}
                        style={{ backgroundColor: getCellColor(cell.count, cell.isFuture, isDark) }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Live Hover Readout & Intensity Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cq-border)] pt-2.5 text-[11px] text-[var(--cq-text-secondary)]">
        <span>
          {hoveredCell
            ? `${formatDisplayDate(hoveredCell.iso)} — ${hoveredCell.count} submitted ${
                hoveredCell.count === 1 ? 'application' : 'applications'
              }`
            : 'Hover or focus any day cell to inspect exact submission counts.'}
        </span>

        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span
              key={lvl}
              className="h-3 w-3 rounded-[3px]"
              style={{ backgroundColor: getCellColor(lvl, false, isDark) }}
              aria-hidden="true"
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </Card>
  );
}
