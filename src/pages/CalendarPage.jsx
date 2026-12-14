import {
  Calendar,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  List,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { useCareerQuest } from '../hooks/useCareerQuest';
import {
  CALENDAR_CATEGORIES,
  buildCalendarEvents,
  buildCalendarMonthGrid,
  buildCalendarWeekDays,
  downloadIcsFile,
  generateIcsContent,
} from '../services/calendarService';
import { formatDisplayDate, getTodayIso } from '../services/followUpService';

const EVENT_BADGE_STYLES = {
  interview:
    'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300',
  deadline:
    'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300',
  'follow-up':
    'border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]',
  prep: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300',
};

const OVERDUE_EVENT_STYLE =
  'border-[var(--cq-error-border)] bg-[var(--cq-error-soft)] text-[var(--cq-error)]';

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CalendarPage() {
  const {
    applications,
    gamificationEvents,
    setSelectedApplicationId,
    openFollowUpModal,
    setActivePage,
    showToast,
  } = useCareerQuest();

  const todayIso = getTodayIso();
  const [viewMode, setViewMode] = useState('month'); // 'month' | 'week' | 'agenda'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedDayIso, setSelectedDayIso] = useState(todayIso);
  const [anchorDate, setAnchorDate] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth(), anchorIso: todayIso };
  });
  const [selectedExportIds, setSelectedExportIds] = useState(() => new Set());

  const allEvents = useMemo(
    () => buildCalendarEvents({ applications, gamificationEvents }),
    [applications, gamificationEvents]
  );

  const filteredEvents = useMemo(() => {
    if (categoryFilter === 'all') return allEvents;
    return allEvents.filter((ev) => ev.category === categoryFilter);
  }, [allEvents, categoryFilter]);

  const eventsByDate = useMemo(() => {
    const map = new Map();
    filteredEvents.forEach((ev) => {
      if (!map.has(ev.dateIso)) map.set(ev.dateIso, []);
      map.get(ev.dateIso).push(ev);
    });
    return map;
  }, [filteredEvents]);

  const monthCells = useMemo(
    () => buildCalendarMonthGrid(anchorDate.year, anchorDate.month, todayIso),
    [anchorDate.month, anchorDate.year, todayIso]
  );

  const weekDays = useMemo(
    () => buildCalendarWeekDays(anchorDate.anchorIso, todayIso),
    [anchorDate.anchorIso, todayIso]
  );

  const selectedDayEvents = useMemo(
    () => eventsByDate.get(selectedDayIso) || [],
    [eventsByDate, selectedDayIso]
  );

  const upcomingEvents = useMemo(
    () => filteredEvents.filter((ev) => ev.dateIso >= todayIso || ev.isOverdue),
    [filteredEvents, todayIso]
  );

  const currentPeriodLabel = useMemo(() => {
    if (viewMode === 'week') {
      const first = weekDays[0];
      const last = weekDays[6];
      return `${first.monthLabel} ${first.dayNumber} – ${last.monthLabel} ${last.dayNumber}`;
    }
    return new Date(anchorDate.year, anchorDate.month, 1).toLocaleString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [anchorDate.month, anchorDate.year, viewMode, weekDays]);

  const handleGoToday = () => {
    const now = new Date();
    setAnchorDate({ year: now.getFullYear(), month: now.getMonth(), anchorIso: todayIso });
    setSelectedDayIso(todayIso);
  };

  const handleNavigate = (direction) => {
    if (viewMode === 'week') {
      const [y, m, d] = anchorDate.anchorIso.split('-').map(Number);
      const next = new Date(y, m - 1, d + direction * 7);
      const iso = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`;
      setAnchorDate({ year: next.getFullYear(), month: next.getMonth(), anchorIso: iso });
      return;
    }
    const next = new Date(anchorDate.year, anchorDate.month + direction, 1);
    const iso = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-01`;
    setAnchorDate({ year: next.getFullYear(), month: next.getMonth(), anchorIso: iso });
  };

  const handleEventClick = (ev) => {
    if (ev.appId) {
      setSelectedApplicationId(ev.appId);
    } else if (ev.category === 'prep') {
      setActivePage('goals');
    }
  };

  const handleRescheduleEvent = (ev) => {
    if (!ev.appId) return;
    const app = applications.find((a) => a.id === ev.appId);
    if (app) openFollowUpModal(app);
  };

  const handleDownloadSingleIcs = (ev) => {
    const ics = generateIcsContent([ev]);
    const slug = `${ev.category}-${ev.company || 'prep'}-${ev.dateIso}`
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-');
    downloadIcsFile(`careerquest-${slug}.ics`, ics);
    showToast({
      title: 'Calendar event downloaded (.ics)',
      description: `${ev.title} · Private notes excluded.`,
      tone: 'emerald',
    });
  };

  const handleDownloadSelectedOrUpcomingIcs = () => {
    const list =
      selectedExportIds.size > 0
        ? upcomingEvents.filter((ev) => selectedExportIds.has(ev.id))
        : upcomingEvents;
    if (list.length === 0) {
      showToast({
        title: 'No upcoming events to export',
        description: 'Add interview, deadline, or follow-up dates first.',
        tone: 'amber',
      });
      return;
    }
    const ics = generateIcsContent(list);
    downloadIcsFile(`careerquest-calendar-${todayIso}.ics`, ics);
    showToast({
      title: `Exported ${list.length} calendar event${list.length > 1 ? 's' : ''}`,
      description: 'Saved locally as .ics (private notes & recruiter contacts excluded).',
      tone: 'emerald',
    });
  };

  const toggleSelectExport = (id) => {
    setSelectedExportIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-5">
      {/* Header Controls */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--cq-text)]">
              Career Calendar &amp; Schedule
            </h2>
            <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
              Synced directly from your interviews, application deadlines, follow-up reminders, and dated prep tasks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View Mode Toggle */}
            <div
              role="tablist"
              aria-label="Calendar view mode"
              className="inline-flex rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] p-0.5"
            >
              {[
                { id: 'month', label: 'Month', icon: CalendarDays },
                { id: 'week', label: 'Week', icon: Calendar },
                { id: 'agenda', label: 'Agenda', icon: List },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = viewMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setViewMode(tab.id)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-[var(--cq-surface)] text-[var(--cq-brand-deep)] shadow-[var(--cq-shadow-xs)] dark:text-[#DDD6FE]'
                        : 'text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={handleDownloadSelectedOrUpcomingIcs}
              leftIcon={<Download className="h-3.5 w-3.5" />}
            >
              {selectedExportIds.size > 0
                ? `Export Selected (${selectedExportIds.size})`
                : 'Export Upcoming (.ics)'}
            </Button>
          </div>
        </div>

        {/* Navigation + Category Filters */}
        <div className="mt-4 flex flex-col gap-3 border-t border-[var(--cq-border)] pt-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleNavigate(-1)}
              aria-label="Previous period"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--cq-border)] bg-[var(--cq-surface)] text-[var(--cq-text-secondary)] transition hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <Button type="button" variant="outline" size="sm" onClick={handleGoToday}>
              Today
            </Button>
            <button
              type="button"
              onClick={() => handleNavigate(1)}
              aria-label="Next period"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--cq-border)] bg-[var(--cq-surface)] text-[var(--cq-text-secondary)] transition hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="ml-1 font-display text-sm font-bold text-[var(--cq-text)]">
              {currentPeriodLabel}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CALENDAR_CATEGORIES.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? 'border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]'
                      : 'border-[var(--cq-border)] bg-[var(--cq-surface)] text-[var(--cq-text-secondary)] hover:bg-[var(--cq-elevated)]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Month View */}
      {viewMode === 'month' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <Card className="overflow-hidden xl:col-span-8">
            <div className="grid grid-cols-7 border-b border-[var(--cq-border)] bg-[var(--cq-elevated)]/60">
              {WEEKDAY_HEADERS.map((day) => (
                <div
                  key={day}
                  className="px-2 py-2 text-center text-[11px] font-semibold text-[var(--cq-text-secondary)]"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 divide-x divide-y divide-[var(--cq-border)]">
              {monthCells.map((cell) => {
                const dayEvents = eventsByDate.get(cell.iso) || [];
                const isSelected = selectedDayIso === cell.iso;
                return (
                  <div
                    key={cell.iso}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedDayIso(cell.iso)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedDayIso(cell.iso);
                      }
                    }}
                    aria-label={`${formatDisplayDate(cell.iso)}, ${dayEvents.length} events`}
                    className={`min-h-[82px] cursor-pointer p-1.5 transition sm:min-h-[104px] sm:p-2 ${
                      cell.inCurrentMonth
                        ? 'bg-[var(--cq-surface)]'
                        : 'bg-[var(--cq-elevated)]/40 text-[var(--cq-text-muted)]'
                    } ${isSelected ? 'ring-2 ring-inset ring-[var(--cq-brand)]' : 'hover:bg-[var(--cq-elevated)]/60'}`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold ${
                          cell.isToday
                            ? 'bg-[var(--cq-brand)] text-white'
                            : cell.inCurrentMonth
                              ? 'text-[var(--cq-text)]'
                              : 'text-[var(--cq-text-muted)]'
                        }`}
                      >
                        {cell.dayNumber}
                      </span>
                      {dayEvents.length > 0 && (
                        <span className="text-[10px] font-semibold text-[var(--cq-text-muted)] sm:hidden">
                          {dayEvents.length}
                        </span>
                      )}
                    </div>

                    <div className="mt-1 hidden space-y-1 sm:block">
                      {dayEvents.slice(0, 2).map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDayIso(cell.iso);
                            handleEventClick(ev);
                          }}
                          className={`block w-full truncate rounded-md border px-1.5 py-0.5 text-left text-[10px] font-semibold ${
                            ev.isOverdue
                              ? OVERDUE_EVENT_STYLE
                              : EVENT_BADGE_STYLES[ev.category] || EVENT_BADGE_STYLES['follow-up']
                          } ${ev.completed ? 'opacity-65 line-through' : ''}`}
                        >
                          {ev.timeLabel ? `${ev.timeLabel} · ` : ''}
                          {ev.title}
                        </button>
                      ))}
                      {dayEvents.length > 2 && (
                        <p className="px-1 text-[10px] font-semibold text-[var(--cq-text-secondary)]">
                          +{dayEvents.length - 2} more
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Selected Day Agenda Sidebar */}
          <Card className="p-4 sm:p-5 xl:col-span-4">
            <div className="flex items-center justify-between border-b border-[var(--cq-border)] pb-3">
              <div>
                <p className="text-xs font-semibold text-[var(--cq-text)]">
                  {formatDisplayDate(selectedDayIso)}
                </p>
                <p className="text-[11px] text-[var(--cq-text-secondary)]">
                  {selectedDayEvents.length} scheduled{' '}
                  {selectedDayEvents.length === 1 ? 'item' : 'items'}
                </p>
              </div>
              {selectedDayIso === todayIso && (
                <span className="rounded-full bg-[var(--cq-brand-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]">
                  Today
                </span>
              )}
            </div>

            {selectedDayEvents.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-xs font-medium text-[var(--cq-text-secondary)]">
                  No milestones scheduled for this day.
                </p>
                <p className="mt-1 text-[11px] text-[var(--cq-text-muted)]">
                  Add interview, deadline, or follow-up dates in Applications to populate your calendar.
                </p>
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                {selectedDayEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/45 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleEventClick(ev)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <span
                          className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${
                            ev.isOverdue
                              ? OVERDUE_EVENT_STYLE
                              : EVENT_BADGE_STYLES[ev.category]
                          }`}
                        >
                          {ev.category}
                          {ev.hasExplicitTime && ev.timeLabel ? ` · ${ev.timeLabel}` : ' · All-day'}
                        </span>
                        <p className="mt-1.5 text-xs font-semibold text-[var(--cq-text)] hover:underline">
                          {ev.title}
                        </p>
                        {ev.subtitle && (
                          <p className="text-[11px] text-[var(--cq-text-secondary)]">{ev.subtitle}</p>
                        )}
                      </button>
                      {ev.completed && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--cq-success)]" />
                      )}
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[var(--cq-border)] pt-2">
                      {ev.appId && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleEventClick(ev)}
                          leftIcon={<ExternalLink className="h-3 w-3" />}
                        >
                          Open Role
                        </Button>
                      )}
                      {ev.category === 'follow-up' && ev.appId && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleRescheduleEvent(ev)}
                          leftIcon={<CalendarClock className="h-3 w-3" />}
                        >
                          Reschedule
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDownloadSingleIcs(ev)}
                        leftIcon={<Download className="h-3 w-3" />}
                      >
                        .ics
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Week View */}
      {viewMode === 'week' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
          {weekDays.map((day) => {
            const list = eventsByDate.get(day.iso) || [];
            return (
              <Card
                key={day.iso}
                className={`p-3 ${
                  day.isToday ? 'border-[var(--cq-brand)] ring-1 ring-[var(--cq-brand)]/25' : ''
                }`}
              >
                <div className="flex items-center justify-between border-b border-[var(--cq-border)] pb-2">
                  <div>
                    <p className="text-[11px] font-semibold text-[var(--cq-text-secondary)]">
                      {day.label}
                    </p>
                    <p className="font-display text-sm font-bold text-[var(--cq-text)]">
                      {day.monthLabel} {day.dayNumber}
                    </p>
                  </div>
                  {day.isToday && (
                    <span className="rounded-full bg-[var(--cq-brand)] px-2 py-0.5 text-[10px] font-semibold text-white">
                      Today
                    </span>
                  )}
                </div>

                <div className="mt-2.5 space-y-2">
                  {list.length === 0 ? (
                    <p className="py-4 text-center text-[11px] text-[var(--cq-text-muted)]">
                      No events
                    </p>
                  ) : (
                    list.map((ev) => (
                      <div
                        key={ev.id}
                        className={`rounded-lg border p-2 text-left ${
                          ev.isOverdue
                            ? OVERDUE_EVENT_STYLE
                            : EVENT_BADGE_STYLES[ev.category] || EVENT_BADGE_STYLES['follow-up']
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleEventClick(ev)}
                          className="block w-full text-left"
                        >
                          <p className="text-[11px] font-semibold leading-snug">{ev.title}</p>
                          <p className="mt-0.5 text-[10px] opacity-85">
                            {ev.timeLabel ? ev.timeLabel : 'Date-only'}
                          </p>
                        </button>
                        <div className="mt-1.5 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDownloadSingleIcs(ev)}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold underline"
                          >
                            <Download className="h-2.5 w-2.5" />
                            .ics
                          </button>
                          {ev.category === 'follow-up' && ev.appId && (
                            <button
                              type="button"
                              onClick={() => handleRescheduleEvent(ev)}
                              className="text-[10px] font-semibold underline"
                            >
                              Reschedule
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Upcoming Agenda View (with Multi-Select .ics Export) */}
      {viewMode === 'agenda' && (
        <Card className="p-4 sm:p-5">
          {upcomingEvents.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="Your upcoming career calendar is clear"
              description="Add interview dates, deadlines, or follow-up reminders to your tracked applications to see them here."
              action={
                <Button type="button" onClick={() => setActivePage('applications')}>
                  Go to Applications
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-[var(--cq-border)]">
              {upcomingEvents.map((ev) => {
                const checked = selectedExportIds.has(ev.id);
                return (
                  <div
                    key={ev.id}
                    className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelectExport(ev.id)}
                        aria-label={`Select ${ev.title} for ICS export`}
                        className="mt-1 h-4 w-4 rounded border-[var(--cq-border)] accent-[var(--cq-brand)]"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${
                              ev.isOverdue
                                ? OVERDUE_EVENT_STYLE
                                : EVENT_BADGE_STYLES[ev.category] || EVENT_BADGE_STYLES['follow-up']
                            }`}
                          >
                            {ev.category}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--cq-text-secondary)]">
                            <Clock className="h-3 w-3" />
                            {formatDisplayDate(ev.dateIso)}
                            {ev.hasExplicitTime && ev.timeLabel
                              ? ` · ${ev.timeLabel}`
                              : ' · All-day (no clock time set)'}
                          </span>
                          {ev.isOverdue && (
                            <span className="text-[10px] font-semibold text-[var(--cq-error)]">
                              Overdue
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleEventClick(ev)}
                          className="mt-1 text-left text-sm font-semibold text-[var(--cq-text)] hover:text-[var(--cq-brand)] hover:underline"
                        >
                          {ev.title}
                        </button>
                        {ev.subtitle && (
                          <p className="text-xs text-[var(--cq-text-secondary)]">{ev.subtitle}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pl-7 sm:pl-0">
                      {ev.category === 'follow-up' && ev.appId && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleRescheduleEvent(ev)}
                          leftIcon={<CalendarClock className="h-3.5 w-3.5" />}
                        >
                          Reschedule
                        </Button>
                      )}
                      {ev.appId && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleEventClick(ev)}
                          leftIcon={<ExternalLink className="h-3.5 w-3.5" />}
                        >
                          Details
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => handleDownloadSingleIcs(ev)}
                        leftIcon={<Download className="h-3.5 w-3.5" />}
                      >
                        Download .ics
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
