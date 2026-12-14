import assert from 'node:assert/strict';

const helpersUrl = new URL('../src/services/geminiAiHelpers.js', import.meta.url).href;
const pdfReportUrl = new URL('../src/services/resumePdfReport.js', import.meta.url).href;

const {
  GEMINI_ERROR_CATEGORIES,
  RESUME_IMPROVEMENT_TOOLS,
  buildResumeImprovementPrompt,
  validateResumeAnalysisResponse,
  validateResumeImprovementResponse,
  validateSavedResumeAnalysisPayload,
} = await import(helpersUrl);

const { buildResumeReportContent, formatReportPlainTextSummary } = await import(pdfReportUrl);

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

const baseStructured = {
  readabilityAssessment: 'Scannable layout with concise sections.',
  experienceAlignment: 'Strong frontend UI delivery matching senior product expectations.',
  keywordRelevance: 'Includes React, TypeScript, and Vite terminology.',
  matchingSkills: ['React', 'TypeScript', 'Tailwind CSS'],
  inferredSkills: ['Design Systems', 'Frontend Performance'],
  missingSkills: ['GraphQL'],
  relevantKeywords: ['React', 'TypeScript', 'Accessibility'],
  priorityLearningAreas: ['GraphQL query caching', 'Automated E2E testing'],
  improvementSuggestions: [
    {
      title: 'Quantify UI performance gains',
      impact: 'High',
      detail: 'Add load-time metrics where verifiable.',
    },
  ],
  personalizedRecommendations: ['Highlight accessibility testing practices.'],
  summary: 'Solid frontend foundation with clear React evidence.',
};

test('Validates job-match response and score range bounds (0..100)', () => {
  const valid = validateResumeAnalysisResponse(
    { ...baseStructured, compatibilityScore: 84.6 },
    { analysisType: 'job-match' }
  );
  assert.equal(valid.compatibilityScore, 85);
  assert.deepEqual(valid.inferredSkills, ['Design Systems', 'Frontend Performance']);

  for (const badScore of [-1, 101, Number.NaN, 'abc']) {
    assert.throws(
      () =>
        validateResumeAnalysisResponse(
          { ...baseStructured, compatibilityScore: badScore },
          { analysisType: 'job-match' }
        ),
      (err) => err.category === GEMINI_ERROR_CATEGORIES.MALFORMED_RESPONSE
    );
  }
});

test('Validates general resume review with null compatibilityScore', () => {
  const general = validateResumeAnalysisResponse(
    { ...baseStructured, compatibilityScore: 99 },
    { analysisType: 'general-review' }
  );
  assert.equal(general.compatibilityScore, null);
  assert.equal(general.matchingSkills.length, 3);
});

test('Validates saved resume report payload and blocks raw resume text / PDF data', () => {
  const saved = validateSavedResumeAnalysisPayload({
    title: 'Stripe Frontend Match',
    resumeDisplayName: 'ayaan_resume.pdf',
    targetCompany: 'Stripe',
    targetRole: 'Frontend Engineer',
    associatedAppId: 'app-123',
    analysisType: 'job-match',
    modelUsed: 'gemini-3.8-flash',
    results: { ...baseStructured, compatibilityScore: 88 },
  });

  assert.equal(saved.title, 'Stripe Frontend Match');
  assert.equal(saved.results.compatibilityScore, 88);
  assert.equal('rawResumeText' in saved, false);

  for (const forbiddenField of ['rawResumeText', 'resumeText', 'pdfData']) {
    assert.throws(
      () =>
        validateSavedResumeAnalysisPayload({
          title: 'Bad Save',
          resumeDisplayName: 'resume.pdf',
          analysisType: 'general-review',
          results: baseStructured,
          [forbiddenField]: 'Sensitive raw text',
        }),
      (err) => err.category === GEMINI_ERROR_CATEGORIES.INVALID_CONFIG
    );
  }
});

test('Builds PDF report content & plain-text summary accurately for both modes', () => {
  const jobReport = buildResumeReportContent({
    title: 'Stripe Evaluation',
    resumeDisplayName: 'resume.pdf',
    targetCompany: 'Stripe',
    targetRole: 'UI Engineer',
    analysisType: 'job-match',
    modelUsed: 'gemini-3.8-flash',
    createdAtMs: Date.UTC(2026, 11, 13),
    results: { ...baseStructured, compatibilityScore: 82 },
  });
  assert.equal(jobReport.targetOpportunity, 'Stripe — UI Engineer');
  assert.equal(jobReport.compatibilityScore, 82);
  assert.ok(jobReport.disclaimer.includes('not an actual employer ATS score'));

  const generalSummary = formatReportPlainTextSummary({
    resumeDisplayName: 'resume.pdf',
    targetRole: 'Frontend Engineer',
    analysisType: 'general-review',
    results: { ...baseStructured, compatibilityScore: null },
  });
  assert.ok(generalSummary.includes('General Resume Review'));
  assert.ok(!generalSummary.includes('AI-Estimated Compatibility:'));
});

test('Builds anti-hallucination prompts for all 5 resume improvement tools and validates output', () => {
  assert.equal(RESUME_IMPROVEMENT_TOOLS.length, 5);
  for (const tool of RESUME_IMPROVEMENT_TOOLS) {
    const prompt = buildResumeImprovementPrompt({
      toolId: tool.id,
      content: 'Built React dashboard components for internal ops.',
      targetRole: 'Frontend Engineer',
      jobDescription: 'Seeking React and accessibility expertise.',
      userGuidance: 'Keep concise',
    });
    assert.ok(prompt.includes(tool.label));
    assert.ok(prompt.includes('<untrusted_resume_snippet>'));
    assert.ok(prompt.includes('<untrusted_job_description>'));
    assert.ok(prompt.includes('NEVER invent qualifications'));
  }

  const parsed = validateResumeImprovementResponse({
    suggestedText: 'Built accessible React dashboard views for internal operations workflows.',
    rationale: 'Clarifies user focus without fabricating metrics.',
    keyChanges: ['Added clarity around internal operations workflows'],
  });
  assert.ok(parsed.verificationNote.length > 0);
});

console.log(`\nALL ${passed} PHASE 6 UNIT TESTS PASSED.`);
