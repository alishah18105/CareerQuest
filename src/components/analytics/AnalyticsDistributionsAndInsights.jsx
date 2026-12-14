import { useReducedMotion } from 'framer-motion';
import { Lightbulb, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Modal } from '../ui/Modal';

function DistTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  return (
    <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-2.5 text-xs shadow-[var(--cq-shadow-overlay)]">
      <p className="font-semibold text-[var(--cq-text)]">{item?.name}</p>
      <p className="mt-0.5 tabular-nums text-[var(--cq-text-secondary)]">
        {item?.value} ({item?.pct}%)
      </p>
    </div>
  );
}

function DistributionCard({ title, items }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <Card className="p-4">
      <h3 className="cq-card-title">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-6 text-xs text-[var(--cq-text-muted)]">No matching records.</p>
      ) : (
        <div className="mt-3 flex flex-col items-center gap-3 sm:flex-row">
          <div className="h-32 w-32 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={items}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={34}
                  outerRadius={54}
                  paddingAngle={3}
                  isAnimationActive={!prefersReducedMotion}
                >
                  {items.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<DistTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            {items.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="flex min-w-0 items-center gap-2 text-[var(--cq-text-secondary)]">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate">{item.name}</span>
                </span>
                <span className="shrink-0 font-semibold tabular-nums text-[var(--cq-text)]">
                  {item.value} ({item.pct}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

const INSIGHT_STYLES = {
  warning: 'border-[var(--cq-warning-border)] bg-[var(--cq-warning-soft)]/50',
  success: 'border-[var(--cq-success-border)] bg-[var(--cq-success-soft)]/50',
  info: 'border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)]/50',
  neutral: 'border-[var(--cq-border)] bg-[var(--cq-elevated)]/60',
};

export function AnalyticsDistributionsAndInsights({
  distributions,
  insights,
  coachPromptPreview,
  onSendToCoach,
}) {
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  return (
    <div className="space-y-4">
      {/* Three Compact Distribution Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <DistributionCard title="Employment Type" items={distributions.employmentTypes} />
        <DistributionCard title="Work Arrangement" items={distributions.arrangements} />
        <DistributionCard title="Current Application Status" items={distributions.statuses} />
      </div>

      {/* Deterministic Actionable Insights + Review-First AI Coach Action */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--cq-brand-soft)] text-[var(--cq-brand)] dark:text-[#C4B5FD]">
              <Lightbulb className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="cq-section-title">Actionable Career Insights</h3>
                <span className="rounded-md border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2 py-0.5 text-[10px] font-semibold text-[var(--cq-text-secondary)]">
                  Computed from your data
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
                Deterministic findings derived from your live metrics — no automated AI calls are
                triggered on load.
              </p>
            </div>
          </div>

          <Button
            variant="primary"
            size="sm"
            leftIcon={<Sparkles className="h-3.5 w-3.5" />}
            onClick={() => setReviewModalOpen(true)}
          >
            Analyze with AI Career Coach
          </Button>
        </div>

        {insights.length === 0 ? (
          <p className="mt-4 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/40 px-4 py-3 text-xs text-[var(--cq-text-secondary)]">
            Track additional submissions, response updates, or scheduled follow-ups to unlock
            automated pattern highlights.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {insights.map((item) => (
              <div
                key={item.id}
                className={`rounded-xl border p-3.5 ${
                  INSIGHT_STYLES[item.tone] || INSIGHT_STYLES.neutral
                }`}
              >
                <p className="text-xs font-semibold text-[var(--cq-text)]">{item.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--cq-text-secondary)]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Review Analytics Context Modal Before Sending to Gemini */}
      <Modal
        isOpen={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        title="Review Analytics Context for AI Career Coach"
        subtitle="Only anonymized summary metrics below will be sent to Google Gemini. Personal notes, recruiter contacts, and user identifiers are excluded."
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] p-3.5 font-mono text-[11px] leading-relaxed text-[var(--cq-text)]">
            {coachPromptPreview}
          </pre>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--cq-border)] pt-3">
            <Button variant="outline" size="sm" onClick={() => setReviewModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Sparkles className="h-3.5 w-3.5" />}
              onClick={() => {
                setReviewModalOpen(false);
                onSendToCoach(coachPromptPreview);
              }}
            >
              Send to AI Career Coach
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
