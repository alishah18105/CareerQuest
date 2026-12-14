import {
  CheckCircle2,
  Flame,
  Plus,
  Settings2,
  Sparkles,
  Target,
} from 'lucide-react';
import { useState } from 'react';
import { XP_REWARDS } from '../../config/gamificationConfig';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/FormField';

const REWARD_GUIDE_ROWS = [
  { label: 'Submit an application (up to 5/day)', xp: `+${XP_REWARDS.SUBMIT_APPLICATION} XP` },
  { label: 'Complete a scheduled follow-up', xp: `+${XP_REWARDS.COMPLETE_FOLLOW_UP} XP` },
  { label: 'Complete verified Resume Lab review', xp: `+${XP_REWARDS.RESUME_ANALYSIS} XP` },
  { label: 'Complete career preparation task', xp: `+${XP_REWARDS.CAREER_PREP_TASK} XP` },
  { label: 'Reach employer screening', xp: `+${XP_REWARDS.REACH_SCREENING} XP` },
  { label: 'Reach interview stage', xp: `+${XP_REWARDS.REACH_INTERVIEW} XP` },
  { label: 'Receive job offer', xp: `+${XP_REWARDS.RECEIVE_OFFER} XP` },
  { label: 'Daily / Weekly Quest bonus', xp: `+${XP_REWARDS.DAILY_QUEST} / +${XP_REWARDS.WEEKLY_QUEST} XP` },
];

export function QuestsAndStreakSection({
  dailyQuests,
  weeklyQuests,
  streak,
  userProfile,
  onCompleteQuest,
  onLogManualPrep,
  onQuestAction,
  onUpdateGoals,
}) {
  const [questTab, setQuestTab] = useState('daily');
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [dailyInput, setDailyInput] = useState(String(userProfile?.dailyTarget ?? 2));
  const [weeklyInput, setWeeklyInput] = useState(String(userProfile?.weeklyTarget ?? 5));
  const [restDayEnabled, setRestDayEnabled] = useState(userProfile?.flexibleRestDay !== false);
  const [manualPrepText, setManualPrepText] = useState('');

  const activeList = questTab === 'daily' ? dailyQuests : weeklyQuests;

  const handleSaveGoals = async (e) => {
    e.preventDefault();
    await onUpdateGoals({
      dailyTarget: Math.max(1, Math.min(20, Number(dailyInput) || 2)),
      weeklyTarget: Math.max(1, Math.min(50, Number(weeklyInput) || 5)),
      flexibleRestDay: restDayEnabled,
    });
    setGoalsOpen(false);
  };

  const handleAddPrep = async (e) => {
    e.preventDefault();
    if (!manualPrepText.trim()) return;
    await onLogManualPrep(manualPrepText.trim());
    setManualPrepText('');
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      {/* Daily & Weekly Quests */}
      <Card className="p-5 xl:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="cq-section-title">Career Quests &amp; Habits</h3>
            <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
              Auto-tracked from real activity, plus optional self-reported prep tasks
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Quest period"
              className="inline-flex rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] p-0.5"
            >
              <button
                type="button"
                onClick={() => setQuestTab('daily')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  questTab === 'daily'
                    ? 'bg-[var(--cq-surface)] text-[var(--cq-brand-deep)] shadow-[var(--cq-shadow-xs)] dark:text-[#DDD6FE]'
                    : 'text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
                }`}
              >
                Daily ({dailyQuests.filter((q) => q.completed).length}/{dailyQuests.length})
              </button>
              <button
                type="button"
                onClick={() => setQuestTab('weekly')}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  questTab === 'weekly'
                    ? 'bg-[var(--cq-surface)] text-[var(--cq-brand-deep)] shadow-[var(--cq-shadow-xs)] dark:text-[#DDD6FE]'
                    : 'text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
                }`}
              >
                Weekly ({weeklyQuests.filter((q) => q.completed).length}/{weeklyQuests.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => setGoalsOpen((o) => !o)}
              aria-label="Customize activity goals"
              title="Customize daily and weekly goals"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] text-[var(--cq-text-secondary)] hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
            >
              <Settings2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Customizable Activity Goals Drawer */}
        {goalsOpen && (
          <form
            onSubmit={handleSaveGoals}
            className="mt-3 grid grid-cols-1 gap-3 rounded-xl border border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)]/45 p-3.5 sm:grid-cols-3"
          >
            <div>
              <label
                htmlFor="goal-daily"
                className="mb-1 block text-[11px] font-semibold text-[var(--cq-text)]"
              >
                Daily Goal (apps)
              </label>
              <Input
                id="goal-daily"
                type="number"
                min={1}
                max={20}
                value={dailyInput}
                onChange={(e) => setDailyInput(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="goal-weekly"
                className="mb-1 block text-[11px] font-semibold text-[var(--cq-text)]"
              >
                Weekly Goal (apps)
              </label>
              <Input
                id="goal-weekly"
                type="number"
                min={1}
                max={50}
                value={weeklyInput}
                onChange={(e) => setWeeklyInput(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
            <div className="flex flex-col justify-between gap-2">
              <label className="flex cursor-pointer items-center justify-between gap-2 text-[11px] font-medium text-[var(--cq-text)]">
                <span>Allow 1 rest day/wk</span>
                <input
                  type="checkbox"
                  checked={restDayEnabled}
                  onChange={(e) => setRestDayEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[var(--cq-brand)]"
                />
              </label>
              <Button type="submit" variant="primary" size="sm">
                Save Goals
              </Button>
            </div>
          </form>
        )}

        {/* Quests List */}
        <div className="mt-4 space-y-2.5">
          {activeList.map((quest) => {
            const pct = Math.min(
              100,
              Math.round((quest.progress / Math.max(1, quest.target)) * 100)
            );
            return (
              <div
                key={quest.id}
                className={`rounded-xl border p-3.5 transition ${
                  quest.completed
                    ? 'border-[var(--cq-success-border)] bg-[var(--cq-success-soft)]/40'
                    : 'border-[var(--cq-border)] bg-[var(--cq-elevated)]/45'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-xs font-semibold text-[var(--cq-text)]">{quest.title}</p>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                          quest.trackingMode === 'auto'
                            ? 'bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]'
                            : 'border border-[var(--cq-border)] bg-[var(--cq-surface)] text-[var(--cq-text-muted)]'
                        }`}
                      >
                        {quest.trackingMode === 'auto' ? 'Auto-tracked' : 'Self-reported'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--cq-text-secondary)]">
                      {quest.description}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="rounded-md border border-[var(--cq-brand-border)] bg-[var(--cq-surface)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]">
                      +{quest.xp} XP
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-[140px] flex-1 items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--cq-surface)]">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          quest.completed ? 'bg-[var(--cq-success)]' : 'bg-[var(--cq-brand)]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold tabular-nums text-[var(--cq-text-secondary)]">
                      {quest.progress}/{quest.target} · {quest.remainingLabel}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {quest.completed ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--cq-success)]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Completed
                      </span>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onQuestAction(quest.actionType)}
                          className="rounded-lg border border-[var(--cq-border)] bg-[var(--cq-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--cq-text)] hover:border-[var(--cq-brand-border)]"
                        >
                          {quest.actionLabel}
                        </button>
                        {quest.trackingMode === 'manual' && (
                          <button
                            type="button"
                            onClick={() => onCompleteQuest(quest)}
                            className="rounded-lg bg-[var(--cq-brand)] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[var(--cq-brand-hover)]"
                          >
                            Mark Done
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Self-reported Career Prep Quick Logger */}
        <form
          onSubmit={handleAddPrep}
          className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--cq-border)] pt-3"
        >
          <Input
            containerClassName="min-w-[180px] flex-1"
            value={manualPrepText}
            maxLength={120}
            onChange={(e) => setManualPrepText(e.target.value)}
            placeholder="Log an offline prep task (e.g., 45m system design study)..."
            aria-label="Log self-reported career preparation task"
            className="h-8 text-xs"
          />
          <Button
            type="submit"
            variant="outline"
            size="sm"
            disabled={!manualPrepText.trim()}
            leftIcon={<Plus className="h-3.5 w-3.5" />}
          >
            Log Prep (+{XP_REWARDS.CAREER_PREP_TASK} XP)
          </Button>
        </form>
      </Card>

      {/* Activity Streak & Reward Guide */}
      <Card className="flex flex-col justify-between p-5 xl:col-span-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="cq-section-title">Activity Streak</h3>
              <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
                Tracks qualifying career actions (not mere page visits)
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--cq-warning-border)] bg-[var(--cq-warning-soft)] px-2.5 py-1 text-xs font-bold tabular-nums text-[var(--cq-warning)]">
              <Flame className="h-3.5 w-3.5" />
              {streak.currentStreak}d
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/50 p-3">
              <p className="text-[11px] text-[var(--cq-text-secondary)]">Current Streak</p>
              <p className="font-display mt-0.5 text-lg font-bold tabular-nums text-[var(--cq-text)]">
                {streak.currentStreak} {streak.currentStreak === 1 ? 'day' : 'days'}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/50 p-3">
              <p className="text-[11px] text-[var(--cq-text-secondary)]">Longest Streak</p>
              <p className="font-display mt-0.5 text-lg font-bold tabular-nums text-[var(--cq-text)]">
                {streak.longestStreak} {streak.longestStreak === 1 ? 'day' : 'days'}
              </p>
            </div>
          </div>

          {/* Real Mon–Sun Weekly Activity Strip */}
          <div className="mt-4 grid grid-cols-7 gap-1.5">
            {streak.weekDays.map((d) => (
              <div key={d.iso} className="flex flex-col items-center gap-1">
                <div
                  title={`${d.day} (${d.iso}): ${d.active ? 'Active' : d.isFuture ? 'Upcoming' : 'Rest / no logged activity'}`}
                  className={`flex h-9 w-full items-center justify-center rounded-xl border text-xs font-semibold ${
                    d.active
                      ? 'border-[var(--cq-success-border)] bg-[var(--cq-success-soft)] text-[var(--cq-success)]'
                      : d.isToday
                        ? 'border-[var(--cq-brand)] bg-[var(--cq-brand-soft)]/50 text-[var(--cq-brand)]'
                        : 'border-dashed border-[var(--cq-border-strong)] bg-[var(--cq-elevated)]/50 text-[var(--cq-text-muted)]'
                  }`}
                >
                  {d.active ? '✓' : '·'}
                </div>
                <span className="text-[10px] font-medium text-[var(--cq-text-muted)]">
                  {d.day}
                </span>
              </div>
            ))}
          </div>

          <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[var(--cq-text-muted)]">
            <Target className="h-3.5 w-3.5 shrink-0 text-[var(--cq-brand)]" />
            {streak.allowRestDay
              ? 'Flexible mode active: up to 1 rest day per 7 days preserves your streak.'
              : 'Strict daily streak mode active.'}
          </p>
        </div>

        <div className="mt-4 border-t border-[var(--cq-border)] pt-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cq-text)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--cq-brand)]" />
            XP Reward Schedule
          </div>
          <div className="mt-2 space-y-1.5">
            {REWARD_GUIDE_ROWS.map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate text-[var(--cq-text-secondary)]">{row.label}</span>
                <span className="shrink-0 font-semibold tabular-nums text-[var(--cq-brand)] dark:text-[#C4B5FD]">
                  {row.xp}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
