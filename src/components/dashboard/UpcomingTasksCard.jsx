import {
  AlertCircle,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  Plus,
  Target,
  Video,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useCareerQuest } from '../../hooks/useCareerQuest';
import { Card } from '../ui/Card';

export function UpcomingTasksCard() {
  const {
    smartTasks,
    momentum,
    completeSmartTask,
    rescheduleSmartTask,
    setSelectedApplicationId,
    openAddModal,
  } = useCareerQuest();

  const [filter, setFilter] = useState('all'); // 'all' | 'overdue' | 'today' | 'upcoming'
  const [reschedulingId, setReschedulingId] = useState(null);
  const [newDateValue, setNewDateValue] = useState('');

  const remainingDailyApps = Math.max(
    0,
    momentum.dailyGoalTarget - momentum.dailyGoalCompleted
  );

  const priorityItems = useMemo(() => {
    const items = smartTasks.map((t) => ({
      ...t,
      bucket: t.isOverdue ? 'overdue' : t.isToday ? 'today' : 'upcoming',
    }));

    if (remainingDailyApps > 0) {
      items.push({
        id: 'daily-goal-remaining',
        isDailyGoal: true,
        type: 'daily-goal',
        bucket: 'today',
        isOverdue: false,
        isToday: true,
        title: `Log ${remainingDailyApps} more application${remainingDailyApps > 1 ? 's' : ''} today`,
        dueLabel: `Daily goal: ${momentum.dailyGoalCompleted}/${momentum.dailyGoalTarget}`,
      });
    }

    return items;
  }, [momentum.dailyGoalCompleted, momentum.dailyGoalTarget, remainingDailyApps, smartTasks]);

  const counts = useMemo(
    () => ({
      overdue: priorityItems.filter((i) => i.bucket === 'overdue').length,
      today: priorityItems.filter((i) => i.bucket === 'today').length,
      upcoming: priorityItems.filter((i) => i.bucket === 'upcoming').length,
    }),
    [priorityItems]
  );

  const visibleItems = useMemo(() => {
    if (filter === 'all') return priorityItems;
    return priorityItems.filter((item) => item.bucket === filter);
  }, [filter, priorityItems]);

  const typeIcons = {
    interview: Video,
    'follow-up': Mail,
    deadline: CalendarClock,
    'daily-goal': Target,
  };

  const bucketBadges = {
    overdue: {
      label: 'Overdue',
      className:
        'border-[var(--cq-error-border)] bg-[var(--cq-error-soft)] text-[var(--cq-error)]',
    },
    today: {
      label: 'Today',
      className:
        'border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]',
    },
    upcoming: {
      label: 'Upcoming',
      className:
        'border-[var(--cq-border)] bg-[var(--cq-elevated)] text-[var(--cq-text-secondary)]',
    },
  };

  return (
    <Card className="flex h-full flex-col justify-between p-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="cq-section-title">Today&apos;s Priorities</h3>
            <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
              {priorityItems.length === 0
                ? 'Everything is up to date'
                : `${counts.overdue} overdue · ${counts.today} today · ${counts.upcoming} upcoming`}
            </p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="mt-3 inline-flex flex-wrap gap-1 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] p-0.5">
          {[
            { id: 'all', label: `All (${priorityItems.length})` },
            { id: 'overdue', label: `Overdue (${counts.overdue})` },
            { id: 'today', label: `Today (${counts.today})` },
            { id: 'upcoming', label: `Upcoming (${counts.upcoming})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                filter === tab.id
                  ? 'bg-[var(--cq-surface)] text-[var(--cq-brand-deep)] shadow-[var(--cq-shadow-xs)] dark:text-[#DDD6FE]'
                  : 'text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-3.5 space-y-2">
          {visibleItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--cq-border-strong)] bg-[var(--cq-elevated)]/50 px-4 py-9 text-center">
              <CheckCircle2 className="h-6 w-6 text-[var(--cq-success)]" />
              <p className="mt-2 text-xs font-semibold text-[var(--cq-text)]">
                {filter === 'all'
                  ? "You're all caught up for today"
                  : `No ${filter} priorities right now`}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--cq-text-secondary)]">
                Scheduled interviews, follow-up dates, and deadlines appear here automatically.
              </p>
            </div>
          ) : (
            visibleItems.slice(0, 5).map((item) => {
              const TypeIcon = typeIcons[item.type] || Clock;
              const badge = bucketBadges[item.bucket] || bucketBadges.upcoming;
              const isRescheduling = reschedulingId === item.id;

              if (item.isDailyGoal) {
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)]/60 p-3"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <Target className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cq-brand)] dark:text-[var(--cq-brand-deep)]" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[var(--cq-text)]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--cq-text-secondary)]">
                          {item.dueLabel}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={openAddModal}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--cq-brand)] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[var(--cq-brand-hover)]"
                    >
                      <Plus className="h-3 w-3" />
                      Add
                    </button>
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3 transition ${
                    item.bucket === 'overdue'
                      ? 'border-[var(--cq-error-border)] bg-[var(--cq-error-soft)]/50'
                      : 'border-[var(--cq-border)] bg-[var(--cq-surface)] hover:border-[var(--cq-brand-border)]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => completeSmartTask(item)}
                      aria-label={`Mark ${item.title} completed`}
                      title="Mark completed"
                      className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border border-[var(--cq-border-strong)] bg-[var(--cq-surface)] text-transparent transition hover:border-[var(--cq-success)] hover:bg-[var(--cq-success-soft)] hover:text-[var(--cq-success)]"
                    >
                      <Check className="h-3 w-3 stroke-[2.5]" />
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedApplicationId(item.appId)}
                          className="truncate text-left text-xs font-semibold text-[var(--cq-text)] hover:text-[var(--cq-brand)] dark:hover:text-[var(--cq-brand-deep)]"
                        >
                          {item.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedApplicationId(item.appId)}
                          aria-label={`Open ${item.company}`}
                          className="shrink-0 rounded p-0.5 text-[var(--cq-text-muted)] hover:text-[var(--cq-brand)]"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${badge.className}`}
                        >
                          {item.bucket === 'overdue' ? (
                            <AlertCircle className="h-2.5 w-2.5" />
                          ) : (
                            <TypeIcon className="h-2.5 w-2.5" />
                          )}
                          {badge.label}
                        </span>

                        <span className="truncate text-[11px] text-[var(--cq-text-secondary)]">
                          {item.dueLabel}
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            if (isRescheduling) {
                              setReschedulingId(null);
                            } else {
                              setReschedulingId(item.id);
                              setNewDateValue(item.date || '');
                            }
                          }}
                          className="ml-auto text-[10px] font-semibold text-[var(--cq-brand)] hover:underline dark:text-[var(--cq-brand-deep)]"
                        >
                          {isRescheduling ? 'Cancel' : 'Reschedule'}
                        </button>
                      </div>

                      {isRescheduling && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (newDateValue) {
                              rescheduleSmartTask(item, newDateValue);
                              setReschedulingId(null);
                            }
                          }}
                          className="mt-2 flex items-center gap-2"
                        >
                          <input
                            type="date"
                            value={newDateValue}
                            onChange={(e) => setNewDateValue(e.target.value)}
                            className="h-7 rounded-lg border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2 text-[11px] text-[var(--cq-text)] outline-none focus:border-[var(--cq-brand)]"
                          />
                          <button
                            type="submit"
                            className="h-7 rounded-lg bg-[var(--cq-brand)] px-2.5 text-[11px] font-semibold text-white hover:bg-[var(--cq-brand-hover)]"
                          >
                            Save
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </Card>
  );
}
