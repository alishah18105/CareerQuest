import {
  Award,
  CalendarCheck,
  CheckCircle2,
  Compass,
  FileCheck,
  Flame,
  History,
  Lock,
  MessageSquare,
  Rocket,
  Send,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { ACHIEVEMENT_CATEGORIES } from '../../config/gamificationConfig';
import { formatDisplayDate } from '../../services/followUpService';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';

const ACH_ICONS = {
  send: Send,
  rocket: Rocket,
  compass: Compass,
  flame: Flame,
  'file-check': FileCheck,
  sparkles: Sparkles,
  'calendar-check': CalendarCheck,
  'message-square': MessageSquare,
  award: Award,
  trophy: Trophy,
};

const TIMELINE_CATEGORIES = [
  'All',
  'Applications',
  'Follow-ups',
  'Preparation',
  'Milestones',
  'Outcomes',
  'Quests',
];

export function AchievementsAndTimelineSection({
  achievements,
  xpTimeline,
}) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [timelineFilter, setTimelineFilter] = useState('All');

  const filteredAchievements = useMemo(() => {
    if (selectedCategory === 'All') return achievements;
    return achievements.filter((a) => a.category === selectedCategory);
  }, [achievements, selectedCategory]);

  const filteredTimeline = useMemo(() => {
    const base =
      timelineFilter === 'All'
        ? xpTimeline
        : xpTimeline.filter((e) => e.category === timelineFilter);
    return base.slice(0, 25);
  }, [timelineFilter, xpTimeline]);

  return (
    <div className="space-y-4">
      {/* Achievement Collection */}
      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="cq-section-title">Achievement Collection</h3>
            <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
              Milestones computed strictly from your non-demo career activity
            </p>
          </div>
          <span className="rounded-lg border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2.5 py-1 text-xs font-semibold tabular-nums text-[var(--cq-text)]">
            {achievements.filter((a) => a.unlocked).length} / {achievements.length} Unlocked
          </span>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {ACHIEVEMENT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition ${
                selectedCategory === cat
                  ? 'border-[var(--cq-brand)] bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]'
                  : 'border-[var(--cq-border)] bg-[var(--cq-elevated)] text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filteredAchievements.map((ach) => {
            const Icon = ACH_ICONS[ach.iconKey] || Award;
            return (
              <div
                key={ach.id}
                className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                  ach.unlocked
                    ? 'border-[var(--cq-brand-border)] bg-[var(--cq-surface)] shadow-[var(--cq-shadow-xs)]'
                    : 'border-[var(--cq-border)] bg-[var(--cq-elevated)]/40 opacity-85'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        ach.unlocked
                          ? 'bg-[var(--cq-success-soft)] text-[var(--cq-success)]'
                          : 'bg-[var(--cq-elevated)] text-[var(--cq-text-muted)]'
                      }`}
                    >
                      {ach.unlocked ? <Icon className="h-4.5 w-4.5" /> : <Lock className="h-4 w-4" />}
                    </div>

                    <span className="rounded-md border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2 py-0.5 text-[10px] font-semibold text-[var(--cq-text-secondary)]">
                      {ach.category}
                    </span>
                  </div>

                  <h4 className="font-display mt-3 text-sm font-bold text-[var(--cq-text)]">
                    {ach.title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--cq-text-secondary)]">
                    {ach.description}
                  </p>
                </div>

                <div className="mt-3.5 border-t border-[var(--cq-border)] pt-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[var(--cq-text-secondary)]">
                      {ach.requirement}
                    </span>
                    <span className="font-semibold tabular-nums text-[var(--cq-text)]">
                      {ach.unlocked
                        ? ach.unlockedDate
                          ? `Earned ${formatDisplayDate(ach.unlockedDate)}`
                          : 'Unlocked'
                        : `${ach.progressCurrent.toLocaleString()}/${ach.progressTarget.toLocaleString()}`}
                    </span>
                  </div>

                  {!ach.unlocked && (
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--cq-elevated)]">
                      <div
                        className="h-full rounded-full bg-[var(--cq-brand)]"
                        style={{ width: `${ach.progressPct}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Recent XP Activity Timeline */}
      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-[var(--cq-brand)]" />
              <h3 className="cq-section-title">Recent XP Activity</h3>
            </div>
            <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
              Derived chronologically from verified activity records (dates omitted when historical
              timestamps were not recorded)
            </p>
          </div>

          <div className="flex flex-wrap gap-1">
            {TIMELINE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setTimelineFilter(cat)}
                className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                  timelineFilter === cat
                    ? 'border-[var(--cq-brand)] bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]'
                    : 'border-[var(--cq-border)] bg-[var(--cq-elevated)] text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filteredTimeline.length === 0 ? (
          <EmptyState
            className="mt-4 py-8"
            icon={<CheckCircle2 className="h-5 w-5" />}
            title="No XP activity in this category yet"
            description="Submit real applications, complete follow-ups, or run verified Resume Lab and AI Coach sessions to earn XP."
          />
        ) : (
          <div className="mt-4 max-h-80 divide-y divide-[var(--cq-border)] overflow-y-auto pr-1">
            {filteredTimeline.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[var(--cq-text)]">
                      {item.description}
                    </span>
                    <span className="rounded bg-[var(--cq-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--cq-text-secondary)]">
                      {item.category}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--cq-text-muted)]">
                    {item.referenceLabel ? `${item.referenceLabel} · ` : ''}
                    {item.dateIso ? formatDisplayDate(item.dateIso) : 'Historical record (date not recorded)'}
                  </p>
                </div>

                <span className="shrink-0 rounded-md border border-[var(--cq-success-border)] bg-[var(--cq-success-soft)] px-2 py-0.5 text-[11px] font-bold tabular-nums text-[var(--cq-success)]">
                  +{item.xp} XP
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
