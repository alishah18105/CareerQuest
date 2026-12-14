import {
  Award,
  BellRing,
  Briefcase,
  Clock,
  HelpCircle,
  MessageSquareCheck,
  Send,
  TrendingUp,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Tooltip } from '../ui/Tooltip';

function KpiCard({
  label,
  value,
  subtitle,
  badgeText,
  badgeTone,
  tooltip,
  icon: Icon,
  iconTone,
  insufficient = false,
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-xs font-medium text-[var(--cq-text-secondary)]">
            {label}
          </span>
          <Tooltip label={tooltip} side="top">
            <button
              type="button"
              aria-label={`Metric definition: ${label}`}
              className="shrink-0 rounded text-[var(--cq-text-muted)] hover:text-[var(--cq-text)]"
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
        </div>

        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${iconTone}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-2 flex items-baseline justify-between gap-2">
        <p
          className={`font-display font-bold tabular-nums ${
            insufficient
              ? 'text-base text-[var(--cq-text-muted)]'
              : 'text-2xl text-[var(--cq-text)]'
          }`}
        >
          {value}
        </p>

        {badgeText && (
          <span
            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${badgeTone}`}
          >
            {badgeText}
          </span>
        )}
      </div>

      <p className="mt-1.5 truncate text-[11px] text-[var(--cq-text-secondary)]">{subtitle}</p>
    </Card>
  );
}

export function AnalyticsKpiGrid({ kpis, periodLabel }) {
  const growthBadge =
    kpis.submittedGrowthPct !== null
      ? {
          text: `${kpis.submittedGrowthPct > 0 ? '+' : ''}${kpis.submittedGrowthPct}% vs prior`,
          tone:
            kpis.submittedGrowthPct >= 0
              ? 'bg-[var(--cq-success-soft)] text-[var(--cq-success)]'
              : 'bg-[var(--cq-warning-soft)] text-[var(--cq-warning)]',
        }
      : null;

  return (
    <div className="space-y-3">
      {/* Row 1: Period-based submission & conversion KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Submitted Applications"
          value={kpis.totalSubmitted}
          subtitle={`${periodLabel} · Excludes Saved`}
          badgeText={growthBadge?.text}
          badgeTone={growthBadge?.tone}
          tooltip="Distinct applications submitted (status beyond Saved) within the selected period."
          icon={Send}
          iconTone="bg-[var(--cq-brand-soft)] text-[var(--cq-brand)] dark:text-[#C4B5FD]"
        />

        <KpiCard
          label="Employer Response Rate"
          value={kpis.responseRate !== null ? `${kpis.responseRate}%` : 'Insufficient data'}
          insufficient={kpis.responseRate === null}
          subtitle={
            kpis.responseRate !== null
              ? kpis.statusProxyResponsesCount > 0
                ? `${kpis.recordedResponsesCount || 0} recorded · ${kpis.statusProxyResponsesCount} status-inferred`
                : `${kpis.responses} of ${kpis.totalSubmitted} recorded responses`
              : 'Submit at least 1 application'
          }
          tooltip="Percentage of distinct confirmed submitted applications reaching Screening, Interview, or Offer. Explicitly recorded history events are distinguished from status-only proxies."
          icon={MessageSquareCheck}
          iconTone="bg-[var(--cq-warning-soft)] text-[var(--cq-warning)]"
        />

        <KpiCard
          label="Interview Conversion"
          value={
            kpis.interviewConversionRate !== null
              ? `${kpis.interviewConversionRate}%`
              : 'Insufficient data'
          }
          insufficient={kpis.interviewConversionRate === null}
          subtitle={
            kpis.interviewConversionRate !== null
              ? `${kpis.interviews} reached Interview or Offer`
              : 'Submit at least 1 application'
          }
          tooltip="Percentage of distinct submitted applications that reached Interview or Offer."
          icon={TrendingUp}
          iconTone="bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"
        />

        <KpiCard
          label="Offer Conversion"
          value={
            kpis.offerConversionRate !== null
              ? `${kpis.offerConversionRate}%`
              : 'Insufficient data'
          }
          insufficient={kpis.offerConversionRate === null}
          subtitle={
            kpis.offerConversionRate !== null
              ? `${kpis.offers} received Offer`
              : 'Submit at least 1 application'
          }
          tooltip="Percentage of distinct submitted applications that resulted in an Offer."
          icon={Award}
          iconTone="bg-[var(--cq-success-soft)] text-[var(--cq-success)]"
        />
      </div>

      {/* Row 2: Response Speed & Current Pipeline Snapshots */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <KpiCard
          label="Avg Employer Response Time"
          value={
            kpis.averageResponseDays !== null ? `${kpis.averageResponseDays} days` : 'Insufficient data'
          }
          insufficient={kpis.averageResponseDays === null}
          subtitle={
            kpis.responseTimeSampleCount > 0
              ? `Median ${kpis.medianResponseDays}d across ${kpis.responseTimeSampleCount} recorded responses`
              : 'Requires submission date & status history response timestamp'
          }
          tooltip="Average days from submission to earliest recorded response (Screening/Interview/Offer). Unresponded apps are excluded."
          icon={Clock}
          iconTone="bg-[var(--cq-elevated)] text-[var(--cq-text-secondary)]"
        />

        <KpiCard
          label="Active Applications"
          value={kpis.activeApplications}
          subtitle="Current pipeline snapshot (Applied, Screening, Interview)"
          tooltip="Current count of active opportunities regardless of the selected date window."
          icon={Briefcase}
          iconTone="bg-[var(--cq-brand-soft)] text-[var(--cq-brand)] dark:text-[#C4B5FD]"
          badgeText="Snapshot"
          badgeTone="bg-[var(--cq-elevated)] text-[var(--cq-text-secondary)]"
        />

        <KpiCard
          label="Requiring Follow-Up"
          value={kpis.requiringFollowUp}
          subtitle="Current active roles overdue or awaiting follow-up"
          tooltip="Active applications with overdue follow-ups, scheduled reminders, or 7+ days since applying without follow-up."
          icon={BellRing}
          iconTone={
            kpis.requiringFollowUp > 0
              ? 'bg-[var(--cq-warning-soft)] text-[var(--cq-warning)]'
              : 'bg-[var(--cq-success-soft)] text-[var(--cq-success)]'
          }
          badgeText="Snapshot"
          badgeTone="bg-[var(--cq-elevated)] text-[var(--cq-text-secondary)]"
        />
      </div>
    </div>
  );
}
