import assert from 'node:assert/strict';

const helpersUrl = new URL('../src/services/geminiAiHelpers.js', import.meta.url).href;
const toolsUrl = new URL('../src/data/coachTools.js', import.meta.url).href;

const { buildCareerContextPrompt } = await import(helpersUrl);
const {
  COACH_TOOL_DEFS,
  buildToolPrompt,
  deriveConversationTitle,
  groupConversationsByRecency,
} = await import(toolsUrl);

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

test('Exports all 6 specialized career tools', () => {
  assert.equal(COACH_TOOL_DEFS.length, 6);
  const ids = COACH_TOOL_DEFS.map((t) => t.id);
  assert.deepEqual(ids, [
    'cover-letter',
    'interview-prep',
    'follow-up',
    'skill-gap',
    'career-roadmap',
    'application-strategy',
  ]);
});

test('deriveConversationTitle builds clean titles without extra AI calls', () => {
  assert.equal(deriveConversationTitle('   '), 'Career Coaching');
  assert.equal(
    deriveConversationTitle('Help me prepare for a React interview at Stripe.'),
    'Help me prepare for a React interview at Stripe'
  );
  const long = deriveConversationTitle(
    'Create a detailed roadmap for transitioning from frontend developer to staff design engineer across twelve weeks'
  );
  assert.ok(long.length <= 53);
  assert.ok(long.endsWith('…'));
});

test('groupConversationsByRecency buckets Today, Yesterday, Previous 7 Days, and Older', () => {
  const now = new Date(2026, 11, 13, 14, 0, 0);
  const items = [
    { id: 'c1', updatedAtMs: new Date(2026, 11, 13, 9, 0, 0).getTime() },
    { id: 'c2', updatedAtMs: new Date(2026, 11, 12, 18, 0, 0).getTime() },
    { id: 'c3', updatedAtMs: new Date(2026, 11, 8, 12, 0, 0).getTime() },
    { id: 'c4', updatedAtMs: new Date(2026, 10, 20, 12, 0, 0).getTime() },
  ];

  const grouped = groupConversationsByRecency(items, now);
  assert.deepEqual(
    grouped.map((g) => [g.label, g.items.map((x) => x.id)]),
    [
      ['Today', ['c1']],
      ['Yesterday', ['c2']],
      ['Previous 7 Days', ['c3']],
      ['Older', ['c4']],
    ]
  );
});

test('buildToolPrompt handles all 6 tools safely without inventing qualifications', () => {
  const app = {
    company: 'Stripe',
    role: 'Frontend Engineer',
    description: 'Build reliable payment UI flows.',
  };

  const cl = buildToolPrompt(
    'cover-letter',
    { skills: 'React, TypeScript', experience: '3 yrs UI engineering', tone: 'Professional' },
    app
  );
  assert.ok(cl.includes('Stripe'));
  assert.ok(cl.includes('Never invent qualifications'));
  assert.ok(cl.includes('<untrusted_job_description>'));

  const mockIp = buildToolPrompt(
    'interview-prep',
    { prepMode: 'Mock interview (one question at a time)', interviewType: 'Technical', difficulty: 'Advanced' },
    app
  );
  assert.ok(mockIp.includes('Ask ONLY ONE question now'));

  const fu = buildToolPrompt('follow-up', { messageType: 'Interview thank-you message', channel: 'Email' }, app);
  assert.ok(fu.includes('Interview thank-you message'));
  assert.ok(fu.includes('review and send manually'));

  const sg = buildToolPrompt('skill-gap', { skills: 'React, CSS' }, app);
  assert.ok(sg.includes('Never claim I already know skills I did not list'));

  const cr = buildToolPrompt('career-roadmap', { targetRole: 'Design Engineer', timeframe: '8 weeks' });
  assert.ok(cr.includes('8 weeks'));

  const as = buildToolPrompt('application-strategy', { strategyQuestion: 'Improve response rate' });
  assert.ok(as.includes('never fabricate numbers'));
});

test('buildCareerContextPrompt isolates general, pipeline, and specific application context', () => {
  const sampleApps = [
    {
      id: 'app-1',
      company: 'Stripe',
      role: 'Frontend Engineer',
      status: 'interview',
      description: 'React & TypeScript role.',
      notes: 'SECRET_NOTE_A',
      recruiterName: 'PRIVATE_RECRUITER_A',
      recruiterContact: 'secret@stripe.test',
    },
    {
      id: 'app-2',
      company: 'Linear',
      role: 'Product Engineer',
      status: 'applied',
      notes: 'SECRET_NOTE_B',
    },
  ];
  const profile = {
    name: 'Private User Name',
    email: 'user@private.test',
    bio: 'Private Bio',
    roleTarget: 'Frontend Engineer',
    location: 'Remote',
  };
  const stats = { total: 2, active: 2, interviews: 1, offers: 0, rejected: 0, responseRate: 50 };

  const generalCtx = buildCareerContextPrompt({
    contextMode: 'general',
    userProfile: profile,
    stats,
    applications: sampleApps,
  });
  assert.ok(!generalCtx.includes('Stripe'));
  assert.ok(!generalCtx.includes('Pipeline Summary'));
  assert.ok(!generalCtx.includes('Private User Name'));

  const appCtx = buildCareerContextPrompt({
    contextMode: 'application',
    selectedApplication: sampleApps[0],
    userProfile: profile,
    stats,
    applications: sampleApps,
  });
  assert.ok(appCtx.includes('Stripe'));
  assert.ok(appCtx.includes('<untrusted_job_description>'));
  assert.ok(!appCtx.includes('Linear'));
  assert.ok(!appCtx.includes('SECRET_NOTE_A'));
  assert.ok(!appCtx.includes('PRIVATE_RECRUITER_A'));
  assert.ok(!appCtx.includes('secret@stripe.test'));
  assert.ok(!appCtx.includes('Private User Name'));
});

console.log(`\nALL ${passed} PHASE 5 UNIT TESTS PASSED.`);
