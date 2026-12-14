import { Calendar, Plus, Sparkles } from 'lucide-react';
import { useCareerQuest } from '../../hooks/useCareerQuest';
import { Button } from '../ui/Button';

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getFormattedDate() {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());
}

function CircularGoalProgress({ completed, target }) {
  const safeTarget = Math.max(1, target);
  const ratio = Math.min(1, completed / safeTarget);
  const pct = Math.round(ratio * 100);
  const size = 52;
  const strokeWidth = 4.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  return (
    <div className="flex items-center gap-3 rounded-xl border border-[var(--cq-brand-border)] bg-[var(--cq-surface)] px-3.5 py-2.5 shadow-[var(--cq-shadow-xs)]">
      <div className="relative flex h-[52px] w-[52px] shrink-0 items-center justify-center">
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--cq-elevated)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={pct >= 100 ? 'var(--cq-success)' : 'var(--cq-brand)'}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-300"
          />
        </svg>
        <span className="font-display absolute text-[11px] font-bold tabular-nums text-[var(--cq-text)]">
          {pct}%
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-[var(--cq-text-secondary)]">Daily Goal</p>
        <p className="font-display text-sm font-bold tabular-nums text-[var(--cq-text)]">
          {completed} / {safeTarget} apps
        </p>
      </div>
    </div>
  );
}

export function WelcomeBanner() {
  const {
    userProfile,
    openAddModal,
    stats,
    momentum,
    hasDemoData,
    loadDemoData,
    demoActionLoading,
  } = useCareerQuest();

  const firstName = userProfile.name.split(' ')[0];
  const remaining = Math.max(0, momentum.dailyGoalTarget - momentum.dailyGoalCompleted);

  return (
    <section
      aria-label="Welcome summary"
      className="rounded-2xl border border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)] px-5 py-4 sm:px-6 sm:py-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-[var(--cq-text-secondary)]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]">
              <Calendar className="h-3.5 w-3.5" />
              {getFormattedDate()}
            </span>
            <span aria-hidden="true" className="text-[var(--cq-border-strong)]">
              •
            </span>
            <span>Your career. Your next chapter.</span>
          </div>

          <h2 className="font-display text-lg font-bold tracking-tight text-[var(--cq-text)] sm:text-xl">
            {getTimeGreeting()}, {firstName}
          </h2>

          <p className="text-xs leading-relaxed text-[var(--cq-text-secondary)] sm:text-[13px]">
            {stats.total === 0
              ? 'Start by logging your first opportunity or load the sample pipeline to explore.'
              : remaining === 0
                ? `Daily goal complete — ${stats.active} active applications moving forward.`
                : `${remaining} more application${remaining > 1 ? 's' : ''} today keeps your momentum steady across ${stats.active} active roles.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <CircularGoalProgress
            completed={momentum.dailyGoalCompleted}
            target={momentum.dailyGoalTarget}
          />

          <div className="flex flex-wrap items-center gap-2">
            {!hasDemoData && stats.total === 0 && (
              <Button
                variant="outline"
                size="md"
                loading={demoActionLoading}
                leftIcon={<Sparkles className="h-3.5 w-3.5 text-[var(--cq-brand)]" />}
                onClick={loadDemoData}
              >
                Load Demo Data
              </Button>
            )}

            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={openAddModal}
            >
              Add Application
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
