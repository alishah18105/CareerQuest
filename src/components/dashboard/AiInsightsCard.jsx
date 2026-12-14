import { ArrowUpRight, Compass, MessageSquare, Sparkles, Target, Video } from 'lucide-react';
import { useCareerQuest } from '../../hooks/useCareerQuest';
import { Button } from '../ui/Button';

const COACH_ACTIONS = [
  {
    id: 'strategy',
    label: 'Review my application strategy',
    description: 'Assess conversion across your current pipeline and weekly cadence.',
    icon: Target,
    prompt: 'Review my application strategy based on my current pipeline and response rates.',
  },
  {
    id: 'interview',
    label: 'Help me prepare for an interview',
    description: 'Practice technical topics, system design, and behavioral stories.',
    icon: Video,
    prompt: 'Help me prepare for an upcoming interview based on my active roles.',
  },
  {
    id: 'next-step',
    label: 'Identify my next career step',
    description: 'Spot skill gaps, follow-up priorities, and high-leverage actions.',
    icon: Compass,
    prompt: 'Identify my highest-impact next career steps for this week.',
  },
];

export function AiInsightsCard() {
  const { openCoachWithPrompt } = useCareerQuest();

  return (
    <section
      aria-label="AI Career Coach"
      className="rounded-2xl border border-[var(--cq-brand-border)] bg-[var(--cq-surface)] p-5 shadow-[var(--cq-shadow-card)]"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--cq-brand-soft)] text-[var(--cq-brand)] dark:text-[#C4B5FD]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h3 className="cq-section-title">AI Career Coach</h3>
            <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
              Start a guided coaching session using your tracked applications and priorities.
            </p>
          </div>
        </div>

        <Button
          variant="primary"
          size="md"
          leftIcon={<MessageSquare className="h-3.5 w-3.5" />}
          onClick={() => openCoachWithPrompt('')}
        >
          Open Career Coach
        </Button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        {COACH_ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.id}
              type="button"
              onClick={() => openCoachWithPrompt(action.prompt)}
              className="group flex flex-col justify-between rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/65 p-3.5 text-left transition-all hover:border-[var(--cq-brand-border)] hover:bg-[var(--cq-brand-soft)]/50"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--cq-surface)] text-[var(--cq-brand)] shadow-[var(--cq-shadow-xs)] dark:text-[#C4B5FD]">
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 text-[var(--cq-text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--cq-brand)] dark:group-hover:text-[var(--cq-brand-deep)]" />
              </div>

              <div className="mt-3">
                <p className="text-xs font-semibold text-[var(--cq-text)] group-hover:text-[var(--cq-brand-deep)] dark:group-hover:text-[#DDD6FE]">
                  {action.label}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--cq-text-secondary)]">
                  {action.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
