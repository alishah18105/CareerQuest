import { PIPELINE_STAGES } from '../data/mockApplications.js';
import { formatDisplayDate } from './followUpService.js';

const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_ABBR = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Formats a local Date instance as YYYY-MM-DD without UTC shifting.
 */
export function formatLocalIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Normalizes date-only strings, ISO timestamps, Date instances, or Firestore timestamps
 * into a local calendar YYYY-MM-DD string.
 */
export function toLocalIsoDate(value) {
  if (!value) return '';
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? '' : formatLocalIsoDate(value);
  }
  if (typeof value?.toDate === 'function') {
    const d = value.toDate();
    return Number.isNaN(d.getTime()) ? '' : formatLocalIsoDate(d);
  }
  if (typeof value?.toMillis === 'function') {
    const d = new Date(value.toMillis());
    return Number.isNaN(d.getTime()) ? '' : formatLocalIsoDate(d);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return formatLocalIsoDate(parsed);
    }
  }
  return '';
}

/**
 * Parses YYYY-MM-DD into local midnight epoch ms (safe against timezone day shifts).
 */
export function parseIsoToLocalDayMs(isoStr) {
  if (!isoStr || typeof isoStr !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day);
  if (d.getFullYear() !== year || d.getMonth() !== month || d.getDate() !== day) {
    return null;
  }
  return d.getTime();
}

export function diffCalendarDays(startIso, endIso) {
  const startMs = parseIsoToLocalDayMs(startIso);
  const endMs = parseIsoToLocalDayMs(endIso);
  if (startMs === null || endMs === null) return null;
  return Math.round((endMs - startMs) / DAY_MS);
}

/**
 * Resolves active date bounds and comparable previous-period bounds for a filter preset.
 */
export function resolveDateRangeBounds(
  preset = '30d',
  customStart = '',
  customEnd = '',
  now = new Date()
) {
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayIso = formatLocalIsoDate(todayLocal);

  if (preset === 'all') {
    return {
      preset,
      label: 'All time',
      startIso: '',
      endIso: todayIso,
      prevStartIso: '',
      prevEndIso: '',
      hasComparablePrevious: false,
    };
  }

  if (preset === 'this-month') {
    const startDate = new Date(todayLocal.getFullYear(), todayLocal.getMonth(), 1);
    const startIso = formatLocalIsoDate(startDate);
    const spanDays = Math.max(1, (diffCalendarDays(startIso, todayIso) ?? 0) + 1);
    const prevEnd = new Date(startDate.getTime() - DAY_MS);
    const prevStart = new Date(prevEnd.getTime() - (spanDays - 1) * DAY_MS);
    return {
      preset,
      label: 'This month',
      startIso,
      endIso: todayIso,
      prevStartIso: formatLocalIsoDate(prevStart),
      prevEndIso: formatLocalIsoDate(prevEnd),
      hasComparablePrevious: true,
    };
  }

  if (preset === 'custom') {
    const validStart = parseIsoToLocalDayMs(customStart) !== null ? customStart : '';
    const validEnd = parseIsoToLocalDayMs(customEnd) !== null ? customEnd : todayIso;
    const startIso = validStart && validEnd && validStart > validEnd ? validEnd : validStart;
    const endIso = validStart && validEnd && validStart > validEnd ? validStart : validEnd;

    let prevStartIso = '';
    let prevEndIso = '';
    let hasComparablePrevious = false;
    if (startIso && endIso) {
      const spanDays = Math.max(1, (diffCalendarDays(startIso, endIso) ?? 0) + 1);
      const startMs = parseIsoToLocalDayMs(startIso);
      prevEndIso = formatLocalIsoDate(new Date(startMs - DAY_MS));
      prevStartIso = formatLocalIsoDate(new Date(startMs - spanDays * DAY_MS));
      hasComparablePrevious = true;
    }

    return {
      preset,
      label: startIso ? `${formatDisplayDate(startIso)} – ${formatDisplayDate(endIso)}` : 'Custom range',
      startIso,
      endIso,
      prevStartIso,
      prevEndIso,
      hasComparablePrevious,
    };
  }

  const dayMap = { '7d': 7, '30d': 30, '90d': 90 };
  const days = dayMap[preset] || 30;
  const startDate = new Date(todayLocal.getTime() - (days - 1) * DAY_MS);
  const prevEndDate = new Date(startDate.getTime() - DAY_MS);
  const prevStartDate = new Date(prevEndDate.getTime() - (days - 1) * DAY_MS);

  return {
    preset,
    label: `Last ${days} days`,
    startIso: formatLocalIsoDate(startDate),
    endIso: todayIso,
    prevStartIso: formatLocalIsoDate(prevStartDate),
    prevEndIso: formatLocalIsoDate(prevEndDate),
    hasComparablePrevious: true,
  };
}

/**
 * Normalizes an application's status history and milestones without double counting
 * or inventing response timestamps.
 */
export function normalizeApplicationEvents(app) {
  const status = app?.status || 'saved';
  const rawHistory = Array.isArray(app?.statusHistory) ? app.statusHistory : [];

  // Map each status to its earliest valid calendar date in statusHistory
  const earliestHistoryByStatus = {};
  rawHistory.forEach((entry) => {
    const st = entry?.status;
    if (!st) return;
    const dateIso = toLocalIsoDate(entry?.changedAt);
    if (!dateIso) return;
    if (!earliestHistoryByStatus[st] || dateIso < earliestHistoryByStatus[st]) {
      earliestHistoryByStatus[st] = dateIso;
    }
  });

  const explicitAppliedIso = toLocalIsoDate(app?.appliedDate);
  const historyAppliedIso = earliestHistoryByStatus.applied || '';
  const historyStatuses = new Set(rawHistory.map((h) => h?.status).filter(Boolean));

  // Reliable submission evidence: explicit appliedDate, active post-Saved status, or submission-stage history
  const hasSubmissionEvidence =
    Boolean(explicitAppliedIso) ||
    historyStatuses.has('applied') ||
    historyStatuses.has('screening') ||
    historyStatuses.has('interview') ||
    historyStatuses.has('offer');
  const isActiveSubmittedStage =
    status === 'applied' || status === 'screening' || status === 'interview' || status === 'offer';
  const isSubmitted = isActiveSubmittedStage || (status === 'rejected' && hasSubmissionEvidence);
  const isRejectedWithoutSubmission = status === 'rejected' && !hasSubmissionEvidence;
  const submittedDate = isSubmitted ? explicitAppliedIso || historyAppliedIso : '';
  const hasConfirmedSubmissionDate = Boolean(submittedDate);

  const reachedScreening =
    isSubmitted &&
    (status === 'screening' ||
      status === 'interview' ||
      status === 'offer' ||
      historyStatuses.has('screening'));
  const reachedInterview =
    isSubmitted &&
    (status === 'interview' ||
      status === 'offer' ||
      historyStatuses.has('interview') ||
      historyStatuses.has('offer'));
  const reachedOffer = isSubmitted && (status === 'offer' || historyStatuses.has('offer'));
  const reachedResponse = isSubmitted && (reachedScreening || reachedInterview || reachedOffer);

  // Explicit earliest response timestamp from statusHistory (screening -> interview -> offer)
  const responseCandidates = ['screening', 'interview', 'offer']
    .map((st) => earliestHistoryByStatus[st])
    .filter(Boolean)
    .sort();
  const recordedResponseDate = isSubmitted ? responseCandidates[0] || '' : '';
  const responseAttribution = recordedResponseDate
    ? 'recorded_history'
    : reachedResponse
      ? 'status_proxy'
      : 'none';

  const interviewEventCandidates = [
    earliestHistoryByStatus.interview,
    earliestHistoryByStatus.offer,
  ]
    .filter(Boolean)
    .sort();
  const recordedInterviewDate = isSubmitted
    ? interviewEventCandidates[0] || toLocalIsoDate(app?.interviewDate) || ''
    : '';
  const recordedOfferDate = isSubmitted ? earliestHistoryByStatus.offer || '' : '';

  // Compute response time ONLY when both submittedDate and explicit history response date exist
  let responseTimeDays = null;
  if (submittedDate && recordedResponseDate) {
    const diff = diffCalendarDays(submittedDate, recordedResponseDate);
    if (diff !== null && diff >= 0) {
      responseTimeDays = diff;
    }
  }

  // Last recorded activity date
  const allDates = [
    submittedDate,
    ...Object.values(earliestHistoryByStatus),
    toLocalIsoDate(app?.interviewDate),
    toLocalIsoDate(app?.followUpDate),
    toLocalIsoDate(app?.updatedAt),
  ].filter(Boolean);
  allDates.sort();
  const lastActivityDate = allDates.length > 0 ? allDates[allDates.length - 1] : '';

  return {
    isSubmitted,
    hasSubmissionEvidence,
    hasConfirmedSubmissionDate,
    isRejectedWithoutSubmission,
    submittedDate,
    reachedResponse,
    responseAttribution,
    reachedInterview,
    reachedOffer,
    recordedResponseDate,
    recordedInterviewDate,
    recordedOfferDate,
    responseTimeDays,
    earliestHistoryByStatus,
    lastActivityDate,
    historyCount: rawHistory.length,
  };
}

function matchesDimensionFilters(app, filters) {
  if (!filters.includeDemo && app.isDemo) return false;
  if (filters.source && filters.source !== 'all') {
    const src = (app.source || 'Other').trim() || 'Other';
    if (src !== filters.source) return false;
  }
  if (filters.employmentType && filters.employmentType !== 'all') {
    const emp = (app.employmentType || 'Unspecified').trim() || 'Unspecified';
    if (emp !== filters.employmentType) return false;
  }
  if (filters.arrangement && filters.arrangement !== 'all') {
    const arr = (app.arrangement || 'Unspecified').trim() || 'Unspecified';
    if (arr !== filters.arrangement) return false;
  }
  if (filters.status && filters.status !== 'all') {
    if ((app.status || 'saved') !== filters.status) return false;
  }
  return true;
}

function isDateWithinBounds(dateIso, startIso, endIso) {
  if (!dateIso) return false;
  if (startIso && dateIso < startIso) return false;
  if (endIso && dateIso > endIso) return false;
  return true;
}

/**
 * Filters applications by demo flag, dimensions, and date window.
 * Returns both period-filtered records and current-snapshot records (ignoring date bounds).
 */
export function filterAnalyticsApplications(applications = [], filters = {}, now = new Date()) {
  const bounds = resolveDateRangeBounds(
    filters.datePreset || '30d',
    filters.customStart,
    filters.customEnd,
    now
  );

  const dimensionMatched = applications.filter((app) => matchesDimensionFilters(app, filters));

  const periodApps = dimensionMatched.filter((app) => {
    if (bounds.preset === 'all' && !bounds.startIso) return true;
    const events = normalizeApplicationEvents(app);
    const refDate = events.submittedDate || toLocalIsoDate(app.appliedDate);
    if (!refDate) return false;
    return isDateWithinBounds(refDate, bounds.startIso, bounds.endIso);
  });

  const previousPeriodApps = bounds.hasComparablePrevious
    ? dimensionMatched.filter((app) => {
        const events = normalizeApplicationEvents(app);
        const refDate = events.submittedDate || toLocalIsoDate(app.appliedDate);
        if (!refDate) return false;
        return isDateWithinBounds(refDate, bounds.prevStartIso, bounds.prevEndIso);
      })
    : [];

  return {
    bounds,
    dimensionMatched,
    periodApps,
    previousPeriodApps,
  };
}

export function computeResponseTimeMetrics(applications = []) {
  const samples = [];
  const bySourceMap = new Map();

  applications.forEach((app) => {
    const events = normalizeApplicationEvents(app);
    if (events.responseTimeDays === null) return;
    samples.push(events.responseTimeDays);

    const src = (app.source || 'Other').trim() || 'Other';
    if (!bySourceMap.has(src)) {
      bySourceMap.set(src, []);
    }
    bySourceMap.get(src).push(events.responseTimeDays);
  });

  if (samples.length === 0) {
    return {
      sampleCount: 0,
      averageDays: null,
      medianDays: null,
      distribution: [
        { bucket: '0–2d', count: 0 },
        { bucket: '3–7d', count: 0 },
        { bucket: '8–14d', count: 0 },
        { bucket: '15+d', count: 0 },
      ],
      bySource: [],
    };
  }

  const sorted = [...samples].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, n) => acc + n, 0);
  const averageDays = Math.round((sum / sorted.length) * 10) / 10;
  const mid = Math.floor(sorted.length / 2);
  const medianDays =
    sorted.length % 2 === 1
      ? sorted[mid]
      : Math.round(((sorted[mid - 1] + sorted[mid]) / 2) * 10) / 10;

  const distCounts = { '0–2d': 0, '3–7d': 0, '8–14d': 0, '15+d': 0 };
  sorted.forEach((d) => {
    if (d <= 2) distCounts['0–2d'] += 1;
    else if (d <= 7) distCounts['3–7d'] += 1;
    else if (d <= 14) distCounts['8–14d'] += 1;
    else distCounts['15+d'] += 1;
  });

  const bySource = Array.from(bySourceMap.entries())
    .map(([source, vals]) => ({
      source,
      sampleCount: vals.length,
      averageDays: Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10,
      isLowSample: vals.length < 3,
    }))
    .sort((a, b) => b.sampleCount - a.sampleCount);

  return {
    sampleCount: sorted.length,
    averageDays,
    medianDays,
    distribution: Object.entries(distCounts).map(([bucket, count]) => ({ bucket, count })),
    bySource,
  };
}

export function computeAdvancedKpis(
  periodApps = [],
  previousPeriodApps = [],
  currentSnapshotApps = [],
  smartTasks = []
) {
  const submittedEvents = periodApps.map((a) => normalizeApplicationEvents(a)).filter((e) => e.isSubmitted);
  const prevSubmittedCount = previousPeriodApps
    .map((a) => normalizeApplicationEvents(a))
    .filter((e) => e.isSubmitted).length;

  const totalSubmitted = submittedEvents.length;
  const responses = submittedEvents.filter((e) => e.reachedResponse).length;
  const recordedResponsesCount = submittedEvents.filter(
    (e) => e.responseAttribution === 'recorded_history'
  ).length;
  const statusProxyResponsesCount = submittedEvents.filter(
    (e) => e.responseAttribution === 'status_proxy'
  ).length;
  const interviews = submittedEvents.filter((e) => e.reachedInterview).length;
  const offers = submittedEvents.filter((e) => e.reachedOffer).length;

  const responseRate = totalSubmitted > 0 ? Math.round((responses / totalSubmitted) * 100) : null;
  const interviewConversionRate =
    totalSubmitted > 0 ? Math.round((interviews / totalSubmitted) * 100) : null;
  const offerConversionRate =
    totalSubmitted > 0 ? Math.round((offers / totalSubmitted) * 100) : null;

  const responseTime = computeResponseTimeMetrics(periodApps);

  // Current snapshot metrics (independent of date window)
  const activeApplications = currentSnapshotApps.filter((a) =>
    ['applied', 'screening', 'interview'].includes(a.status)
  ).length;
  const snapshotIds = new Set(currentSnapshotApps.map((a) => a.id));
  const followUpAppIds = new Set(
    smartTasks
      .filter((t) => t.type === 'follow-up' && snapshotIds.has(t.appId))
      .map((t) => t.appId)
  );

  const submittedGrowthPct =
    prevSubmittedCount > 0
      ? Math.round(((totalSubmitted - prevSubmittedCount) / prevSubmittedCount) * 100)
      : null;

  return {
    totalSubmitted,
    prevSubmittedCount,
    submittedGrowthPct,
    responses,
    recordedResponsesCount,
    statusProxyResponsesCount,
    interviews,
    offers,
    responseRate,
    interviewConversionRate,
    offerConversionRate,
    averageResponseDays: responseTime.averageDays,
    medianResponseDays: responseTime.medianDays,
    responseTimeSampleCount: responseTime.sampleCount,
    activeApplications,
    requiringFollowUp: followUpAppIds.size,
  };
}

export function buildAnalyticsTrendSeries(
  apps = [],
  aggregation = 'daily',
  bounds,
  now = new Date()
) {
  const todayIso = bounds?.endIso || formatLocalIsoDate(now);
  let startIso = bounds?.startIso;

  if (!startIso) {
    // Infer earliest valid date from apps, falling back to 30 days ago
    const dates = apps
      .map((a) => normalizeApplicationEvents(a).submittedDate || toLocalIsoDate(a.appliedDate))
      .filter(Boolean)
      .sort();
    startIso =
      dates[0] ||
      formatLocalIsoDate(new Date(parseIsoToLocalDayMs(todayIso) - 29 * DAY_MS));
  }

  const startMs = parseIsoToLocalDayMs(startIso);
  const endMs = parseIsoToLocalDayMs(todayIso);
  if (startMs === null || endMs === null || startMs > endMs) return [];

  const bucketsMap = new Map();

  const getBucketKeyAndLabel = (iso) => {
    const ms = parseIsoToLocalDayMs(iso);
    if (ms === null) return null;
    const d = new Date(ms);

    if (aggregation === 'monthly') {
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      return { key, label: `${MONTH_ABBR[d.getMonth()]} ${String(d.getFullYear()).slice(2)}` };
    }

    if (aggregation === 'weekly') {
      const dayOfWeek = d.getDay();
      const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const weekStart = new Date(ms + mondayOffset * DAY_MS);
      const key = formatLocalIsoDate(weekStart);
      return { key, label: `${MONTH_ABBR[weekStart.getMonth()]} ${weekStart.getDate()}` };
    }

    return { key: iso, label: `${MONTH_ABBR[d.getMonth()]} ${d.getDate()}` };
  };

  // Seed continuous buckets across window
  for (let cursor = startMs; cursor <= endMs; cursor += DAY_MS) {
    const iso = formatLocalIsoDate(new Date(cursor));
    const meta = getBucketKeyAndLabel(iso);
    if (meta && !bucketsMap.has(meta.key)) {
      bucketsMap.set(meta.key, {
        key: meta.key,
        label: meta.label,
        submitted: 0,
        responses: 0,
        interviews: 0,
        offers: 0,
      });
    }
  }

  apps.forEach((app) => {
    const events = normalizeApplicationEvents(app);
    if (events.submittedDate && isDateWithinBounds(events.submittedDate, startIso, todayIso)) {
      const b = getBucketKeyAndLabel(events.submittedDate);
      if (b && bucketsMap.has(b.key)) bucketsMap.get(b.key).submitted += 1;
    }
    if (
      events.recordedResponseDate &&
      isDateWithinBounds(events.recordedResponseDate, startIso, todayIso)
    ) {
      const b = getBucketKeyAndLabel(events.recordedResponseDate);
      if (b && bucketsMap.has(b.key)) bucketsMap.get(b.key).responses += 1;
    }
    if (
      events.recordedInterviewDate &&
      isDateWithinBounds(events.recordedInterviewDate, startIso, todayIso)
    ) {
      const b = getBucketKeyAndLabel(events.recordedInterviewDate);
      if (b && bucketsMap.has(b.key)) bucketsMap.get(b.key).interviews += 1;
    }
    if (
      events.recordedOfferDate &&
      isDateWithinBounds(events.recordedOfferDate, startIso, todayIso)
    ) {
      const b = getBucketKeyAndLabel(events.recordedOfferDate);
      if (b && bucketsMap.has(b.key)) bucketsMap.get(b.key).offers += 1;
    }
  });

  return Array.from(bucketsMap.values());
}

export function buildConversionFunnel(apps = []) {
  const normalized = apps.map((app) => ({ app, events: normalizeApplicationEvents(app) }));
  const submitted = normalized.filter((item) => item.events.isSubmitted);
  const submittedCount = submitted.length;

  const respondedCount = submitted.filter((item) => item.events.reachedResponse).length;
  const recordedRespondedCount = submitted.filter(
    (item) => item.events.responseAttribution === 'recorded_history'
  ).length;
  const proxyRespondedCount = submitted.filter(
    (item) => item.events.responseAttribution === 'status_proxy'
  ).length;
  const interviewCount = submitted.filter((item) => item.events.reachedInterview).length;
  const offerCount = submitted.filter((item) => item.events.reachedOffer).length;
  const rejectedCount = submitted.filter((item) => item.app.status === 'rejected').length;
  const unsubmittedRejectedCount = normalized.filter(
    (item) => item.events.isRejectedWithoutSubmission
  ).length;

  const appsWithHistory = submitted.filter((item) => item.events.historyCount > 0).length;
  const hasReliableHistory = submittedCount > 0 && appsWithHistory > 0;

  const stages = [
    {
      id: 'submitted',
      label: 'Submitted',
      count: submittedCount,
      pctOfSubmitted: submittedCount > 0 ? 100 : null,
      stepConversionPct: null,
      color: '#6D4AFF',
    },
    {
      id: 'responded',
      label: 'Employer Responded',
      count: respondedCount,
      pctOfSubmitted:
        submittedCount > 0 ? Math.round((respondedCount / submittedCount) * 100) : null,
      stepConversionPct:
        submittedCount > 0 ? Math.round((respondedCount / submittedCount) * 100) : null,
      color: '#D97706',
    },
    {
      id: 'interview',
      label: 'Interview Reached',
      count: interviewCount,
      pctOfSubmitted:
        submittedCount > 0 ? Math.round((interviewCount / submittedCount) * 100) : null,
      stepConversionPct:
        respondedCount > 0 ? Math.round((interviewCount / respondedCount) * 100) : null,
      color: '#2563EB',
    },
    {
      id: 'offer',
      label: 'Offer Received',
      count: offerCount,
      pctOfSubmitted:
        submittedCount > 0 ? Math.round((offerCount / submittedCount) * 100) : null,
      stepConversionPct:
        interviewCount > 0 ? Math.round((offerCount / interviewCount) * 100) : null,
      color: '#059669',
    },
  ];

  const currentStageDistribution = PIPELINE_STAGES.map((stage) => {
    const count = apps.filter((a) => (a.status || 'saved') === stage.id).length;
    return {
      id: stage.id,
      label: stage.label,
      count,
      pct: apps.length > 0 ? Math.round((count / apps.length) * 100) : 0,
      color: stage.color,
    };
  });

  return {
    submittedCount,
    rejectedCount,
    unsubmittedRejectedCount,
    recordedRespondedCount,
    proxyRespondedCount,
    hasReliableHistory,
    stages,
    currentStageDistribution,
  };
}

export function buildSourceEffectiveness(apps = []) {
  const map = new Map();

  apps.forEach((app) => {
    const events = normalizeApplicationEvents(app);
    if (!events.isSubmitted) return;

    const source = (app.source || 'Other').trim() || 'Other';
    if (!map.has(source)) {
      map.set(source, {
        source,
        submitted: 0,
        responses: 0,
        interviews: 0,
        offers: 0,
        responseTimes: [],
      });
    }

    const row = map.get(source);
    row.submitted += 1;
    if (events.reachedResponse) row.responses += 1;
    if (events.reachedInterview) row.interviews += 1;
    if (events.reachedOffer) row.offers += 1;
    if (events.responseTimeDays !== null) row.responseTimes.push(events.responseTimeDays);
  });

  return Array.from(map.values())
    .map((row) => ({
      source: row.source,
      submitted: row.submitted,
      responses: row.responses,
      interviews: row.interviews,
      offers: row.offers,
      responseRate: row.submitted > 0 ? Math.round((row.responses / row.submitted) * 100) : null,
      interviewRate: row.submitted > 0 ? Math.round((row.interviews / row.submitted) * 100) : null,
      avgResponseDays:
        row.responseTimes.length > 0
          ? Math.round(
              (row.responseTimes.reduce((a, b) => a + b, 0) / row.responseTimes.length) * 10
            ) / 10
          : null,
      isLowSample: row.submitted < 3,
    }))
    .sort((a, b) => b.submitted - a.submitted);
}

export function buildConsistencyHeatmap(apps = [], periodKey = '12w', now = new Date()) {
  const weekCounts = periodKey === '12m' ? 52 : periodKey === '6m' ? 26 : 12;
  const totalDays = weekCounts * 7;

  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endMs = todayLocal.getTime();
  // Align grid cleanly to end on today's week Saturday (or fill up to today)
  const dayOfWeek = todayLocal.getDay(); // 0=Sun..6=Sat
  const gridEndMs = endMs + (6 - dayOfWeek) * DAY_MS;
  const gridStartMs = gridEndMs - (totalDays - 1) * DAY_MS;

  const countsByIso = new Map();
  apps.forEach((app) => {
    const events = normalizeApplicationEvents(app);
    if (!events.isSubmitted || !events.submittedDate) return;
    countsByIso.set(events.submittedDate, (countsByIso.get(events.submittedDate) || 0) + 1);
  });

  const weeks = [];
  let totalSubmissions = 0;
  let activeDays = 0;
  let mostActiveDay = null;
  let maxDailyCount = 0;

  for (let w = 0; w < weekCounts; w += 1) {
    const weekDays = [];
    for (let d = 0; d < 7; d += 1) {
      const cellMs = gridStartMs + (w * 7 + d) * DAY_MS;
      const cellDate = new Date(cellMs);
      const iso = formatLocalIsoDate(cellDate);
      const isFuture = cellMs > endMs;
      const count = isFuture ? 0 : countsByIso.get(iso) || 0;

      if (!isFuture && count > 0) {
        totalSubmissions += count;
        activeDays += 1;
        if (count > maxDailyCount) {
          maxDailyCount = count;
          mostActiveDay = { date: iso, count };
        }
      }

      weekDays.push({
        iso,
        count,
        isFuture,
        weekday: DAY_ABBR[d],
        monthLabel: d === 0 || cellDate.getDate() <= 7 ? MONTH_ABBR[cellDate.getMonth()] : '',
      });
    }
    weeks.push(weekDays);
  }

  return {
    periodKey,
    weekCounts,
    weeks,
    totalSubmissions,
    activeDays,
    mostActiveDay,
    maxDailyCount,
  };
}

export function computeApplicationAging(apps = [], smartTasks = [], now = new Date()) {
  const todayIso = formatLocalIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  const taskByAppId = new Map();
  smartTasks.forEach((t) => {
    if (!taskByAppId.has(t.appId)) {
      taskByAppId.set(t.appId, t);
    }
  });

  const buckets = {
    '0-7': 0,
    '8-14': 0,
    '15-30': 0,
    '30+': 0,
  };

  const items = [];

  apps.forEach((app) => {
    if (!['applied', 'screening', 'interview'].includes(app.status)) return;
    const events = normalizeApplicationEvents(app);
    if (!events.submittedDate) return;

    const ageDays = diffCalendarDays(events.submittedDate, todayIso);
    if (ageDays === null || ageDays < 0) return;

    let bucket = '0-7';
    if (ageDays > 30) bucket = '30+';
    else if (ageDays >= 15) bucket = '15-30';
    else if (ageDays >= 8) bucket = '8-14';

    buckets[bucket] += 1;

    const task = taskByAppId.get(app.id);
    const followUpStatus = app.followUpCompleted
      ? 'Completed'
      : task?.isOverdue
        ? 'Overdue follow-up'
        : app.followUpDate
          ? `Scheduled (${formatDisplayDate(app.followUpDate)})`
          : ageDays >= 7
            ? 'Needs follow-up'
            : 'On track';

    items.push({
      id: app.id,
      company: app.company,
      role: app.role,
      status: app.status,
      daysSinceSubmission: ageDays,
      bucket,
      lastActivityDate: events.lastActivityDate || events.submittedDate,
      followUpStatus,
      needsAttention: followUpStatus === 'Overdue follow-up' || followUpStatus === 'Needs follow-up',
      app,
    });
  });

  items.sort((a, b) => b.daysSinceSubmission - a.daysSinceSubmission);

  return {
    totalActiveWithDates: items.length,
    buckets: [
      { id: '0-7', label: '0–7 days', count: buckets['0-7'] },
      { id: '8-14', label: '8–14 days', count: buckets['8-14'] },
      { id: '15-30', label: '15–30 days', count: buckets['15-30'] },
      { id: '30+', label: '30+ days', count: buckets['30+'] },
    ],
    items,
  };
}

export function buildDistributions(apps = []) {
  const countBy = (items, getter, order, colorMap) => {
    const map = new Map();
    items.forEach((item) => {
      const key = getter(item);
      map.set(key, (map.get(key) || 0) + 1);
    });

    const total = items.length;
    const keys = [...order.filter((k) => map.has(k)), ...Array.from(map.keys()).filter((k) => !order.includes(k))];

    return keys.map((key) => {
      const count = map.get(key) || 0;
      return {
        name: key,
        value: count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
        color: colorMap[key] || '#94A3B8',
      };
    });
  };

  const employmentTypes = countBy(
    apps,
    (a) => (a.employmentType || '').trim() || 'Unspecified',
    ['Full-time', 'Internship', 'Part-time', 'Contract', 'Unspecified'],
    {
      'Full-time': '#6D4AFF',
      Internship: '#2563EB',
      'Part-time': '#D97706',
      Contract: '#059669',
      Unspecified: '#94A3B8',
    }
  );

  const arrangements = countBy(
    apps,
    (a) => (a.arrangement || '').trim() || 'Unspecified',
    ['Remote', 'Hybrid', 'On-site', 'Unspecified'],
    {
      Remote: '#6D4AFF',
      Hybrid: '#2563EB',
      'On-site': '#059669',
      Unspecified: '#94A3B8',
    }
  );

  const statuses = PIPELINE_STAGES.map((stage) => {
    const count = apps.filter((a) => (a.status || 'saved') === stage.id).length;
    return {
      name: stage.label,
      value: count,
      pct: apps.length > 0 ? Math.round((count / apps.length) * 100) : 0,
      color: stage.color,
    };
  }).filter((s) => s.value > 0);

  return { employmentTypes, arrangements, statuses };
}

export function buildDeterministicInsights({
  kpis,
  sources,
  aging,
  smartTasks = [],
  bounds,
}) {
  const insights = [];

  const overdueFollowUps = smartTasks.filter((t) => t.type === 'follow-up' && t.isOverdue);
  if (overdueFollowUps.length > 0) {
    insights.push({
      id: 'overdue-followups',
      tone: 'warning',
      title: `${overdueFollowUps.length} ${
        overdueFollowUps.length === 1 ? 'application has' : 'applications have'
      } an overdue follow-up`,
      detail: `Follow up with ${overdueFollowUps
        .slice(0, 2)
        .map((t) => t.company)
        .join(', ')}${overdueFollowUps.length > 2 ? ' and others' : ''} to keep momentum warm.`,
    });
  }

  const upcomingInterviews = smartTasks.filter((t) => t.type === 'interview' && !t.isOverdue);
  if (upcomingInterviews.length > 0) {
    insights.push({
      id: 'upcoming-interviews',
      tone: 'info',
      title: `${upcomingInterviews.length} upcoming ${
        upcomingInterviews.length === 1 ? 'interview requires' : 'interviews require'
      } preparation`,
      detail: `Next interview: ${upcomingInterviews[0].company} — ${upcomingInterviews[0].role}.`,
    });
  }

  const strongSources = sources.filter((s) => !s.isLowSample && (s.responseRate ?? 0) >= 30);
  if (strongSources.length > 0) {
    const top = [...strongSources].sort((a, b) => (b.responseRate ?? 0) - (a.responseRate ?? 0))[0];
    insights.push({
      id: 'top-source',
      tone: 'success',
      title: `${top.source} shows a ${top.responseRate}% response rate`,
      detail: `Based on ${top.submitted} submitted applications (${top.responses} responses, ${top.interviews} interviews).`,
    });
  }

  if (kpis.submittedGrowthPct !== null) {
    if (kpis.submittedGrowthPct >= 15) {
      insights.push({
        id: 'cadence-up',
        tone: 'success',
        title: `Submission volume increased ${kpis.submittedGrowthPct}% vs. previous period`,
        detail: `${kpis.totalSubmitted} applications submitted in ${bounds.label.toLowerCase()} compared to ${kpis.prevSubmittedCount} previously.`,
      });
    } else if (kpis.submittedGrowthPct <= -20) {
      insights.push({
        id: 'cadence-down',
        tone: 'warning',
        title: `Submission volume decreased ${Math.abs(kpis.submittedGrowthPct)}% vs. previous period`,
        detail: `${kpis.totalSubmitted} applications submitted compared to ${kpis.prevSubmittedCount} in the prior window.`,
      });
    }
  }

  const staleApps = aging.items.filter((item) => item.daysSinceSubmission > 14);
  if (staleApps.length > 0) {
    insights.push({
      id: 'stale-active',
      tone: 'neutral',
      title: `${staleApps.length} active ${
        staleApps.length === 1 ? 'application has' : 'applications have'
      } been open over 14 days`,
      detail: 'Review aging items below to schedule a polite check-in or reprioritize follow-ups.',
    });
  }

  return insights;
}

/**
 * Escapes CSV cells per RFC 4180 and neutralizes spreadsheet formula injection (=, +, -, @, tab, CR).
 */
export function escapeCsvCell(value) {
  let str = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Builds a privacy-safe CSV export of filtered applications (excludes recruiter details and personal notes).
 */
export function buildAnalyticsCsv(applications = []) {
  const headers = [
    'Company',
    'Role',
    'Status',
    'Source',
    'Employment Type',
    'Work Arrangement',
    'Location',
    'Priority',
    'Applied Date',
    'Interview Date',
    'Follow-Up Date',
    'Response Recorded Date',
    'Response Time (Days)',
    'Demo Record',
  ];

  const rows = applications.map((app) => {
    const events = normalizeApplicationEvents(app);
    return [
      app.company || '',
      app.role || '',
      app.status || 'saved',
      app.source || 'Other',
      app.employmentType || 'Unspecified',
      app.arrangement || 'Unspecified',
      app.location || '',
      app.priority || 'Medium',
      events.submittedDate || app.appliedDate || '',
      toLocalIsoDate(app.interviewDate),
      toLocalIsoDate(app.followUpDate),
      events.recordedResponseDate || '',
      events.responseTimeDays !== null ? String(events.responseTimeDays) : '',
      app.isDemo ? 'Yes' : 'No',
    ].map(escapeCsvCell);
  });

  return [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}

/**
 * Builds a concise, PII-free analytics context summary for optional Career Coach review.
 */
export function buildAnalyticsCoachPrompt({ bounds, filters, kpis, funnel, sources, aging }) {
  const sourceLines =
    sources.length > 0
      ? sources
          .slice(0, 6)
          .map(
            (s) =>
              `- ${s.source}: ${s.submitted} submitted, ${s.responses} responses (${s.responseRate}%), ${s.interviews} interviews${
                s.isLowSample ? ' [Low sample n<3]' : ''
              }`
          )
          .join('\n')
      : '- No submitted sources in selected range.';

  return [
    'Analyze my CareerQuest application performance summary and suggest practical next steps:',
    `Period: ${bounds.label} | Demo Included: ${filters.includeDemo ? 'Yes' : 'No'}`,
    `KPIs: Submitted=${kpis.totalSubmitted}, ResponseRate=${
      kpis.responseRate !== null ? `${kpis.responseRate}%` : 'Insufficient data'
    }, InterviewConversion=${
      kpis.interviewConversionRate !== null ? `${kpis.interviewConversionRate}%` : 'Insufficient data'
    }, OfferConversion=${
      kpis.offerConversionRate !== null ? `${kpis.offerConversionRate}%` : 'Insufficient data'
    }, AvgResponseDays=${
      kpis.averageResponseDays !== null ? `${kpis.averageResponseDays}d` : 'Insufficient data'
    }, ActivePipeline=${kpis.activeApplications}, RequiringFollowUp=${kpis.requiringFollowUp}`,
    `Conversion Funnel: Submitted=${funnel.stages[0].count}, Responded=${funnel.stages[1].count}, Interview=${funnel.stages[2].count}, Offer=${funnel.stages[3].count}, RejectedOutcome=${funnel.rejectedCount}`,
    'Source Effectiveness:',
    sourceLines,
    `Aging Active Roles (>14 days): ${aging.items.filter((i) => i.daysSinceSubmission > 14).length}`,
    'Provide prioritized, specific recommendations grounded strictly in these metrics.',
  ].join('\n');
}
