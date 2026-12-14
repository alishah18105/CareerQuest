import { CalendarClock, Clock, Hourglass } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../../hooks/useTheme';
import { formatCompactDate } from '../../services/followUpService';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { StatusBadge } from '../ui/StatusBadge';

function ResponseDistTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  return (
    <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-2.5 text-xs shadow-[var(--cq-shadow-overlay)]">
      <p className="font-semibold text-[var(--cq-text)]">{row?.bucket}</p>
      <p className="mt-0.5 text-[var(--cq-text-secondary)]">
        {row?.count} {row?.count === 1 ? 'response' : 'responses'}
      </p>
    </div>
  );
}

export function AnalyticsResponseAndAging({
  responseTime,
  aging,
  onSelectApplication,
  onScheduleFollowUp,
}) {
  const { theme } = useTheme();
  const [selectedBucket, setSelectedBucket] = useState('all');

  const visibleAgingItems = useMemo(() => {
    if (selectedBucket === 'all') return aging.items;
    return aging.items.filter((item) => item.bucket === selectedBucket);
  }, [aging.items, selectedBucket]);

  const gridStroke = theme === 'dark' ? '#2C3144' : '#E5E7EF';
  const tickColor = theme === 'dark' ? '#A1A8BA' : '#64748B';
  const barColor = theme === 'dark' ? '#9678FF' : '#6D4AFF';

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      {/* Employer Response Time */}
      <Card className="p-5 xl:col-span-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="cq-section-title">Employer Response Time</h3>
            <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
              Measured strictly from appliedDate to recorded response timestamps
            </p>
          </div>
          <Clock className="h-4 w-4 shrink-0 text-[var(--cq-brand)]" />
        </div>

        {responseTime.sampleCount === 0 ? (
          <EmptyState
            className="mt-4 py-10"
            icon={<Clock className="h-5 w-5" />}
            title="Insufficient response-time data"
            description="Requires both an appliedDate and a statusHistory transition into Screening, Interview, or Offer. Unresponded apps are excluded."
          />
        ) : (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/50 p-3">
                <p className="text-[11px] text-[var(--cq-text-secondary)]">Average</p>
                <p className="font-display mt-0.5 text-lg font-bold tabular-nums text-[var(--cq-text)]">
                  {responseTime.averageDays}d
                </p>
              </div>
              <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/50 p-3">
                <p className="text-[11px] text-[var(--cq-text-secondary)]">Median</p>
                <p className="font-display mt-0.5 text-lg font-bold tabular-nums text-[var(--cq-text)]">
                  {responseTime.medianDays}d
                </p>
              </div>
              <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/50 p-3">
                <p className="text-[11px] text-[var(--cq-text-secondary)]">Sample</p>
                <p className="font-display mt-0.5 text-lg font-bold tabular-nums text-[var(--cq-text)]">
                  {responseTime.sampleCount}
                </p>
              </div>
            </div>

            <div className="h-40 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={responseTime.distribution}
                  margin={{ top: 6, right: 8, left: -24, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                  <XAxis
                    dataKey="bucket"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: tickColor }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: tickColor }}
                  />
                  <Tooltip content={<ResponseDistTooltip />} />
                  <Bar dataKey="count" fill={barColor} radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {responseTime.bySource.length > 0 && (
              <div className="space-y-1.5 border-t border-[var(--cq-border)] pt-3">
                <p className="text-[11px] font-semibold uppercase text-[var(--cq-text-muted)]">
                  Average Days by Source
                </p>
                {responseTime.bySource.map((src) => (
                  <div
                    key={src.source}
                    className="flex items-center justify-between text-xs text-[var(--cq-text-secondary)]"
                  >
                    <span className="font-medium text-[var(--cq-text)]">
                      {src.source}{' '}
                      <span className="text-[11px] text-[var(--cq-text-muted)]">
                        (n={src.sampleCount})
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums text-[var(--cq-text)]">
                      {src.averageDays}d
                    </span>
                  </div>
                ))}
              </div>
            )}

            <p className="text-[11px] leading-relaxed text-[var(--cq-text-muted)]">
              Applications without a recorded response are excluded rather than treated as 0 days.
            </p>
          </div>
        )}
      </Card>

      {/* Application Aging & Attention */}
      <Card className="p-5 xl:col-span-7">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Hourglass className="h-4 w-4 text-[var(--cq-brand)]" />
              <h3 className="cq-section-title">Application Aging (Active Pipeline)</h3>
            </div>
            <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
              Open roles grouped by days since submission — click a row for details or schedule a
              follow-up
            </p>
          </div>
        </div>

        {/* Age Bucket Pills */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedBucket('all')}
            className={`rounded-xl border px-2.5 py-1 text-xs font-semibold transition ${
              selectedBucket === 'all'
                ? 'border-[var(--cq-brand)] bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]'
                : 'border-[var(--cq-border)] bg-[var(--cq-elevated)] text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
            }`}
          >
            All ({aging.totalActiveWithDates})
          </button>
          {aging.buckets.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setSelectedBucket(b.id)}
              className={`rounded-xl border px-2.5 py-1 text-xs font-semibold transition ${
                selectedBucket === b.id
                  ? 'border-[var(--cq-brand)] bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]'
                  : 'border-[var(--cq-border)] bg-[var(--cq-elevated)] text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
              }`}
            >
              {b.label} ({b.count})
            </button>
          ))}
        </div>

        {visibleAgingItems.length === 0 ? (
          <EmptyState
            className="mt-4 py-10"
            icon={<Hourglass className="h-5 w-5" />}
            title="No active applications in this age group"
            description="Active Applied, Screening, and Interview applications with submission dates appear here."
          />
        ) : (
          <div className="mt-3 max-h-72 overflow-y-auto overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--cq-border)] text-[11px] font-semibold uppercase text-[var(--cq-text-muted)]">
                  <th className="py-2 pr-3">Opportunity</th>
                  <th className="px-2 py-2">Stage</th>
                  <th className="px-2 py-2 text-right">Age</th>
                  <th className="px-2 py-2">Last Activity</th>
                  <th className="py-2 pl-2 text-right">Follow-Up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cq-border)]">
                {visibleAgingItems.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => onSelectApplication(item.id)}
                    className="cursor-pointer transition hover:bg-[var(--cq-elevated)]/55"
                  >
                    <td className="py-2.5 pr-3">
                      <p className="font-semibold text-[var(--cq-text)]">{item.company}</p>
                      <p className="text-[11px] text-[var(--cq-text-secondary)]">{item.role}</p>
                    </td>
                    <td className="px-2 py-2.5">
                      <StatusBadge status={item.status} size="sm" />
                    </td>
                    <td className="px-2 py-2.5 text-right font-semibold tabular-nums text-[var(--cq-text)]">
                      {item.daysSinceSubmission}d
                    </td>
                    <td className="px-2 py-2.5 tabular-nums text-[var(--cq-text-secondary)]">
                      {formatCompactDate(item.lastActivityDate)}
                    </td>
                    <td
                      className="py-2.5 pl-2 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onScheduleFollowUp(item.app)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                          item.needsAttention
                            ? 'border-[var(--cq-warning-border)] bg-[var(--cq-warning-soft)] text-[var(--cq-warning)]'
                            : 'border-[var(--cq-border)] bg-[var(--cq-surface)] text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
                        }`}
                      >
                        <CalendarClock className="h-3 w-3 shrink-0" />
                        <span>{item.followUpStatus}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
