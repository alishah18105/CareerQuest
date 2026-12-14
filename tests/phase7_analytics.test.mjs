import assert from 'node:assert/strict';

const analyticsUrl = new URL('../src/services/advancedAnalyticsService.js', import.meta.url).href;
const pdfUrl = new URL('../src/services/analyticsReportExport.js', import.meta.url).href;

const {
  buildAnalyticsCoachPrompt,
  buildAnalyticsCsv,
  buildAnalyticsTrendSeries,
  buildConsistencyHeatmap,
  buildConversionFunnel,
  buildDistributions,
  buildSourceEffectiveness,
  computeAdvancedKpis,
  computeApplicationAging,
  computeResponseTimeMetrics,
  diffCalendarDays,
  escapeCsvCell,
  filterAnalyticsApplications,
  normalizeApplicationEvents,
  parseIsoToLocalDayMs,
  toLocalIsoDate,
} = await import(analyticsUrl);

const { buildAnalyticsPdfModel } = await import(pdfUrl);

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

const FIXED_NOW = new Date(2026, 11, 13, 15, 0, 0);

const SAMPLE_APPS = [
  {
    id: 'a1',
    company: 'Stripe',
    role: 'Frontend Engineer',
    status: 'offer',
    source: 'Referral',
    employmentType: 'Full-time',
    arrangement: 'Hybrid',
    appliedDate: '2026-12-01',
    recruiterName: 'PRIVATE_RECRUITER',
    recruiterContact: 'secret@stripe.test',
    notes: 'PRIVATE_NOTES_DO_NOT_EXPORT',
    isDemo: false,
    statusHistory: [
      { status: 'applied', changedAt: '2026-12-01' },
      { status: 'screening', changedAt: '2026-12-03' },
      { status: 'screening', changedAt: '2026-12-04' },
      { status: 'interview', changedAt: '2026-12-07' },
      { status: 'offer', changedAt: '2026-12-11' },
    ],
  },
  {
    id: 'a2',
    company: 'Linear',
    role: 'Product Engineer',
    status: 'interview',
    source: 'Company Website',
    employmentType: 'Full-time',
    arrangement: 'Remote',
    appliedDate: '2026-12-05',
    interviewDate: '2026-12-15',
    isDemo: false,
    statusHistory: [
      { status: 'applied', changedAt: '2026-12-05' },
      { status: 'interview', changedAt: '2026-12-10' },
    ],
  },
  {
    id: 'a3',
    company: 'Vercel',
    role: 'Design Engineer',
    status: 'applied',
    source: 'LinkedIn',
    employmentType: '',
    arrangement: '',
    appliedDate: '2026-11-05',
    isDemo: false,
    statusHistory: [{ status: 'applied', changedAt: '2026-11-05' }],
  },
  {
    id: 'a4',
    company: 'Figma',
    role: 'UI Engineer',
    status: 'saved',
    source: 'LinkedIn',
    appliedDate: '2026-12-10',
    isDemo: false,
    statusHistory: [],
  },
  {
    id: 'a5',
    company: 'DemoCo',
    role: 'Demo Role',
    status: 'offer',
    source: 'Indeed',
    appliedDate: '2026-12-12',
    isDemo: true,
    statusHistory: [
      { status: 'applied', changedAt: '2026-12-12' },
      { status: 'offer', changedAt: '2026-12-13' },
    ],
  },
];

test('Timezone-safe calendar date parsing and diff', () => {
  assert.equal(toLocalIsoDate('2026-12-12'), '2026-12-12');
  assert.equal(parseIsoToLocalDayMs('2026-02-30'), null);
  assert.equal(diffCalendarDays('2026-11-30', '2026-12-02'), 2);
});

test('Excludes demo records by default and applies date range presets accurately', () => {
  const res30 = filterAnalyticsApplications(SAMPLE_APPS, { datePreset: '30d', includeDemo: false }, FIXED_NOW);
  assert.equal(res30.dimensionMatched.length, 4);
  assert.equal(res30.periodApps.map((a) => a.id).includes('a3'), false);
  assert.equal(res30.periodApps.map((a) => a.id).includes('a5'), false);

  const resAllWithDemo = filterAnalyticsApplications(
    SAMPLE_APPS,
    { datePreset: 'all', includeDemo: true },
    FIXED_NOW
  );
  assert.equal(resAllWithDemo.periodApps.length, 5);

  const resCustom = filterAnalyticsApplications(
    SAMPLE_APPS,
    { datePreset: 'custom', customStart: '2026-12-01', customEnd: '2026-12-06', includeDemo: false },
    FIXED_NOW
  );
  assert.deepEqual(
    resCustom.periodApps.map((a) => a.id),
    ['a1', 'a2']
  );
});

test('Avoids double-counting duplicate statusHistory and supports stage skipping without fake screening date', () => {
  const ev1 = normalizeApplicationEvents(SAMPLE_APPS[0]);
  assert.equal(ev1.isSubmitted, true);
  assert.equal(ev1.responseTimeDays, 2);

  const ev2 = normalizeApplicationEvents(SAMPLE_APPS[1]);
  assert.equal(ev2.reachedResponse, true);
  assert.equal(ev2.reachedInterview, true);
  assert.equal(ev2.responseTimeDays, 5);

  const ev3 = normalizeApplicationEvents(SAMPLE_APPS[2]);
  assert.equal(ev3.responseTimeDays, null);
});

test('Computes KPIs with zero-denominator protection and excludes Saved from submitted denominator', () => {
  const emptyKpis = computeAdvancedKpis([], [], [], []);
  assert.equal(emptyKpis.totalSubmitted, 0);
  assert.equal(emptyKpis.responseRate, null);
  assert.equal(emptyKpis.interviewConversionRate, null);
  assert.equal(emptyKpis.offerConversionRate, null);
  assert.equal(emptyKpis.averageResponseDays, null);

  const { periodApps, previousPeriodApps, dimensionMatched } = filterAnalyticsApplications(
    SAMPLE_APPS,
    { datePreset: '30d', includeDemo: false },
    FIXED_NOW
  );
  const kpis = computeAdvancedKpis(periodApps, previousPeriodApps, dimensionMatched, []);
  assert.equal(kpis.totalSubmitted, 2);
  assert.equal(kpis.responseRate, 100);
  assert.equal(kpis.interviewConversionRate, 100);
  assert.equal(kpis.offerConversionRate, 50);
  assert.equal(kpis.averageResponseDays, 3.5);
});

test('Handles missing statusHistory gracefully in conversion funnel', () => {
  const noHistoryApps = [
    { id: 'x1', company: 'X', role: 'Dev', status: 'applied', appliedDate: '2026-12-10' },
  ];
  const noHistFunnel = buildConversionFunnel(noHistoryApps);
  assert.equal(noHistFunnel.hasReliableHistory, false);
  assert.equal(noHistFunnel.currentStageDistribution.find((s) => s.id === 'applied')?.count, 1);

  const realFunnel = buildConversionFunnel(SAMPLE_APPS.filter((a) => !a.isDemo));
  assert.equal(realFunnel.hasReliableHistory, true);
  assert.equal(realFunnel.stages[0].count, 3);
  assert.equal(realFunnel.stages[1].count, 2);
  assert.equal(realFunnel.stages[2].count, 2);
  assert.equal(realFunnel.stages[3].count, 1);
});

test('Computes source effectiveness, low-sample flags, response times, distributions, aging, and heatmap', () => {
  const realApps = SAMPLE_APPS.filter((a) => !a.isDemo);
  const sources = buildSourceEffectiveness(realApps);
  assert.equal(sources.length, 3);
  assert.equal(sources[0].isLowSample, true);

  const rt = computeResponseTimeMetrics(realApps);
  assert.equal(rt.sampleCount, 2);
  assert.equal(rt.averageDays, 3.5);
  assert.equal(rt.medianDays, 3.5);

  const aging = computeApplicationAging(realApps, [], FIXED_NOW);
  assert.equal(aging.buckets.find((b) => b.id === '30+')?.count, 1);
  assert.equal(aging.buckets.find((b) => b.id === '8-14')?.count, 1);

  const dist = buildDistributions(realApps);
  assert.equal(dist.employmentTypes.find((e) => e.name === 'Unspecified')?.value, 2);
  assert.equal(dist.arrangements.find((a) => a.name === 'Unspecified')?.value, 2);

  const heatmap = buildConsistencyHeatmap(realApps, '12w', FIXED_NOW);
  assert.equal(heatmap.totalSubmissions, 3);
  assert.equal(heatmap.activeDays, 3);

  const trends = buildAnalyticsTrendSeries(
    realApps,
    'daily',
    { startIso: '2026-12-01', endIso: '2026-12-13' },
    FIXED_NOW
  );
  assert.equal(trends.length, 13);
  assert.equal(trends.find((d) => d.key === '2026-12-01')?.submitted, 1);
});

test('Escapes CSV cells safely against formula injection and excludes private notes & recruiter PII', () => {
  assert.equal(escapeCsvCell('=CMD(1)'), '\'=CMD(1)');
  assert.equal(escapeCsvCell('=CMD("calc")'), '"\'=CMD(""calc"")"');
  assert.equal(escapeCsvCell('+1+1'), '\'+1+1');
  assert.equal(escapeCsvCell('-2+3'), '\'-2+3');
  assert.equal(escapeCsvCell('@SUM(A1:A2)'), '\'@SUM(A1:A2)');
  assert.equal(escapeCsvCell('Acme, "Inc"'), '"Acme, ""Inc"""');

  const csv = buildAnalyticsCsv(SAMPLE_APPS.filter((a) => !a.isDemo));
  assert.ok(csv.includes('Stripe'));
  assert.ok(!csv.includes('PRIVATE_RECRUITER'));
  assert.ok(!csv.includes('secret@stripe.test'));
  assert.ok(!csv.includes('PRIVATE_NOTES_DO_NOT_EXPORT'));
});

test('Builds PDF model and Coach prompt cleanly without PII', () => {
  const realApps = SAMPLE_APPS.filter((a) => !a.isDemo);
  const { bounds, periodApps, previousPeriodApps, dimensionMatched } = filterAnalyticsApplications(
    realApps,
    { datePreset: '30d', includeDemo: false },
    FIXED_NOW
  );
  const kpis = computeAdvancedKpis(periodApps, previousPeriodApps, dimensionMatched, []);
  const funnel = buildConversionFunnel(periodApps);
  const sources = buildSourceEffectiveness(periodApps);
  const aging = computeApplicationAging(dimensionMatched, [], FIXED_NOW);
  const responseTime = computeResponseTimeMetrics(periodApps);

  const pdfModel = buildAnalyticsPdfModel({
    bounds,
    filters: { includeDemo: false },
    kpis,
    funnel,
    sources,
    responseTime,
    aging,
    insights: [],
  });
  assert.equal(pdfModel.brandTitle, 'CareerQuest · Career Performance Analytics');
  assert.ok(pdfModel.definitionsAndLimitations.length >= 4);

  const coachPrompt = buildAnalyticsCoachPrompt({
    bounds,
    filters: { includeDemo: false },
    kpis,
    funnel,
    sources,
    aging,
  });
  assert.ok(!coachPrompt.includes('PRIVATE_RECRUITER'));
  assert.ok(!coachPrompt.includes('PRIVATE_NOTES_DO_NOT_EXPORT'));
});

console.log(`\nALL ${passed} PHASE 7 UNIT TESTS PASSED.`);
