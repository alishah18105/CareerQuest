import { History, Loader2, Plus, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ResumeAnalysisResults } from '../components/resume/ResumeAnalysisResults';
import { ResumeHistoryDrawer } from '../components/resume/ResumeHistoryDrawer';
import { ResumeStepIndicator } from '../components/resume/ResumeStepIndicator';
import { ResumeUploadStep } from '../components/resume/ResumeUploadStep';
import { TargetOpportunityStep } from '../components/resume/TargetOpportunityStep';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useAuth } from '../hooks/useAuth';
import { useCareerQuest } from '../hooks/useCareerQuest';
import { isAppCheckConfigured } from '../lib/firebase';
import { buildGuestResumeDemoReport } from '../services/guestDemoService';
import {
  analyzeResumeWithGemini,
  classifyGeminiError,
  formatGeminiError,
  isAbortError,
} from '../services/geminiAiService';

export function ResumeLabPage() {
  const { user } = useAuth();
  const {
    isGuestMode,
    applications,
    userProfile,
    showToast,
    aiStatus,
    markAiVerified,
    markAiError,
    resumeAnalyses,
    resumeAnalysesLoading,
    resumeAnalysesError,
    saveResumeAnalysis,
    renameResumeAnalysis,
    deleteResumeAnalysis,
    recordVerifiedResumeActivity,
  } = useCareerQuest();

  const [currentStep, setCurrentStep] = useState(1);
  const [resumeFile, setResumeFile] = useState(null);
  const [resumeText, setResumeText] = useState('');

  const [targetMode, setTargetMode] = useState('tracked'); // 'tracked' | 'manual' | 'general'
  const [selectedAppId, setSelectedAppId] = useState('');
  const [targetCompany, setTargetCompany] = useState('');
  const [targetRole, setTargetRole] = useState(userProfile?.roleTarget || '');
  const [jobDescription, setJobDescription] = useState('');

  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [activeReport, setActiveReport] = useState(null);
  const [savedReportId, setSavedReportId] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const abortRef = useRef(null);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const hasResume = Boolean(resumeFile) || resumeText.trim().length > 0;

  const handleSelectApp = (app) => {
    setSelectedAppId(app.id);
    setTargetCompany(app.company || '');
    setTargetRole(app.role || '');
    setJobDescription(app.description || '');
    setError('');
  };

  const handleCancelAnalysis = () => {
    requestSeqRef.current += 1;
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setAnalyzing(false);
  };

  const handleNewAnalysis = () => {
    handleCancelAnalysis();
    setResumeFile(null);
    setResumeText('');
    setSelectedAppId('');
    setTargetCompany('');
    setTargetRole(userProfile?.roleTarget || '');
    setJobDescription('');
    setError('');
    setActiveReport(null);
    setSavedReportId(null);
    setCurrentStep(1);
  };

  const handleRunAnalysis = async () => {
    if (analyzing) return;

    if (isGuestMode) {
      const sampleReport = buildGuestResumeDemoReport({
        resumeDisplayName: resumeFile?.name || 'Sample_Resume.pdf (Demo)',
        targetMode,
        targetCompany,
        targetRole,
      });
      setActiveReport(sampleReport);
      setSavedReportId(null);
      setCurrentStep(3);
      showToast({
        title: 'Demo sample report loaded',
        description: 'Prerecorded sample output shown (live Gemini AI requires an account).',
        tone: 'indigo',
      });
      return;
    }

    abortRef.current?.abort();
    const requestId = ++requestSeqRef.current;
    const controller = new AbortController();
    abortRef.current = controller;

    const analysisType = targetMode === 'general' ? 'general-review' : 'job-match';

    setError('');
    setAnalyzing(true);
    setSavedReportId(null);

    try {
      const response = await analyzeResumeWithGemini({
        resumeFile,
        resumeText,
        jobDescription: targetMode === 'general' ? '' : jobDescription,
        targetRole: targetRole || userProfile?.roleTarget || '',
        analysisType,
        signal: controller.signal,
      });

      if (controller.signal.aborted || requestSeqRef.current !== requestId) {
        return;
      }

      markAiVerified(response.modelUsed);

      const resumeDisplayName = resumeFile?.name || 'Pasted resume text';
      const companyLabel = targetMode === 'general' ? '' : targetCompany.trim();
      const roleLabel = targetRole.trim();
      const defaultTitle =
        analysisType === 'general-review'
          ? `General Review — ${resumeDisplayName}`
          : companyLabel && roleLabel
            ? `${companyLabel} — ${roleLabel}`
            : companyLabel || roleLabel || `Job Match — ${resumeDisplayName}`;

      recordVerifiedResumeActivity(defaultTitle, response.analyzedAt);

      setActiveReport({
        title: defaultTitle,
        resumeDisplayName,
        targetCompany: companyLabel,
        targetRole: roleLabel,
        associatedAppId: targetMode === 'tracked' ? selectedAppId : '',
        analysisType: response.analysisType,
        modelUsed: response.modelUsed,
        analyzedAtIso: response.analyzedAt,
        results: response.analysis,
      });
      setCurrentStep(3);

      showToast({
        title:
          response.analysis.compatibilityScore !== null
            ? `Estimated Compatibility: ${response.analysis.compatibilityScore}%`
            : 'General resume review complete',
        description: `Completed with ${response.modelUsed}.`,
        tone: 'emerald',
      });
    } catch (err) {
      if (isAbortError(err) || controller.signal.aborted || requestSeqRef.current !== requestId) {
        return;
      }
      const classified = classifyGeminiError(err);
      const msg = formatGeminiError(classified);
      markAiError(classified.category);
      setError(msg);
      showToast({
        title: 'Resume analysis failed',
        description: msg,
        tone: 'amber',
      });
    } finally {
      if (requestSeqRef.current === requestId) {
        abortRef.current = null;
        setAnalyzing(false);
      }
    }
  };

  const handleSaveReport = async (payload) => {
    const created = await saveResumeAnalysis(payload);
    if (created?.id) {
      setSavedReportId(created.id);
      setActiveReport((prev) => (prev ? { ...prev, title: created.title } : prev));
    }
  };

  const handleOpenSavedReport = (saved) => {
    handleCancelAnalysis();
    setError('');
    setActiveReport(saved);
    setSavedReportId(saved.id);
    setCurrentStep(3);
  };

  return (
    <div className="min-w-0 space-y-4">
      {/* Compact Workspace Header */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="cq-section-title">Resume Lab</h2>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                  isGuestMode
                    ? 'border-[var(--cq-warning-border)] bg-[var(--cq-warning-soft)] text-[var(--cq-warning)]'
                    : aiStatus?.state === 'verified'
                      ? 'border-[var(--cq-success-border)] bg-[var(--cq-success-soft)] text-[var(--cq-success)]'
                      : aiStatus?.state === 'error'
                        ? 'border-[var(--cq-error-border)] bg-[var(--cq-error-soft)] text-[var(--cq-error)]'
                        : 'border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]'
                }`}
              >
                {isGuestMode
                  ? 'Demo Preview · Prerecorded Sample'
                  : aiStatus?.state === 'verified'
                    ? `Verified · ${aiStatus.model || 'Gemini'}`
                    : aiStatus?.state === 'error'
                      ? 'AI Verification Needed'
                      : 'Gemini · Unverified'}
              </span>
              {isAppCheckConfigured && (
                <span className="hidden items-center gap-1 rounded-full border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2 py-0.5 text-[10px] font-medium text-[var(--cq-text-secondary)] sm:inline-flex">
                  <ShieldCheck className="h-3 w-3 text-[var(--cq-brand)]" />
                  App Check
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
              Upload your resume, select a target opportunity or general review, and generate
              structured edits and PDF reports.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<History className="h-3.5 w-3.5" />}
              onClick={() => setHistoryOpen(true)}
            >
              Analysis History
              {resumeAnalyses.length > 0 && (
                <span className="ml-0.5 rounded-full bg-[var(--cq-brand-soft)] px-1.5 py-0.2 text-[10px] font-bold text-[var(--cq-brand-deep)] tabular-nums dark:text-[#DDD6FE]">
                  {resumeAnalyses.length}
                </span>
              )}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={handleNewAnalysis}
            >
              New Analysis
            </Button>
          </div>
        </div>

        <div className="mt-4">
          <ResumeStepIndicator
            currentStep={currentStep}
            onSelectStep={setCurrentStep}
            hasResume={hasResume}
            hasResult={Boolean(activeReport)}
          />
        </div>
      </Card>

      {/* Step Content */}
      {analyzing ? (
        <Card className="flex min-h-[340px] flex-col items-center justify-center p-8 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-[var(--cq-brand)]" />
          <h3 className="font-display mt-4 text-sm font-bold text-[var(--cq-text)]">
            {targetMode === 'general'
              ? 'Running general resume review with Gemini AI...'
              : 'Evaluating resume alignment with Gemini AI...'}
          </h3>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--cq-text-secondary)]">
            Processing your resume via Firebase AI Logic and validating structured findings.
          </p>
          <div className="mt-4">
            <Button variant="outline" size="sm" onClick={handleCancelAnalysis}>
              Cancel Analysis
            </Button>
          </div>
        </Card>
      ) : currentStep === 1 ? (
        <ResumeUploadStep
          resumeFile={resumeFile}
          setResumeFile={setResumeFile}
          resumeText={resumeText}
          setResumeText={setResumeText}
          onContinue={() => setCurrentStep(2)}
          showToast={showToast}
        />
      ) : currentStep === 2 ? (
        <TargetOpportunityStep
          applications={applications}
          targetMode={targetMode}
          setTargetMode={(mode) => {
            setTargetMode(mode);
            setError('');
          }}
          selectedAppId={selectedAppId}
          onSelectApp={handleSelectApp}
          targetCompany={targetCompany}
          setTargetCompany={setTargetCompany}
          targetRole={targetRole}
          setTargetRole={setTargetRole}
          jobDescription={jobDescription}
          setJobDescription={setJobDescription}
          analyzing={analyzing}
          error={error}
          onBack={() => setCurrentStep(1)}
          onRunAnalysis={handleRunAnalysis}
          onCancelAnalysis={handleCancelAnalysis}
        />
      ) : activeReport ? (
        <ResumeAnalysisResults
          key={`${activeReport.analyzedAtIso || activeReport.id || 'report'}`}
          report={activeReport}
          resumeTextHint={resumeText}
          jobDescriptionHint={targetMode === 'general' ? '' : jobDescription}
          onSaveReport={handleSaveReport}
          canSaveToHistory={Boolean(user?.uid || isGuestMode) && !resumeAnalysesError}
          alreadySavedId={savedReportId}
          isGuestMode={isGuestMode}
          onMarkAiVerified={markAiVerified}
          onMarkAiError={markAiError}
          showToast={showToast}
          onRunAnother={() => setCurrentStep(2)}
        />
      ) : (
        <ResumeUploadStep
          resumeFile={resumeFile}
          setResumeFile={setResumeFile}
          resumeText={resumeText}
          setResumeText={setResumeText}
          onContinue={() => setCurrentStep(2)}
          showToast={showToast}
        />
      )}

      <ResumeHistoryDrawer
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        reports={resumeAnalyses}
        loading={resumeAnalysesLoading}
        error={resumeAnalysesError}
        onOpenReport={handleOpenSavedReport}
        onRenameReport={renameResumeAnalysis}
        onDeleteReport={deleteResumeAnalysis}
      />
    </div>
  );
}
