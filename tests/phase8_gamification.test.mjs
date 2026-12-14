import assert from 'node:assert/strict';

const configUrl = new URL('../src/config/gamificationConfig.js', import.meta.url).href;
const svcUrl = new URL('../src/services/gamificationService.js', import.meta.url).href;

const { CAREER_LEVELS, XP_REWARDS } = await import(configUrl);
const {
  computeActivityStreak,
  computeGamificationState,
  getLocalWeekBounds,
  resolveCareerLevel,
} = await import(svcUrl);

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

const FIXED_NOW = new Date(2026, 11, 13, 15, 0, 0);

test('Centralized 8 levels match specification and resolve boundaries accurately', () => {
  assert.equal(CAREER_LEVELS.length, 8);
  assert.deepEqual(
    CAREER_LEVELS.map((l) => [l.level, l.title, l.minXp]),
    [
      [1, 'Career Starter', 0],
      [2, 'Opportunity Seeker', 100],
      [3, 'Career Pathfinder', 250],
      [4, 'Career Explorer', 500],
      [5, 'Skill Builder', 1000],
      [6, 'Interview Ready', 2000],
      [7, 'Career Achiever', 3500],
      [8, 'Career Champion', 5000],
    ]
  );

  assert.equal(resolveCareerLevel(0).level, 1);
  assert.equal(resolveCareerLevel(99).level, 1);
  assert.equal(resolveCareerLevel(100).level, 2);
  assert.equal(resolveCareerLevel(250).levelTitle, 'Career Pathfinder');
  assert.equal(resolveCareerLevel(5500).isMaxLevel, true);
  assert.equal(resolveCareerLevel(5500).progressPct, 100);
});

test('Excludes demo apps and Saved-only opportunities from XP, streaks, quests, and achievements', () => {
  const state = computeGamificationState({
    applications: [
      { id: 'd1', company: 'DemoCo', role: 'Dev', status: 'offer', appliedDate: '2026-12-13', isDemo: true },
      { id: 's1', company: 'SavedCo', role: 'Dev', status: 'saved', appliedDate: '2026-12-13', isDemo: false },
    ],
    now: FIXED_NOW,
  });

  assert.equal(state.counts.submittedCount, 0);
  assert.equal(state.counts.offerCount, 0);
  assert.equal(state.streak.currentStreak, 0);
  assert.equal(state.achievements.every((a) => !a.unlocked), true);
});

test('Prevents duplicate stage rewards, preserves XP on rejection, and enforces daily caps', () => {
  const realApps = [
    {
      id: 'app1',
      company: 'Stripe',
      role: 'UI Eng',
      status: 'rejected',
      appliedDate: '2026-12-10',
      followUpCompleted: true,
      followUpDate: '2026-12-11',
      statusHistory: [
        { status: 'applied', changedAt: '2026-12-10' },
        { status: 'screening', changedAt: '2026-12-11' },
        { status: 'screening', changedAt: '2026-12-11' },
        { status: 'interview', changedAt: '2026-12-12' },
        { status: 'interview', changedAt: '2026-12-12' },
        { status: 'rejected', changedAt: '2026-12-13' },
      ],
    },
  ];

  const state = computeGamificationState({
    applications: realApps,
    now: FIXED_NOW,
  });

  assert.equal(state.levelInfo.currentXp, 20 + 15 + 25 + 50);
  assert.equal(state.achievements.find((a) => a.id === 'interview-milestone')?.unlocked, true);

  const spamApps = Array.from({ length: 7 }, (_, i) => ({
    id: `spam-${i}`,
    company: `Co ${i}`,
    role: 'Eng',
    status: 'applied',
    appliedDate: '2026-12-13',
  }));
  const spamState = computeGamificationState({
    applications: spamApps,
    userProfile: { gamificationBaselineXp: 0 },
    now: FIXED_NOW,
  });
  const submitEvents = spamState.xpTimeline.filter((e) => e.type === 'SUBMIT_APPLICATION');
  assert.equal(submitEvents.length, 5);
});

test('Prevents double-crediting same-day Resume Lab run + save and excludes unfinished Coach threads', () => {
  const state = computeGamificationState({
    applications: [],
    resumeAnalyses: [
      { id: 'ra1', title: 'Stripe Match', createdAtMs: new Date(2026, 11, 13, 12, 0).getTime() },
    ],
    conversations: [
      { id: 'conv-incomplete', title: 'Draft', messageCount: 1, createdAtMs: FIXED_NOW.getTime() },
      { id: 'conv-done', title: 'Interview Prep', messageCount: 2, createdAtMs: FIXED_NOW.getTime() },
    ],
    recordedEvents: [
      {
        eventId: 'resume_run_1',
        type: 'resume_analysis',
        dateIso: '2026-12-13',
        title: 'Resume Lab review: Stripe Match',
        xp: XP_REWARDS.RESUME_ANALYSIS,
      },
      {
        eventId: 'seen_1',
        type: 'achievement_seen',
        dateIso: '2026-12-13',
        title: 'Seen badge',
        xp: 0,
      },
    ],
    now: FIXED_NOW,
  });

  assert.equal(state.levelInfo.currentXp, 25 + 15);
  assert.equal(state.counts.totalPrepActions, 1);
  assert.equal(state.achievements.find((a) => a.id === 'resume-ready')?.unlocked, true);
  assert.equal(state.achievements.find((a) => a.id === 'career-strategist')?.unlocked, true);
});

test('Computes current & longest streaks cleanly with optional rest day and Mon–Sun boundaries', () => {
  const bounds = getLocalWeekBounds(FIXED_NOW);
  assert.equal(bounds.weekStartIso, '2026-12-07');
  assert.equal(bounds.weekEndIso, '2026-12-13');
  assert.equal(bounds.daysRemaining, 0);

  const flexStreak = computeActivityStreak(
    ['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-12', '2026-12-13'],
    FIXED_NOW,
    { allowRestDay: true }
  );
  assert.equal(flexStreak.currentStreak, 5);
  assert.equal(flexStreak.longestStreak, 5);
  assert.equal(flexStreak.weekDays.length, 7);

  const strictStreak = computeActivityStreak(
    ['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-12', '2026-12-13'],
    FIXED_NOW,
    { allowRestDay: false }
  );
  assert.equal(strictStreak.currentStreak, 2);
  assert.equal(strictStreak.longestStreak, 3);
});

test('Preserves existing legacy progress and omits fabricated unlock dates on missing history', () => {
  const legacyPreserved = computeGamificationState({
    applications: [],
    userProfile: { gamificationBaselineXp: 650 },
    now: FIXED_NOW,
  });
  assert.equal(legacyPreserved.levelInfo.currentXp, 650);
  assert.equal(legacyPreserved.levelInfo.level, 4);

  const undatedAppState = computeGamificationState({
    applications: [{ id: 'u1', company: 'X', role: 'Y', status: 'interview' }],
    now: FIXED_NOW,
  });
  const intAch = undatedAppState.achievements.find((a) => a.id === 'interview-milestone');
  assert.equal(intAch.unlocked, true);
  assert.equal(intAch.unlockedDate, null);
});

test('Evaluates daily and weekly quests accurately', () => {
  const state = computeGamificationState({
    applications: [
      { id: 'q1', company: 'A', role: 'R', status: 'applied', appliedDate: '2026-12-13', followUpCompleted: true, followUpDate: '2026-12-13' },
    ],
    recordedEvents: [
      {
        eventId: 'quest_daily_review_opp:2026-12-13',
        type: 'daily_quest',
        source: 'manual',
        dateIso: '2026-12-13',
        title: 'Review an existing opportunity',
        xp: XP_REWARDS.DAILY_QUEST,
        questKey: 'daily_review_opp:2026-12-13',
      },
    ],
    now: FIXED_NOW,
  });

  assert.equal(state.dailyQuests.find((q) => q.id.includes('submit'))?.completed, true);
  assert.equal(state.dailyQuests.find((q) => q.id.includes('followup'))?.completed, true);
  assert.equal(state.dailyQuests.find((q) => q.id.includes('review-opp'))?.completed, true);
  assert.equal(state.weeklyQuests.find((q) => q.id.includes('submit'))?.progress, 1);
});

test('Preserves earned XP after deleting applications, prevents delete+recreate farming, and deduplicates Coach events', () => {
  const initialState = computeGamificationState({
    applications: [
      { id: 'a1', company: 'Co1', role: 'Eng', status: 'applied', appliedDate: '2026-12-10' },
      { id: 'a2', company: 'Co2', role: 'Eng', status: 'applied', appliedDate: '2026-12-11' },
    ],
    now: FIXED_NOW,
  });
  assert.equal(initialState.levelInfo.currentXp, 100);

  const afterDeleteState = computeGamificationState({
    applications: [
      { id: 'a1', company: 'Co1', role: 'Eng', status: 'applied', appliedDate: '2026-12-10' },
    ],
    userProfile: { gamificationAppFloorXp: initialState.appFloorXp },
    localBaselineXp: initialState.appFloorXp,
    now: FIXED_NOW,
  });
  assert.equal(afterDeleteState.levelInfo.currentXp, 100);

  const afterRecreateState = computeGamificationState({
    applications: [
      { id: 'a1', company: 'Co1', role: 'Eng', status: 'applied', appliedDate: '2026-12-10' },
      { id: 'a3', company: 'Co3', role: 'Eng', status: 'applied', appliedDate: '2026-12-13' },
    ],
    userProfile: { gamificationAppFloorXp: initialState.appFloorXp },
    now: FIXED_NOW,
  });
  assert.equal(afterRecreateState.levelInfo.currentXp, 100);

  const coachDedupState = computeGamificationState({
    conversations: [
      { id: 'c1', title: 'Mock Interview', messageCount: 4, createdAtMs: FIXED_NOW.getTime() },
    ],
    recordedEvents: [
      {
        eventId: 'coach_session_c1',
        type: 'career_prep',
        source: 'auto',
        dateIso: '2026-12-13',
        title: 'Completed AI Career Coach session',
        xp: XP_REWARDS.CAREER_PREP_TASK,
      },
    ],
    now: FIXED_NOW,
  });
  assert.equal(coachDedupState.levelInfo.currentXp, 15);
  assert.equal(coachDedupState.counts.totalPrepActions, 1);
});

console.log(`\nALL ${passed} PHASE 8 UNIT TESTS PASSED.`);
