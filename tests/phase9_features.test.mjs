import assert from 'node:assert/strict';

const guestUrl = new URL('../src/services/guestDemoService.js', import.meta.url).href;
const helpersUrl = new URL('../src/services/geminiAiHelpers.js', import.meta.url).href;
const calendarUrl = new URL('../src/services/calendarService.js', import.meta.url).href;
const notifUrl = new URL('../src/services/notificationService.js', import.meta.url).href;
const exportUrl = new URL('../src/services/dataExportService.js', import.meta.url).href;
const gamifUrl = new URL('../src/services/gamificationService.js', import.meta.url).href;

const {
  GUEST_STORAGE_KEYS,
  buildGuestCoachDemoReply,
  buildGuestResumeDemoReport,
  loadGuestWorkspaceState,
  resetGuestWorkspaceData,
  saveGuestWorkspaceSlice,
} = await import(guestUrl);

const {
  detectPotentialDuplicates,
  mapImportedJobToApplicationPayload,
  validateExtractedJobPosting,
} = await import(helpersUrl);

const {
  buildCalendarEvents,
  buildCalendarMonthGrid,
  buildCalendarWeekDays,
  escapeIcsText,
  generateIcsContent,
  parseEventDateTime,
} = await import(calendarUrl);

const { DEFAULT_NOTIFICATION_PREFS, deriveNotifications } = await import(notifUrl);

const {
  buildApplicationsExportCsv,
  buildPersonalDataJson,
  sanitizeExportObject,
} = await import(exportUrl);

const { computeGamificationState } = await import(gamifUrl);

const mockStorage = new Map();
globalThis.window = {
  localStorage: {
    getItem: (k) => (mockStorage.has(k) ? mockStorage.get(k) : null),
    setItem: (k, v) => mockStorage.set(k, String(v)),
    removeItem: (k) => mockStorage.delete(k),
  },
};

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

const FIXED_NOW = new Date(2026, 11, 13, 10, 0, 0);

test('Guest storage keys remain isolated from authenticated keys & reset restores sample state', () => {
  Object.values(GUEST_STORAGE_KEYS).forEach((key) => {
    assert.equal(key.startsWith('cq_guest_demo_'), true);
  });

  window.localStorage.setItem('cq_gamification_events_userABC', JSON.stringify([{ eventId: 'e1' }]));
  window.localStorage.setItem('cq_notif_state_userABC', JSON.stringify({ readIds: ['r1'] }));

  saveGuestWorkspaceSlice('APPLICATIONS', [{ id: 'custom-guest-1', company: 'TestCo', role: 'Dev' }]);
  const beforeReset = loadGuestWorkspaceState();
  assert.equal(beforeReset.applications.length, 1);

  const afterReset = resetGuestWorkspaceData();
  assert.equal(afterReset.applications.length >= 6, true);
  assert.equal(afterReset.applications.every((a) => a.isDemo === true), true);

  assert.equal(
    JSON.parse(window.localStorage.getItem('cq_gamification_events_userABC')).length,
    1
  );

  const guestProg = computeGamificationState({
    applications: afterReset.applications,
    includeDemoForPreview: true,
    now: FIXED_NOW,
  });
  const authProgWithDemoOnly = computeGamificationState({
    applications: afterReset.applications,
    includeDemoForPreview: false,
    now: FIXED_NOW,
  });
  assert.equal(guestProg.counts.submittedCount > 0, true);
  assert.equal(authProgWithDemoOnly.counts.submittedCount, 0);
  assert.equal(authProgWithDemoOnly.levelInfo.currentXp, 0);

  assert.equal(buildGuestCoachDemoReply('Prepare').includes('Prerecorded'), true);
  assert.equal(buildGuestResumeDemoReport({ targetMode: 'general' }).results.compatibilityScore, null);
});

test('Smart Job Import validates structured fields, preserves empty missing values, and sanitizes URLs', () => {
  const valid = validateExtractedJobPosting({
    company: 'Linear',
    role: 'Product Engineer',
    description: 'Build fast issue workflows.',
    requiredSkills: ['TypeScript', 'React', 'TypeScript'],
    preferredSkills: ['GraphQL'],
    employmentType: 'Full-Time',
    arrangement: 'Hybrid',
    location: 'San Francisco',
    salary: '160,000 - 185,000',
    currency: 'usd',
    deadlineDate: '2026-12-30',
    source: 'LinkedIn Jobs',
    jobUrl: 'https://linear.app/careers/product-engineer',
    experienceRequirements: '3+ years',
  });

  assert.equal(valid.company, 'Linear');
  assert.equal(valid.employmentType, 'Full-time');
  assert.equal(valid.arrangement, 'Hybrid');
  assert.equal(valid.source, 'LinkedIn');
  assert.equal(valid.currency, 'USD');
  assert.deepEqual(valid.requiredSkills, ['TypeScript', 'React']);

  const partial = validateExtractedJobPosting({
    company: 'MinimalCo',
    role: 'Intern',
    jobUrl: 'javascript:alert(1)',
    deadlineDate: 'Next Friday',
  });
  assert.equal(partial.jobUrl, '');
  assert.equal(partial.deadlineDate, '');
  assert.equal(partial.salary, '');
  assert.equal(partial.location, '');
  assert.deepEqual(partial.requiredSkills, []);

  const mapped = mapImportedJobToApplicationPayload(valid);
  assert.equal(mapped.status, 'saved');
  assert.equal(mapped.appliedDate, '');
  assert.equal(mapped.salary, '160,000 - 185,000 (USD)');
});

test('Smart Job Import duplicate detection catches URL and normalized company/role matches', () => {
  const existing = [
    {
      id: 'app-1',
      company: 'Stripe Inc.',
      role: 'Frontend Engineer',
      status: 'applied',
      jobUrl: 'https://www.stripe.com/jobs/listing/fe?utm_source=linkedin',
    },
  ];

  const dupByUrl = detectPotentialDuplicates(
    {
      company: 'Stripe',
      role: 'Software Engineer, UI',
      jobUrl: 'https://stripe.com/jobs/listing/fe/',
    },
    existing
  );
  assert.equal(dupByUrl.length, 1);
  assert.equal(dupByUrl[0].reason.includes('Exact job URL match'), true);

  const dupByTitle = detectPotentialDuplicates(
    {
      company: 'Stripe',
      role: 'Frontend Engineer',
      jobUrl: '',
    },
    existing
  );
  assert.equal(dupByTitle.length, 1);
  assert.equal(dupByTitle[0].reason.includes('Matching company & role'), true);

  const distinct = detectPotentialDuplicates(
    {
      company: 'Vercel',
      role: 'Developer Advocate',
      jobUrl: 'https://vercel.com/careers/da',
    },
    existing
  );
  assert.equal(distinct.length, 0);
});

test('Calendar builds timezone-safe events, distinguishes date-only vs timed, and exports clean ICS', () => {
  const apps = [
    {
      id: 'app-1',
      company: 'Acme, Inc; Labs',
      role: 'Backend Engineer',
      status: 'interview',
      arrangement: 'Remote',
      location: 'Karachi, PK',
      interviewDate: '2026-12-15T14:30',
      followUpDate: '2026-12-18',
      deadlineDate: '2026-12-20',
      notes: 'SECRET PRIVATE NOTES SHOULD NEVER APPEAR IN ICS',
      recruiterName: 'Secret Recruiter',
      recruiterContact: 'secret@acme.example',
    },
  ];

  const events = buildCalendarEvents({
    applications: apps,
    gamificationEvents: [
      { eventId: 'p1', type: 'career_prep', dateIso: '2026-12-14', title: 'Mock prep' },
    ],
    now: FIXED_NOW,
  });

  assert.equal(events.length, 4);
  const interviewEv = events.find((e) => e.category === 'interview');
  const deadlineEv = events.find((e) => e.category === 'deadline');
  assert.equal(interviewEv.hasExplicitTime, true);
  assert.equal(interviewEv.timeLabel, '14:30');
  assert.equal(deadlineEv.hasExplicitTime, false);
  assert.equal(deadlineEv.allDay, true);
  assert.equal(parseEventDateTime('2026-12-20').hasExplicitTime, false);

  const monthCells = buildCalendarMonthGrid(2026, 11, '2026-12-13');
  assert.equal(monthCells.some((c) => c.iso === '2026-12-13' && c.isToday), true);
  const weekDays = buildCalendarWeekDays('2026-12-13', '2026-12-13');
  assert.equal(weekDays.length, 7);
  assert.equal(weekDays[0].iso, '2026-12-07');

  assert.equal(escapeIcsText('A, B; C\nD'), 'A\\, B\\; C\\nD');

  const ics = generateIcsContent(events, { now: FIXED_NOW });
  assert.equal(ics.includes('BEGIN:VCALENDAR'), true);
  assert.equal(ics.includes('DTSTART:20261215T143000'), true);
  assert.equal(ics.includes('DTSTART;VALUE=DATE:20261220'), true);
  assert.equal(ics.includes('DTEND;VALUE=DATE:20261221'), true);
  assert.equal(ics.includes('Acme\\, Inc\\; Labs'), true);
  assert.equal(ics.includes('SECRET PRIVATE NOTES'), false);
  assert.equal(ics.includes('secret@acme.example'), false);
});

test('Notification Center deduplicates IDs, preserves read/dismissed, and respects preferences', () => {
  const smartTasks = [
    { id: 't1', appId: 'a1', type: 'interview', title: 'Interview at Stripe', subtitle: 'FE', date: '2026-12-14', dueLabel: 'Tomorrow', daysDiff: 1, isUrgent: true, isOverdue: false },
    { id: 't2', appId: 'a1', type: 'interview', title: 'Interview at Stripe', subtitle: 'FE', date: '2026-12-14', dueLabel: 'Tomorrow', daysDiff: 1, isUrgent: true, isOverdue: false },
    { id: 't3', appId: 'a2', type: 'follow-up', title: 'Follow up Linear', subtitle: 'PE', date: '2026-12-10', dueLabel: '3d overdue', daysDiff: -3, isUrgent: true, isOverdue: true },
  ];
  const gamification = {
    achievements: [{ id: 'first-step', title: 'First Step', requirement: '1 submitted', unlocked: true, unlockedDate: '2026-12-10' }],
  };

  const full = deriveNotifications({
    smartTasks,
    gamification,
    prefs: DEFAULT_NOTIFICATION_PREFS,
    readIds: ['notif:achievement:first-step'],
    dismissedIds: [],
  });
  assert.equal(full.items.length, 3);
  assert.equal(full.unreadCount, 2);

  const filtered = deriveNotifications({
    smartTasks,
    gamification,
    prefs: { ...DEFAULT_NOTIFICATION_PREFS, interviews: false, overdueFollowUps: false },
    readIds: [],
    dismissedIds: [],
  });
  assert.equal(filtered.items.length, 1);
  assert.equal(filtered.items[0].category, 'achievement');
});

test('Personal data export protects CSV against formula injection and excludes sensitive data from JSON', () => {
  const csv = buildApplicationsExportCsv([
    {
      company: '=CMD("calc")',
      role: '+SUM(1,2)',
      status: 'applied',
      notes: '@evil',
      isDemo: false,
    },
    {
      company: 'DemoOnlyCo',
      role: 'Test',
      status: 'applied',
      isDemo: true,
    },
  ]);

  assert.equal(csv.includes("'=CMD"), true);
  assert.equal(csv.includes("'+SUM"), true);
  assert.equal(csv.includes("'@evil"), true);
  assert.equal(csv.includes('DemoOnlyCo'), false);

  const sanitized = sanitizeExportObject({
    name: 'Ayaan',
    apiKey: 'AIzaSecret',
    appCheckToken: 'tok',
    debugToken: 'dbg',
    password: '123',
    rawResumeText: 'secret text',
    pdfData: 'base64...',
    systemPrompt: 'prompt',
  });
  assert.equal(sanitized.name, 'Ayaan');
  assert.equal('apiKey' in sanitized, false);
  assert.equal('appCheckToken' in sanitized, false);
  assert.equal('debugToken' in sanitized, false);
  assert.equal('password' in sanitized, false);
  assert.equal('rawResumeText' in sanitized, false);
  assert.equal('pdfData' in sanitized, false);
  assert.equal('systemPrompt' in sanitized, false);

  const jsonExport = buildPersonalDataJson({
    selectedCategories: ['profile', 'conversations'],
    userProfile: { name: 'Ayaan', email: 'ayaan@example.com', token: 'hidden' },
    conversations: [{ id: 'c1', title: 'Prep' }],
    messagesByConvId: { c1: [{ id: 'm1', role: 'user', content: 'Hi' }] },
    missingCollections: ['conversation_messages:c2'],
  });

  assert.equal(Boolean(jsonExport.data.profile), true);
  assert.equal('token' in jsonExport.data.profile, false);
  assert.equal('applications' in jsonExport.data, false);
  assert.equal(jsonExport.data.conversations[0].messages.length, 1);
  assert.deepEqual(jsonExport.exportMetadata.incompleteCollections, ['conversation_messages:c2']);
});

console.log(`\nALL ${passed} PHASE 9 UNIT TESTS PASSED.`);
