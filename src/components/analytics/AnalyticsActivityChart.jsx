import { useReducedMotion } from 'framer-motion';
import { BarChart3 } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../../hooks/useTheme';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';

function TrendTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-3 text-xs shadow-[var(--cq-shadow-overlay)]">
      <p className="font-semibold text-[var(--cq-text)]">{label}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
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

const AGG_OPTIONS = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
];

export function AnalyticsActivityChart({
  data,
  aggregation,
  onChangeAggregation,
  periodLabel,
}) {
  const { theme } = useTheme();
  const prefersReducedMotion = useReducedMotion();

  const totalEvents = data.reduce(
    (sum, d) => sum + d.submitted + d.responses + d.interviews + d.offers,
    0
  );

  const gridStroke = theme === 'dark' ? '#2C3144' : '#E5E7EF';
  const tickColor = theme === 'dark' ? '#A1A8BA' : '#64748B';
  const brandColor = theme === 'dark' ? '#9678FF' : '#6D4AFF';
  const responseColor = theme === 'dark' ? '#FBBF24' : '#D97706';
  const interviewColor = theme === 'dark' ? '#60A5FA' : '#2563EB';
  const offerColor = theme === 'dark' ? '#34D399' : '#059669';

  return (
    <Card className="p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="cq-section-title">Application Activity Trends</h3>
          <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
            Submitted applications, recorded employer responses, interviews reached/scheduled, and offers ({periodLabel.toLowerCase()})
          </p>
        </div>

        <div
          role="group"
          aria-label="Trend aggregation"
          className="inline-flex self-start rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] p-0.5"
        >
          {AGG_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeAggregation(opt.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                aggregation === opt.id
                  ? 'bg-[var(--cq-surface)] text-[var(--cq-brand-deep)] shadow-[var(--cq-shadow-xs)] dark:text-[#DDD6FE]'
                  : 'text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {data.length === 0 || totalEvents === 0 ? (
        <EmptyState
          className="mt-4 py-10"
          icon={<BarChart3 className="h-5 w-5" />}
          title="No recorded events in this period"
          description="Try selecting All time or a wider date range, or log a submitted application."
        />
      ) : (
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="cqTrendSubmitted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={brandColor} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={brandColor} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="cqTrendInterview" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={interviewColor} stopOpacity={0.14} />
                  <stop offset="100%" stopColor={interviewColor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                minTickGap={22}
                tick={{ fontSize: 11, fill: tickColor }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
                tick={{ fontSize: 11, fill: tickColor }}
              />
              <Tooltip content={<TrendTooltip />} />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              <Area
                type="monotone"
                dataKey="submitted"
                name="Submitted"
                stroke={brandColor}
                strokeWidth={2}
                fill="url(#cqTrendSubmitted)"
                isAnimationActive={!prefersReducedMotion}
              />
              <Area
                type="monotone"
                dataKey="responses"
                name="Employer Responses"
                stroke={responseColor}
                strokeWidth={1.75}
                fillOpacity={0}
                isAnimationActive={!prefersReducedMotion}
              />
              <Area
                type="monotone"
                dataKey="interviews"
                name="Interviews"
                stroke={interviewColor}
                strokeWidth={1.75}
                fill="url(#cqTrendInterview)"
                isAnimationActive={!prefersReducedMotion}
              />
              <Area
                type="monotone"
                dataKey="offers"
                name="Offers"
                stroke={offerColor}
                strokeWidth={1.75}
                fillOpacity={0}
                isAnimationActive={!prefersReducedMotion}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
