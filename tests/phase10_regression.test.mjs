import assert from 'node:assert/strict';

const advUrl = new URL('../src/services/advancedAnalyticsService.js', import.meta.url).href;
const dashUrl = new URL('../src/services/analyticsService.js', import.meta.url).href;
const gamifUrl = new URL('../src/services/gamificationService.js', import.meta.url).href;

const {
  buildConversionFunnel,
  computeAdvancedKpis,
  normalizeApplicationEvents,
} = await import(advUrl);
const { computeDashboardStats } = await import(dashUrl);
const { computeGamificationState } = await import(gamifUrl);

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

const FIXED_NOW = new Date(2026, 11, 13, 15, 0, 0);

test('Excludes applications marked rejected without submission evidence from submitted denominators', () => {
  const apps = [
    {
      id: 'unsub-rej',
      company: 'ClosedBeforeApply',
      role: 'Dev',
      status: 'rejected',
      appliedDate: '',
      statusHistory: [{ status: 'saved', changedAt: '2026-12-01' }, { status: 'rejected', changedAt: '2026-12-05' }],
    },
    {
      id: 'sub-rej',
      company: 'ActualReject',
      role: 'Dev',
      status: 'rejected',
      appliedDate: '2026-12-02',
      statusHistory: [{ status: 'applied', changedAt: '2026-12-02' }, { status: 'rejected', changedAt: '2026-12-08' }],
    },
    {
      id: 'saved-only',
      company: 'SavedOnly',
      role: 'Dev',
      status: 'saved',
      appliedDate: '',
      statusHistory: [],
    },
  ];

  const evUnsub = normalizeApplicationEvents(apps[0]);
  const evSub = normalizeApplicationEvents(apps[1]);
  assert.equal(evUnsub.isSubmitted, false);
  assert.equal(evUnsub.isRejectedWithoutSubmission, true);
  assert.equal(evSub.isSubmitted, true);

  const funnel = buildConversionFunnel(apps);
  assert.equal(funnel.submittedCount, 1);
  assert.equal(funnel.unsubmittedRejectedCount, 1);

  const kpis = computeAdvancedKpis(apps, [], apps, []);
  assert.equal(kpis.totalSubmitted, 1);

  // Dashboard stats align with Advanced Analytics submitted denominator
  const dash = computeDashboardStats(apps);
  assert.equal(dash.submittedTotal, 1);
});

test('Distinguishes recorded employer responses from status-inferred proxies cleanly', () => {
  const apps = [
    {
      id: 'rec-1',
      company: 'RecordedCo',
      role: 'FE',
      status: 'interview',
      appliedDate: '2026-12-01',
      statusHistory: [
        { status: 'applied', changedAt: '2026-12-01' },
        { status: 'interview', changedAt: '2026-12-05' },
      ],
    },
    {
      id: 'proxy-1',
      company: 'ProxyCo',
      role: 'BE',
      status: 'screening',
      appliedDate: '2026-12-02',
      statusHistory: [],
    },
  ];

  const evRec = normalizeApplicationEvents(apps[0]);
  const evProxy = normalizeApplicationEvents(apps[1]);
  assert.equal(evRec.responseAttribution, 'recorded_history');
  assert.equal(evProxy.responseAttribution, 'status_proxy');

  const kpis = computeAdvancedKpis(apps, [], apps, []);
  assert.equal(kpis.responses, 2);
  assert.equal(kpis.recordedResponsesCount, 1);
  assert.equal(kpis.statusProxyResponsesCount, 1);
});

test('Phase 8/10 xpModelVersion=2 enforces daily caps and separates appFloor from subsequent Quest XP after deletion', () => {
  // 1. 7 v2 applications on the same day must cap at 5 * 20 = 100 XP (legacy carryover cannot inflate to 350 XP)
  const spamV2 = Array.from({ length: 7 }, (_, i) => ({
    id: `v2-${i}`,
    company: `Co ${i}`,
    role: 'Eng',
    status: 'applied',
    appliedDate: '2026-12-13',
    xpModelVersion: 2,
  }));
  const spamState = computeGamificationState({ applications: spamV2, now: FIXED_NOW });
  assert.equal(spamState.levelInfo.currentXp, 100);
  assert.equal(spamState.appFloorXp, 100);

  // 2. User deletes 1 app -> appFloorXp keeps 100 XP; then user completes Daily Quest (+25 XP) -> total becomes 125 XP (NOT swallowed!)
  const afterDeletePlusQuest = computeGamificationState({
    applications: spamV2.slice(0, 4), // 4 * 20 = 80 current app XP
    userProfile: { gamificationAppFloorXp: spamState.appFloorXp }, // floor = 100
    recordedEvents: [
      {
        eventId: 'quest_daily_review_opp:2026-12-13',
        type: 'daily_quest',
        source: 'manual',
        dateIso: '2026-12-13',
        title: 'Review an existing opportunity',
        xp: 25,
        questKey: 'daily_review_opp:2026-12-13',
      },
    ],
    now: FIXED_NOW,
  });
  assert.equal(afterDeletePlusQuest.levelInfo.currentXp, 125);

  // 3. User tries to recreate a 5th app to farm XP within existing appFloorXp=100 -> total remains 125 XP
  const afterRecreatePlusQuest = computeGamificationState({
    applications: spamV2.slice(0, 5), // 5 * 20 = 100 current app XP
    userProfile: { gamificationAppFloorXp: spamState.appFloorXp },
    recordedEvents: [
      {
        eventId: 'quest_daily_review_opp:2026-12-13',
        type: 'daily_quest',
        source: 'manual',
        dateIso: '2026-12-13',
        title: 'Review an existing opportunity',
        xp: 25,
        questKey: 'daily_review_opp:2026-12-13',
      },
    ],
    now: FIXED_NOW,
  });
  assert.equal(afterRecreatePlusQuest.levelInfo.currentXp, 125);
});

console.log(`\nALL ${passed} PHASE 10 REGRESSION TESTS PASSED.`);
