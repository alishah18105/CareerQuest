import {
  ACHIEVEMENT_DEFINITIONS,
  CAREER_LEVELS,
  XP_DAILY_CAPS,
  XP_REWARDS,
} from '../config/gamificationConfig.js';
import {
  diffCalendarDays,
  formatLocalIsoDate,
  normalizeApplicationEvents,
  parseIsoToLocalDayMs,
  toLocalIsoDate,
} from './advancedAnalyticsService.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_ABBR = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * Resolves the CareerQuest level band for a given XP total.
 */
export function resolveCareerLevel(totalXp = 0) {
  const safeXp = Math.max(0, Math.floor(Number(totalXp) || 0));
  let current = CAREER_LEVELS[0];
  for (const lvl of CAREER_LEVELS) {
    if (safeXp >= lvl.minXp) {
      current = lvl;
    } else {
      break;
    }
  }

  const next = CAREER_LEVELS.find((l) => l.level === current.level + 1) || null;
  const currentLevelMinXp = current.minXp;
  const nextLevelXp = next ? next.minXp : current.minXp;
  const span = next ? Math.max(1, next.minXp - current.minXp) : 1;
  const gainedInLevel = next ? safeXp - current.minXp : span;
  const progressPct = next ? Math.min(100, Math.max(0, Math.round((gainedInLevel / span) * 100))) : 100;

  return {
    level: current.level,
    levelTitle: current.title,
    iconKey: current.iconKey,
    summary: current.summary,
    currentXp: safeXp,
    currentLevelMinXp,
    nextLevelXp,
    xpToNextLevel: next ? Math.max(0, next.minXp - safeXp) : 0,
    progressPct,
    isMaxLevel: !next,
    nextLevelTitle: next ? next.title : 'Max Level Reached',
  };
}

/**
 * Returns local calendar Monday–Sunday bounds and ISO week key.
 */
export function getLocalWeekBounds(now = new Date()) {
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayIso = formatLocalIsoDate(todayLocal);
  const dow = todayLocal.getDay(); // 0=Sun..6=Sat
  const offsetToMonday = dow === 0 ? -6 : 1 - dow;
  const mondayDate = new Date(todayLocal.getTime() + offsetToMonday * DAY_MS);
  const sundayDate = new Date(mondayDate.getTime() + 6 * DAY_MS);
  const daysRemaining = Math.max(0, 6 - (dow === 0 ? 6 : dow - 1));

  return {
    todayIso,
    weekKey: formatLocalIsoDate(mondayDate),
    weekStartIso: formatLocalIsoDate(mondayDate),
    weekEndIso: formatLocalIsoDate(sundayDate),
    daysRemaining,
  };
}

/**
 * Calculates current and longest activity streaks from qualifying local calendar dates.
 * Supports an optional 1 flexible rest day per 7-day streak window so breaks don't penalize users.
 */
export function computeActivityStreak(
  qualifyingDatesIterable,
  now = new Date(),
  { allowRestDay = true } = {}
) {
  const dateSet = new Set(
    Array.from(qualifyingDatesIterable || []).filter((d) => parseIsoToLocalDayMs(d) !== null)
  );
  const todayIso = formatLocalIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  const todayMs = parseIsoToLocalDayMs(todayIso);

  const sortedAsc = Array.from(dateSet).sort();

  // Calculate longest streak across all recorded dates
  let longestStreak = 0;
  if (sortedAsc.length > 0) {
    let runActiveDays = 1;
    let restUsedAtMs = null;
    longestStreak = 1;

    for (let i = 1; i < sortedAsc.length; i += 1) {
      const prevMs = parseIsoToLocalDayMs(sortedAsc[i - 1]);
      const currMs = parseIsoToLocalDayMs(sortedAsc[i]);
      const gapDays = Math.round((currMs - prevMs) / DAY_MS);

      if (gapDays === 1) {
        runActiveDays += 1;
      } else if (
        allowRestDay &&
        gapDays === 2 &&
        (restUsedAtMs === null || currMs - restUsedAtMs >= 7 * DAY_MS)
      ) {
        restUsedAtMs = prevMs + DAY_MS;
        runActiveDays += 1;
      } else {
        runActiveDays = 1;
        restUsedAtMs = null;
      }
      if (runActiveDays > longestStreak) {
        longestStreak = runActiveDays;
      }
    }
  }

  // Calculate current active streak ending today or yesterday (or within 1 rest day)
  let currentStreak = 0;
  if (dateSet.size > 0) {
    let cursorMs = todayMs;
    if (!dateSet.has(todayIso)) {
      const yesterdayIso = formatLocalIsoDate(new Date(todayMs - DAY_MS));
      const twoDaysAgoIso = formatLocalIsoDate(new Date(todayMs - 2 * DAY_MS));
      if (dateSet.has(yesterdayIso)) {
        cursorMs = todayMs - DAY_MS;
      } else if (allowRestDay && dateSet.has(twoDaysAgoIso)) {
        cursorMs = todayMs - 2 * DAY_MS;
      } else {
        cursorMs = null;
      }
    }

    if (cursorMs !== null) {
      let restUsed = false;
      let restCooldownDays = 0;

      while (cursorMs >= 0) {
        const iso = formatLocalIsoDate(new Date(cursorMs));
        if (dateSet.has(iso)) {
          currentStreak += 1;
          cursorMs -= DAY_MS;
          if (restCooldownDays > 0) restCooldownDays -= 1;
        } else if (allowRestDay && !restUsed && restCooldownDays === 0) {
          const prevDayIso = formatLocalIsoDate(new Date(cursorMs - DAY_MS));
          if (dateSet.has(prevDayIso)) {
            restUsed = true;
            restCooldownDays = 6;
            cursorMs -= DAY_MS;
          } else {
            break;
          }
        } else {
          break;
        }
      }
    }
  }

  // Build Mon..Sun weekly strip for current local week
  const { weekStartIso } = getLocalWeekBounds(now);
  const weekStartMs = parseIsoToLocalDayMs(weekStartIso);
  const weekDays = DAY_ABBR.map((day, idx) => {
    const cellMs = weekStartMs + idx * DAY_MS;
    const iso = formatLocalIsoDate(new Date(cellMs));
    return {
      day,
      iso,
      active: dateSet.has(iso),
      isToday: iso === todayIso,
      isFuture: cellMs > todayMs,
    };
  });

  return {
    currentStreak,
    longestStreak: Math.max(longestStreak, currentStreak),
    activeDaysCount: dateSet.size,
    weekDays,
    allowRestDay,
  };
}

/**
 * Applies a daily count cap per reward category so repeatable activities cannot be spammed.
 */
function appendCappedEvent(events, dailyCounter, { id, type, category, description, xp, dateIso, referenceLabel, isEstimatedHistory = false }) {
  const safeDate = parseIsoToLocalDayMs(dateIso) !== null ? dateIso : '';
  const cap = XP_DAILY_CAPS[type];
  if (cap && safeDate) {
    const key = `${type}:${safeDate}`;
    const used = dailyCounter.get(key) || 0;
    if (used >= cap) {
      return false;
    }
    dailyCounter.set(key, used + 1);
  }
  events.push({
    id,
    type,
    category,
    description,
    xp,
    dateIso: safeDate,
    referenceLabel: referenceLabel || '',
    isEstimatedHistory,
  });
  return true;
}

/**
 * Central deterministic gamification computation across real applications,
 * saved resume analyses, saved coaching threads, and recorded quest/prep events.
 */
export function computeGamificationState({
  applications = [],
  resumeAnalyses = [],
  conversations = [],
  recordedEvents = [],
  userProfile = {},
  localBaselineXp = 0,
  includeDemoForPreview = false,
  now = new Date(),
}) {
  const weekBounds = getLocalWeekBounds(now);
  const todayIso = weekBounds.todayIso;

  // Exclude demo applications from authenticated personal progression (only shown in isolated Guest Demo Mode)
  const realApps = (Array.isArray(applications) ? applications : []).filter(
    (app) => includeDemoForPreview || !app?.isDemo
  );

  const seenEventIds = new Set();
  const dailyCounter = new Map();
  const xpEvents = [];
  const qualifyingDates = new Set();

  let submittedCount = 0;
  let followUpCompletedCount = 0;
  let screeningCount = 0;
  let interviewCount = 0;
  let offerCount = 0;
  let submittedToday = 0;
  let submittedThisWeek = 0;
  let followUpsCompletedToday = 0;
  let followUpsCompletedThisWeek = 0;

  // 1. Derive deterministic rewards from real applications & normalized status history
  realApps.forEach((app) => {
    const events = normalizeApplicationEvents(app);
    const label = `${app.company || 'Company'} — ${app.role || 'Role'}`;

    if (events.isSubmitted) {
      submittedCount += 1;
      const submitDate = events.submittedDate || toLocalIsoDate(app.createdAt) || todayIso;
      qualifyingDates.add(submitDate);

      if (submitDate === todayIso) submittedToday += 1;
      if (submitDate >= weekBounds.weekStartIso && submitDate <= weekBounds.weekEndIso) {
        submittedThisWeek += 1;
      }

      const submitId = `submit:${app.id}`;
      if (!seenEventIds.has(submitId)) {
        seenEventIds.add(submitId);
        appendCappedEvent(xpEvents, dailyCounter, {
          id: submitId,
          type: 'SUBMIT_APPLICATION',
          category: 'Applications',
          description: `Submitted application to ${app.company || 'Company'}`,
          xp: XP_REWARDS.SUBMIT_APPLICATION,
          dateIso: submitDate,
          referenceLabel: label,
          isEstimatedHistory: !events.submittedDate,
        });
      }
    }

    if (app.followUpCompleted) {
      followUpCompletedCount += 1;
      const fuDate =
        toLocalIsoDate(app.followUpDate) ||
        toLocalIsoDate(app.updatedAt) ||
        events.submittedDate ||
        '';
      if (fuDate) {
        qualifyingDates.add(fuDate);
        if (fuDate === todayIso) followUpsCompletedToday += 1;
        if (fuDate >= weekBounds.weekStartIso && fuDate <= weekBounds.weekEndIso) {
          followUpsCompletedThisWeek += 1;
        }
      }

      const fuId = `followup:${app.id}`;
      if (!seenEventIds.has(fuId)) {
        seenEventIds.add(fuId);
        appendCappedEvent(xpEvents, dailyCounter, {
          id: fuId,
          type: 'COMPLETE_FOLLOW_UP',
          category: 'Follow-ups',
          description: `Completed follow-up for ${app.company || 'Company'}`,
          xp: XP_REWARDS.COMPLETE_FOLLOW_UP,
          dateIso: fuDate,
          referenceLabel: label,
          isEstimatedHistory: !toLocalIsoDate(app.followUpDate),
        });
      }
    }

    if (events.reachedResponse) {
      screeningCount += 1;
      if (events.recordedResponseDate) qualifyingDates.add(events.recordedResponseDate);
      const scrId = `screening:${app.id}`;
      if (!seenEventIds.has(scrId)) {
        seenEventIds.add(scrId);
        appendCappedEvent(xpEvents, dailyCounter, {
          id: scrId,
          type: 'REACH_SCREENING',
          category: 'Milestones',
          description: `Reached screening with ${app.company || 'Company'}`,
          xp: XP_REWARDS.REACH_SCREENING,
          dateIso: events.recordedResponseDate || events.submittedDate,
          referenceLabel: label,
          isEstimatedHistory: !events.recordedResponseDate,
        });
      }
    }

    if (events.reachedInterview) {
      interviewCount += 1;
      if (events.recordedInterviewDate) qualifyingDates.add(events.recordedInterviewDate);
      const intId = `interview:${app.id}`;
      if (!seenEventIds.has(intId)) {
        seenEventIds.add(intId);
        appendCappedEvent(xpEvents, dailyCounter, {
          id: intId,
          type: 'REACH_INTERVIEW',
          category: 'Milestones',
          description: `Reached interview round at ${app.company || 'Company'}`,
          xp: XP_REWARDS.REACH_INTERVIEW,
          dateIso: events.recordedInterviewDate || events.submittedDate,
          referenceLabel: label,
          isEstimatedHistory: !events.recordedInterviewDate,
        });
      }
    }

    if (events.reachedOffer) {
      offerCount += 1;
      if (events.recordedOfferDate) qualifyingDates.add(events.recordedOfferDate);
      const offId = `offer:${app.id}`;
      if (!seenEventIds.has(offId)) {
        seenEventIds.add(offId);
        appendCappedEvent(xpEvents, dailyCounter, {
          id: offId,
          type: 'RECEIVE_OFFER',
          category: 'Outcomes',
          description: `Received offer from ${app.company || 'Company'}`,
          xp: XP_REWARDS.RECEIVE_OFFER,
          dateIso: events.recordedOfferDate || events.submittedDate,
          referenceLabel: label,
          isEstimatedHistory: !events.recordedOfferDate,
        });
      }
    }
  });

  // Track recorded resume_analysis run events by date to avoid double-crediting when user also saves the same report
  const recordedResumeRunsByDate = new Map();
  (Array.isArray(recordedEvents) ? recordedEvents : []).forEach((evt) => {
    if (evt?.type === 'resume_analysis') {
      const d = toLocalIsoDate(evt.dateIso) || '';
      recordedResumeRunsByDate.set(d, (recordedResumeRunsByDate.get(d) || 0) + 1);
    }
  });

  // 2. Saved Resume Lab analyses (real verified reviews, deduplicated against same-day recorded runs)
  let resumeReviewsCount = 0;
  let resumeReviewsThisWeek = 0;
  const savedSeenByDate = new Map();
  (Array.isArray(resumeAnalyses) ? resumeAnalyses : []).forEach((report) => {
    const rDate =
      toLocalIsoDate(report.createdAtMs ? new Date(report.createdAtMs) : report.createdAt) || '';
    if (rDate) {
      qualifyingDates.add(rDate);
      if (rDate >= weekBounds.weekStartIso && rDate <= weekBounds.weekEndIso) {
        resumeReviewsThisWeek += 1;
      }
    }
    resumeReviewsCount += 1;

    const alreadyRecordedOnDate = recordedResumeRunsByDate.get(rDate) || 0;
    const savedCountOnDate = (savedSeenByDate.get(rDate) || 0) + 1;
    savedSeenByDate.set(rDate, savedCountOnDate);
    if (savedCountOnDate <= alreadyRecordedOnDate) {
      return;
    }

    const rId = `resume_saved:${report.id}`;
    if (!seenEventIds.has(rId)) {
      seenEventIds.add(rId);
      appendCappedEvent(xpEvents, dailyCounter, {
        id: rId,
        type: 'RESUME_ANALYSIS',
        category: 'Preparation',
        description: `Completed Resume Lab review: ${report.title || report.resumeDisplayName || 'Resume'}`,
        xp: XP_REWARDS.RESUME_ANALYSIS,
        dateIso: rDate,
        referenceLabel: report.targetCompany || report.targetRole || 'Resume Lab',
      });
    }
  });

  // Track recorded Coach conversation IDs so Step 3 and Step 4 never double-credit one thread
  const recordedCoachConvIds = new Set();
  (Array.isArray(recordedEvents) ? recordedEvents : []).forEach((evt) => {
    const eid = String(evt?.eventId || '');
    if (eid.startsWith('coach_session_')) {
      recordedCoachConvIds.add(eid.slice('coach_session_'.length));
    } else {
      const m = eid.match(/^coach_\d{4}-\d{2}-\d{2}_(.+)$/);
      if (m && m[1] && m[1] !== 'session') {
        recordedCoachConvIds.add(m[1]);
      }
    }
  });

  // 3. Completed AI Career Coach sessions (only sessions with at least 2 messages / 1 reply)
  const knownCoachConvIds = new Set();
  let coachSessionsCount = 0;
  let coachSessionsToday = 0;
  let coachSessionsThisWeek = 0;
  (Array.isArray(conversations) ? conversations : []).forEach((conv) => {
    if ((Number(conv.messageCount) || 0) < 2) return;
    knownCoachConvIds.add(conv.id);
    coachSessionsCount += 1;
    const cDate =
      toLocalIsoDate(conv.createdAtMs ? new Date(conv.createdAtMs) : conv.createdAt) || '';
    if (cDate) {
      qualifyingDates.add(cDate);
      if (cDate === todayIso) coachSessionsToday += 1;
      if (cDate >= weekBounds.weekStartIso && cDate <= weekBounds.weekEndIso) {
        coachSessionsThisWeek += 1;
      }
    }

    const cId = `coach_session:${conv.id}`;
    if (!recordedCoachConvIds.has(conv.id) && !seenEventIds.has(cId)) {
      seenEventIds.add(cId);
      appendCappedEvent(xpEvents, dailyCounter, {
        id: cId,
        type: 'CAREER_PREP_TASK',
        category: 'Preparation',
        description: `Completed AI Coach session: ${conv.title || 'Career Guidance'}`,
        xp: XP_REWARDS.CAREER_PREP_TASK,
        dateIso: cDate,
        referenceLabel: 'AI Career Coach',
      });
    }
  });

  // 4. Persisted gamificationEvents (verified runs, manual prep tasks, daily/weekly quests)
  const completedQuestKeys = new Set();
  let extraResumeRuns = 0;
  let extraResumeRunsThisWeek = 0;
  let extraPrepToday = 0;
  let extraPrepTotal = 0;

  (Array.isArray(recordedEvents) ? recordedEvents : []).forEach((evt) => {
    if (!evt || !evt.eventId || seenEventIds.has(evt.eventId)) return;
    if (evt.type === 'achievement_seen') return;
    seenEventIds.add(evt.eventId);

    const eDate = toLocalIsoDate(evt.dateIso) || '';
    if (eDate) qualifyingDates.add(eDate);

    if (evt.questKey) {
      completedQuestKeys.add(evt.questKey);
    }

    if (evt.type === 'resume_analysis') {
      extraResumeRuns += 1;
      if (eDate >= weekBounds.weekStartIso && eDate <= weekBounds.weekEndIso) {
        extraResumeRunsThisWeek += 1;
      }
      appendCappedEvent(xpEvents, dailyCounter, {
        id: evt.eventId,
        type: 'RESUME_ANALYSIS',
        category: 'Preparation',
        description: evt.title || 'Completed verified Resume Lab analysis',
        xp: XP_REWARDS.RESUME_ANALYSIS,
        dateIso: eDate,
        referenceLabel: evt.referenceLabel || 'Resume Lab',
      });
    } else if (evt.type === 'career_prep') {
      const eid = String(evt.eventId || '');
      const coachConvId = eid.startsWith('coach_session_')
        ? eid.slice('coach_session_'.length)
        : (eid.match(/^coach_\d{4}-\d{2}-\d{2}_(.+)$/)?.[1] || '');
      const alreadyCountedInConversations = coachConvId && knownCoachConvIds.has(coachConvId);
      if (!alreadyCountedInConversations) {
        extraPrepTotal += 1;
        if (eDate === todayIso) extraPrepToday += 1;
      }
      appendCappedEvent(xpEvents, dailyCounter, {
        id: evt.eventId,
        type: 'CAREER_PREP_TASK',
        category: 'Preparation',
        description: evt.title || 'Completed career preparation task',
        xp: XP_REWARDS.CAREER_PREP_TASK,
        dateIso: eDate,
        referenceLabel: evt.referenceLabel || 'Career Prep',
      });
    } else if (evt.type === 'daily_quest') {
      appendCappedEvent(xpEvents, dailyCounter, {
        id: evt.eventId,
        type: 'DAILY_QUEST',
        category: 'Quests',
        description: evt.title || 'Completed daily quest',
        xp: XP_REWARDS.DAILY_QUEST,
        dateIso: eDate,
        referenceLabel: 'Daily Quest',
      });
    } else if (evt.type === 'weekly_quest') {
      appendCappedEvent(xpEvents, dailyCounter, {
        id: evt.eventId,
        type: 'WEEKLY_QUEST',
        category: 'Quests',
        description: evt.title || 'Completed weekly quest',
        xp: XP_REWARDS.WEEKLY_QUEST,
        dateIso: eDate,
        referenceLabel: 'Weekly Quest',
      });
    }
  });

  // 5. Application-scoped XP preservation floor (prevents XP loss on deletion,
  //    prevents delete+recreate farming, preserves legacy XP, and never swallows subsequent Quest/AI XP)
  const APP_XP_TYPES = new Set([
    'SUBMIT_APPLICATION',
    'COMPLETE_FOLLOW_UP',
    'REACH_SCREENING',
    'REACH_INTERVIEW',
    'RECEIVE_OFFER',
  ]);
  let currentAppXp = 0;
  let nonAppXp = 0;
  xpEvents.forEach((ev) => {
    if (APP_XP_TYPES.has(ev.type)) currentAppXp += ev.xp || 0;
    else nonAppXp += ev.xp || 0;
  });

  const legacyApps = realApps.filter((a) => !a?.xpModelVersion || Number(a.xpModelVersion) < 2);
  const legacyNonDemoAppXp =
    legacyApps.length * 50 +
    legacyApps.filter((a) => a.status === 'interview').length * 80 +
    legacyApps.filter((a) => a.status === 'offer').length * 150;

  const storedAppFloorXp = Math.max(
    Number(userProfile?.gamificationAppFloorXp) || 0,
    Number(localBaselineXp) || 0
  );
  const targetAppFloorXp = Math.max(currentAppXp, legacyNonDemoAppXp, storedAppFloorXp);
  let carryoverXp = Math.max(0, targetAppFloorXp - currentAppXp);

  // Backwards-compatibility guard for profiles that only stored combined gamificationBaselineXp
  const legacyCombinedFloor =
    userProfile?.gamificationAppFloorXp === undefined
      ? Number(userProfile?.gamificationBaselineXp) || 0
      : 0;
  if (legacyCombinedFloor > currentAppXp + carryoverXp + nonAppXp) {
    carryoverXp += legacyCombinedFloor - (currentAppXp + carryoverXp + nonAppXp);
  }

  if (carryoverXp > 0) {
    xpEvents.push({
      id: 'legacy_progress_preserved',
      type: 'LEGACY_CARRYOVER',
      category: 'Milestones',
      description: 'Previously earned CareerQuest progression preserved',
      xp: carryoverXp,
      dateIso: '',
      referenceLabel: 'Preserved Floor',
      isEstimatedHistory: true,
    });
  }

  const totalXp = xpEvents.reduce((sum, ev) => sum + (ev.xp || 0), 0);
  const appFloorXp = targetAppFloorXp;
  const levelInfo = resolveCareerLevel(totalXp);

  // 6. Activity Streak
  const allowRestDay = userProfile?.flexibleRestDay !== false;
  const streak = computeActivityStreak(qualifyingDates, now, { allowRestDay });

  // 7. Daily & Weekly Quests
  const totalResumeReviews = Math.max(resumeReviewsCount, extraResumeRuns);
  const totalResumeReviewsThisWeek = Math.max(resumeReviewsThisWeek, extraResumeRunsThisWeek);
  const totalPrepActions = coachSessionsCount + extraPrepTotal;
  const dailyTarget = Math.max(1, Number(userProfile?.dailyTarget) || 2);
  const weeklyTarget = Math.max(1, Number(userProfile?.weeklyTarget) || 5);

  const dailyQuests = [
    {
      id: `dq-submit-${todayIso}`,
      questKey: `daily_submit:${todayIso}`,
      scope: 'daily',
      title: 'Submit a relevant application',
      description: 'Log and submit 1 tailored role beyond Saved today.',
      xp: XP_REWARDS.DAILY_QUEST,
      progress: Math.min(1, submittedToday),
      target: 1,
      completed: submittedToday >= 1,
      trackingMode: 'auto',
      remainingLabel: 'Ends tonight',
      actionLabel: 'Add Application',
      actionType: 'open-add-modal',
    },
    {
      id: `dq-followup-${todayIso}`,
      questKey: `daily_followup:${todayIso}`,
      scope: 'daily',
      title: 'Complete a scheduled follow-up',
      description: 'Follow up on an active application or mark a reminder done today.',
      xp: XP_REWARDS.DAILY_QUEST,
      progress: Math.min(1, followUpsCompletedToday),
      target: 1,
      completed: followUpsCompletedToday >= 1,
      trackingMode: 'auto',
      remainingLabel: 'Ends tonight',
      actionLabel: 'Open Applications',
      actionType: 'nav-applications',
    },
    {
      id: `dq-prep-${todayIso}`,
      questKey: `daily_prep:${todayIso}`,
      scope: 'daily',
      title: 'Complete a career preparation task',
      description: 'Practice with AI Career Coach or mark an offline prep block complete.',
      xp: XP_REWARDS.DAILY_QUEST,
      progress:
        coachSessionsToday >= 1 ||
        extraPrepToday >= 1 ||
        completedQuestKeys.has(`daily_prep:${todayIso}`)
          ? 1
          : 0,
      target: 1,
      completed:
        coachSessionsToday >= 1 ||
        extraPrepToday >= 1 ||
        completedQuestKeys.has(`daily_prep:${todayIso}`),
      trackingMode:
        coachSessionsToday >= 1 || extraPrepToday >= 1 ? 'auto' : 'manual',
      remainingLabel: 'Ends tonight',
      actionLabel: 'Open Career Coach',
      actionType: 'nav-coach',
    },
    {
      id: `dq-review-opp-${todayIso}`,
      questKey: `daily_review_opp:${todayIso}`,
      scope: 'daily',
      title: 'Review an existing opportunity',
      description: 'Audit notes, timeline, or next steps for an open role in your pipeline.',
      xp: XP_REWARDS.DAILY_QUEST,
      progress: completedQuestKeys.has(`daily_review_opp:${todayIso}`) ? 1 : 0,
      target: 1,
      completed: completedQuestKeys.has(`daily_review_opp:${todayIso}`),
      trackingMode: 'manual',
      remainingLabel: 'Ends tonight',
      actionLabel: 'View Pipeline',
      actionType: 'nav-applications',
    },
  ];

  const weeklyQuests = [
    {
      id: `wq-submit-${weekBounds.weekKey}`,
      questKey: `weekly_submit:${weekBounds.weekKey}`,
      scope: 'weekly',
      title: `Submit ${weeklyTarget} applications this week`,
      description: 'Maintain consistent weekly outreach toward relevant target roles.',
      xp: XP_REWARDS.WEEKLY_QUEST,
      progress: Math.min(weeklyTarget, submittedThisWeek),
      target: weeklyTarget,
      completed: submittedThisWeek >= weeklyTarget,
      trackingMode: 'auto',
      remainingLabel:
        weekBounds.daysRemaining === 0
          ? 'Ends today'
          : `${weekBounds.daysRemaining}d left this week`,
      actionLabel: 'Track Applications',
      actionType: 'nav-applications',
    },
    {
      id: `wq-followups-${weekBounds.weekKey}`,
      questKey: `weekly_followups:${weekBounds.weekKey}`,
      scope: 'weekly',
      title: 'Complete two follow-ups',
      description: 'Keep warm recruiter threads and open applications moving.',
      xp: XP_REWARDS.WEEKLY_QUEST,
      progress: Math.min(2, followUpsCompletedThisWeek),
      target: 2,
      completed: followUpsCompletedThisWeek >= 2,
      trackingMode: 'auto',
      remainingLabel:
        weekBounds.daysRemaining === 0
          ? 'Ends today'
          : `${weekBounds.daysRemaining}d left this week`,
      actionLabel: 'Check Priorities',
      actionType: 'nav-overview',
    },
    {
      id: `wq-resume-${weekBounds.weekKey}`,
      questKey: `weekly_resume:${weekBounds.weekKey}`,
      scope: 'weekly',
      title: 'Review or improve a resume',
      description: 'Run a verified Resume Lab evaluation or bullet refinement.',
      xp: XP_REWARDS.WEEKLY_QUEST,
      progress: Math.min(1, totalResumeReviewsThisWeek),
      target: 1,
      completed: totalResumeReviewsThisWeek >= 1,
      trackingMode: 'auto',
      remainingLabel:
        weekBounds.daysRemaining === 0
          ? 'Ends today'
          : `${weekBounds.daysRemaining}d left this week`,
      actionLabel: 'Open Resume Lab',
      actionType: 'nav-resume',
    },
    {
      id: `wq-analytics-${weekBounds.weekKey}`,
      questKey: `weekly_analytics:${weekBounds.weekKey}`,
      scope: 'weekly',
      title: 'Review career performance',
      description: 'Inspect conversion rates, response speed, and source trends in Analytics.',
      xp: XP_REWARDS.WEEKLY_QUEST,
      progress: completedQuestKeys.has(`weekly_analytics:${weekBounds.weekKey}`) ? 1 : 0,
      target: 1,
      completed: completedQuestKeys.has(`weekly_analytics:${weekBounds.weekKey}`),
      trackingMode: 'manual',
      remainingLabel:
        weekBounds.daysRemaining === 0
          ? 'Ends today'
          : `${weekBounds.daysRemaining}d left this week`,
      actionLabel: 'Open Analytics',
      actionType: 'nav-analytics',
    },
    {
      id: `wq-interview-prep-${weekBounds.weekKey}`,
      questKey: `weekly_interview_prep:${weekBounds.weekKey}`,
      scope: 'weekly',
      title: 'Prepare for interviews',
      description: 'Complete a mock interview session or self-reported interview prep block.',
      xp: XP_REWARDS.WEEKLY_QUEST,
      progress:
        coachSessionsThisWeek >= 1 ||
        completedQuestKeys.has(`weekly_interview_prep:${weekBounds.weekKey}`)
          ? 1
          : 0,
      target: 1,
      completed:
        coachSessionsThisWeek >= 1 ||
        completedQuestKeys.has(`weekly_interview_prep:${weekBounds.weekKey}`),
      trackingMode: coachSessionsThisWeek >= 1 ? 'auto' : 'manual',
      remainingLabel:
        weekBounds.daysRemaining === 0
          ? 'Ends today'
          : `${weekBounds.daysRemaining}d left this week`,
      actionLabel: 'Practice with Coach',
      actionType: 'nav-coach',
    },
  ];

  // 8. Achievements (never fabricate unlock dates; use earliest qualifying date if recorded)
  const earliestSubmittedDate =
    realApps
      .map((a) => normalizeApplicationEvents(a))
      .filter((e) => e.isSubmitted && e.submittedDate)
      .map((e) => e.submittedDate)
      .sort()[0] || null;
  const earliestInterviewDate =
    realApps
      .map((a) => normalizeApplicationEvents(a))
      .filter((e) => e.reachedInterview && e.recordedInterviewDate)
      .map((e) => e.recordedInterviewDate)
      .sort()[0] || null;
  const earliestOfferDate =
    realApps
      .map((a) => normalizeApplicationEvents(a))
      .filter((e) => e.reachedOffer && e.recordedOfferDate)
      .map((e) => e.recordedOfferDate)
      .sort()[0] || null;

  const progressByAchievement = {
    'first-step': { current: submittedCount, date: earliestSubmittedDate },
    'building-momentum': { current: submittedCount, date: null },
    'opportunity-explorer': { current: submittedCount, date: null },
    'consistent-explorer': { current: streak.longestStreak, date: null },
    'resume-ready': { current: totalResumeReviews, date: null },
    'career-strategist': { current: totalPrepActions, date: null },
    'follow-up-pro': { current: followUpCompletedCount, date: null },
    'interview-milestone': { current: interviewCount, date: earliestInterviewDate },
    breakthrough: { current: offerCount, date: earliestOfferDate },
    'career-champion': { current: totalXp, date: null },
  };

  const achievements = ACHIEVEMENT_DEFINITIONS.map((def) => {
    const metric = progressByAchievement[def.id] || { current: 0, date: null };
    const unlocked = metric.current >= def.target;
    const pct = Math.min(100, Math.round((metric.current / Math.max(1, def.target)) * 100));
    return {
      ...def,
      unlocked,
      progressCurrent: Math.min(def.target, metric.current),
      progressTarget: def.target,
      progressPct: pct,
      unlockedDate: unlocked ? metric.date : null,
    };
  });

  const unlockedAchievementsCount = achievements.filter((a) => a.unlocked).length;
  const nextLockedAchievement = achievements.find((a) => !a.unlocked) || null;

  // 9. Sort XP timeline most recent first (undated legacy/estimated entries at end)
  const xpTimeline = [...xpEvents].sort((a, b) => {
    if (a.dateIso && b.dateIso && a.dateIso !== b.dateIso) {
      return b.dateIso.localeCompare(a.dateIso);
    }
    if (a.dateIso && !b.dateIso) return -1;
    if (!a.dateIso && b.dateIso) return 1;
    return (b.xp || 0) - (a.xp || 0);
  });

  // Expose backward-compatible momentum snapshot for Sidebar, TopNav, WelcomeBanner, CareerMomentumCard
  const momentum = {
    level: levelInfo.level,
    levelTitle: levelInfo.levelTitle,
    currentXp: levelInfo.currentXp,
    currentLevelMinXp: levelInfo.currentLevelMinXp,
    nextLevelXp: levelInfo.nextLevelXp,
    xpToNextLevel: levelInfo.xpToNextLevel,
    levelProgressPct: levelInfo.progressPct,
    isMaxLevel: levelInfo.isMaxLevel,
    streakDays: streak.currentStreak,
    bestStreakDays: streak.longestStreak,
    dailyGoalTarget: dailyTarget,
    dailyGoalCompleted: submittedToday,
    weeklyGoalTarget: weeklyTarget,
    weeklyGoalCompleted: submittedThisWeek,
    nextMilestone: nextLockedAchievement
      ? nextLockedAchievement.title
      : levelInfo.isMaxLevel
        ? 'Career Champion'
        : `Level ${levelInfo.level + 1}`,
    milestoneReward: nextLockedAchievement
      ? nextLockedAchievement.requirement
      : levelInfo.nextLevelTitle,
  };

  return {
    levelInfo,
    appFloorXp,
    streak,
    dailyQuests,
    weeklyQuests,
    achievements,
    unlockedAchievementsCount,
    xpTimeline,
    counts: {
      submittedCount,
      followUpCompletedCount,
      screeningCount,
      interviewCount,
      offerCount,
      totalResumeReviews,
      totalPrepActions,
      submittedToday,
      submittedThisWeek,
    },
    weekBounds,
    momentum,
  };
}

export function diffDaysSinceDate(isoStr, now = new Date()) {
  const todayIso = formatLocalIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  return diffCalendarDays(isoStr, todayIso);
}
