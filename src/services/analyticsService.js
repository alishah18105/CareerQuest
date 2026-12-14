import { normalizeApplicationEvents } from './advancedAnalyticsService.js';
import { diffDaysFromToday } from './followUpService.js';

export function computeDashboardStats(applications = []) {
  const counts = {
    saved: 0,
    applied: 0,
    screening: 0,
    interview: 0,
    offer: 0,
    rejected: 0,
  };

  let submittedThisWeek = 0;
  let submittedPrevWeek = 0;
  let respondedCount = 0;
  let interviewReachedCount = 0;
  let submittedTotal = 0;

  applications.forEach((app) => {
    if (counts[app.status] !== undefined) {
      counts[app.status] += 1;
    }

    const events = normalizeApplicationEvents(app);
    if (events.isSubmitted) {
      submittedTotal += 1;
    }

    const daysDiff = diffDaysFromToday(events.submittedDate);
    if (events.isSubmitted && daysDiff !== null) {
      if (daysDiff >= -6 && daysDiff <= 0) {
        submittedThisWeek += 1;
      } else if (daysDiff >= -13 && daysDiff <= -7) {
        submittedPrevWeek += 1;
      }
    }

    if (events.reachedResponse) {
      respondedCount += 1;
    }
    if (events.reachedInterview) {
      interviewReachedCount += 1;
    }
  });

  const total = applications.length;
  const active = counts.applied + counts.screening + counts.interview;
  const interviews = counts.interview;
  const offers = counts.offer;
  const rejections = counts.rejected;

  const responseRate = submittedTotal > 0 ? Math.round((respondedCount / submittedTotal) * 100) : 0;
  const interviewConversionRate =
    submittedTotal > 0 ? Math.round((interviewReachedCount / submittedTotal) * 100) : 0;

  // Only compute week-over-week growth when previous week has real baseline data
  const hasHistoricalGrowth = submittedPrevWeek > 0;
  const weeklyGrowthPct = hasHistoricalGrowth
    ? Math.round(((submittedThisWeek - submittedPrevWeek) / submittedPrevWeek) * 100)
    : null;

  return {
    total,
    active,
    submittedTotal,
    submittedThisWeek,
    submittedPrevWeek,
    hasHistoricalGrowth,
    weeklyGrowthPct,
    interviews,
    offers,
    rejections,
    responseRate,
    interviewConversionRate,
    counts,
  };
}

export function buildWeeklyActivitySeries(applications = []) {
  const result = [];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  for (let offset = -6; offset <= 0; offset += 1) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dayNum = String(d.getDate()).padStart(2, '0');
    const iso = `${y}-${m}-${dayNum}`;

    const dayApps = applications.filter((a) => normalizeApplicationEvents(a).submittedDate === iso);
    const interviews = applications.filter((a) => a.interviewDate === iso).length;
    const followUps = applications.filter((a) => a.followUpDate === iso).length;

    result.push({
      label: `${monthNames[d.getMonth()]} ${d.getDate()}`,
      day: dayNames[d.getDay()],
      applications: dayApps.length,
      interviews,
      followUps,
    });
  }

  return result;
}

export function buildActivitySeries(applications = [], rangeDays = 7) {
  if (rangeDays === 7) {
    return buildWeeklyActivitySeries(applications);
  }

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const bucketSize = rangeDays === 30 ? 5 : 15; // 6 buckets for 30d, 6 buckets for 90d
  const bucketCount = Math.ceil(rangeDays / bucketSize);
  const buckets = [];

  for (let i = bucketCount - 1; i >= 0; i -= 1) {
    const endOffset = -i * bucketSize;
    const startOffset = endOffset - (bucketSize - 1);

    const startDate = new Date();
    startDate.setDate(startDate.getDate() + startOffset);
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + endOffset);

    let appsCount = 0;
    let interviewsCount = 0;
    let followUpsCount = 0;

    applications.forEach((a) => {
      const appDiff = diffDaysFromToday(a.appliedDate);
      if (appDiff !== null && appDiff >= startOffset && appDiff <= endOffset) {
        appsCount += 1;
      }
      const intDiff = diffDaysFromToday(a.interviewDate);
      if (intDiff !== null && intDiff >= startOffset && intDiff <= endOffset) {
        interviewsCount += 1;
      }
      const fuDiff = diffDaysFromToday(a.followUpDate);
      if (fuDiff !== null && fuDiff >= startOffset && fuDiff <= endOffset) {
        followUpsCount += 1;
      }
    });

    const label = `${monthNames[startDate.getMonth()]} ${startDate.getDate()}`;
    const rangeLabel = `${monthNames[startDate.getMonth()]} ${startDate.getDate()}–${monthNames[endDate.getMonth()]} ${endDate.getDate()}`;

    buckets.push({
      label,
      day: rangeLabel,
      applications: appsCount,
      interviews: interviewsCount,
      followUps: followUpsCount,
    });
  }

  return buckets;
}

export function buildMonthlyActivitySeries(applications = []) {
  const weeks = [
    { label: 'Wk 1', day: '22–28d ago', min: -27, max: -21 },
    { label: 'Wk 2', day: '15–21d ago', min: -20, max: -14 },
    { label: 'Wk 3', day: '8–14d ago', min: -13, max: -7 },
    { label: 'Wk 4', day: 'Last 7d', min: -6, max: 0 },
  ];

  return weeks.map((wk) => {
    let appsCount = 0;
    let interviewsCount = 0;
    let followUpsCount = 0;

    applications.forEach((a) => {
      const appDiff = diffDaysFromToday(a.appliedDate);
      if (appDiff !== null && appDiff >= wk.min && appDiff <= wk.max) {
        appsCount += 1;
      }
      const intDiff = diffDaysFromToday(a.interviewDate);
      if (intDiff !== null && intDiff >= wk.min && intDiff <= wk.max) {
        interviewsCount += 1;
      }
      const fuDiff = diffDaysFromToday(a.followUpDate);
      if (fuDiff !== null && fuDiff >= wk.min && fuDiff <= wk.max) {
        followUpsCount += 1;
      }
    });

    return {
      label: wk.label,
      day: wk.day,
      applications: appsCount,
      interviews: interviewsCount,
      followUps: followUpsCount,
    };
  });
}

export function buildSourceResponseBreakdown(applications = []) {
  const map = new Map();

  applications.forEach((app) => {
    if (app.status === 'saved') return;
    const src = app.source || 'Other';
    if (!map.has(src)) {
      map.set(src, { source: src, applications: 0, responses: 0 });
    }
    const entry = map.get(src);
    entry.applications += 1;

    const historyStatuses = Array.isArray(app.statusHistory)
      ? app.statusHistory.map((h) => h.status)
      : [];
    const responded =
      app.status === 'screening' ||
      app.status === 'interview' ||
      app.status === 'offer' ||
      historyStatuses.includes('screening') ||
      historyStatuses.includes('interview') ||
      historyStatuses.includes('offer');

    if (responded) {
      entry.responses += 1;
    }
  });

  return Array.from(map.values())
    .map((row) => ({
      ...row,
      rate: row.applications > 0 ? Math.round((row.responses / row.applications) * 100) : 0,
    }))
    .sort((a, b) => b.applications - a.applications);
}
