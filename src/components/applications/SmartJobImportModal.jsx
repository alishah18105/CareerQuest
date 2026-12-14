import {
  AlertTriangle,
  ArrowLeft,
  Briefcase,
  Building2,
  CheckCircle2,
  Link2,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  APPLICATION_SOURCES,
  EMPLOYMENT_TYPES,
  PIPELINE_STAGES,
  PRIORITY_LEVELS,
  WORK_ARRANGEMENTS,
} from '../../data/mockApplications';
import { useCareerQuest } from '../../hooks/useCareerQuest';
import {
  classifyGeminiError,
  detectPotentialDuplicates,
  extractJobPostingWithGemini,
  formatGeminiError,
  isAbortError,
  mapImportedJobToApplicationPayload,
} from '../../services/geminiAiService';
import { buildGuestSmartImportSample } from '../../services/guestDemoService';
import { Button } from '../ui/Button';
import { FieldLabel, Input, Select, Textarea } from '../ui/FormField';
import { Modal } from '../ui/Modal';

function SmartImportBody({
  isGuestMode,
  applications,
  addApplication,
  setSelectedApplicationId,
  markAiVerified,
  markAiError,
  showToast,
  onClose,
}) {
  const [step, setStep] = useState('input'); // 'input' | 'review'
  const [rawText, setRawText] = useState('');
  const [sourceUrlHint, setSourceUrlHint] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState('');
  const [modelUsed, setModelUsed] = useState('');

  const [reviewed, setReviewed] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState('saved');
  const [saving, setSaving] = useState(false);

  const abortRef = useRef(null);
  const seqRef = useRef(0);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const duplicateMatches = useMemo(() => {
    if (!reviewed) return [];
    return detectPotentialDuplicates(reviewed, applications);
  }, [applications, reviewed]);

  const handleCancelExtraction = () => {
    seqRef.current += 1;
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setExtracting(false);
  };

  const handleExtract = async () => {
    setError('');
    if (isGuestMode) {
      const sample = buildGuestSmartImportSample();
      setReviewed({
        ...sample,
        jobUrl: sourceUrlHint.trim() || sample.jobUrl,
        priority: 'Medium',
      });
      setSelectedStatus('saved');
      setModelUsed('Demo Sample (Prerecorded)');
      setStep('review');
      return;
    }

    if (!rawText.trim()) {
      setError('Paste a job description or posting text to extract details.');
      return;
    }
    if (extracting) return;

    handleCancelExtraction();
    const seq = ++seqRef.current;
    const controller = new AbortController();
    abortRef.current = controller;
    setExtracting(true);

    try {
      const res = await extractJobPostingWithGemini({
        rawText,
        sourceUrlHint,
        signal: controller.signal,
      });

      if (controller.signal.aborted || seqRef.current !== seq) return;

      markAiVerified(res.modelUsed);
      setModelUsed(res.modelUsed);
      setReviewed({
        ...res.extracted,
        priority: 'Medium',
      });
      setSelectedStatus('saved');
      setStep('review');
    } catch (err) {
      if (isAbortError(err) || controller.signal.aborted || seqRef.current !== seq) return;
      const classified = classifyGeminiError(err);
      markAiError(classified.category);
      setError(formatGeminiError(classified));
    } finally {
      if (seqRef.current === seq) {
        abortRef.current = null;
        setExtracting(false);
      }
    }
  };

  const handleSaveImported = async (e) => {
    e.preventDefault();
    if (!reviewed) return;
    if (!reviewed.company?.trim() || !reviewed.role?.trim()) {
      setError('Company name and job title are required before saving.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const payload = mapImportedJobToApplicationPayload(reviewed, { status: selectedStatus });
      await addApplication(payload);
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to save imported opportunity.');
    } finally {
      setSaving(false);
    }
  };

  if (step === 'input') {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)]/45 p-3 text-xs text-[var(--cq-text-secondary)]">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cq-brand)] dark:text-[#C4B5FD]" />
            <div className="space-y-1">
              <p className="font-semibold text-[var(--cq-text)]">
                {isGuestMode
                  ? 'Guest Demo Preview (Prerecorded Extraction)'
                  : 'Secure AI Extraction · Review Before Saving'}
              </p>
              <p>
                {isGuestMode
                  ? 'Live Gemini AI calls are disabled in Guest Demo Mode. Click below to preview a sample extracted job posting.'
                  : 'Paste job text from LinkedIn, Wellfound, Indeed, or a company page. Missing fields stay empty, URLs are not scraped, and saved defaults to Saved.'}
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--cq-error-border)] bg-[var(--cq-error-soft)] px-3.5 py-2.5 text-xs text-[var(--cq-error)]"
          >
            <span className="font-medium">{error}</span>
            {!extracting && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleExtract}
                leftIcon={<RefreshCw className="h-3 w-3" />}
              >
                Retry
              </Button>
            )}
          </div>
        )}

        <div>
          <FieldLabel htmlFor="import-job-url">
            Job Posting URL{' '}
            <span className="font-normal text-[var(--cq-text-muted)]">(optional reference)</span>
          </FieldLabel>
          <Input
            id="import-job-url"
            type="url"
            icon={<Link2 className="h-3.5 w-3.5" />}
            value={sourceUrlHint}
            onChange={(e) => setSourceUrlHint(e.target.value)}
            placeholder="https://www.linkedin.com/jobs/view/..."
            disabled={extracting}
          />
        </div>

        <div>
          <FieldLabel htmlFor="import-job-text" required={!isGuestMode}>
            Job Description / Posting Text
          </FieldLabel>
          <Textarea
            id="import-job-text"
            rows={8}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            disabled={extracting}
            placeholder={
              isGuestMode
                ? 'Optional in Demo Mode — click Load Sample Extraction below to preview structured review.'
                : 'Paste the full job title, company, requirements, compensation, and deadline...'
            }
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cq-border)] pt-4">
          {extracting ? (
            <div className="flex items-center gap-2 text-xs text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Extracting structured fields with Gemini...</span>
            </div>
          ) : (
            <span className="text-[11px] text-[var(--cq-text-muted)]">
              Duplicate applications are checked automatically before saving.
            </span>
          )}

          <div className="flex items-center gap-2">
            {extracting ? (
              <Button type="button" variant="outline" onClick={handleCancelExtraction} leftIcon={<X className="h-3.5 w-3.5" />}>
                Cancel Request
              </Button>
            ) : (
              <Button type="button" variant="outline" onClick={onClose}>
                Close
              </Button>
            )}
            <Button
              type="button"
              onClick={handleExtract}
              loading={extracting}
              leftIcon={!extracting ? <Sparkles className="h-3.5 w-3.5" /> : null}
            >
              {isGuestMode ? 'Load Sample Extraction' : 'Extract Job Details'}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSaveImported} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-3.5 py-2.5 text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--cq-text)]">
          <CheckCircle2 className="h-4 w-4 text-[var(--cq-success)]" />
          Review &amp; edit extracted fields before saving ({modelUsed || 'Gemini'})
        </span>
        <button
          type="button"
          onClick={() => {
            setStep('input');
            setError('');
          }}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--cq-brand)] hover:underline dark:text-[#C4B5FD]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Paste
        </button>
      </div>

      {duplicateMatches.length > 0 && (
        <div
          role="status"
          className="rounded-xl border border-[var(--cq-warning-border)] bg-[var(--cq-warning-soft)] p-3 text-xs text-[var(--cq-warning)]"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-semibold">
                Possible duplicate application{duplicateMatches.length > 1 ? 's' : ''} detected
              </p>
              <div className="space-y-1">
                {duplicateMatches.slice(0, 3).map((m) => (
                  <div key={m.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="truncate">
                      {m.company} — {m.role} ({m.reason})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedApplicationId(m.id);
                        showToast({
                          title: `Opened ${m.company}`,
                          description: 'Reviewing existing tracked application.',
                          tone: 'indigo',
                        });
                      }}
                      className="font-semibold underline"
                    >
                      Inspect existing
                    </button>
                  </div>
                ))}
              </div>
              <p className="text-[11px] opacity-90">
                You can still save if this is a separate opening or team.
              </p>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--cq-error-border)] bg-[var(--cq-error-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--cq-error)]"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <FieldLabel htmlFor="imp-company" required>
            Company Name
          </FieldLabel>
          <Input
            id="imp-company"
            icon={<Building2 className="h-3.5 w-3.5" />}
            value={reviewed?.company || ''}
            onChange={(e) => setReviewed((r) => ({ ...r, company: e.target.value }))}
            placeholder="Required"
          />
        </div>

        <div>
          <FieldLabel htmlFor="imp-role" required>
            Job Title
          </FieldLabel>
          <Input
            id="imp-role"
            icon={<Briefcase className="h-3.5 w-3.5" />}
            value={reviewed?.role || ''}
            onChange={(e) => setReviewed((r) => ({ ...r, role: e.target.value }))}
            placeholder="Required"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <FieldLabel htmlFor="imp-status">Initial Status</FieldLabel>
          <Select
            id="imp-status"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            {PIPELINE_STAGES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <FieldLabel htmlFor="imp-type">Employment Type</FieldLabel>
          <Select
            id="imp-type"
            value={reviewed?.employmentType || ''}
            onChange={(e) => setReviewed((r) => ({ ...r, employmentType: e.target.value }))}
          >
            <option value="">Not specified (defaults Full-time)</option>
            {EMPLOYMENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <FieldLabel htmlFor="imp-arrangement">Work Arrangement</FieldLabel>
          <Select
            id="imp-arrangement"
            value={reviewed?.arrangement || ''}
            onChange={(e) => setReviewed((r) => ({ ...r, arrangement: e.target.value }))}
          >
            <option value="">Not specified (defaults Remote)</option>
            {WORK_ARRANGEMENTS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <FieldLabel htmlFor="imp-location">Location</FieldLabel>
          <Input
            id="imp-location"
            value={reviewed?.location || ''}
            onChange={(e) => setReviewed((r) => ({ ...r, location: e.target.value }))}
            placeholder="Not specified"
          />
        </div>

        <div>
          <FieldLabel htmlFor="imp-salary">Salary / Compensation</FieldLabel>
          <Input
            id="imp-salary"
            value={reviewed?.salary || ''}
            onChange={(e) => setReviewed((r) => ({ ...r, salary: e.target.value }))}
            placeholder="Not specified"
          />
        </div>

        <div>
          <FieldLabel htmlFor="imp-currency">Currency</FieldLabel>
          <Input
            id="imp-currency"
            value={reviewed?.currency || ''}
            onChange={(e) => setReviewed((r) => ({ ...r, currency: e.target.value }))}
            placeholder="e.g., USD"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <FieldLabel htmlFor="imp-deadline">Application Deadline</FieldLabel>
          <Input
            id="imp-deadline"
            type="date"
            value={reviewed?.deadlineDate || ''}
            onChange={(e) => setReviewed((r) => ({ ...r, deadlineDate: e.target.value }))}
          />
        </div>

        <div>
          <FieldLabel htmlFor="imp-source">Source</FieldLabel>
          <Select
            id="imp-source"
            value={reviewed?.source || ''}
            onChange={(e) => setReviewed((r) => ({ ...r, source: e.target.value }))}
          >
            <option value="">Not specified (Other)</option>
            {APPLICATION_SOURCES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <FieldLabel htmlFor="imp-priority">Priority</FieldLabel>
          <Select
            id="imp-priority"
            value={reviewed?.priority || 'Medium'}
            onChange={(e) => setReviewed((r) => ({ ...r, priority: e.target.value }))}
          >
            {PRIORITY_LEVELS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <FieldLabel htmlFor="imp-url">Job Posting URL</FieldLabel>
          <Input
            id="imp-url"
            type="url"
            value={reviewed?.jobUrl || ''}
            onChange={(e) => setReviewed((r) => ({ ...r, jobUrl: e.target.value }))}
            placeholder="https://..."
          />
        </div>

        <div>
          <FieldLabel htmlFor="imp-exp">Experience Requirements</FieldLabel>
          <Input
            id="imp-exp"
            value={reviewed?.experienceRequirements || ''}
            onChange={(e) =>
              setReviewed((r) => ({ ...r, experienceRequirements: e.target.value }))
            }
            placeholder="Not specified"
          />
        </div>
      </div>

      {(reviewed?.requiredSkills?.length > 0 || reviewed?.preferredSkills?.length > 0) && (
        <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/60 p-3 space-y-2">
          {reviewed.requiredSkills?.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold text-[var(--cq-text-secondary)]">
                Required Skills
              </p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {reviewed.requiredSkills.map((sk) => (
                  <span
                    key={sk}
                    className="rounded-md border border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>
          )}
          {reviewed.preferredSkills?.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold text-[var(--cq-text-secondary)]">
                Preferred Skills
              </p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {reviewed.preferredSkills.map((sk) => (
                  <span
                    key={sk}
                    className="rounded-md border border-[var(--cq-border)] bg-[var(--cq-surface)] px-2 py-0.5 text-[11px] text-[var(--cq-text-secondary)]"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div>
        <FieldLabel htmlFor="imp-desc">Role Summary / Description</FieldLabel>
        <Textarea
          id="imp-desc"
          rows={4}
          value={reviewed?.description || ''}
          onChange={(e) => setReviewed((r) => ({ ...r, description: e.target.value }))}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cq-border)] pt-4">
        <span className="text-[11px] text-[var(--cq-text-secondary)]">
          Defaults to <strong>Saved</strong> unless you confirm another status above.
        </span>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Save Opportunity
          </Button>
        </div>
      </div>
    </form>
  );
}

export function SmartJobImportModal() {
  const {
    isImportModalOpen,
    closeImportModal,
    isGuestMode,
    applications,
    addApplication,
    setSelectedApplicationId,
    markAiVerified,
    markAiError,
    showToast,
  } = useCareerQuest();

  return (
    <Modal
      isOpen={isImportModalOpen}
      onClose={closeImportModal}
      title="Import Job with AI"
      subtitle="Paste a job posting to extract structured opportunity details cleanly"
      maxWidth="max-w-2xl"
    >
      {isImportModalOpen && (
        <SmartImportBody
          isGuestMode={isGuestMode}
          applications={applications}
          addApplication={addApplication}
          setSelectedApplicationId={setSelectedApplicationId}
          markAiVerified={markAiVerified}
          markAiError={markAiError}
          showToast={showToast}
          onClose={closeImportModal}
        />
      )}
    </Modal>
  );
}
