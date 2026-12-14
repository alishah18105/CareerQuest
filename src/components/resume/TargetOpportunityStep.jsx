import {
  AlertTriangle,
  ArrowLeft,
  Briefcase,
  Check,
  FileText,
  Info,
  Loader2,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { GEMINI_AI_CONFIG } from '../../config/aiConfig';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { FieldLabel, Input, Textarea } from '../ui/FormField';
import { StatusBadge } from '../ui/StatusBadge';

const MODES = [
  {
    id: 'tracked',
    title: 'Tracked Application',
    description: 'Import company, role, and job description from your pipeline.',
    icon: Briefcase,
  },
  {
    id: 'manual',
    title: 'Paste Job Description',
    description: 'Evaluate fit against any pasted job posting.',
    icon: Target,
  },
  {
    id: 'general',
    title: 'General Resume Review',
    description: 'Review clarity, skills, and phrasing without a target job.',
    icon: FileText,
  },
];

export function TargetOpportunityStep({
  applications,
  targetMode,
  setTargetMode,
  selectedAppId,
  onSelectApp,
  targetCompany,
  setTargetCompany,
  targetRole,
  setTargetRole,
  jobDescription,
  setJobDescription,
  analyzing,
  error,
  onBack,
  onRunAnalysis,
  onCancelAnalysis,
}) {
  const [appQuery, setAppQuery] = useState('');
  const maxJdChars = GEMINI_AI_CONFIG.limits.maxJobDescriptionChars;

  const filteredApps = useMemo(() => {
    const q = appQuery.trim().toLowerCase();
    if (!q) return applications;
    return applications.filter(
      (app) =>
        (app.company || '').toLowerCase().includes(q) ||
        (app.role || '').toLowerCase().includes(q) ||
        (app.employmentType || '').toLowerCase().includes(q)
    );
  }, [appQuery, applications]);

  const selectedApp = useMemo(
    () => applications.find((a) => a.id === selectedAppId) || null,
    [applications, selectedAppId]
  );

  const canSubmit =
    !analyzing &&
    (targetMode === 'general' || jobDescription.trim().length > 0);

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="cq-section-title">Step 2: Choose Target Opportunity</h2>
          <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
            Match your resume against a tracked role, a pasted posting, or run a general review.
          </p>
        </div>
      </div>

      {/* Three Mode Cards */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-3">
        {MODES.map((mode) => {
          const Icon = mode.icon;
          const isActive = targetMode === mode.id;
          return (
            <button
              key={mode.id}
              type="button"
              disabled={analyzing}
              onClick={() => setTargetMode(mode.id)}
              className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                isActive
                  ? 'border-[var(--cq-brand)] bg-[var(--cq-brand-soft)]/70 ring-1 ring-[var(--cq-brand-border)]'
                  : 'border-[var(--cq-border)] bg-[var(--cq-surface)] hover:border-[var(--cq-brand-border)] hover:bg-[var(--cq-elevated)]/60'
              }`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  isActive
                    ? 'bg-[var(--cq-brand)] text-white'
                    : 'bg-[var(--cq-elevated)] text-[var(--cq-text-secondary)]'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--cq-text)]">{mode.title}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-[var(--cq-text-secondary)]">
                  {mode.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Mode A: Tracked Application Selector */}
      {targetMode === 'tracked' && (
        <div className="mt-4 space-y-3 rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FieldLabel htmlFor="tracked-app-search">
              Select Tracked Job Application ({applications.length})
            </FieldLabel>
          </div>

          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--cq-text-muted)]"
            />
            <input
              id="tracked-app-search"
              type="search"
              value={appQuery}
              onChange={(e) => setAppQuery(e.target.value)}
              placeholder="Search by company, job title, or employment type..."
              className="h-9 w-full rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] pr-3 pl-8 text-xs text-[var(--cq-text)] placeholder:text-[var(--cq-text-muted)] outline-none focus:border-[var(--cq-brand)]"
            />
          </div>

          <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
            {filteredApps.length === 0 ? (
              <p className="py-4 text-center text-xs text-[var(--cq-text-muted)]">
                {applications.length === 0
                  ? 'No tracked applications yet. Switch to "Paste Job Description" or add one in Applications.'
                  : 'No matching applications found.'}
              </p>
            ) : (
              filteredApps.map((app) => {
                const isSelected = app.id === selectedAppId;
                return (
                  <button
                    key={app.id}
                    type="button"
                    disabled={analyzing}
                    onClick={() => onSelectApp(app)}
                    className={`flex w-full items-start justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                      isSelected
                        ? 'border-[var(--cq-brand)] bg-[var(--cq-surface)] ring-1 ring-[var(--cq-brand-border)]'
                        : 'border-[var(--cq-border)] bg-[var(--cq-surface)]/80 hover:border-[var(--cq-brand-border)]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold text-[var(--cq-text)]">
                          {app.company}
                        </span>
                        <span className="text-[11px] text-[var(--cq-text-muted)]">·</span>
                        <span className="text-xs font-medium text-[var(--cq-text-secondary)]">
                          {app.role}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[var(--cq-text-muted)]">
                        {app.employmentType || 'Full-time'} · {app.arrangement || 'Remote'}
                        {app.description
                          ? ` · ${app.description.slice(0, 85)}${app.description.length > 85 ? '…' : ''}`
                          : ' · No saved job description (editable below)'}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <StatusBadge status={app.status} size="sm" />
                      {isSelected && <Check className="h-4 w-4 text-[var(--cq-brand)]" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {selectedApp && (
            <div className="pt-1">
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="tracked-jd-editor" required>
                  Job Description for {selectedApp.company} (editable before analysis)
                </FieldLabel>
                <span className="text-[11px] tabular-nums text-[var(--cq-text-muted)]">
                  {jobDescription.length}/{maxJdChars}
                </span>
              </div>
              <Textarea
                id="tracked-jd-editor"
                rows={5}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste or refine the job description for this opportunity..."
              />
            </div>
          )}
        </div>
      )}

      {/* Mode B: Manual Job Description */}
      {targetMode === 'manual' && (
        <div className="mt-4 space-y-3 rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/40 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="manual-company">Target Company (optional)</FieldLabel>
              <Input
                id="manual-company"
                value={targetCompany}
                onChange={(e) => setTargetCompany(e.target.value)}
                placeholder="e.g., Stripe"
              />
            </div>
            <div>
              <FieldLabel htmlFor="manual-role">Target Job Title (optional)</FieldLabel>
              <Input
                id="manual-role"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g., Frontend Engineer"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <FieldLabel htmlFor="manual-jd" required>
                Target Job Description
              </FieldLabel>
              <span className="text-[11px] tabular-nums text-[var(--cq-text-muted)]">
                {jobDescription.length}/{maxJdChars}
              </span>
            </div>
            <Textarea
              id="manual-jd"
              rows={6}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the responsibilities, required skills, and qualifications from the posting..."
            />
          </div>
        </div>
      )}

      {/* Mode C: General Resume Review */}
      {targetMode === 'general' && (
        <div className="mt-4 space-y-3 rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/40 p-4">
          <div>
            <FieldLabel htmlFor="general-role">Optional Career Direction</FieldLabel>
            <Input
              id="general-role"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g., Full-Stack Software Engineer"
            />
          </div>
          <p className="text-xs leading-relaxed text-[var(--cq-text-secondary)]">
            General Resume Review evaluates structure, readability, skill presentation, keyword
            clarity, and bullet strength without calculating a misleading job compatibility score.
          </p>
        </div>
      )}

      {/* Privacy Notice */}
      <div className="mt-4 flex items-start gap-2 rounded-xl border border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)]/50 px-3.5 py-2.5 text-[11px] leading-relaxed text-[var(--cq-text)]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--cq-brand)]" />
        <span>
          Resumes and job descriptions are sent to Google Gemini AI (an external service) for
          evaluation. Original files and full resume text are never persisted to Firestore.
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[var(--cq-error-border)] bg-[var(--cq-error-soft)] px-3.5 py-2.5 text-xs text-[var(--cq-error)]"
        >
          <div className="flex min-w-0 flex-1 items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="break-words">{error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onRunAnalysis}
            disabled={!canSubmit}
          >
            Retry
          </Button>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--cq-border)] pt-4">
        <Button
          variant="outline"
          size="md"
          leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
          onClick={onBack}
          disabled={analyzing}
        >
          Back to Resume
        </Button>

        <div className="flex items-center gap-2">
          {analyzing && (
            <Button variant="outline" size="md" onClick={onCancelAnalysis}>
              Cancel
            </Button>
          )}
          <Button
            variant="primary"
            size="md"
            disabled={!canSubmit}
            onClick={onRunAnalysis}
            leftIcon={
              analyzing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )
            }
          >
            {analyzing
              ? 'Analyzing with Gemini...'
              : targetMode === 'general'
                ? 'Run General Review'
                : 'Analyze Resume Match'}
          </Button>
        </div>
      </div>
    </Card>
  );
}
