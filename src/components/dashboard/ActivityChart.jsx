import { useReducedMotion } from 'framer-motion';
import { BarChart3 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCareerQuest } from '../../hooks/useCareerQuest';
import { useTheme } from '../../hooks/useTheme';
import { buildActivitySeries } from '../../services/analyticsService';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;

  return (
    <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-3 shadow-[var(--cq-shadow-overlay)]">
      <p className="text-xs font-semibold text-[var(--cq-text)]">
        {item?.day ? `${label} (${item.day})` : label}
      </p>
      <div className="mt-1.5 space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-[var(--cq-text-secondary)]">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
              {entry.name}
            </span>
            <span className="font-semibold tabular-nums text-[var(--cq-text)]">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const RANGE_OPTIONS = [
  { id: 7, label: '7D' },
  { id: 30, label: '30D' },
  { id: 90, label: '90D' },
];

export function ActivityChart() {
  const { applications } = useCareerQuest();
  const { theme } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const [rangeDays, setRangeDays] = useState(7);

  const data = useMemo(
    () => buildActivitySeries(applications, rangeDays),
    [applications, rangeDays]
  );

  const totalApps = data.reduce((sum, d) => sum + d.applications, 0);
  const totalFollowUps = data.reduce((sum, d) => sum + d.followUps, 0);
  const hasRangeActivity = totalApps > 0 || totalFollowUps > 0;

  const brandStroke = theme === 'dark' ? '#9678FF' : '#6D4AFF';
  const followStroke = theme === 'dark' ? '#34D399' : '#059669';
  const gridStroke = theme === 'dark' ? '#2C3144' : '#E5E7EF';
  const tickColor = theme === 'dark' ? '#A1A8BA' : '#64748B';

  return (
    <Card className="flex h-full flex-col justify-between p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="cq-section-title">Application Activity</h3>
          <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
            {hasRangeActivity
              ? `${totalApps} applications & ${totalFollowUps} follow-ups in the last ${rangeDays} days`
              : `No logged activity in the last ${rangeDays} days`}
          </p>
        </div>

        <div
          role="group"
          aria-label="Activity date range"
          className="inline-flex self-start rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] p-0.5"
        >
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRangeDays(opt.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                rangeDays === opt.id
                  ? 'bg-[var(--cq-surface)] text-[var(--cq-brand-deep)] shadow-[var(--cq-shadow-xs)] dark:text-[#DDD6FE]'
                  : 'text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {applications.length === 0 || !hasRangeActivity ? (
        <EmptyState
          className="mt-4 py-10"
          icon={<BarChart3 className="h-5 w-5" />}
          title="No activity in this window"
          description={
            applications.length === 0
              ? 'Add your first application to track submission cadence over time.'
              : 'Try switching to 30D or 90D, or log a new application today.'
          }
        />
      ) : (
        <>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="cqAppsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={brandStroke} stopOpacity={0.2} />
                    <stop offset="100%" stopColor={brandStroke} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="cqFollowFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={followStroke} stopOpacity={0.14} />
                    <stop offset="100%" stopColor={followStroke} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: tickColor }}
                  dy={6}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: tickColor }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="applications"
                  name="Applications"
                  stroke={brandStroke}
                  strokeWidth={2}
                  fill="url(#cqAppsFill)"
                  isAnimationActive={!prefersReducedMotion}
                  activeDot={{ r: 4.5, strokeWidth: 2, stroke: 'var(--cq-surface)' }}
                />
                <Area
                  type="monotone"
                  dataKey="followUps"
                  name="Follow-ups"
                  stroke={followStroke}
                  strokeWidth={1.75}
                  fill="url(#cqFollowFill)"
                  isAnimationActive={!prefersReducedMotion}
                  activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--cq-surface)' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-5 border-t border-[var(--cq-border)] pt-3 text-xs">
            <div className="flex items-center gap-2 text-[var(--cq-text-secondary)]">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: brandStroke }} />
              Applications Submitted
            </div>
            <div className="flex items-center gap-2 text-[var(--cq-text-secondary)]">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: followStroke }} />
              Follow-Ups Scheduled
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
