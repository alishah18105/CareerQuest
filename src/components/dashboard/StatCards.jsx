import { Award, Briefcase, Layers, Video } from 'lucide-react';
import { useCareerQuest } from '../../hooks/useCareerQuest';

export function StatCards() {
  const { stats, setActivePage, setStageFilter } = useCareerQuest();

  const weeklyDeltaLabel = stats.hasHistoricalGrowth
    ? `${stats.weeklyGrowthPct >= 0 ? '+' : ''}${stats.weeklyGrowthPct}% vs last week`
    : stats.total > 0
      ? `${stats.submittedThisWeek} submitted this week`
      : 'No applications logged yet';

  const cards = [
    {
      id: 'total',
      label: 'Total Applications',
      value: stats.total,
      supporting: weeklyDeltaLabel,
      supportingTone:
        stats.hasHistoricalGrowth && stats.weeklyGrowthPct >= 0
          ? 'text-[var(--cq-success)]'
          : 'text-[var(--cq-text-secondary)]',
      icon: Layers,
      iconClass: 'bg-[var(--cq-brand-soft)] text-[var(--cq-brand)] dark:text-[#C4B5FD]',
      filterStage: 'all',
    },
    {
      id: 'active',
      label: 'Active Applications',
      value: stats.active,
      supporting:
        stats.submittedTotal > 0
          ? `${stats.responseRate}% response rate`
          : 'Applied, screening & interview',
      supportingTone: 'text-[var(--cq-text-secondary)]',
      icon: Briefcase,
      iconClass: 'bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]',
      filterStage: 'applied',
    },
    {
      id: 'interviews',
      label: 'Interviews',
      value: stats.interviews,
      supporting:
        stats.submittedTotal > 0
          ? `${stats.interviewConversionRate}% interview conversion`
          : 'Active interview loops',
      supportingTone: 'text-[var(--cq-text-secondary)]',
      icon: Video,
      iconClass: 'bg-[var(--cq-warning-soft)] text-[var(--cq-warning)]',
      filterStage: 'interview',
    },
    {
      id: 'offers',
      label: 'Offers Received',
      value: stats.offers,
      supporting:
        stats.rejections > 0
          ? `${stats.rejections} closed / rejected`
          : stats.offers > 0
            ? 'Active offers on table'
            : 'Pipeline outcomes',
      supportingTone:
        stats.offers > 0 ? 'text-[var(--cq-success)]' : 'text-[var(--cq-text-secondary)]',
      icon: Award,
      iconClass: 'bg-[var(--cq-success-soft)] text-[var(--cq-success)]',
      filterStage: 'offer',
    },
  ];

  return (
    <section
      aria-label="Key career statistics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => {
              setStageFilter(card.filterStage);
              setActivePage('applications');
            }}
            className="group flex flex-col justify-between rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-4 text-left shadow-[var(--cq-shadow-card)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--cq-brand-border)] hover:shadow-[var(--cq-shadow-hover)] sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[var(--cq-text-secondary)]">
                  {card.label}
                </p>
                <p className="cq-stat-value mt-1.5">{card.value}</p>
              </div>
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${card.iconClass}`}
              >
                <Icon className="h-4.5 w-4.5" />
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-[var(--cq-border)] pt-2.5">
              <span className={`text-[11px] font-medium ${card.supportingTone}`}>
                {card.supporting}
              </span>
              <span className="text-[11px] font-semibold text-[var(--cq-text-muted)] transition-colors group-hover:text-[var(--cq-brand)] dark:group-hover:text-[var(--cq-brand-deep)]">
                View →
              </span>
            </div>
          </button>
        );
      })}
    </section>
  );
}
