import assert from 'node:assert/strict';

const helpersUrl = new URL('../src/services/geminiAiHelpers.js', import.meta.url).href;

const {
  GEMINI_ERROR_CATEGORIES,
  GeminiServiceError,
  buildCareerContextPrompt,
  classifyGeminiError,
  formatGeminiError,
  isAbortError,
  sanitizeDiagnostic,
  truncateText,
  validatePdfBytes,
  validateResumeAnalysisResponse,
} = await import(helpersUrl);

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

test('Classifies all 9 error categories accurately with expected retryable flags', () => {
  const cases = [
    [
      { code: 'appCheck/initial-throttle', message: 'AppCheck: 400 error' },
      GEMINI_ERROR_CATEGORIES.APP_CHECK_THROTTLED,
      false,
    ],
    [
      { code: 'appCheck/fetch-status-error', message: 'exchangeRecaptchaEnterpriseToken 400' },
      GEMINI_ERROR_CATEGORIES.APP_CHECK_FAILED,
      false,
    ],
    [
      { code: 'firebase-not-configured', message: 'Firebase is not configured' },
      GEMINI_ERROR_CATEGORIES.INVALID_CONFIG,
      false,
    ],
    [
      { status: 404, message: 'models/gemini-old is not found or unsupported' },
      GEMINI_ERROR_CATEGORIES.UNSUPPORTED_MODEL,
      false,
    ],
    [
      { status: 429, message: 'RESOURCE_EXHAUSTED quota limit' },
      GEMINI_ERROR_CATEGORIES.RATE_LIMITED,
      true,
    ],
    [
      { message: 'TypeError: Failed to fetch' },
      GEMINI_ERROR_CATEGORIES.NETWORK_ERROR,
      true,
    ],
    [
      { code: 'invalid-pdf', message: 'PDF is encrypted' },
      GEMINI_ERROR_CATEGORIES.INVALID_PDF,
      false,
    ],
    [
      { code: 'malformed-response', message: 'JSON schema validation failed' },
      GEMINI_ERROR_CATEGORIES.MALFORMED_RESPONSE,
      false,
    ],
    [
      { status: 503, message: 'Service unavailable overloaded' },
      GEMINI_ERROR_CATEGORIES.SERVICE_UNAVAILABLE,
      true,
    ],
  ];

  for (const [err, expectedCategory, expectedRetryable] of cases) {
    const classified = classifyGeminiError(err);
    assert.ok(classified instanceof GeminiServiceError);
    assert.equal(classified.category, expectedCategory);
    assert.equal(classified.retryable, expectedRetryable);
    assert.ok(classified.userMessage.length > 10);
  }
});

test('Sanitizes API keys, Bearer tokens, and JWTs from diagnostics', () => {
  const dirty =
    'Key AIzaSyFakeExampleKey_1234567890 failed with Bearer ya29.secret_token_12345';
  const clean = sanitizeDiagnostic(dirty);
  assert.ok(!clean.includes('AIzaSy'));
  assert.ok(!clean.includes('ya29.secret_token_12345'));
  assert.ok(clean.includes('[REDACTED_API_KEY]'));
  assert.ok(clean.includes('[REDACTED_TOKEN]'));
});

test('Recognizes AbortError cleanly', () => {
  const abortErr = new DOMException('Aborted', 'AbortError');
  assert.equal(isAbortError(abortErr), true);
  assert.equal(formatGeminiError(abortErr), 'Request cancelled.');
});

test('Excludes PII, recruiter contacts, and personal notes from Coach context prompt', () => {
  const prompt = buildCareerContextPrompt({
    userProfile: {
      name: 'Sensitive Full Name',
      email: 'private.user@example.com',
      bio: 'Secret private bio text',
      roleTarget: 'Frontend Engineer',
      location: 'Karachi',
    },
    stats: { total: 3, active: 2, interviews: 1, offers: 0, rejected: 0, responseRate: 33 },
    applications: [
      {
        company: 'Acme Corp',
        role: 'UI Engineer',
        status: 'interview',
        arrangement: 'Remote',
        employmentType: 'Full-time',
        priority: 'High',
        appliedDate: '2026-12-01',
        interviewDate: '2026-12-15',
        recruiterName: 'Jane SecretRecruiter',
        recruiterContact: 'jane.secret@acme.test',
        notes: 'CONFIDENTIAL SALARY NEGOTIATION NOTE',
      },
    ],
    smartTasks: [
      {
        company: 'Acme Corp',
        role: 'UI Engineer',
        type: 'interview',
        urgency: 'upcoming',
        dueDate: '2026-12-15',
      },
    ],
  });

  assert.ok(prompt.includes('Frontend Engineer'));
  assert.ok(prompt.includes('Acme Corp'));
  assert.ok(!prompt.includes('Sensitive Full Name'));
  assert.ok(!prompt.includes('private.user@example.com'));
  assert.ok(!prompt.includes('Secret private bio text'));
  assert.ok(!prompt.includes('Jane SecretRecruiter'));
  assert.ok(!prompt.includes('jane.secret@acme.test'));
  assert.ok(!prompt.includes('CONFIDENTIAL SALARY NEGOTIATION NOTE'));
});

test('Validates PDF bytes for valid, empty, oversized, non-PDF, and encrypted files', () => {
  const encoder = new TextEncoder();
  const validPdf = encoder.encode('%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF');
  assert.equal(validatePdfBytes(validPdf, 'valid.pdf'), true);

  assert.throws(
    () => validatePdfBytes(new Uint8Array(0), 'empty.pdf'),
    (e) => e.category === GEMINI_ERROR_CATEGORIES.INVALID_PDF
  );

  const oversized = new Uint8Array(5 * 1024 * 1024 + 10);
  oversized.set(encoder.encode('%PDF-1.7'), 0);
  assert.throws(
    () => validatePdfBytes(oversized, 'huge.pdf'),
    (e) => e.category === GEMINI_ERROR_CATEGORIES.INVALID_PDF
  );

  const fakePdf = encoder.encode('<html>Not a PDF</html>');
  assert.throws(
    () => validatePdfBytes(fakePdf, 'fake.pdf'),
    (e) => e.category === GEMINI_ERROR_CATEGORIES.INVALID_PDF
  );

  const encryptedPdf = encoder.encode('%PDF-1.7\ntrailer << /Encrypt 4 0 R >>\n%%EOF');
  assert.throws(
    () => validatePdfBytes(encryptedPdf, 'locked.pdf'),
    (e) => e.category === GEMINI_ERROR_CATEGORIES.INVALID_PDF
  );
});

test('Validates structured Resume Lab responses and rejects malformed payloads', () => {
  const validPayload = {
    compatibilityScore: 81.6,
    readabilityAssessment: 'Clear headings and quantified bullets.',
    experienceAlignment: 'Strong React and design-system match.',
    keywordRelevance: 'Covers TypeScript, Tailwind, and Vite well.',
    matchingSkills: ['React', 'Tailwind CSS'],
    missingSkills: ['GraphQL'],
    improvementSuggestions: [
      { title: 'Quantify performance impact', impact: 'High', detail: 'Add latency numbers.' },
    ],
    personalizedRecommendations: ['Highlight accessibility testing experience.'],
    summary: 'Strong frontend match with one minor API gap.',
  };

  const normalized = validateResumeAnalysisResponse(validPayload);
  assert.equal(normalized.compatibilityScore, 82);
  assert.equal(normalized.improvementSuggestions[0].impact, 'High');

  assert.throws(
    () => validateResumeAnalysisResponse({ compatibilityScore: 150 }),
    (e) => e.category === GEMINI_ERROR_CATEGORIES.MALFORMED_RESPONSE
  );

  assert.throws(
    () =>
      validateResumeAnalysisResponse({
        ...validPayload,
        readabilityAssessment: '   ',
      }),
    (e) => e.category === GEMINI_ERROR_CATEGORIES.MALFORMED_RESPONSE
  );

  assert.throws(
    () =>
      validateResumeAnalysisResponse({
        ...validPayload,
        improvementSuggestions: [],
      }),
    (e) => e.category === GEMINI_ERROR_CATEGORIES.MALFORMED_RESPONSE
  );
});

test('Truncates oversized text cleanly', () => {
  assert.equal(truncateText('hello', 10), 'hello');
  assert.ok(truncateText('a'.repeat(50), 10).includes('[truncated for length]'));
});

console.log(`\nALL ${passed} PHASE 4 UNIT TESTS PASSED.`);
