import { ChevronRight } from 'lucide-react';
import { PIPELINE_STAGES } from '../../data/mockApplications';
import { useCareerQuest } from '../../hooks/useCareerQuest';
import { Card } from '../ui/Card';

export function ApplicationPipeline() {
  const { stats, setStageFilter, setActivePage } = useCareerQuest();

  const activeStages = PIPELINE_STAGES.filter((s) => s.id !== 'rejected');
  const rejectedStage = PIPELINE_STAGES.find((s) => s.id === 'rejected');
  const activePipelineTotal = activeStages.reduce(
    (sum, st) => sum + (stats.counts[st.id] || 0),
    0
  );
  const rejectedCount = stats.counts.rejected || 0;

  return (
    <Card className="flex h-full flex-col justify-between p-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="cq-section-title">Application Pipeline</h3>
            <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
              Click any stage to filter your Applications board.
            </p>
          </div>
          <span className="rounded-lg border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--cq-text-secondary)] tabular-nums">
            {stats.total} Total
          </span>
        </div>

        {/* Active Progression Bar (Saved -> Offer) */}
        <div className="mt-4 flex h-2 w-full overflow-hidden rounded-full bg-[var(--cq-elevated)]">
          {activePipelineTotal > 0 &&
            activeStages.map((stage) => {
              const count = stats.counts[stage.id] || 0;
              const pct = (count / activePipelineTotal) * 100;
              if (pct === 0) return null;
              return (
                <div
                  key={stage.id}
                  style={{ width: `${pct}%`, backgroundColor: stage.color }}
                  title={`${stage.label}: ${count}`}
                  className="h-full transition-all duration-300 first:rounded-l-full last:rounded-r-full"
                />
              );
            })}
        </div>

        {/* 5 Active Stages */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {activeStages.map((stage, index) => {
            const count = stats.counts[stage.id] || 0;
            const pct =
              activePipelineTotal > 0 ? Math.round((count / activePipelineTotal) * 100) : 0;

            return (
              <div key={stage.id} className="relative flex items-center">
                <button
                  type="button"
                  onClick={() => {
                    setStageFilter(stage.id);
                    setActivePage('applications');
                  }}
                  className="group flex w-full flex-col justify-between rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/60 p-3 text-left transition-all hover:border-[var(--cq-brand-border)] hover:bg-[var(--cq-surface)] hover:shadow-[var(--cq-shadow-xs)]"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--cq-text)]">
                      <span className={`h-2 w-2 rounded-full ${stage.dotClass}`} />
                      {stage.label}
                    </span>
                    <span className="text-[10px] font-medium text-[var(--cq-text-muted)] tabular-nums">
                      {pct}%
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-baseline justify-between">
                    <span className="font-display text-xl font-bold tracking-tight tabular-nums text-[var(--cq-text)]">
                      {count}
                    </span>
                    <span className="text-[10px] font-semibold text-[var(--cq-text-muted)] transition group-hover:text-[var(--cq-brand)] dark:group-hover:text-[var(--cq-brand-deep)]">
                      Open
                    </span>
                  </div>
                </button>

                {index < activeStages.length - 1 && (
                  <ChevronRight
                    aria-hidden="true"
                    className="mx-0.5 hidden h-3.5 w-3.5 shrink-0 text-[var(--cq-border-strong)] lg:block"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Neutral Rejected Stage Footer */}
      {rejectedStage && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cq-border)] pt-3">
          <p className="text-[11px] text-[var(--cq-text-secondary)]">
            Closed or archived outcomes are tracked separately from active progression.
          </p>
          <button
            type="button"
            onClick={() => {
              setStageFilter('rejected');
              setActivePage('applications');
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--cq-text-secondary)] transition hover:border-[var(--cq-border-strong)] hover:text-[var(--cq-text)]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--cq-text-muted)]" />
            <span>Rejected</span>
            <span className="font-bold tabular-nums text-[var(--cq-text)]">{rejectedCount}</span>
          </button>
        </div>
      )}
    </Card>
  );
}
