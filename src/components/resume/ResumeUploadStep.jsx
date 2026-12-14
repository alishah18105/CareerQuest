import { AlertTriangle, CheckCircle2, FileText, FileUp, RefreshCw, Shield, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { GEMINI_AI_CONFIG } from '../../config/aiConfig';
import { formatGeminiError, validatePdfBytes } from '../../services/geminiAiService';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { FieldLabel, Textarea } from '../ui/FormField';

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ResumeUploadStep({
  resumeFile,
  setResumeFile,
  resumeText,
  setResumeText,
  onContinue,
  showToast,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState('');
  const fileInputRef = useRef(null);

  const maxChars = GEMINI_AI_CONFIG.limits.maxResumeChars;
  const hasValidInput = Boolean(resumeFile) || resumeText.trim().length > 0;

  const processFile = async (file) => {
    if (!file) return;
    setFileError('');

    const lowerName = (file.name || '').toLowerCase();
    const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf');
    const isText =
      file.type.startsWith('text/') || lowerName.endsWith('.txt') || lowerName.endsWith('.md');

    if (!isPdf && !isText) {
      setResumeFile(null);
      setFileError(`Unsupported format for "${file.name}". Upload a PDF, TXT, or MD file.`);
      return;
    }

    if (file.size > GEMINI_AI_CONFIG.limits.maxPdfBytes) {
      setResumeFile(null);
      setFileError(
        `"${file.name}" (${formatFileSize(file.size)}) exceeds the 5 MB file limit. Compress it or paste your resume text below.`
      );
      return;
    }

    if (isPdf) {
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        validatePdfBytes(bytes, file.name);
      } catch (err) {
        setResumeFile(null);
        setFileError(formatGeminiError(err));
        return;
      }
    } else if (file.size === 0) {
      setResumeFile(null);
      setFileError(`"${file.name}" is empty. Upload a populated resume or paste text below.`);
      return;
    }

    setResumeFile(file);
    showToast({
      title: 'Resume ready',
      description: `${file.name} (${formatFileSize(file.size)}) validated locally.`,
      tone: 'indigo',
    });
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) processFile(file);
  };

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="cq-section-title">Step 1: Add Your Resume</h2>
          <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
            Upload a PDF (up to 5 MB), drop a TXT/MD file, or paste your resume text below.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--cq-text-secondary)]">
          <Shield className="h-3 w-3 text-[var(--cq-brand)]" />
          Files stay local until analysis
        </span>
      </div>

      {/* Accessible Drag & Drop Upload Zone */}
      <div className="mt-4">
        <div
          role="button"
          tabIndex={0}
          aria-label="Upload resume PDF or text file"
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition ${
            isDragging
              ? 'border-[var(--cq-brand)] bg-[var(--cq-brand-soft)]/50'
              : 'border-[var(--cq-border-strong)] bg-[var(--cq-elevated)]/65 hover:border-[var(--cq-brand-border)] hover:bg-[var(--cq-brand-soft)]/30'
          }`}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--cq-brand-soft)] text-[var(--cq-brand)] dark:text-[#C4B5FD]">
            <FileUp className="h-5 w-5" />
          </div>
          <p className="mt-2.5 text-xs font-semibold text-[var(--cq-text)]">
            Drag and drop your PDF resume here, or click to browse
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--cq-text-secondary)]">
            PDF, TXT, or MD · Max 5 MB · Validated locally for structure &amp; encryption
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.md"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) processFile(file);
              e.target.value = '';
            }}
            className="sr-only"
          />
        </div>

        {resumeFile && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--cq-success-border)] bg-[var(--cq-success-soft)] px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--cq-success)]" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[var(--cq-text)]">
                  {resumeFile.name}
                </p>
                <p className="text-[11px] text-[var(--cq-text-secondary)]">
                  {formatFileSize(resumeFile.size)} · Ready for analysis
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--cq-border)] bg-[var(--cq-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--cq-text)] hover:bg-[var(--cq-elevated)]"
              >
                <RefreshCw className="h-3 w-3" />
                Replace
              </button>
              <button
                type="button"
                onClick={() => {
                  setResumeFile(null);
                  setFileError('');
                }}
                aria-label="Remove uploaded resume file"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--cq-error-border)] bg-[var(--cq-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--cq-error)] hover:bg-[var(--cq-error-soft)]"
              >
                <Trash2 className="h-3 w-3" />
                Remove
              </button>
            </div>
          </div>
        )}

        {fileError && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-xl border border-[var(--cq-error-border)] bg-[var(--cq-error-soft)] px-3 py-2.5 text-xs text-[var(--cq-error)]"
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{fileError}</span>
          </div>
        )}
      </div>

      {/* Pasted Resume Text */}
      <div className="mt-4">
        <div className="flex items-center justify-between gap-2">
          <FieldLabel htmlFor="resume-paste-text">
            {resumeFile ? 'Supplemental Resume Notes (optional)' : 'Or Paste Resume Text'}
          </FieldLabel>
          <span className="text-[11px] tabular-nums text-[var(--cq-text-muted)]">
            {resumeText.length}/{maxChars}
          </span>
        </div>
        <Textarea
          id="resume-paste-text"
          rows={6}
          value={resumeText}
          onChange={(e) => setResumeText(e.target.value)}
          placeholder="Paste your professional summary, experience bullets, projects, and skills..."
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cq-border)] pt-4">
        <p className="flex items-center gap-1.5 text-[11px] text-[var(--cq-text-muted)]">
          <FileText className="h-3.5 w-3.5 shrink-0" />
          Original files are never uploaded to Firebase Storage or Firestore automatically.
        </p>

        <Button
          variant="primary"
          size="md"
          disabled={!hasValidInput}
          onClick={onContinue}
        >
          Continue to Target Opportunity
        </Button>
      </div>
    </Card>
  );
}
