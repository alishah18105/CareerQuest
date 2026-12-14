import {
  AlertTriangle,
  Bookmark,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Download,
  FileText,
  Info,
  Layers,
  Loader2,
  RefreshCw,
  Sparkles,
  Tag,
  Wand2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  RESUME_IMPROVEMENT_TOOLS,
  classifyGeminiError,
  formatGeminiError,
  improveResumeSectionWithGemini,
  isAbortError,
} from '../../services/geminiAiService';
import {
  buildResumeReportContent,
  downloadResumePdfReport,
  formatReportPlainTextSummary,
} from '../../services/resumePdfReport';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { FieldLabel, Input, Textarea } from '../ui/FormField';

const RESULT_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'skills', label: 'Skills & Keywords' },
  { id: 'improvements', label: 'Resume Improvements' },
  { id: 'recommendations', label: 'Recommendations' },
];

function CircularScoreGauge({ score }) {
  const clamped = Math.min(100, Math.max(0, Number(score) || 0));
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
      <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
        <circle
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke="var(--cq-border)"
          strokeWidth="8"
        />
        <circle
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke="var(--cq-brand)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-xl font-bold tabular-nums text-[var(--cq-text)]">
          {clamped}%
        </span>
        <span className="text-[10px] font-medium text-[var(--cq-text-muted)]">Estimate</span>
      </div>
    </div>
  );
}

export function ResumeAnalysisResults({
  report,
  resumeTextHint = '',
  jobDescriptionHint = '',
  onSaveReport,
  canSaveToHistory,
  alreadySavedId,
  isGuestMode = false,
  onMarkAiVerified,
  onMarkAiError,
  showToast,
  onRunAnother,
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  // Explicit Save State
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveTitle, setSaveTitle] = useState('');
  const [savingReport, setSavingReport] = useState(false);

  // AI Improvement Tool State
  const [selectedToolId, setSelectedToolId] = useState(RESUME_IMPROVEMENT_TOOLS[0].id);
  const [snippetInput, setSnippetInput] = useState(() => resumeTextHint.slice(0, 2500));
  const [guidanceInput, setGuidanceInput] = useState('');
  const [improving, setImproving] = useState(false);
  const [improveError, setImproveError] = useState('');
  const [improveResult, setImproveResult] = useState(null);
  const [copiedSuggestion, setCopiedSuggestion] = useState(false);
  const improveAbortRef = useRef(null);

  useEffect(() => {
    return () => {
      improveAbortRef.current?.abort();
    };
  }, []);

  const data = buildResumeReportContent(report);
  const activeTool =
    RESUME_IMPROVEMENT_TOOLS.find((t) => t.id === selectedToolId) || RESUME_IMPROVEMENT_TOOLS[0];

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(formatReportPlainTextSummary(report));
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 1800);
    } catch {
      showToast({ title: 'Could not copy summary', tone: 'amber' });
    }
  };

  const handleDownloadPdf = async () => {
    setExportingPdf(true);
    try {
      await downloadResumePdfReport(report);
      showToast({
        title: 'PDF report downloaded',
        description: 'Generated locally in your browser.',
        tone: 'emerald',
      });
    } catch (err) {
      showToast({
        title: 'PDF export failed',
        description: err?.message || 'Unable to generate PDF report.',
        tone: 'amber',
      });
    } finally {
      setExportingPdf(false);
    }
  };

  const handleOpenSave = () => {
    setSaveTitle(data.reportTitle);
    setSaveOpen(true);
  };

  const handleConfirmSave = async (e) => {
    e.preventDefault();
    if (!saveTitle.trim() || savingReport) return;
    setSavingReport(true);
    try {
      await onSaveReport({
        title: saveTitle.trim(),
        resumeDisplayName: data.resumeDisplayName,
        targetCompany: data.targetCompany,
        targetRole: data.targetRole,
        associatedAppId: report?.associatedAppId || '',
        analysisType: data.analysisType,
        modelUsed: data.modelUsed,
        results: report.results || report,
      });
      setSaveOpen(false);
    } finally {
      setSavingReport(false);
    }
  };

  const handleRunImprovement = async () => {
    if (isGuestMode) {
      setImproveError('');
      setImproveResult({
        suggestedText:
          'Architected accessible React checkout modules with strict keyboard navigation, explicit validation feedback, and resilient idempotent submission states.',
        rationale:
          'Prerecorded demonstration suggestion tightening action verbs and architectural clarity without fabricating metrics.',
        keyChanges: [
          'Replaced passive phrasing with strong engineering ownership verbs',
          'Highlighted concrete accessibility and state resilience concepts',
        ],
        verificationNote:
          'Demo Preview only — create an account to tailor your own resume text with live Gemini AI.',
        originalText: snippetInput.trim() || 'Sample engineering bullet',
        modelUsed: 'Demo Sample (Prerecorded)',
        toolLabel: activeTool.label,
      });
      return;
    }

    improveAbortRef.current?.abort();
    const controller = new AbortController();
    improveAbortRef.current = controller;

    setImproveError('');
    setImproving(true);
    try {
      const res = await improveResumeSectionWithGemini({
        toolId: selectedToolId,
        content: snippetInput,
        targetRole: data.targetRole || data.targetOpportunity,
        jobDescription: jobDescriptionHint,
        userGuidance: guidanceInput,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      onMarkAiVerified(res.modelUsed);
      setImproveResult({
        ...res.improvement,
        originalText: snippetInput.trim(),
        modelUsed: res.modelUsed,
        toolLabel: activeTool.label,
      });
    } catch (err) {
      if (isAbortError(err) || controller.signal.aborted) return;
      const classified = classifyGeminiError(err);
      onMarkAiError(classified.category);
      setImproveError(formatGeminiError(classified));
    } finally {
      if (improveAbortRef.current === controller) {
        improveAbortRef.current = null;
        setImproving(false);
      }
    }
  };

  const handleCopySuggestion = async () => {
    if (!improveResult?.suggestedText) return;
    try {
      await navigator.clipboard.writeText(improveResult.suggestedText);
      setCopiedSuggestion(true);
      window.setTimeout(() => setCopiedSuggestion(false), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  return (
    <div className="space-y-4">
      <Card className="p-5 sm:p-6">
        {/* Report Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--cq-border)] pb-4">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--cq-brand-soft)] text-[var(--cq-brand)] dark:text-[#C4B5FD]">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-[var(--cq-text)] break-words">
                {data.reportTitle}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
                Resume: <strong className="font-semibold text-[var(--cq-text)]">{data.resumeDisplayName}</strong>
                {' · '}
                Target: <strong className="font-semibold text-[var(--cq-text)]">{data.targetOpportunity}</strong>
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--cq-text-muted)]">
                Analyzed {data.analysisDateLabel} · {data.modelUsed}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={copiedSummary ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              onClick={handleCopySummary}
            >
              {copiedSummary ? 'Copied' : 'Copy Summary'}
            </Button>

            <Button
              variant="outline"
              size="sm"
              loading={exportingPdf}
              leftIcon={<Download className="h-3.5 w-3.5" />}
              onClick={handleDownloadPdf}
            >
              Download PDF
            </Button>

            {canSaveToHistory && !alreadySavedId && (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Bookmark className="h-3.5 w-3.5" />}
                onClick={handleOpenSave}
              >
                Save Analysis
              </Button>
            )}

            {alreadySavedId && (
              <span className="inline-flex items-center gap-1 rounded-xl border border-[var(--cq-success-border)] bg-[var(--cq-success-soft)] px-2.5 py-1.5 text-xs font-semibold text-[var(--cq-success)]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Saved
              </span>
            )}
          </div>
        </div>

        {/* Explicit Save Prompt with Privacy Notice */}
        {saveOpen && (
          <form
            onSubmit={handleConfirmSave}
            className="mt-4 rounded-2xl border border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)]/50 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <FieldLabel htmlFor="save-report-title" required>
                Report Title
              </FieldLabel>
              <span className="text-[11px] text-[var(--cq-text-secondary)]">
                Saved reports exclude raw PDFs/resume text, but AI findings may contain resume-derived details.
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <Input
                id="save-report-title"
                containerClassName="min-w-[220px] flex-1"
                value={saveTitle}
                maxLength={140}
                onChange={(e) => setSaveTitle(e.target.value)}
                placeholder="e.g., Stripe Frontend Match — Dec 2026"
              />
              <Button type="button" variant="outline" size="sm" onClick={() => setSaveOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={savingReport}>
                Confirm Save
              </Button>
            </div>
          </form>
        )}

        {/* AI Disclaimer Banner */}
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-[var(--cq-warning-border)] bg-[var(--cq-warning-soft)] px-3.5 py-2 text-[11px] text-[var(--cq-warning)]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{data.disclaimer}</span>
        </div>

        {/* Four Organized Tabs */}
        <div
          role="tablist"
          aria-label="Resume analysis sections"
          className="mt-4 flex flex-wrap gap-1.5 border-b border-[var(--cq-border)] pb-3"
        >
          {RESULT_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-[var(--cq-brand)] text-white shadow-[var(--cq-shadow-xs)]'
                    : 'bg-[var(--cq-elevated)] text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {data.compatibilityScore !== null ? (
                <div className="flex items-center gap-4 rounded-2xl border border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)]/50 p-4">
                  <CircularScoreGauge score={data.compatibilityScore} />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]">
                      AI-Estimated Job Compatibility
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--cq-text-secondary)]">
                      Estimated alignment between your resume evidence and this posting (not an
                      official employer ATS score).
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-2xl border border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)]/50 p-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--cq-brand)] text-white">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]">
                      General Resume Review
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--cq-text-secondary)]">
                      Standalone quality and presentation evaluation without a job match score.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/60 p-4">
                <div>
                  <p className="text-xs font-medium text-[var(--cq-text-secondary)]">
                    Documented Skill Evidence
                  </p>
                  <p className="font-display mt-1 text-2xl font-bold tabular-nums text-[var(--cq-text)]">
                    {data.matchingSkills.length} documented
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--cq-text-muted)]">
                    {data.missingSkills.length} areas to clarify or add evidence
                  </p>
                </div>
                <Layers className="h-7 w-7 shrink-0 text-[var(--cq-brand)] opacity-80" />
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/50 p-4">
              <h3 className="text-xs font-semibold tracking-wider uppercase text-[var(--cq-text-muted)]">
                Executive Summary
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--cq-text)] sm:text-[13px]">
                {data.summary}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-3.5">
                <p className="text-xs font-semibold text-[var(--cq-text)]">Resume Readability</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--cq-text-secondary)]">
                  {data.readabilityAssessment}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-3.5">
                <p className="text-xs font-semibold text-[var(--cq-text)]">Experience Alignment</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--cq-text-secondary)]">
                  {data.experienceAlignment}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-3.5">
                <p className="text-xs font-semibold text-[var(--cq-text)]">Keyword Relevance</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--cq-text-secondary)]">
                  {data.keywordRelevance}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Skills & Keywords */}
        {activeTab === 'skills' && (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-[var(--cq-success-border)] bg-[var(--cq-success-soft)]/50 p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cq-success)]">
                  <CheckCircle2 className="h-4 w-4" />
                  Explicitly Documented Skills ({data.matchingSkills.length})
                </div>
                <p className="mt-0.5 text-[11px] text-[var(--cq-text-secondary)]">
                  Directly observed in your resume text.
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {data.matchingSkills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-[var(--cq-success-border)] bg-[var(--cq-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--cq-success)]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--cq-warning-border)] bg-[var(--cq-warning-soft)]/50 p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cq-warning)]">
                  <AlertTriangle className="h-4 w-4" />
                  Missing or Weakly Demonstrated ({data.missingSkills.length})
                </div>
                <p className="mt-0.5 text-[11px] text-[var(--cq-text-secondary)]">
                  Not yet visible in the resume text — absence here does not mean you lack them.
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {data.missingSkills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-[var(--cq-warning-border)] bg-[var(--cq-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--cq-warning)]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {data.inferredSkills.length > 0 && (
              <div className="rounded-2xl border border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)]/40 p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]">
                  <Sparkles className="h-4 w-4" />
                  AI-Inferred Competencies ({data.inferredSkills.length})
                </div>
                <p className="mt-0.5 text-[11px] text-[var(--cq-text-secondary)]">
                  Inferred from project context rather than explicitly named — consider naming these
                  explicitly if accurate.
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {data.inferredSkills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-[var(--cq-brand-border)] bg-[var(--cq-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-[var(--cq-border)] p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cq-text)]">
                  <Tag className="h-3.5 w-3.5 text-[var(--cq-brand)]" />
                  Relevant Keywords
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {data.relevantKeywords.length > 0 ? (
                    data.relevantKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="rounded-lg border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--cq-text-secondary)]"
                      >
                        {kw}
                      </span>
                    ))
                  ) : (
                    <p className="text-xs text-[var(--cq-text-muted)]">
                      {data.keywordRelevance}
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--cq-border)] p-4">
                <p className="text-xs font-semibold text-[var(--cq-text)]">Priority Learning Areas</p>
                {data.priorityLearningAreas.length > 0 ? (
                  <ul className="mt-2.5 space-y-1.5">
                    {data.priorityLearningAreas.map((area, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs text-[var(--cq-text-secondary)]"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--cq-brand)]" />
                        <span>{area}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-[var(--cq-text-secondary)]">
                    {data.experienceAlignment}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Resume Improvements + AI Improvement Tools */}
        {activeTab === 'improvements' && (
          <div className="mt-4 space-y-5">
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold tracking-wider uppercase text-[var(--cq-text-muted)]">
                Prioritized Improvement Suggestions
              </h3>
              {data.improvementSuggestions.map((rec, idx) => (
                <div
                  key={`${rec.title}-${idx}`}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/50 p-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--cq-text)]">{rec.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--cq-text-secondary)]">
                      {rec.detail}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                      rec.impact === 'High'
                        ? 'bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]'
                        : rec.impact === 'Medium'
                          ? 'bg-[var(--cq-warning-soft)] text-[var(--cq-warning)]'
                          : 'bg-[var(--cq-elevated)] text-[var(--cq-text-secondary)]'
                    }`}
                  >
                    {rec.impact} Impact
                  </span>
                </div>
              ))}
            </div>

            {/* Interactive AI Resume Improvement Workbench */}
            <div className="rounded-2xl border border-[var(--cq-brand-border)] bg-[var(--cq-elevated)]/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Wand2 className="h-4 w-4 text-[var(--cq-brand)]" />
                  <h3 className="font-display text-sm font-bold text-[var(--cq-text)]">
                    AI Resume Improvement Tools
                  </h3>
                </div>
                <span className="text-[11px] font-medium text-[var(--cq-text-secondary)]">
                  Never invents experience, skills, or metrics
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {RESUME_IMPROVEMENT_TOOLS.map((tool) => {
                  const active = tool.id === selectedToolId;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      disabled={improving}
                      onClick={() => {
                        setSelectedToolId(tool.id);
                        setImproveError('');
                      }}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                        active
                          ? 'border-[var(--cq-brand)] bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]'
                          : 'border-[var(--cq-border)] bg-[var(--cq-surface)] text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
                      }`}
                    >
                      {tool.label}
                    </button>
                  );
                })}
              </div>

              <p className="mt-2.5 text-xs text-[var(--cq-text-secondary)]">
                {activeTool.description}
              </p>

              <div className="mt-3 space-y-2.5">
                <div>
                  <FieldLabel htmlFor="improve-snippet" required>
                    Resume Content to Improve
                  </FieldLabel>
                  <Textarea
                    id="improve-snippet"
                    rows={4}
                    value={snippetInput}
                    onChange={(e) => setSnippetInput(e.target.value)}
                    placeholder={activeTool.placeholder}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="improve-guidance">Optional Direction</FieldLabel>
                  <Input
                    id="improve-guidance"
                    value={guidanceInput}
                    onChange={(e) => setGuidanceInput(e.target.value)}
                    placeholder="e.g., Keep under 3 concise bullets focused on React performance"
                  />
                </div>

                {improveError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-[var(--cq-error-border)] bg-[var(--cq-error-soft)] px-3 py-2 text-xs text-[var(--cq-error)]"
                  >
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{improveError}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2">
                  {improving && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => improveAbortRef.current?.abort()}
                    >
                      Cancel
                    </Button>
                  )}
                  <Button
                    variant="primary"
                    size="sm"
                    loading={improving}
                    disabled={!snippetInput.trim() || improving}
                    leftIcon={improving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                    onClick={handleRunImprovement}
                  >
                    {improving ? 'Generating...' : 'Generate Improved Version'}
                  </Button>
                </div>
              </div>

              {improveResult && (
                <div className="mt-4 space-y-3 border-t border-[var(--cq-border)] pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--cq-text)]">
                      {improveResult.toolLabel} · {improveResult.modelUsed}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={copiedSuggestion ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                        onClick={handleCopySuggestion}
                      >
                        {copiedSuggestion ? 'Copied' : 'Copy Suggested'}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={improving}
                        leftIcon={<RefreshCw className="h-3 w-3" />}
                        onClick={handleRunImprovement}
                      >
                        Regenerate
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-3">
                      <p className="text-[11px] font-semibold uppercase text-[var(--cq-text-muted)]">
                        Original
                      </p>
                      <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-[var(--cq-text-secondary)]">
                        {improveResult.originalText}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--cq-success-border)] bg-[var(--cq-success-soft)]/40 p-3">
                      <p className="text-[11px] font-semibold uppercase text-[var(--cq-success)]">
                        Suggested Revision
                      </p>
                      <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-[var(--cq-text)]">
                        {improveResult.suggestedText}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-3 text-xs">
                    <p className="font-semibold text-[var(--cq-text)]">Why this works</p>
                    <p className="mt-1 text-[var(--cq-text-secondary)]">{improveResult.rationale}</p>
                    {improveResult.keyChanges?.length > 0 && (
                      <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[11px] text-[var(--cq-text-secondary)]">
                        {improveResult.keyChanges.map((c, idx) => (
                          <li key={idx}>{c}</li>
                        ))}
                      </ul>
                    )}
                    <p className="mt-2 text-[11px] text-[var(--cq-warning)]">
                      {improveResult.verificationNote}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 4: Recommendations */}
        {activeTab === 'recommendations' && (
          <div className="mt-4 space-y-4">
            <div className="rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/40 p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-[var(--cq-brand)] dark:text-[#C4B5FD]">
                <Compass className="h-3.5 w-3.5" />
                Personalized Next Steps
              </h3>
              <ul className="mt-3 space-y-2.5">
                {data.personalizedRecommendations.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-3 text-xs leading-relaxed text-[var(--cq-text)]"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--cq-brand-soft)] text-[10px] font-bold text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]">
                      {idx + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button variant="outline" size="sm" onClick={onRunAnother}>
                Adjust Inputs &amp; Re-analyze
              </Button>
              <Button
                variant="primary"
                size="sm"
                loading={exportingPdf}
                leftIcon={<Download className="h-3.5 w-3.5" />}
                onClick={handleDownloadPdf}
              >
                Download PDF Report
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
