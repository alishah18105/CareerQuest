const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseIsoDateParts(isoDateStr) {
  if (!isoDateStr || typeof isoDateStr !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIdx < 0 || monthIdx > 11 || day < 1 || day > 31) return null;
  return { year, monthAbbr: MONTH_ABBR[monthIdx], day };
}

/**
 * Formats a YYYY-MM-DD date string (e.g. "2026-12-12" -> "Dec 12, 2026")
 * without constructing a UTC Date that could shift days across timezones.
 */
export function formatDisplayDate(isoDateStr) {
  if (!isoDateStr || typeof isoDateStr !== 'string') return '—';
  const parsed = parseIsoDateParts(isoDateStr);
  if (!parsed) return isoDateStr;
  return `${parsed.monthAbbr} ${parsed.day}, ${parsed.year}`;
}

/**
 * Formats a YYYY-MM-DD date string compactly as "Dec 12" when in the current year,
 * or "Dec 12, 2025" for other years, without UTC timezone shifting.
 */
export function formatCompactDate(isoDateStr, referenceYear = new Date().getFullYear()) {
  if (!isoDateStr || typeof isoDateStr !== 'string') return '—';
  const parsed = parseIsoDateParts(isoDateStr);
  if (!parsed) return isoDateStr;
  return parsed.year === referenceYear
    ? `${parsed.monthAbbr} ${parsed.day}`
    : `${parsed.monthAbbr} ${parsed.day}, ${parsed.year}`;
}

export function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function diffDaysFromToday(isoDateStr) {
  if (!isoDateStr || typeof isoDateStr !== 'string') return null;
  const parts = isoDateStr.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatRelativeDay(daysDiff) {
  if (daysDiff === null) return '';
  if (daysDiff < -1) return `${Math.abs(daysDiff)}d overdue`;
  if (daysDiff === -1) return '1d overdue';
  if (daysDiff === 0) return 'Today';
  if (daysDiff === 1) return 'Tomorrow';
  return `In ${daysDiff}d`;
}

/**
 * Automatically derives smart tasks (follow-ups, overdue follow-ups,
 * upcoming interviews, and approaching deadlines) from user's applications.
 */
export function deriveSmartTasks(applications = []) {
  const tasks = [];

  applications.forEach((app) => {
    const isClosed = app.status === 'offer' || app.status === 'rejected';

    // 1. Explicit follow-up date
    if (app.followUpDate && !app.followUpCompleted && !isClosed) {
      const diff = diffDaysFromToday(app.followUpDate);
      if (diff !== null && diff <= 14) {
        tasks.push({
          id: `${app.id}::followUp`,
          appId: app.id,
          company: app.company,
          role: app.role,
          type: 'follow-up',
          date: app.followUpDate,
          daysDiff: diff,
          isOverdue: diff < 0,
          isToday: diff === 0,
          isUrgent: diff <= 1,
          urgencyRank: diff < 0 ? 0 : diff === 0 ? 1 : 2,
          title: `Follow up with ${app.company}`,
          subtitle: app.role,
          dueLabel: `${app.followUpDate} · ${formatRelativeDay(diff)}`,
          completed: false,
          fieldFlag: 'followUpCompleted',
          dateField: 'followUpDate',
        });
      }
    } else if (
      !app.followUpDate &&
      !app.followUpCompleted &&
      (app.status === 'applied' || app.status === 'screening') &&
      app.appliedDate
    ) {
      // Auto-detect applications submitted 7+ days ago without a follow-up scheduled
      const ageDays = diffDaysFromToday(app.appliedDate);
      if (ageDays !== null && ageDays <= -7) {
        tasks.push({
          id: `${app.id}::autoFollowUp`,
          appId: app.id,
          company: app.company,
          role: app.role,
          type: 'follow-up',
          date: app.appliedDate,
          daysDiff: ageDays + 7,
          isOverdue: ageDays < -7,
          isToday: ageDays === -7,
          isUrgent: true,
          urgencyRank: ageDays < -7 ? 0 : 1,
          title: `Check in with ${app.company} (${Math.abs(ageDays)}d since applying)`,
          subtitle: app.role,
          dueLabel: `Applied ${app.appliedDate} · Needs follow-up`,
          completed: false,
          fieldFlag: 'followUpCompleted',
          dateField: 'followUpDate',
        });
      }
    }

    // 2. Upcoming or today's interview
    if (app.interviewDate && !app.interviewCompleted && app.status !== 'rejected') {
      const diff = diffDaysFromToday(app.interviewDate);
      if (diff !== null && diff >= -1 && diff <= 21) {
        tasks.push({
          id: `${app.id}::interview`,
          appId: app.id,
          company: app.company,
          role: app.role,
          type: 'interview',
          date: app.interviewDate,
          daysDiff: diff,
          isOverdue: diff < 0,
          isToday: diff === 0,
          isUrgent: diff <= 2,
          urgencyRank: diff < 0 ? 0 : diff === 0 ? 1 : 2,
          title: `Interview with ${app.company}`,
          subtitle: app.role,
          dueLabel: `${app.interviewDate} · ${formatRelativeDay(diff)}`,
          completed: false,
          fieldFlag: 'interviewCompleted',
          dateField: 'interviewDate',
        });
      }
    }

    // 3. Approaching application deadline (especially for Saved roles)
    if (app.deadlineDate && !app.deadlineCompleted && app.status === 'saved') {
      const diff = diffDaysFromToday(app.deadlineDate);
      if (diff !== null && diff <= 10) {
        tasks.push({
          id: `${app.id}::deadline`,
          appId: app.id,
          company: app.company,
          role: app.role,
          type: 'deadline',
          date: app.deadlineDate,
          daysDiff: diff,
          isOverdue: diff < 0,
          isToday: diff === 0,
          isUrgent: diff <= 2,
          urgencyRank: diff < 0 ? 0 : diff === 0 ? 1 : 2,
          title: `Submit ${app.company} before deadline`,
          subtitle: app.role,
          dueLabel: `${app.deadlineDate} · ${formatRelativeDay(diff)}`,
          completed: false,
          fieldFlag: 'deadlineCompleted',
          dateField: 'deadlineDate',
        });
      }
    }
  });

  // Sort: overdue first, then today, then upcoming by closest date
  tasks.sort((a, b) => {
    const rankDiff = (a.urgencyRank ?? 2) - (b.urgencyRank ?? 2);
    if (rankDiff !== 0) return rankDiff;
    return (a.daysDiff ?? 99) - (b.daysDiff ?? 99);
  });

  return tasks;
}
