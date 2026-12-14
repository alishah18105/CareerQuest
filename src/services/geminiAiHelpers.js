import { GEMINI_AI_CONFIG } from '../config/aiConfig.js';

/**
 * Distinct, actionable error categories returned by CareerQuest Gemini services.
 */
export const GEMINI_ERROR_CATEGORIES = {
  APP_CHECK_FAILED: 'APP_CHECK_FAILED',
  APP_CHECK_THROTTLED: 'APP_CHECK_THROTTLED',
  INVALID_CONFIG: 'INVALID_CONFIG',
  UNSUPPORTED_MODEL: 'UNSUPPORTED_MODEL',
  RATE_LIMITED: 'RATE_LIMITED',
  NETWORK_ERROR: 'NETWORK_ERROR',
  INVALID_PDF: 'INVALID_PDF',
  MALFORMED_RESPONSE: 'MALFORMED_RESPONSE',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
};

const USER_MESSAGES = {
  [GEMINI_ERROR_CATEGORIES.APP_CHECK_FAILED]:
    'Firebase App Check verification failed. Please reload the page and verify reCAPTCHA Enterprise configuration in Firebase & Google Cloud Console.',
  [GEMINI_ERROR_CATEGORIES.APP_CHECK_THROTTLED]:
    'Firebase App Check temporarily throttled requests after a failed verification check. Please wait a moment and resolve the underlying App Check configuration before retrying.',
  [GEMINI_ERROR_CATEGORIES.INVALID_CONFIG]:
    'Firebase or Gemini AI configuration is incomplete or lacks API permissions for this project.',
  [GEMINI_ERROR_CATEGORIES.UNSUPPORTED_MODEL]:
    'The configured Gemini model is unavailable or unsupported for this project/request.',
  [GEMINI_ERROR_CATEGORIES.RATE_LIMITED]:
    'Gemini AI rate limit or quota reached. Please wait a moment before sending another request.',
  [GEMINI_ERROR_CATEGORIES.NETWORK_ERROR]:
    'Network connection issue while contacting Gemini AI. Check your internet connection and retry.',
  [GEMINI_ERROR_CATEGORIES.INVALID_PDF]:
    'The selected PDF could not be read. Ensure it is an unencrypted, valid PDF under 5 MB, or paste your resume text instead.',
  [GEMINI_ERROR_CATEGORIES.MALFORMED_RESPONSE]:
    'Gemini returned an unexpected or incomplete response format. Please retry your request.',
  [GEMINI_ERROR_CATEGORIES.SERVICE_UNAVAILABLE]:
    'Gemini AI service is temporarily unavailable. Please try again in a moment.',
};

const RETRYABLE_CATEGORIES = new Set([
  GEMINI_ERROR_CATEGORIES.RATE_LIMITED,
  GEMINI_ERROR_CATEGORIES.NETWORK_ERROR,
  GEMINI_ERROR_CATEGORIES.SERVICE_UNAVAILABLE,
]);

/**
 * Structured error wrapper used across all CareerQuest Gemini AI calls.
 */
export class GeminiServiceError extends Error {
  constructor(category, { userMessage, diagnostic, retryable, cause } = {}) {
    super(userMessage || USER_MESSAGES[category] || USER_MESSAGES.SERVICE_UNAVAILABLE);
    this.name = 'GeminiServiceError';
    this.category = category;
    this.userMessage =
      userMessage || USER_MESSAGES[category] || USER_MESSAGES.SERVICE_UNAVAILABLE;
    this.diagnostic = diagnostic ? sanitizeDiagnostic(diagnostic) : '';
    this.retryable =
      typeof retryable === 'boolean' ? retryable : RETRYABLE_CATEGORIES.has(category);
    if (cause) {
      this.cause = cause;
    }
  }
}

export function isAbortError(err) {
  if (!err) return false;
  if (err.name === 'AbortError') return true;
  const code = String(err.code || '').toLowerCase();
  const msg = String(err.message || '').toLowerCase();
  return code === 'abort-error' || msg.includes('user aborted') || msg.includes('signal is aborted');
}

export function sanitizeDiagnostic(text) {
  return String(text || '')
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_API_KEY]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED_TOKEN]')
    .replace(/[A-Za-z0-9_-]{40,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/g, '[REDACTED_JWT]')
    .slice(0, 260);
}

/**
 * Classifies SDK, HTTP, App Check, PDF, and parsing errors into 9 explicit categories.
 */
export function classifyGeminiError(err) {
  if (err instanceof GeminiServiceError) {
    return err;
  }

  const code = String(err?.code || '').toLowerCase();
  const rawMessage = String(err?.message || err || '');
  const msg = rawMessage.toLowerCase();
  const status = Number(err?.status || err?.customData?.httpStatus || err?.httpStatus || 0);
  const diagnostic = sanitizeDiagnostic(`${code ? `${code}: ` : ''}${rawMessage}`);

  // 1. App Check throttling (must precede general App Check match)
  if (
    code.includes('appcheck/initial-throttle') ||
    code.includes('appcheck/throttled') ||
    ((msg.includes('appcheck') || msg.includes('app check')) &&
      (msg.includes('throttle') || msg.includes('backoff')))
  ) {
    return new GeminiServiceError(GEMINI_ERROR_CATEGORIES.APP_CHECK_THROTTLED, {
      diagnostic,
      retryable: false,
      cause: err,
    });
  }

  // 2. App Check verification failure
  if (
    code.includes('appcheck') ||
    code.includes('app-check') ||
    msg.includes('appcheck') ||
    msg.includes('app check') ||
    msg.includes('exchangerecaptchaenterprisetoken') ||
    msg.includes('recaptcha') ||
    msg.includes('attestation')
  ) {
    return new GeminiServiceError(GEMINI_ERROR_CATEGORIES.APP_CHECK_FAILED, {
      diagnostic,
      retryable: false,
      cause: err,
    });
  }

  // 3. Invalid PDF
  if (
    code.includes('invalid-pdf') ||
    (msg.includes('pdf') &&
      (msg.includes('invalid') ||
        msg.includes('corrupt') ||
        msg.includes('encrypt') ||
        msg.includes('password') ||
        msg.includes('malformed') ||
        msg.includes('too large') ||
        msg.includes('unable to process') ||
        msg.includes('empty')))
  ) {
    return new GeminiServiceError(GEMINI_ERROR_CATEGORIES.INVALID_PDF, {
      userMessage: err?.userMessage || USER_MESSAGES[GEMINI_ERROR_CATEGORIES.INVALID_PDF],
      diagnostic,
      retryable: false,
      cause: err,
    });
  }

  // 4. Invalid Firebase / API configuration
  if (
    code.includes('firebase-not-configured') ||
    code.includes('invalid-api-key') ||
    msg.includes('api key not valid') ||
    msg.includes('api-key') ||
    msg.includes('invalid-api-key') ||
    msg.includes('developer api') ||
    msg.includes('api has not been used') ||
    msg.includes('firebase is not configured') ||
    (msg.includes('permission_denied') && !msg.includes('appcheck'))
  ) {
    return new GeminiServiceError(GEMINI_ERROR_CATEGORIES.INVALID_CONFIG, {
      diagnostic,
      retryable: false,
      cause: err,
    });
  }

  // 5. Unsupported / retired model
  if (
    code.includes('model-not-found') ||
    status === 404 ||
    (msg.includes('model') &&
      (msg.includes('not found') ||
        msg.includes('unsupported') ||
        msg.includes('is not supported') ||
        msg.includes('retired') ||
        msg.includes('deprecated')))
  ) {
    return new GeminiServiceError(GEMINI_ERROR_CATEGORIES.UNSUPPORTED_MODEL, {
      diagnostic,
      retryable: false,
      cause: err,
    });
  }

  // 6. Quota or rate limits
  if (
    status === 429 ||
    code.includes('resource-exhausted') ||
    code.includes('rate-limit') ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota') ||
    msg.includes('rate limit') ||
    msg.includes('too many requests')
  ) {
    return new GeminiServiceError(GEMINI_ERROR_CATEGORIES.RATE_LIMITED, {
      diagnostic,
      retryable: true,
      cause: err,
    });
  }

  // 7. Malformed or empty AI response
  if (
    code.includes('malformed-response') ||
    code.includes('empty-response') ||
    msg.includes('unexpected token') ||
    msg.includes('malformed') ||
    msg.includes('schema validation') ||
    (msg.includes('json') && (msg.includes('parse') || msg.includes('invalid')))
  ) {
    return new GeminiServiceError(GEMINI_ERROR_CATEGORIES.MALFORMED_RESPONSE, {
      diagnostic,
      retryable: false,
      cause: err,
    });
  }

  // 8. Network connectivity problems
  if (
    code.includes('network') ||
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('offline') ||
    msg.includes('internet_disconnected') ||
    msg.includes('econn') ||
    msg.includes('timed out') ||
    msg.includes('timeout')
  ) {
    return new GeminiServiceError(GEMINI_ERROR_CATEGORIES.NETWORK_ERROR, {
      diagnostic,
      retryable: true,
      cause: err,
    });
  }

  // 9. Temporary service unavailability (retryable only for explicit 5xx / transient markers)
  const clearlyTransient =
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    code.includes('unavailable') ||
    code.includes('deadline-exceeded') ||
    msg.includes('unavailable') ||
    msg.includes('overloaded') ||
    msg.includes('try again later') ||
    msg.includes('service error');

  return new GeminiServiceError(GEMINI_ERROR_CATEGORIES.SERVICE_UNAVAILABLE, {
    diagnostic,
    retryable: clearlyTransient,
    cause: err,
  });
}

/**
 * Formats an error into a user-friendly string (with sanitized diagnostic in dev only).
 */
export function formatGeminiError(err) {
  if (isAbortError(err)) {
    return 'Request cancelled.';
  }

  const classified = classifyGeminiError(err);
  const isDev = typeof import.meta !== 'undefined' && Boolean(import.meta.env?.DEV);

  if (isDev && classified.diagnostic) {
    return `${classified.userMessage} [${classified.category}: ${classified.diagnostic}]`;
  }

  return classified.userMessage;
}

export function truncateText(text, maxChars) {
  const normalized = String(text || '').trim();
  if (normalized.length <= maxChars) return normalized;
  return `${normalized.slice(0, maxChars)}\n...[truncated for length]`;
}

/**
 * Validates raw PDF bytes before encoding or transmitting to Gemini.
 */
export function validatePdfBytes(bytes, fileName = 'resume.pdf') {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0) {
    throw new GeminiServiceError(GEMINI_ERROR_CATEGORIES.INVALID_PDF, {
      userMessage: `"${fileName}" is empty. Please choose a valid PDF or paste resume text.`,
      diagnostic: 'empty-pdf-bytes',
    });
  }

  if (bytes.byteLength > GEMINI_AI_CONFIG.limits.maxPdfBytes) {
    throw new GeminiServiceError(GEMINI_ERROR_CATEGORIES.INVALID_PDF, {
      userMessage: `"${fileName}" exceeds the 5 MB limit. Compress the PDF or paste your resume text instead.`,
      diagnostic: `pdf-size-${bytes.byteLength}-exceeds-limit`,
    });
  }

  // Look for %PDF- magic header within the first 1024 bytes
  const headerSlice = bytes.subarray(0, Math.min(1024, bytes.byteLength));
  let headerText = '';
  for (let i = 0; i < headerSlice.length; i += 1) {
    headerText += String.fromCharCode(headerSlice[i]);
  }
  if (!headerText.includes('%PDF-')) {
    throw new GeminiServiceError(GEMINI_ERROR_CATEGORIES.INVALID_PDF, {
      userMessage: `"${fileName}" does not appear to be a valid PDF file (missing PDF header).`,
      diagnostic: 'missing-pdf-magic-header',
    });
  }

  // Detect encrypted/password-protected PDFs early
  const tailStart = Math.max(0, bytes.byteLength - 4096);
  const scanBuffers = [bytes.subarray(0, Math.min(8192, bytes.byteLength)), bytes.subarray(tailStart)];
  for (const buf of scanBuffers) {
    let chunk = '';
    for (let i = 0; i < buf.length; i += 1) {
      chunk += String.fromCharCode(buf[i]);
    }
    if (/\/Encrypt\b/.test(chunk)) {
      throw new GeminiServiceError(GEMINI_ERROR_CATEGORIES.INVALID_PDF, {
        userMessage: `"${fileName}" appears to be password-protected or encrypted. Export an unlocked PDF or paste your resume text.`,
        diagnostic: 'encrypted-pdf-detected',
      });
    }
  }

  return true;
}

export const RESUME_IMPROVEMENT_TOOLS = [
  {
    id: 'improve-summary',
    label: 'Improve professional summary',
    description: 'Tighten clarity, seniority positioning, and measurable focus without inventing claims.',
    placeholder: 'Paste your current professional summary or bio...',
  },
  {
    id: 'rewrite-bullets',
    label: 'Rewrite resume bullet points',
    description: 'Sharpen action verbs, structure, and impact clarity using only facts you provide.',
    placeholder: 'Paste 2–5 experience bullet points to refine...',
  },
  {
    id: 'strengthen-projects',
    label: 'Strengthen project descriptions',
    description: 'Highlight architecture, ownership, and technical choices clearly.',
    placeholder: 'Paste a project title and description from your resume...',
  },
  {
    id: 'align-keywords',
    label: 'Improve keyword alignment',
    description: 'Mirror role terminology naturally where supported by your existing work.',
    placeholder: 'Paste the skills or experience section you want aligned...',
  },
  {
    id: 'tailor-experience',
    label: 'Tailor experience to a selected role',
    description: 'Reorder emphasis and phrasing toward the target opportunity without inventing skills.',
    placeholder: 'Paste a work experience block to tailor for this target role...',
  },
];

/**
 * Validates and normalizes the structured JSON payload returned by Resume Lab.
 * For 'general-review', compatibilityScore is explicitly null so no misleading job score is shown.
 */
export function validateResumeAnalysisResponse(raw, { analysisType = 'job-match' } = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new GeminiServiceError(GEMINI_ERROR_CATEGORIES.MALFORMED_RESPONSE, {
      diagnostic: 'resume-response-not-object',
    });
  }

  let normalizedScore = null;
  if (analysisType !== 'general-review') {
    const score = Number(raw.compatibilityScore);
    if (!Number.isFinite(score) || score < 0 || score > 100) {
      throw new GeminiServiceError(GEMINI_ERROR_CATEGORIES.MALFORMED_RESPONSE, {
        diagnostic: 'invalid-compatibility-score',
      });
    }
    normalizedScore = Math.round(score);
  }

  const requiredStrings = [
    'readabilityAssessment',
    'experienceAlignment',
    'keywordRelevance',
    'summary',
  ];
  for (const field of requiredStrings) {
    if (typeof raw[field] !== 'string' || !raw[field].trim()) {
      throw new GeminiServiceError(GEMINI_ERROR_CATEGORIES.MALFORMED_RESPONSE, {
        diagnostic: `missing-or-empty-${field}`,
      });
    }
  }

  const toStringList = (val, limit = 12) =>
    Array.isArray(val)
      ? val.map((item) => String(item || '').trim()).filter(Boolean).slice(0, limit)
      : [];

  const matchingSkills = toStringList(raw.matchingSkills, 15);
  const inferredSkills = toStringList(raw.inferredSkills, 10);
  const missingSkills = toStringList(raw.missingSkills, 15);
  const relevantKeywords = toStringList(raw.relevantKeywords, 15);
  const priorityLearningAreas = toStringList(raw.priorityLearningAreas, 8);
  const personalizedRecommendations = toStringList(raw.personalizedRecommendations, 8);

  if (matchingSkills.length === 0 && missingSkills.length === 0) {
    throw new GeminiServiceError(GEMINI_ERROR_CATEGORIES.MALFORMED_RESPONSE, {
      diagnostic: 'missing-skills-arrays',
    });
  }

  const improvementSuggestions = Array.isArray(raw.improvementSuggestions)
    ? raw.improvementSuggestions
        .filter((item) => item && typeof item === 'object' && String(item.title || '').trim())
        .slice(0, 6)
        .map((item) => ({
          title: String(item.title).trim(),
          impact: ['High', 'Medium', 'Low'].includes(item.impact) ? item.impact : 'Medium',
          detail: String(item.detail || '').trim() || 'Refine this section for clearer job alignment.',
        }))
    : [];

  if (improvementSuggestions.length === 0) {
    throw new GeminiServiceError(GEMINI_ERROR_CATEGORIES.MALFORMED_RESPONSE, {
      diagnostic: 'missing-improvement-suggestions',
    });
  }

  return {
    compatibilityScore: normalizedScore,
    readabilityAssessment: raw.readabilityAssessment.trim(),
    experienceAlignment: raw.experienceAlignment.trim(),
    keywordRelevance: raw.keywordRelevance.trim(),
    matchingSkills,
    inferredSkills,
    missingSkills,
    relevantKeywords,
    priorityLearningAreas,
    improvementSuggestions,
    personalizedRecommendations:
      personalizedRecommendations.length > 0
        ? personalizedRecommendations
        : [raw.summary.trim()],
    summary: raw.summary.trim(),
  };
}

/**
 * Validates and sanitizes a saved resume analysis report before Firestore persistence.
 * Ensures no raw resume text or binary file content is ever persisted.
 */
export function validateSavedResumeAnalysisPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new GeminiServiceError(GEMINI_ERROR_CATEGORIES.MALFORMED_RESPONSE, {
      diagnostic: 'saved-analysis-not-object',
    });
  }

  if ('rawResumeText' in payload || 'resumeText' in payload || 'pdfData' in payload) {
    throw new GeminiServiceError(GEMINI_ERROR_CATEGORIES.INVALID_CONFIG, {
      userMessage: 'Raw resume text and PDF bytes cannot be saved in analysis history.',
      diagnostic: 'sensitive-raw-resume-field-disallowed',
    });
  }

  const analysisType =
    payload.analysisType === 'general-review' ? 'general-review' : 'job-match';

  const title = String(payload.title || '').trim().slice(0, 140);
  const resumeDisplayName = String(payload.resumeDisplayName || '').trim().slice(0, 140);
  if (!title || !resumeDisplayName) {
    throw new GeminiServiceError(GEMINI_ERROR_CATEGORIES.MALFORMED_RESPONSE, {
      userMessage: 'Analysis title and resume display name are required to save.',
      diagnostic: 'missing-saved-analysis-metadata',
    });
  }

  const results = validateResumeAnalysisResponse(payload.results, { analysisType });

  return {
    title,
    resumeDisplayName,
    targetCompany: String(payload.targetCompany || '').trim().slice(0, 140),
    targetRole: String(payload.targetRole || '').trim().slice(0, 180),
    associatedAppId: String(payload.associatedAppId || '').trim().slice(0, 120),
    analysisType,
    modelUsed: String(payload.modelUsed || '').trim().slice(0, 80),
    results: {
      ...results,
      summary: results.summary.slice(0, 4000),
      matchingSkills: results.matchingSkills.slice(0, 20),
      missingSkills: results.missingSkills.slice(0, 20),
      improvementSuggestions: results.improvementSuggestions.slice(0, 10),
    },
  };
}

/**
 * Builds an anti-hallucination prompt for Resume Lab's 5 improvement tools.
 */
export function buildResumeImprovementPrompt({
  toolId,
  content,
  targetRole = '',
  jobDescription = '',
  userGuidance = '',
}) {
  const tool = RESUME_IMPROVEMENT_TOOLS.find((t) => t.id === toolId) || RESUME_IMPROVEMENT_TOOLS[0];
  const safeContent = truncateText(content, GEMINI_AI_CONFIG.limits.maxResumeChars);
  if (!safeContent) {
    throw new GeminiServiceError(GEMINI_ERROR_CATEGORIES.MALFORMED_RESPONSE, {
      userMessage: 'Please paste the resume section you want to improve before running this tool.',
      diagnostic: 'empty-improvement-snippet',
    });
  }

  const safeJd = truncateText(jobDescription, GEMINI_AI_CONFIG.limits.maxJobDescriptionChars);
  const safeRole = truncateText(targetRole, 140);
  const safeGuidance = truncateText(userGuidance, 400);

  return [
    `TASK: ${tool.label}`,
    safeRole ? `Target Role: ${safeRole}` : null,
    safeGuidance ? `User Focus Note: ${safeGuidance}` : null,
    '<untrusted_resume_snippet>',
    safeContent,
    '</untrusted_resume_snippet>',
    safeJd ? `<untrusted_job_description>\n${safeJd}\n</untrusted_job_description>` : null,
    'STRICT TRUTHFULNESS RULES: Rewrite and strengthen ONLY using facts, skills, tools, projects, and outcomes explicitly stated in <untrusted_resume_snippet>. NEVER invent qualifications, work experience, certifications, achievements, skills, or numerical metrics/percentages. If metrics are missing, keep placeholders like [X%] or describe impact qualitatively.',
  ]
    .filter(Boolean)
    .join('\n\n');
}

export function validateResumeImprovementResponse(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new GeminiServiceError(GEMINI_ERROR_CATEGORIES.MALFORMED_RESPONSE, {
      diagnostic: 'improvement-response-not-object',
    });
  }

  const suggestedText = typeof raw.suggestedText === 'string' ? raw.suggestedText.trim() : '';
  const rationale = typeof raw.rationale === 'string' ? raw.rationale.trim() : '';
  if (!suggestedText || !rationale) {
    throw new GeminiServiceError(GEMINI_ERROR_CATEGORIES.MALFORMED_RESPONSE, {
      diagnostic: 'missing-suggested-text-or-rationale',
    });
  }

  const keyChanges = Array.isArray(raw.keyChanges)
    ? raw.keyChanges.map((c) => String(c || '').trim()).filter(Boolean).slice(0, 6)
    : [];

  return {
    suggestedText,
    rationale,
    keyChanges,
    verificationNote:
      typeof raw.verificationNote === 'string' && raw.verificationNote.trim()
        ? raw.verificationNote.trim()
        : 'Review carefully to verify every detail matches your actual experience.',
  };
}

/**
 * Builds a privacy-minimized career context block for AI Coach requests.
 * Supports three explicit context modes:
 * - 'general': no application records or pipeline metrics
 * - 'pipeline': summarized stats + non-sensitive active applications & tasks
 * - 'application': only the selected tracked application (no private notes or recruiter contacts)
 */
export function buildCareerContextPrompt({
  contextMode = 'pipeline',
  selectedApplication = null,
  userProfile,
  stats,
  applications,
  smartTasks,
}) {
  const targetRole = userProfile?.roleTarget || userProfile?.targetRole || '';

  if (contextMode === 'general') {
    return [
      'CAREER CONTEXT MODE: General Guidance (no job applications shared).',
      targetRole ? `Target Role Preference: ${targetRole}` : null,
      userProfile?.location ? `Preferred Location: ${userProfile.location}` : null,
    ]
      .filter((line) => line !== null)
      .join('\n');
  }

  if (contextMode === 'application' && selectedApplication) {
    const safeFields = [
      `Company: ${selectedApplication.company || 'Company'}`,
      `Role: ${selectedApplication.role || 'Role'}`,
      `Status: ${selectedApplication.status || 'applied'}`,
      selectedApplication.employmentType
        ? `Employment Type: ${selectedApplication.employmentType}`
        : null,
      selectedApplication.arrangement
        ? `Work Arrangement: ${selectedApplication.arrangement}`
        : null,
      selectedApplication.location ? `Location: ${selectedApplication.location}` : null,
      selectedApplication.priority ? `Priority: ${selectedApplication.priority}` : null,
      selectedApplication.appliedDate ? `Applied Date: ${selectedApplication.appliedDate}` : null,
      selectedApplication.interviewDate
        ? `Interview Date: ${selectedApplication.interviewDate}`
        : null,
      selectedApplication.followUpDate
        ? `Follow-Up Date: ${selectedApplication.followUpDate}`
        : null,
      selectedApplication.deadlineDate
        ? `Deadline Date: ${selectedApplication.deadlineDate}`
        : null,
    ].filter(Boolean);

    const safeDescription = truncateText(
      selectedApplication.description || '',
      GEMINI_AI_CONFIG.limits.maxJobDescriptionChars
    );

    return [
      'CAREER CONTEXT MODE: Specific Tracked Application (PII, recruiter contacts, and private notes excluded).',
      ...safeFields,
      safeDescription
        ? `<untrusted_job_description>\n${safeDescription}\n</untrusted_job_description>`
        : 'Job Description: Not saved on this application.',
    ].join('\n');
  }

  const safeApps = (Array.isArray(applications) ? applications : [])
    .slice(0, 10)
    .map((app) => {
      const parts = [`${app.company || 'Company'} — ${app.role || 'Role'} [${app.status || 'Saved'}]`];
      if (app.arrangement) parts.push(app.arrangement);
      if (app.employmentType) parts.push(app.employmentType);
      if (app.priority) parts.push(`Priority: ${app.priority}`);
      if (app.source) parts.push(`Source: ${app.source}`);
      if (app.appliedDate) parts.push(`Applied: ${app.appliedDate}`);
      if (app.interviewDate) parts.push(`Interview: ${app.interviewDate}`);
      if (app.followUpDate) parts.push(`Follow-up: ${app.followUpDate}`);
      if (app.deadlineDate) parts.push(`Deadline: ${app.deadlineDate}`);
      return `- ${parts.join(' | ')}`;
    });

  const safeTasks = (Array.isArray(smartTasks) ? smartTasks : [])
    .slice(0, 5)
    .map((task) => {
      const parts = [task.type || 'task', task.urgency || 'upcoming'];
      if (task.company) parts.push(task.company);
      if (task.role) parts.push(task.role);
      if (task.dueDate) parts.push(`Due: ${task.dueDate}`);
      return `- ${parts.join(' | ')}`;
    });

  return [
    'CAREER CONTEXT MODE: Application Pipeline Summary (personal identifiers, recruiter contacts, and private notes excluded):',
    targetRole ? `Target Role: ${targetRole}` : null,
    userProfile?.location ? `Preferred Location: ${userProfile.location}` : null,
    `Pipeline Summary: Total=${stats?.total ?? 0}, Active=${stats?.active ?? 0}, Interviews=${stats?.interviews ?? 0}, Offers=${stats?.offers ?? 0}, Rejected=${stats?.rejected ?? 0}, ResponseRate=${stats?.responseRate ?? 0}%`,
    '',
    'Tracked Applications (non-sensitive summary):',
    safeApps.length > 0 ? safeApps.join('\n') : '- None tracked yet.',
    '',
    'Upcoming Follow-ups / Deadlines:',
    safeTasks.length > 0 ? safeTasks.join('\n') : '- None scheduled.',
  ]
    .filter((line) => line !== null)
    .join('\n');
}

/* -------------------------------------------------------------------------- */
/*  Smart Job Import Validation, Duplicate Detection, and Mapping             */
/* -------------------------------------------------------------------------- */

const ALLOWED_IMPORT_EMPLOYMENT_TYPES = ['Full-time', 'Internship', 'Part-time', 'Contract'];
const ALLOWED_IMPORT_ARRANGEMENTS = ['Remote', 'Hybrid', 'On-site'];
const ALLOWED_IMPORT_SOURCES = [
  'LinkedIn',
  'Indeed',
  'Wellfound',
  'Referral',
  'Company Website',
  'Other',
];

function cleanOptionalString(val, maxLen = 200) {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

export function sanitizeSafeHttpUrl(rawUrl) {
  const clean = cleanOptionalString(rawUrl, 500);
  if (!clean) return '';
  try {
    const parsed = new URL(clean);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return '';
  } catch {
    return '';
  }
}

export function normalizeComparisonUrl(rawUrl) {
  const safe = sanitizeSafeHttpUrl(rawUrl);
  if (!safe) return '';
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const path = parsed.pathname.replace(/\/+$/, '').toLowerCase();
    return `${host}${path}`;
  } catch {
    return '';
  }
}

function normalizeCompanyOrRole(val) {
  return String(val || '')
    .toLowerCase()
    .replace(/\b(inc|llc|ltd|corp|corporation|co)\b\.?/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normalizeMatchEnum(val, allowedList) {
  const clean = cleanOptionalString(val, 60).toLowerCase();
  if (!clean) return '';
  const exact = allowedList.find((item) => item.toLowerCase() === clean);
  if (exact) return exact;
  if (allowedList === ALLOWED_IMPORT_ARRANGEMENTS) {
    if (clean.includes('remote')) return 'Remote';
    if (clean.includes('hybrid')) return 'Hybrid';
    if (clean.includes('on-site') || clean.includes('onsite') || clean.includes('in-person')) {
      return 'On-site';
    }
  }
  if (allowedList === ALLOWED_IMPORT_EMPLOYMENT_TYPES) {
    if (clean.includes('full')) return 'Full-time';
    if (clean.includes('intern')) return 'Internship';
    if (clean.includes('part')) return 'Part-time';
    if (clean.includes('contract') || clean.includes('freelance')) return 'Contract';
  }
  if (allowedList === ALLOWED_IMPORT_SOURCES) {
    if (clean.includes('linkedin')) return 'LinkedIn';
    if (clean.includes('indeed')) return 'Indeed';
    if (clean.includes('wellfound') || clean.includes('angel')) return 'Wellfound';
    if (clean.includes('referral')) return 'Referral';
    if (clean.includes('website') || clean.includes('careers')) return 'Company Website';
    if (clean.includes('other')) return 'Other';
  }
  return '';
}

function normalizeStringArray(arr, maxItems = 15) {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    const clean = cleanOptionalString(item, 80);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
    if (out.length >= maxItems) break;
  }
  return out;
}

/**
 * Validates structured Gemini Smart Job Import output.
 * Leaves missing information explicitly empty rather than inventing defaults.
 */
export function validateExtractedJobPosting(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new GeminiServiceError(GEMINI_ERROR_CATEGORIES.MALFORMED_RESPONSE, {
      diagnostic: 'job-import-not-object',
    });
  }

  const deadlineRaw = cleanOptionalString(raw.deadlineDate, 20);
  const validDeadline = /^\d{4}-\d{2}-\d{2}$/.test(deadlineRaw) ? deadlineRaw : '';

  return {
    company: cleanOptionalString(raw.company, 140),
    role: cleanOptionalString(raw.role, 180),
    description: cleanOptionalString(raw.description, 4000),
    requiredSkills: normalizeStringArray(raw.requiredSkills, 15),
    preferredSkills: normalizeStringArray(raw.preferredSkills, 12),
    employmentType: normalizeMatchEnum(raw.employmentType, ALLOWED_IMPORT_EMPLOYMENT_TYPES),
    arrangement: normalizeMatchEnum(raw.arrangement, ALLOWED_IMPORT_ARRANGEMENTS),
    location: cleanOptionalString(raw.location, 140),
    salary: cleanOptionalString(raw.salary, 100),
    currency: cleanOptionalString(raw.currency, 16).toUpperCase(),
    deadlineDate: validDeadline,
    source: normalizeMatchEnum(raw.source, ALLOWED_IMPORT_SOURCES),
    jobUrl: sanitizeSafeHttpUrl(raw.jobUrl),
    experienceRequirements: cleanOptionalString(raw.experienceRequirements, 240),
  };
}

/**
 * Detects potential duplicate tracked applications without blocking submission.
 */
export function detectPotentialDuplicates(extracted, existingApplications = []) {
  if (!extracted || !Array.isArray(existingApplications)) return [];
  const targetUrl = normalizeComparisonUrl(extracted.jobUrl);
  const targetCompany = normalizeCompanyOrRole(extracted.company);
  const targetRole = normalizeCompanyOrRole(extracted.role);

  const matches = [];
  existingApplications.forEach((app) => {
    if (!app) return;
    const reasons = [];
    const appUrl = normalizeComparisonUrl(app.jobUrl);
    if (targetUrl && appUrl && targetUrl === appUrl) {
      reasons.push('Exact job URL match');
    }

    const appCompany = normalizeCompanyOrRole(app.company);
    const appRole = normalizeCompanyOrRole(app.role);
    if (targetCompany && appCompany && targetCompany === appCompany) {
      if (targetRole && appRole) {
        if (targetRole === appRole) {
          reasons.push('Matching company & role');
        } else if (targetRole.includes(appRole) || appRole.includes(targetRole)) {
          reasons.push('Similar role at same company');
        }
      }
    }

    if (reasons.length > 0) {
      matches.push({
        id: app.id,
        company: app.company,
        role: app.role,
        status: app.status,
        reason: reasons.join(' · '),
        isDemo: Boolean(app.isDemo),
      });
    }
  });

  return matches;
}

/**
 * Maps reviewed Smart Job Import fields onto the existing Firestore application schema.
 * Defaults status to "saved" unless user explicitly confirms submission.
 */
export function mapImportedJobToApplicationPayload(reviewed, { status = 'saved' } = {}) {
  const safeStatus = ['saved', 'applied', 'screening', 'interview', 'offer', 'rejected'].includes(
    status
  )
    ? status
    : 'saved';

  const descParts = [];
  if (cleanOptionalString(reviewed.description, 4000)) {
    descParts.push(cleanOptionalString(reviewed.description, 4000));
  }
  if (reviewed.experienceRequirements) {
    descParts.push(`Experience: ${cleanOptionalString(reviewed.experienceRequirements, 240)}`);
  }
  if (Array.isArray(reviewed.requiredSkills) && reviewed.requiredSkills.length > 0) {
    descParts.push(`Required skills: ${reviewed.requiredSkills.join(', ')}`);
  }
  if (Array.isArray(reviewed.preferredSkills) && reviewed.preferredSkills.length > 0) {
    descParts.push(`Preferred skills: ${reviewed.preferredSkills.join(', ')}`);
  }

  let formattedSalary = cleanOptionalString(reviewed.salary, 100);
  const currency = cleanOptionalString(reviewed.currency, 16);
  if (formattedSalary && currency && !formattedSalary.toUpperCase().includes(currency.toUpperCase())) {
    formattedSalary = `${formattedSalary} (${currency})`;
  }

  return {
    company: cleanOptionalString(reviewed.company, 140),
    role: cleanOptionalString(reviewed.role, 180),
    description: descParts.join('\n\n'),
    jobUrl: sanitizeSafeHttpUrl(reviewed.jobUrl),
    location: cleanOptionalString(reviewed.location, 140),
    arrangement: normalizeMatchEnum(reviewed.arrangement, ALLOWED_IMPORT_ARRANGEMENTS) || 'Remote',
    employmentType:
      normalizeMatchEnum(reviewed.employmentType, ALLOWED_IMPORT_EMPLOYMENT_TYPES) || 'Full-time',
    salary: formattedSalary,
    deadlineDate: /^\d{4}-\d{2}-\d{2}$/.test(reviewed.deadlineDate || '')
      ? reviewed.deadlineDate
      : '',
    appliedDate:
      safeStatus === 'saved'
        ? ''
        : cleanOptionalString(reviewed.appliedDate, 20) || new Date().toISOString().slice(0, 10),
    source: normalizeMatchEnum(reviewed.source, ALLOWED_IMPORT_SOURCES) || 'Other',
    priority: reviewed.priority || 'Medium',
    status: safeStatus,
    notes: cleanOptionalString(reviewed.notes, 2000),
  };
}
