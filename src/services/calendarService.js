import {
  diffCalendarDays,
  formatLocalIsoDate,
  parseIsoToLocalDayMs,
} from './advancedAnalyticsService.js';

const DAY_MS = 24 * 60 * 60 * 1000;

export const CALENDAR_CATEGORIES = [
  { id: 'all', label: 'All Events' },
  { id: 'interview', label: 'Interviews' },
  { id: 'deadline', label: 'Deadlines' },
  { id: 'follow-up', label: 'Follow-ups' },
  { id: 'prep', label: 'Career Prep' },
];

/**
 * Parses either YYYY-MM-DD (date-only) or YYYY-MM-DDTHH:MM (explicit local time).
 * Never invents missing clock times.
 */
export function parseEventDateTime(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const timedMatch = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})/.exec(trimmed);
  if (timedMatch) {
    const dateIso = timedMatch[1];
    if (parseIsoToLocalDayMs(dateIso) === null) return null;
    const hour = Number(timedMatch[2]);
    const minute = Number(timedMatch[3]);
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      return {
        dateIso,
        hasExplicitTime: true,
        timeLabel: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
        hour,
        minute,
      };
    }
  }

  const dateOnlyMatch = /^(\d{4}-\d{2}-\d{2})$/.exec(trimmed.slice(0, 10));
  if (dateOnlyMatch && parseIsoToLocalDayMs(dateOnlyMatch[1]) !== null) {
    return {
      dateIso: dateOnlyMatch[1],
      hasExplicitTime: false,
      timeLabel: '',
      hour: null,
      minute: null,
    };
  }
  return null;
}

/**
 * Derives calendar events directly from existing application records and dated prep events.
 * Uses zero duplicate event storage.
 */
export function buildCalendarEvents({
  applications = [],
  gamificationEvents = [],
  now = new Date(),
}) {
  const todayIso = formatLocalIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  const events = [];
  const seenIds = new Set();

  (Array.isArray(applications) ? applications : []).forEach((app) => {
    if (!app?.id) return;
    const isRejected = app.status === 'rejected';

    // 1. Interview event
    if (app.interviewDate && !isRejected) {
      const parsed = parseEventDateTime(app.interviewDate);
      if (parsed) {
        const id = `cal-interview-${app.id}-${parsed.dateIso}`;
        if (!seenIds.has(id)) {
          seenIds.add(id);
          const daysDiff = diffCalendarDays(todayIso, parsed.dateIso);
          events.push({
            id,
            category: 'interview',
            title: `Interview: ${app.company || 'Company'}`,
            subtitle: app.role || 'Interview round',
            company: app.company || '',
            role: app.role || '',
            status: app.status || '',
            arrangement: app.arrangement || '',
            location: app.location || '',
            appId: app.id,
            dateIso: parsed.dateIso,
            hasExplicitTime: parsed.hasExplicitTime,
            timeLabel: parsed.timeLabel,
            allDay: !parsed.hasExplicitTime,
            completed: Boolean(app.interviewCompleted),
            isOverdue: !app.interviewCompleted && daysDiff !== null && daysDiff < 0,
            daysDiff,
            isDemo: Boolean(app.isDemo),
          });
        }
      }
    }

    // 2. Application deadline (date-only by nature unless explicitly timed)
    if (app.deadlineDate && !isRejected && app.status !== 'offer') {
      const parsed = parseEventDateTime(app.deadlineDate);
      if (parsed) {
        const id = `cal-deadline-${app.id}-${parsed.dateIso}`;
        if (!seenIds.has(id)) {
          seenIds.add(id);
          const daysDiff = diffCalendarDays(todayIso, parsed.dateIso);
          events.push({
            id,
            category: 'deadline',
            title: `Deadline: ${app.company || 'Company'}`,
            subtitle: app.role || 'Application deadline',
            company: app.company || '',
            role: app.role || '',
            status: app.status || '',
            arrangement: app.arrangement || '',
            location: app.location || '',
            appId: app.id,
            dateIso: parsed.dateIso,
            hasExplicitTime: parsed.hasExplicitTime,
            timeLabel: parsed.timeLabel,
            allDay: !parsed.hasExplicitTime,
            completed: Boolean(app.deadlineCompleted) || app.status !== 'saved',
            isOverdue:
              !app.deadlineCompleted &&
              app.status === 'saved' &&
              daysDiff !== null &&
              daysDiff < 0,
            daysDiff,
            isDemo: Boolean(app.isDemo),
          });
        }
      }
    }

    // 3. Explicit follow-up reminder
    if (app.followUpDate && !isRejected && app.status !== 'offer') {
      const parsed = parseEventDateTime(app.followUpDate);
      if (parsed) {
        const id = `cal-followup-${app.id}-${parsed.dateIso}`;
        if (!seenIds.has(id)) {
          seenIds.add(id);
          const daysDiff = diffCalendarDays(todayIso, parsed.dateIso);
          events.push({
            id,
            category: 'follow-up',
            title: `Follow-up: ${app.company || 'Company'}`,
            subtitle: app.role || 'Follow-up reminder',
            company: app.company || '',
            role: app.role || '',
            status: app.status || '',
            arrangement: app.arrangement || '',
            location: app.location || '',
            appId: app.id,
            dateIso: parsed.dateIso,
            hasExplicitTime: parsed.hasExplicitTime,
            timeLabel: parsed.timeLabel,
            allDay: !parsed.hasExplicitTime,
            completed: Boolean(app.followUpCompleted),
            isOverdue: !app.followUpCompleted && daysDiff !== null && daysDiff < 0,
            daysDiff,
            isDemo: Boolean(app.isDemo),
          });
        }
      }
    }
  });

  // 4. Dated career preparation tasks (from gamificationEvents)
  (Array.isArray(gamificationEvents) ? gamificationEvents : []).forEach((evt) => {
    if (!evt || (evt.type !== 'career_prep' && evt.type !== 'resume_analysis')) return;
    const parsed = parseEventDateTime(evt.dateIso);
    if (!parsed) return;
    const id = `cal-prep-${evt.eventId || `${parsed.dateIso}-${evt.title}`}`;
    if (seenIds.has(id)) return;
    seenIds.add(id);
    const daysDiff = diffCalendarDays(todayIso, parsed.dateIso);
    events.push({
      id,
      category: 'prep',
      title: evt.title || 'Career preparation task',
      subtitle: evt.referenceLabel || 'Career Preparation',
      company: '',
      role: '',
      status: '',
      appId: null,
      dateIso: parsed.dateIso,
      hasExplicitTime: false,
      timeLabel: '',
      allDay: true,
      completed: true,
      isOverdue: false,
      daysDiff,
      isDemo: false,
    });
  });

  return events.sort((a, b) => {
    if (a.dateIso !== b.dateIso) return a.dateIso.localeCompare(b.dateIso);
    if (a.timeLabel && b.timeLabel && a.timeLabel !== b.timeLabel) {
      return a.timeLabel.localeCompare(b.timeLabel);
    }
    const order = { interview: 0, deadline: 1, 'follow-up': 2, prep: 3 };
    return (order[a.category] ?? 9) - (order[b.category] ?? 9);
  });
}

/**
 * Builds a Monday–Sunday calendar grid (35 or 42 cells) for a given local month.
 */
export function buildCalendarMonthGrid(year, monthIndex, todayIso) {
  const firstDay = new Date(year, monthIndex, 1);
  const dow = firstDay.getDay(); // 0=Sun..6=Sat
  const offsetToMon = dow === 0 ? -6 : 1 - dow;
  const gridStartMs = firstDay.getTime() + offsetToMon * DAY_MS;

  const lastDay = new Date(year, monthIndex + 1, 0);
  const totalDaysSpan = Math.abs(offsetToMon) + lastDay.getDate();
  const cellCount = totalDaysSpan > 35 ? 42 : 35;

  const cells = [];
  for (let i = 0; i < cellCount; i += 1) {
    const cellDate = new Date(gridStartMs + i * DAY_MS);
    const iso = formatLocalIsoDate(cellDate);
    cells.push({
      iso,
      dayNumber: cellDate.getDate(),
      inCurrentMonth: cellDate.getMonth() === monthIndex,
      isToday: iso === todayIso,
    });
  }
  return cells;
}

/**
 * Builds the 7-day Monday–Sunday week containing `anchorIso`.
 */
export function buildCalendarWeekDays(anchorIso, todayIso) {
  const ms = parseIsoToLocalDayMs(anchorIso) ?? parseIsoToLocalDayMs(todayIso);
  const anchor = new Date(ms);
  const dow = anchor.getDay();
  const offsetToMon = dow === 0 ? -6 : 1 - dow;
  const mondayMs = anchor.getTime() + offsetToMon * DAY_MS;
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return labels.map((label, idx) => {
    const d = new Date(mondayMs + idx * DAY_MS);
    const iso = formatLocalIsoDate(d);
    return {
      label,
      iso,
      dayNumber: d.getDate(),
      monthLabel: d.toLocaleString('en-US', { month: 'short' }),
      isToday: iso === todayIso,
    };
  });
}

/**
 * RFC 5545 text escaping for SUMMARY / DESCRIPTION / LOCATION.
 */
export function escapeIcsText(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function addOneDayIso(iso) {
  const ms = parseIsoToLocalDayMs(iso);
  if (ms === null) return iso;
  return formatLocalIsoDate(new Date(ms + DAY_MS));
}

function formatUtcStamp(date = new Date()) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Generates an RFC 5545 iCalendar string locally for selected CareerQuest events.
 * Excludes private application notes and recruiter PII.
 */
export function generateIcsContent(events = [], { prodId = '-//CareerQuest//Career Calendar//EN', now = new Date() } = {}) {
  const stamp = formatUtcStamp(now);
  const validEvents = (Array.isArray(events) ? events : []).filter(
    (ev) => ev && ev.dateIso && parseIsoToLocalDayMs(ev.dateIso) !== null
  );

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${prodId}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:CareerQuest Calendar',
  ];

  validEvents.forEach((ev) => {
    const compactDate = ev.dateIso.replace(/-/g, '');
    const uid = `careerquest-${String(ev.id || `${ev.category}-${compactDate}`).replace(/[^a-zA-Z0-9_-]/g, '_')}@careerquest.app`;

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${uid}`);
    lines.push(`DTSTAMP:${stamp}`);

    if (ev.hasExplicitTime && ev.timeLabel) {
      const [hh, mm] = ev.timeLabel.split(':').map(Number);
      const startCompact = `${compactDate}T${String(hh).padStart(2, '0')}${String(mm).padStart(2, '0')}00`;
      const endHour = (hh + 1) % 24;
      const endDateCompact =
        hh + 1 >= 24 ? addOneDayIso(ev.dateIso).replace(/-/g, '') : compactDate;
      const endCompact = `${endDateCompact}T${String(endHour).padStart(2, '0')}${String(mm).padStart(2, '0')}00`;
      lines.push(`DTSTART:${startCompact}`);
      lines.push(`DTEND:${endCompact}`);
    } else {
      const nextCompact = addOneDayIso(ev.dateIso).replace(/-/g, '');
      lines.push(`DTSTART;VALUE=DATE:${compactDate}`);
      lines.push(`DTEND;VALUE=DATE:${nextCompact}`);
    }

    lines.push(`SUMMARY:${escapeIcsText(ev.title)}`);

    // Safe non-sensitive description (explicitly omits private notes and recruiter contact details)
    const descParts = [
      ev.subtitle ? `Role: ${ev.subtitle}` : '',
      ev.category ? `Category: ${ev.category}` : '',
      ev.arrangement ? `Arrangement: ${ev.arrangement}` : '',
      'Exported locally from CareerQuest.',
    ].filter(Boolean);
    lines.push(`DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`);

    if (ev.location) {
      lines.push(`LOCATION:${escapeIcsText(ev.location)}`);
    }
    lines.push('END:VEVENT');
  });

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

export function downloadIcsFile(filename, icsText) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([icsText], { type: 'text/calendar;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.ics') ? filename : `${filename}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
