import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Briefcase,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  List,
  MoreHorizontal,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CompanyLogo } from '../components/ui/CompanyLogo';
import { DropdownMenu } from '../components/ui/DropdownMenu';
import { EmptyState } from '../components/ui/EmptyState';
import { FieldLabel, SearchField, Select } from '../components/ui/FormField';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Tooltip } from '../components/ui/Tooltip';
import {
  APPLICATION_SOURCES,
  EMPLOYMENT_TYPES,
  PIPELINE_STAGES,
  PRIORITY_LEVELS,
  WORK_ARRANGEMENTS,
} from '../data/mockApplications';
import { useCareerQuest } from '../hooks/useCareerQuest';
import {
  diffDaysFromToday,
  formatCompactDate,
  formatDisplayDate,
  formatRelativeDay,
} from '../services/followUpService';

const PRIORITY_STYLES = {
  High: 'border-[var(--cq-error-border)] bg-[var(--cq-error-soft)] text-[var(--cq-error)]',
  Medium:
    'border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#C4B5FD]',
  Low: 'border-[var(--cq-border)] bg-[var(--cq-elevated)] text-[var(--cq-text-secondary)]',
};

const PRIORITY_RANK = { High: 3, Medium: 2, Low: 1 };

function getCardReminderInfo(app) {
  if (app.status === 'rejected') return null;

  if (app.interviewDate && !app.interviewCompleted) {
    const diff = diffDaysFromToday(app.interviewDate);
    if (diff !== null && diff >= -1 && diff <= 14) {
      return {
        label: `Interview · ${formatRelativeDay(diff)}`,
        isOverdue: diff < 0,
        className:
          'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300',
      };
    }
  }

  if (app.followUpDate && !app.followUpCompleted && app.status !== 'offer') {
    const diff = diffDaysFromToday(app.followUpDate);
    if (diff !== null && diff <= 14) {
      return {
        label: `Follow-up · ${formatRelativeDay(diff)}`,
        isOverdue: diff < 0,
        className:
          diff < 0
            ? 'border-[var(--cq-error-border)] bg-[var(--cq-error-soft)] text-[var(--cq-error)]'
            : 'border-[var(--cq-warning-border)] bg-[var(--cq-warning-soft)] text-[var(--cq-warning)]',
      };
    }
  }

  if (app.deadlineDate && !app.deadlineCompleted && app.status === 'saved') {
    const diff = diffDaysFromToday(app.deadlineDate);
    if (diff !== null && diff <= 10) {
      return {
        label: `Deadline · ${formatRelativeDay(diff)}`,
        isOverdue: diff < 0,
        className:
          diff < 0
            ? 'border-[var(--cq-error-border)] bg-[var(--cq-error-soft)] text-[var(--cq-error)]'
            : 'border-[var(--cq-warning-border)] bg-[var(--cq-warning-soft)] text-[var(--cq-warning)]',
      };
    }
  }

  return null;
}

function ApplicationActionMenu({
  app,
  onSelect,
  onEdit,
  onMoveStage,
  onFollowUp,
  onDuplicate,
  onDelete,
}) {
  return (
    <DropdownMenu
      widthClass="w-48"
      trigger={
        <button
          type="button"
          aria-label={`Actions for ${app.company}`}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--cq-text-muted)] transition hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      }
    >
      <button
        type="button"
        onClick={() => onSelect(app.id)}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--cq-text)] hover:bg-[var(--cq-elevated)]"
      >
        <Eye className="h-3.5 w-3.5 text-[var(--cq-text-secondary)]" />
        View details
      </button>
      <button
        type="button"
        onClick={() => onEdit(app)}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--cq-text)] hover:bg-[var(--cq-elevated)]"
      >
        <Edit3 className="h-3.5 w-3.5 text-[var(--cq-text-secondary)]" />
        Edit application
      </button>
      <button
        type="button"
        onClick={() => onFollowUp(app)}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--cq-text)] hover:bg-[var(--cq-elevated)]"
      >
        <CalendarClock className="h-3.5 w-3.5 text-[var(--cq-brand)] dark:text-[var(--cq-brand-deep)]" />
        {app.followUpDate ? 'Reschedule follow-up' : 'Schedule follow-up'}
      </button>
      <button
        type="button"
        onClick={() => onDuplicate(app)}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--cq-text)] hover:bg-[var(--cq-elevated)]"
      >
        <Copy className="h-3.5 w-3.5 text-[var(--cq-text-secondary)]" />
        Duplicate
      </button>
      {app.jobUrl && (
        <a
          href={app.jobUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--cq-brand)] hover:bg-[var(--cq-elevated)] dark:text-[#C4B5FD]"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Open job posting
        </a>
      )}

      <div className="my-1 border-t border-[var(--cq-border)]" />
      <p className="px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase text-[var(--cq-text-muted)]">
        Move to stage
      </p>
      {PIPELINE_STAGES.filter((s) => s.id !== app.status).map((stage) => (
        <button
          key={stage.id}
          type="button"
          onClick={() => onMoveStage(app.id, stage.id)}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1 text-xs text-[var(--cq-text-secondary)] hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
        >
          <span className={`h-1.5 w-1.5 rounded-full ${stage.dotClass}`} />
          {stage.label}
        </button>
      ))}

      <div className="my-1 border-t border-[var(--cq-border)]" />
      <button
        type="button"
        onClick={() => onDelete(app)}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--cq-error)] hover:bg-[var(--cq-error-soft)]"
      >
        <Trash2 className="h-3.5 w-3.5" />
        Delete
      </button>
    </DropdownMenu>
  );
}

function KanbanCardContent({
  app,
  onSelect,
  onEdit,
  onMoveStage,
  onFollowUp,
  onDuplicate,
  onDelete,
  isDraggingOverlay = false,
}) {
  const reminder = getCardReminderInfo(app);
  const priorityStyle = PRIORITY_STYLES[app.priority] || PRIORITY_STYLES.Medium;
  const fullDateLabel = formatDisplayDate(app.appliedDate);
  const compactDateLabel = formatCompactDate(app.appliedDate);

  return (
    <div
      onClick={() => !isDraggingOverlay && onSelect(app.id)}
      className={`group rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-2.5 transition-all duration-150 sm:p-3 ${
        isDraggingOverlay
          ? 'rotate-1 cursor-grabbing shadow-[var(--cq-shadow-overlay)] ring-2 ring-[var(--cq-brand)]/40'
          : 'cursor-grab shadow-[var(--cq-shadow-xs)] hover:-translate-y-0.5 hover:border-[var(--cq-brand-border)] hover:shadow-[var(--cq-shadow-hover)]'
      }`}
    >
      {/* Header: Logo, full wrapped company name, and action menu */}
      <div className="flex items-start justify-between gap-1.5">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <CompanyLogo
            company={app.company}
            initials={app.initials}
            brandColor={app.brandColor}
            size="sm"
          />
          <p className="min-w-0 flex-1 pt-0.5 break-words text-[13px] font-semibold leading-snug text-[var(--cq-text)]">
            {app.company}
          </p>
        </div>

        {!isDraggingOverlay && (
          <div
            className="shrink-0"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <ApplicationActionMenu
              app={app}
              onSelect={onSelect}
              onEdit={onEdit}
              onMoveStage={onMoveStage}
              onFollowUp={onFollowUp}
              onDuplicate={onDuplicate}
              onDelete={onDelete}
            />
          </div>
        )}
      </div>

      {/* Job Title */}
      <p className="mt-2 break-words text-xs font-medium leading-snug text-[var(--cq-text)]">
        {app.role}
      </p>

      {/* Employment Type & Work Arrangement below Job Title */}
      <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] leading-snug text-[var(--cq-text-secondary)]">
        <span>{app.employmentType || 'Full-time'}</span>
        <span aria-hidden="true">·</span>
        <span>{app.arrangement || 'Remote'}</span>
      </p>

      {/* Wrapping Reminder Badge (Deadline / Interview / Follow-up) */}
      {reminder && (
        <div
          className={`mt-2 inline-flex max-w-full items-start gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium leading-snug ${reminder.className}`}
        >
          <CalendarClock className="mt-0.5 h-3 w-3 shrink-0" />
          <span className="min-w-0 break-words">{reminder.label}</span>
        </div>
      )}

      {/* Non-overlapping Footer: Priority, subtle Demo tag, and compact Date with Tooltip */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 border-t border-[var(--cq-border)] pt-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span
            className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${priorityStyle}`}
          >
            {app.priority || 'Medium'}
          </span>
          {app.isDemo && (
            <span className="shrink-0 rounded border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--cq-text-muted)]">
              Demo
            </span>
          )}
        </div>

        <Tooltip
          label={app.appliedDate ? `Applied ${fullDateLabel}` : 'No application date'}
          side="top-end"
          disabled={!app.appliedDate || isDraggingOverlay}
        >
          <time
            dateTime={app.appliedDate || undefined}
            title={app.appliedDate ? `Applied ${fullDateLabel}` : undefined}
            aria-label={
              app.appliedDate ? `Applied on ${fullDateLabel}` : 'Application date not set'
            }
            tabIndex={app.appliedDate && !isDraggingOverlay ? 0 : undefined}
            className="shrink-0 text-[11px] font-medium tabular-nums text-[var(--cq-text-secondary)]"
          >
            {compactDateLabel}
          </time>
        </Tooltip>
      </div>
    </div>
  );
}

function DraggableKanbanCard(props) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: props.app.id,
    data: { app: props.app },
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes}>
      <KanbanCardContent {...props} />
    </div>
  );
}

function DroppableKanbanColumn({ stage, apps, onQuickAdd, registerColumnRef, children }) {
  const { isOver, setNodeRef } = useDroppable({
    id: stage.id,
  });

  const combinedRef = useCallback(
    (node) => {
      setNodeRef(node);
      registerColumnRef?.(stage.id, node);
    },
    [registerColumnRef, setNodeRef, stage.id]
  );

  return (
    <div
      ref={combinedRef}
      className={`flex min-w-0 flex-col rounded-2xl border transition-colors ${
        isOver
          ? 'border-[var(--cq-brand)] bg-[var(--cq-brand-soft)]/50 ring-2 ring-[var(--cq-focus-ring)]'
          : 'border-[var(--cq-border)] bg-[var(--cq-elevated)]/65'
      }`}
    >
      {/* Subtle Top Status Accent */}
      <div
        className="h-1 w-full rounded-t-2xl"
        style={{ backgroundColor: stage.color, opacity: 0.78 }}
      />

      {/* Column Header */}
      <div className="flex items-center justify-between gap-1.5 px-3 pt-2.5 pb-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className={`h-2 w-2 shrink-0 rounded-full ${stage.dotClass}`} />
          <h3 className="font-display truncate text-xs font-bold tracking-tight text-[var(--cq-text)]">
            {stage.label}
          </h3>
          <span className="shrink-0 rounded-md border border-[var(--cq-border)] bg-[var(--cq-surface)] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--cq-text-secondary)]">
            {apps.length}
          </span>
        </div>

        <Tooltip label={`Add to ${stage.label}`} side="top">
          <button
            type="button"
            onClick={() => onQuickAdd(stage.id)}
            aria-label={`Quick add application to ${stage.label}`}
            className="inline-flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-lg border border-transparent text-[var(--cq-text-secondary)] transition hover:border-[var(--cq-border)] hover:bg-[var(--cq-surface)] hover:text-[var(--cq-text)]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </Tooltip>
      </div>

      {/* Cards Area */}
      <div className="flex-1 space-y-2 px-2.5 pb-2.5">{children}</div>
    </div>
  );
}

function KanbanSkeleton() {
  return (
    <div className="cq-kanban-scroll w-full pb-2.5">
      <div className="cq-kanban-grid">
        {PIPELINE_STAGES.map((stage) => (
          <div
            key={stage.id}
            className="h-[400px] min-w-0 animate-pulse rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-3"
          >
            <div className="h-4 w-20 rounded bg-[var(--cq-elevated)]" />
            <div className="mt-3.5 space-y-2.5">
              <div className="h-24 rounded-xl bg-[var(--cq-elevated)]" />
              <div className="h-24 rounded-xl bg-[var(--cq-elevated)]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ApplicationsPage() {
  const {
    isGuestMode,
    applications,
    appsLoading,
    appsError,
    stageFilter,
    setStageFilter,
    globalSearch,
    setGlobalSearch,
    openAddModal,
    openImportModal,
    openEditModal,
    openFollowUpModal,
    setSelectedApplicationId,
    updateApplicationStatus,
    duplicateApplication,
    requestDeleteApplication,
    loadDemoData,
    demoActionLoading,
  } = useCareerQuest();

  const [viewMode, setViewMode] = useState('kanban');
  const [arrangementFilter, setArrangementFilter] = useState('all');
  const [employmentFilter, setEmploymentFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [dateRangeFilter, setDateRangeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date-desc');
  const [activeDragId, setActiveDragId] = useState(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [boardScrollState, setBoardScrollState] = useState({
    hasOverflow: false,
    canScrollLeft: false,
    canScrollRight: false,
  });

  const filterPopoverRef = useRef(null);
  const boardScrollRef = useRef(null);
  const boardGridRef = useRef(null);
  const stageColumnsRef = useRef({});

  const registerColumnRef = useCallback((stageId, node) => {
    if (node) {
      stageColumnsRef.current[stageId] = node;
    } else {
      delete stageColumnsRef.current[stageId];
    }
  }, []);

  const updateBoardScrollState = useCallback(() => {
    const el = boardScrollRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const hasOverflow = maxScroll > 2;
    const canScrollLeft = el.scrollLeft > 2;
    const canScrollRight = el.scrollLeft < maxScroll - 2;

    setBoardScrollState((prev) =>
      prev.hasOverflow === hasOverflow &&
      prev.canScrollLeft === canScrollLeft &&
      prev.canScrollRight === canScrollRight
        ? prev
        : { hasOverflow, canScrollLeft, canScrollRight }
    );
  }, []);

  const scrollBoardBy = useCallback((direction) => {
    const el = boardScrollRef.current;
    if (!el) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const step = Math.max(220, Math.round(el.clientWidth * 0.55));
    el.scrollBy({
      left: direction * step,
      behavior: reduced ? 'auto' : 'smooth',
    });
  }, []);

  const scrollToStage = useCallback((stageId) => {
    const el = boardScrollRef.current;
    const target = stageColumnsRef.current[stageId];
    if (!el || !target) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const targetLeft = target.offsetLeft - 8;
    el.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: reduced ? 'auto' : 'smooth',
    });
  }, []);

  useEffect(() => {
    if (!filterOpen) return undefined;
    const handleClickOutside = (e) => {
      if (filterPopoverRef.current && !filterPopoverRef.current.contains(e.target)) {
        setFilterOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setFilterOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [filterOpen]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor)
  );

  const activeFilterChips = useMemo(() => {
    const chips = [];
    if (stageFilter !== 'all') {
      const stageLabel =
        PIPELINE_STAGES.find((s) => s.id === stageFilter)?.label || stageFilter;
      chips.push({
        key: 'stage',
        label: `Status: ${stageLabel}`,
        clear: () => setStageFilter('all'),
      });
    }
    if (employmentFilter !== 'all') {
      chips.push({
        key: 'employment',
        label: `Type: ${employmentFilter}`,
        clear: () => setEmploymentFilter('all'),
      });
    }
    if (arrangementFilter !== 'all') {
      chips.push({
        key: 'arrangement',
        label: `Arrangement: ${arrangementFilter}`,
        clear: () => setArrangementFilter('all'),
      });
    }
    if (priorityFilter !== 'all') {
      chips.push({
        key: 'priority',
        label: `Priority: ${priorityFilter}`,
        clear: () => setPriorityFilter('all'),
      });
    }
    if (sourceFilter !== 'all') {
      chips.push({
        key: 'source',
        label: `Source: ${sourceFilter}`,
        clear: () => setSourceFilter('all'),
      });
    }
    if (dateRangeFilter !== 'all') {
      const dateLabels = { '7d': 'Last 7 days', '30d': 'Last 30 days', '90d': 'Last 90 days' };
      chips.push({
        key: 'date',
        label: `Date: ${dateLabels[dateRangeFilter] || dateRangeFilter}`,
        clear: () => setDateRangeFilter('all'),
      });
    }
    return chips;
  }, [
    arrangementFilter,
    dateRangeFilter,
    employmentFilter,
    priorityFilter,
    setStageFilter,
    sourceFilter,
    stageFilter,
  ]);

  const hasAnyFilterOrSearch =
    activeFilterChips.length > 0 || globalSearch.trim().length > 0;

  const clearAllFilters = () => {
    setStageFilter('all');
    setArrangementFilter('all');
    setEmploymentFilter('all');
    setPriorityFilter('all');
    setSourceFilter('all');
    setDateRangeFilter('all');
    setGlobalSearch('');
  };

  const filteredAndSortedApps = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();

    const filtered = applications.filter((app) => {
      if (stageFilter !== 'all' && app.status !== stageFilter) return false;
      if (arrangementFilter !== 'all' && app.arrangement !== arrangementFilter) return false;
      if (employmentFilter !== 'all' && (app.employmentType || 'Full-time') !== employmentFilter)
        return false;
      if (priorityFilter !== 'all' && (app.priority || 'Medium') !== priorityFilter) return false;
      if (sourceFilter !== 'all' && (app.source || 'Other') !== sourceFilter) return false;

      if (dateRangeFilter !== 'all') {
        const diff = diffDaysFromToday(app.appliedDate);
        if (diff === null) return false;
        if (dateRangeFilter === '7d' && (diff < -7 || diff > 0)) return false;
        if (dateRangeFilter === '30d' && (diff < -30 || diff > 0)) return false;
        if (dateRangeFilter === '90d' && (diff < -90 || diff > 0)) return false;
      }

      if (q) {
        const matchesCompany = (app.company || '').toLowerCase().includes(q);
        const matchesRole = (app.role || '').toLowerCase().includes(q);
        if (!matchesCompany && !matchesRole) return false;
      }

      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortBy === 'date-desc') {
        return (b.appliedDate || '').localeCompare(a.appliedDate || '');
      }
      if (sortBy === 'date-asc') {
        return (a.appliedDate || '').localeCompare(b.appliedDate || '');
      }
      if (sortBy === 'priority') {
        const rankDiff = (PRIORITY_RANK[b.priority] || 2) - (PRIORITY_RANK[a.priority] || 2);
        if (rankDiff !== 0) return rankDiff;
        return (b.appliedDate || '').localeCompare(a.appliedDate || '');
      }
      if (sortBy === 'company') {
        return (a.company || '').localeCompare(b.company || '');
      }
      if (sortBy === 'status') {
        return (a.status || '').localeCompare(b.status || '');
      }
      return 0;
    });

    return sorted;
  }, [
    applications,
    arrangementFilter,
    dateRangeFilter,
    employmentFilter,
    globalSearch,
    priorityFilter,
    sortBy,
    sourceFilter,
    stageFilter,
  ]);

  const activeDragApp = useMemo(
    () => applications.find((a) => a.id === activeDragId) || null,
    [activeDragId, applications]
  );

  const handleDragStart = (event) => {
    setActiveDragId(event.active.id);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveDragId(null);
    if (!over) return;

    const targetStageId = over.id;
    const validStage = PIPELINE_STAGES.some((s) => s.id === targetStageId);
    if (!validStage) return;

    const draggedApp = applications.find((a) => a.id === active.id);
    if (draggedApp && draggedApp.status !== targetStageId) {
      updateApplicationStatus(draggedApp.id, targetStageId);
    }
  };

  const toggleHeaderSort = (field) => {
    if (field === 'date') {
      setSortBy((prev) => (prev === 'date-desc' ? 'date-asc' : 'date-desc'));
    } else if (field === 'priority') {
      setSortBy('priority');
    } else if (field === 'company') {
      setSortBy('company');
    } else if (field === 'status') {
      setSortBy('status');
    }
  };

  const renderSortIcon = (field) => {
    if (field === 'date') {
      if (sortBy === 'date-desc') return <ArrowDown className="h-3 w-3" />;
      if (sortBy === 'date-asc') return <ArrowUp className="h-3 w-3" />;
    }
    if (sortBy === field) return <ArrowUp className="h-3 w-3" />;
    return <ArrowUpDown className="h-3 w-3 opacity-50" />;
  };

  useEffect(() => {
    const scrollEl = boardScrollRef.current;
    if (!scrollEl || viewMode !== 'kanban' || appsLoading) return undefined;

    updateBoardScrollState();
    const handleScroll = () => updateBoardScrollState();
    scrollEl.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);

    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => updateBoardScrollState());
      observer.observe(scrollEl);
      if (boardGridRef.current) {
        observer.observe(boardGridRef.current);
      }
    }

    return () => {
      scrollEl.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      observer?.disconnect();
    };
  }, [appsLoading, filteredAndSortedApps.length, updateBoardScrollState, viewMode]);

  return (
    <div className="min-w-0 space-y-3">
      {/* Compact Workspace Summary & Filter Toolbar */}
      <Card className="p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="inline-flex shrink-0 items-center rounded-lg border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2.5 py-1 text-xs font-semibold tabular-nums text-[var(--cq-text)]">
              {filteredAndSortedApps.length}
              {filteredAndSortedApps.length !== applications.length
                ? ` of ${applications.length}`
                : ''}{' '}
              {applications.length === 1 ? 'application' : 'applications'}
            </span>
            <p className="text-xs text-[var(--cq-text-secondary)]">
              Drag cards across stages or switch to list view to update timelines and follow-ups.
            </p>
          </div>

          <div className="flex max-w-full flex-wrap items-center gap-2">
            {applications.length === 0 && !isGuestMode && (
              <Button
                variant="secondary"
                size="sm"
                loading={demoActionLoading}
                leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                onClick={loadDemoData}
              >
                Load Demo Data
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              leftIcon={<Sparkles className="h-3.5 w-3.5 text-[var(--cq-brand)] dark:text-[#C4B5FD]" />}
              onClick={openImportModal}
            >
              Import with AI
            </Button>

            <div
              role="group"
              aria-label="Applications view mode"
              className="inline-flex rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] p-0.5"
            >
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`inline-flex h-8 items-center gap-1.5 rounded-[10px] px-3 text-xs font-semibold transition ${
                  viewMode === 'kanban'
                    ? 'bg-[var(--cq-surface)] text-[var(--cq-brand-deep)] shadow-[var(--cq-shadow-xs)] dark:text-[#DDD6FE]'
                    : 'text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
                }`}
              >
                <Columns3 className="h-3.5 w-3.5" />
                Kanban
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex h-8 items-center gap-1.5 rounded-[10px] px-3 text-xs font-semibold transition ${
                  viewMode === 'list'
                    ? 'bg-[var(--cq-surface)] text-[var(--cq-brand-deep)] shadow-[var(--cq-shadow-xs)] dark:text-[#DDD6FE]'
                    : 'text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                List
              </button>
            </div>
          </div>
        </div>

        {/* Search, Filter Popover & Sort Bar */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--cq-border)] pt-3">
          <SearchField
            containerClassName="min-w-[180px] flex-1"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Search by company or job title..."
            aria-label="Search applications"
          />

          {/* Compact Filters Popover */}
          <div ref={filterPopoverRef} className="relative">
            <Button
              variant={activeFilterChips.length > 0 ? 'secondary' : 'outline'}
              size="md"
              leftIcon={<SlidersHorizontal className="h-3.5 w-3.5" />}
              onClick={() => setFilterOpen((o) => !o)}
              aria-expanded={filterOpen}
            >
              Filters
              {activeFilterChips.length > 0 && (
                <span className="ml-0.5 rounded-full bg-[var(--cq-brand)] px-1.5 py-0.2 text-[10px] font-bold text-white tabular-nums">
                  {activeFilterChips.length}
                </span>
              )}
            </Button>

            {filterOpen && (
              <div className="absolute left-0 z-40 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-4 shadow-[var(--cq-shadow-overlay)] sm:right-0 sm:left-auto">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--cq-text)]">
                    Filter Applications
                  </span>
                  {activeFilterChips.length > 0 && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="text-[11px] font-semibold text-[var(--cq-brand)] hover:underline dark:text-[#C4B5FD]"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <FieldLabel htmlFor="filter-status">Status</FieldLabel>
                    <Select
                      id="filter-status"
                      value={stageFilter}
                      onChange={(e) => setStageFilter(e.target.value)}
                    >
                      <option value="all">All statuses</option>
                      {PIPELINE_STAGES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <FieldLabel htmlFor="filter-employment">Employment Type</FieldLabel>
                    <Select
                      id="filter-employment"
                      value={employmentFilter}
                      onChange={(e) => setEmploymentFilter(e.target.value)}
                    >
                      <option value="all">All types</option>
                      {EMPLOYMENT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <FieldLabel htmlFor="filter-arrangement">Arrangement</FieldLabel>
                    <Select
                      id="filter-arrangement"
                      value={arrangementFilter}
                      onChange={(e) => setArrangementFilter(e.target.value)}
                    >
                      <option value="all">All arrangements</option>
                      {WORK_ARRANGEMENTS.map((arr) => (
                        <option key={arr} value={arr}>
                          {arr}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <FieldLabel htmlFor="filter-priority">Priority</FieldLabel>
                    <Select
                      id="filter-priority"
                      value={priorityFilter}
                      onChange={(e) => setPriorityFilter(e.target.value)}
                    >
                      <option value="all">All priorities</option>
                      {PRIORITY_LEVELS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <FieldLabel htmlFor="filter-source">Source</FieldLabel>
                    <Select
                      id="filter-source"
                      value={sourceFilter}
                      onChange={(e) => setSourceFilter(e.target.value)}
                    >
                      <option value="all">All sources</option>
                      {APPLICATION_SOURCES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <FieldLabel htmlFor="filter-date">Date Range</FieldLabel>
                    <Select
                      id="filter-date"
                      value={dateRangeFilter}
                      onChange={(e) => setDateRangeFilter(e.target.value)}
                    >
                      <option value="all">Any time</option>
                      <option value="7d">Last 7 days</option>
                      <option value="30d">Last 30 days</option>
                      <option value="90d">Last 90 days</option>
                    </Select>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sort Selector */}
          <div className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2.5">
            <ArrowUpDown className="h-3.5 w-3.5 text-[var(--cq-text-muted)]" />
            <select
              aria-label="Sort applications"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-transparent text-xs font-medium text-[var(--cq-text)] outline-none"
            >
              <option value="date-desc">Newest First</option>
              <option value="date-asc">Oldest First</option>
              <option value="priority">Priority (High → Low)</option>
              <option value="company">Company (A → Z)</option>
              <option value="status">Status</option>
            </select>
          </div>
        </div>

        {/* Active Filter Chips */}
        {activeFilterChips.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {activeFilterChips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]"
              >
                {chip.label}
                <button
                  type="button"
                  onClick={chip.clear}
                  aria-label={`Remove ${chip.label} filter`}
                  className="rounded-full p-0.5 hover:bg-[var(--cq-surface)]/70"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}

            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]"
            >
              <RotateCcw className="h-3 w-3" />
              Clear all
            </button>
          </div>
        )}
      </Card>

      {/* Firestore Error Recovery Banner */}
      {appsError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--cq-error-border)] bg-[var(--cq-error-soft)] px-4 py-3 text-xs text-[var(--cq-error)]"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Unable to synchronize applications</p>
              <p className="mt-0.5 opacity-90">{appsError}</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
            Retry sync
          </Button>
        </div>
      )}

      {/* Loading / Empty / Board / List */}
      {appsLoading ? (
        <KanbanSkeleton />
      ) : applications.length === 0 ? (
        <EmptyState
          className="py-16"
          icon={<Briefcase className="h-6 w-6" />}
          title="Your pipeline is ready for your first opportunity"
          description="Add a real job application in seconds or load our curated demo dataset to explore the Kanban board, list view, and follow-up reminders."
          actions={
            <>
              <Button
                variant="primary"
                size="md"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => openAddModal('applied')}
              >
                Add First Application
              </Button>
              <Button
                variant="outline"
                size="md"
                loading={demoActionLoading}
                leftIcon={<Sparkles className="h-4 w-4 text-[var(--cq-brand)]" />}
                onClick={loadDemoData}
              >
                Load Demo Data
              </Button>
            </>
          }
        />
      ) : filteredAndSortedApps.length === 0 && hasAnyFilterOrSearch ? (
        <EmptyState
          className="py-14"
          icon={<SlidersHorizontal className="h-5 w-5" />}
          title="No matching applications"
          description="Try adjusting your search query or clearing one of your active filters."
          actions={
            <Button
              variant="outline"
              size="md"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={clearAllFilters}
            >
              Clear All Filters
            </Button>
          }
        />
      ) : viewMode === 'kanban' ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          {/* Top Horizontal Board Navigation (shown only when columns exceed workspace width) */}
          {boardScrollState.hasOverflow && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] px-3 py-1.5 shadow-[var(--cq-shadow-xs)]">
              <div className="flex min-w-0 flex-wrap items-center gap-1">
                <span className="mr-1 text-[11px] font-medium text-[var(--cq-text-muted)]">
                  Stages:
                </span>
                {PIPELINE_STAGES.map((stage) => {
                  const stageCount = filteredAndSortedApps.filter((a) => a.status === stage.id).length;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => scrollToStage(stage.id)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--cq-text-secondary)] transition hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${stage.dotClass}`} />
                      <span>{stage.label}</span>
                      <span className="tabular-nums text-[var(--cq-text-muted)]">({stageCount})</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => scrollBoardBy(-1)}
                  disabled={!boardScrollState.canScrollLeft}
                  aria-label="Scroll pipeline left"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--cq-border)] bg-[var(--cq-surface)] text-[var(--cq-text-secondary)] transition hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollBoardBy(1)}
                  disabled={!boardScrollState.canScrollRight}
                  aria-label="Scroll pipeline right"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--cq-border)] bg-[var(--cq-surface)] text-[var(--cq-text-secondary)] transition hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Responsive Single-Row Horizontal Kanban Container */}
          <div ref={boardScrollRef} className="cq-kanban-scroll w-full pb-2.5">
            <div ref={boardGridRef} className="cq-kanban-grid">
              {PIPELINE_STAGES.map((stage) => {
                const stageApps = filteredAndSortedApps.filter((a) => a.status === stage.id);
                return (
                  <DroppableKanbanColumn
                    key={stage.id}
                    stage={stage}
                    apps={stageApps}
                    onQuickAdd={openAddModal}
                    registerColumnRef={registerColumnRef}
                  >
                    {stageApps.length === 0 ? (
                      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--cq-border-strong)] bg-[var(--cq-surface)]/45 px-2.5 py-7 text-center">
                        <p className="text-[11px] font-medium text-[var(--cq-text-muted)]">
                          No roles in {stage.label}
                        </p>
                        <button
                          type="button"
                          onClick={() => openAddModal(stage.id)}
                          className="mt-2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[var(--cq-brand)] hover:bg-[var(--cq-brand-soft)] dark:text-[#C4B5FD]"
                        >
                          <Plus className="h-3 w-3" />
                          Add here
                        </button>
                      </div>
                    ) : (
                      stageApps.map((app) => (
                        <DraggableKanbanCard
                          key={app.id}
                          app={app}
                          onSelect={setSelectedApplicationId}
                          onEdit={openEditModal}
                          onMoveStage={updateApplicationStatus}
                          onFollowUp={openFollowUpModal}
                          onDuplicate={duplicateApplication}
                          onDelete={requestDeleteApplication}
                        />
                      ))
                    )}
                  </DroppableKanbanColumn>
                );
              })}
            </div>
          </div>

          <DragOverlay>
            {activeDragApp ? (
              <div className="w-[210px]">
                <KanbanCardContent app={activeDragApp} isDraggingOverlay />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      ) : (
        /* Synchronized List / Table View */
        <Card className="overflow-hidden">
          {/* Mobile Card List */}
          <div className="divide-y divide-[var(--cq-border)] md:hidden">
            {filteredAndSortedApps.map((app) => {
              const reminder = getCardReminderInfo(app);
              return (
                <div
                  key={app.id}
                  onClick={() => setSelectedApplicationId(app.id)}
                  className="flex cursor-pointer flex-col gap-3 p-4 transition hover:bg-[var(--cq-elevated)]/50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <CompanyLogo
                        company={app.company}
                        initials={app.initials}
                        brandColor={app.brandColor}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[var(--cq-text)]">
                          {app.company}
                        </p>
                        <p className="truncate text-xs text-[var(--cq-text-secondary)]">
                          {app.role}
                        </p>
                      </div>
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>
                      <ApplicationActionMenu
                        app={app}
                        onSelect={setSelectedApplicationId}
                        onEdit={openEditModal}
                        onMoveStage={updateApplicationStatus}
                        onFollowUp={openFollowUpModal}
                        onDuplicate={duplicateApplication}
                        onDelete={requestDeleteApplication}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={app.status} size="sm" />
                      <span
                        className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
                          PRIORITY_STYLES[app.priority] || PRIORITY_STYLES.Medium
                        }`}
                      >
                        {app.priority || 'Medium'}
                      </span>
                      <span className="text-[11px] text-[var(--cq-text-secondary)]">
                        {app.employmentType || 'Full-time'} · {formatDisplayDate(app.appliedDate)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openFollowUpModal(app);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2 py-1 text-[10px] font-semibold text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]"
                    >
                      <CalendarClock className="h-3 w-3" />
                      {reminder ? reminder.label : 'Schedule follow-up'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop & Tablet Sortable Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--cq-border)] bg-[var(--cq-elevated)]/70 text-[11px] font-semibold tracking-wider uppercase text-[var(--cq-text-secondary)]">
                  <th className="py-3 pr-3 pl-5">
                    <button
                      type="button"
                      onClick={() => toggleHeaderSort('company')}
                      className="inline-flex items-center gap-1 hover:text-[var(--cq-text)]"
                    >
                      Company {renderSortIcon('company')}
                    </button>
                  </th>
                  <th className="px-3 py-3">Job Title</th>
                  <th className="px-3 py-3">Employment Type</th>
                  <th className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => toggleHeaderSort('date')}
                      className="inline-flex items-center gap-1 hover:text-[var(--cq-text)]"
                    >
                      Applied Date {renderSortIcon('date')}
                    </button>
                  </th>
                  <th className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => toggleHeaderSort('status')}
                      className="inline-flex items-center gap-1 hover:text-[var(--cq-text)]"
                    >
                      Status {renderSortIcon('status')}
                    </button>
                  </th>
                  <th className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => toggleHeaderSort('priority')}
                      className="inline-flex items-center gap-1 hover:text-[var(--cq-text)]"
                    >
                      Priority {renderSortIcon('priority')}
                    </button>
                  </th>
                  <th className="px-3 py-3">Next Action</th>
                  <th className="py-3 pr-5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cq-border)]">
                {filteredAndSortedApps.map((app) => {
                  const reminder = getCardReminderInfo(app);
                  return (
                    <tr
                      key={app.id}
                      onClick={() => setSelectedApplicationId(app.id)}
                      className="group cursor-pointer transition hover:bg-[var(--cq-elevated)]/55"
                    >
                      <td className="py-3.5 pr-3 pl-5">
                        <div className="flex items-center gap-3">
                          <CompanyLogo
                            company={app.company}
                            initials={app.initials}
                            brandColor={app.brandColor}
                          />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-semibold text-[var(--cq-text)] group-hover:text-[var(--cq-brand)] dark:group-hover:text-[#C4B5FD]">
                                {app.company}
                              </p>
                              {app.isDemo && (
                                <span className="rounded bg-[var(--cq-brand-soft)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--cq-brand-deep)] dark:text-[#C4B5FD]">
                                  Demo
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[var(--cq-text-secondary)]">
                              {app.arrangement || 'Remote'} · {app.location || 'Remote'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3.5 text-xs font-medium text-[var(--cq-text)]">
                        {app.role}
                      </td>

                      <td className="px-3 py-3.5">
                        <span className="rounded-lg border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--cq-text-secondary)]">
                          {app.employmentType || 'Full-time'}
                        </span>
                      </td>

                      <td className="px-3 py-3.5 text-xs tabular-nums text-[var(--cq-text-secondary)]">
                        {formatDisplayDate(app.appliedDate)}
                      </td>

                      <td className="px-3 py-3.5" onClick={(e) => e.stopPropagation()}>
                        <select
                          aria-label={`Change stage for ${app.company}`}
                          value={app.status}
                          onChange={(e) => updateApplicationStatus(app.id, e.target.value)}
                          className="h-8 rounded-lg border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2 text-xs font-medium text-[var(--cq-text)] outline-none focus:border-[var(--cq-brand)]"
                        >
                          {PIPELINE_STAGES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-3 py-3.5">
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                            PRIORITY_STYLES[app.priority] || PRIORITY_STYLES.Medium
                          }`}
                        >
                          {app.priority || 'Medium'}
                        </span>
                      </td>

                      <td className="px-3 py-3.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => openFollowUpModal(app)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                            reminder
                              ? reminder.className
                              : 'border-[var(--cq-border)] bg-[var(--cq-surface)] text-[var(--cq-text-secondary)] hover:border-[var(--cq-brand-border)] hover:text-[var(--cq-brand)] dark:hover:text-[#C4B5FD]'
                          }`}
                        >
                          <CalendarClock className="h-3 w-3 shrink-0" />
                          <span>{reminder ? reminder.label : 'Schedule'}</span>
                        </button>
                      </td>

                      <td
                        className="py-3.5 pr-5 pl-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <ApplicationActionMenu
                          app={app}
                          onSelect={setSelectedApplicationId}
                          onEdit={openEditModal}
                          onMoveStage={updateApplicationStatus}
                          onFollowUp={openFollowUpModal}
                          onDuplicate={duplicateApplication}
                          onDelete={requestDeleteApplication}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
