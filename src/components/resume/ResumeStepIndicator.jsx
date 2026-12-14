import { Check } from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Your Resume', subtitle: 'PDF or pasted text' },
  { id: 2, title: 'Target Opportunity', subtitle: 'Job or general review' },
  { id: 3, title: 'AI Analysis', subtitle: 'Insights & edits' },
];

export function ResumeStepIndicator({
  currentStep,
  onSelectStep,
  hasResume,
  hasResult,
}) {
  return (
    <nav
      aria-label="Resume analysis steps"
      className="grid grid-cols-1 gap-2 sm:grid-cols-3"
    >
      {STEPS.map((step) => {
        const isCurrent = currentStep === step.id;
        const isCompleted =
          (step.id === 1 && hasResume && currentStep > 1) ||
          (step.id === 2 && currentStep > 2 && hasResult) ||
          (step.id === 3 && hasResult);
        const canNavigate =
          step.id === 1 ||
          (step.id === 2 && hasResume) ||
          (step.id === 3 && hasResult);

        return (
          <button
            key={step.id}
            type="button"
            disabled={!canNavigate}
            onClick={() => canNavigate && onSelectStep(step.id)}
            aria-current={isCurrent ? 'step' : undefined}
            className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
              isCurrent
                ? 'border-[var(--cq-brand)] bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]'
                : isCompleted
                  ? 'border-[var(--cq-border)] bg-[var(--cq-surface)] text-[var(--cq-text)] hover:border-[var(--cq-brand-border)]'
                  : 'border-[var(--cq-border)] bg-[var(--cq-elevated)]/60 text-[var(--cq-text-muted)] disabled:cursor-not-allowed'
            }`}
          >
            <span
              className={`flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                isCurrent
                  ? 'bg-[var(--cq-brand)] text-white'
                  : isCompleted
                    ? 'bg-[var(--cq-success-soft)] text-[var(--cq-success)]'
                    : 'bg-[var(--cq-elevated)] text-[var(--cq-text-secondary)]'
              }`}
            >
              {isCompleted && !isCurrent ? <Check className="h-3.5 w-3.5" /> : step.id}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold">{step.title}</p>
              <p className="truncate text-[11px] opacity-80">{step.subtitle}</p>
            </div>
          </button>
        );
      })}
    </nav>
  );
}
