import { Award, CheckCircle2, Flame, Target, TrendingUp } from 'lucide-react';
import { useCareerQuest } from '../../hooks/useCareerQuest';
import { Card } from '../ui/Card';

export function CareerMomentumCard() {
  const { momentum, setActivePage } = useCareerQuest();

  const xpProgress =
    typeof momentum.levelProgressPct === 'number'
      ? momentum.levelProgressPct
      : Math.min(100, Math.round((momentum.currentXp / Math.max(1, momentum.nextLevelXp)) * 100));
  const xpRemaining =
    typeof momentum.xpToNextLevel === 'number'
      ? momentum.xpToNextLevel
      : Math.max(0, momentum.nextLevelXp - momentum.currentXp);
  const dailyRatio = Math.min(
    100,
    Math.round((momentum.dailyGoalCompleted / Math.max(1, momentum.dailyGoalTarget)) * 100)
  );
  const weeklyRatio = Math.min(
    100,
    Math.round((momentum.weeklyGoalCompleted / Math.max(1, momentum.weeklyGoalTarget)) * 100)
  );

  return (
    <Card className="flex h-full flex-col justify-between p-5">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]">
              <TrendingUp className="h-3 w-3" />
              Career Momentum
            </span>
            <h3 className="cq-section-title mt-2">
              Level {momentum.level} · {momentum.levelTitle}
            </h3>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-[var(--cq-warning-border)] bg-[var(--cq-warning-soft)] px-2.5 py-1 text-[var(--cq-warning)]">
            <Flame className="h-3.5 w-3.5" />
            <span className="text-xs font-bold tabular-nums">{momentum.streakDays}d</span>
            <span className="text-[11px] font-medium">streak</span>
          </div>
        </div>

        {/* XP Progress */}
        <div className="mt-4 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--cq-text-secondary)]">Experience</span>
            <span className="font-semibold tabular-nums text-[var(--cq-text)]">
              {momentum.currentXp.toLocaleString()} / {momentum.nextLevelXp.toLocaleString()} XP
            </span>
          </div>

          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--cq-surface)]">
            <div
              className="h-full rounded-full bg-[var(--cq-brand)] transition-all duration-500"
              style={{ width: `${xpProgress}%` }}
            />
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--cq-text-secondary)]">
            <span>{xpProgress}% to next level</span>
            <span className="font-medium text-[var(--cq-brand)] dark:text-[var(--cq-brand-deep)]">
              {xpRemaining} XP left
            </span>
          </div>
        </div>

        {/* Daily & Weekly Goals */}
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-[var(--cq-border)] p-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1 font-medium text-[var(--cq-text-secondary)]">
                <Target className="h-3.5 w-3.5 text-[var(--cq-brand)] dark:text-[var(--cq-brand-deep)]" />
                Daily Goal
              </span>
              <span className="font-semibold tabular-nums text-[var(--cq-success)]">
                {dailyRatio}%
              </span>
            </div>
            <p className="font-display mt-1 text-base font-bold tabular-nums text-[var(--cq-text)]">
              {momentum.dailyGoalCompleted}/{momentum.dailyGoalTarget}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--cq-elevated)]">
              <div
                className="h-full rounded-full bg-[var(--cq-success)] transition-all duration-300"
                style={{ width: `${dailyRatio}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[var(--cq-border)] p-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1 font-medium text-[var(--cq-text-secondary)]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--cq-success)]" />
                Weekly Goal
              </span>
              <span className="font-semibold tabular-nums text-[var(--cq-brand)] dark:text-[var(--cq-brand-deep)]">
                {weeklyRatio}%
              </span>
            </div>
            <p className="font-display mt-1 text-base font-bold tabular-nums text-[var(--cq-text)]">
              {momentum.weeklyGoalCompleted}/{momentum.weeklyGoalTarget}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--cq-elevated)]">
              <div
                className="h-full rounded-full bg-[var(--cq-brand)] transition-all duration-300"
                style={{ width: `${weeklyRatio}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Next Achievement Milestone */}
      <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)]/60 px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Award className="h-4 w-4 shrink-0 text-[var(--cq-brand)] dark:text-[var(--cq-brand-deep)]" />
          <div className="min-w-0">
            <p className="text-[10px] font-medium text-[var(--cq-text-secondary)]">
              Next Milestone
            </p>
            <p className="truncate text-xs font-semibold text-[var(--cq-text)]">
              {momentum.nextMilestone} · {momentum.milestoneReward}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActivePage('goals')}
          className="shrink-0 text-xs font-semibold text-[var(--cq-brand)] hover:underline dark:text-[var(--cq-brand-deep)]"
        >
          View →
        </button>
      </div>
    </Card>
  );
}
