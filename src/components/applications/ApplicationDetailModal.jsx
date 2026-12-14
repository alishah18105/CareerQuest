import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Copy,
  DollarSign,
  Edit3,
  ExternalLink,
  FileText,
  History,
  MapPin,
  Save,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { PIPELINE_STAGES } from '../../data/mockApplications';
import { useCareerQuest } from '../../hooks/useCareerQuest';
import { diffDaysFromToday, formatRelativeDay } from '../../services/followUpService';
import { Button } from '../ui/Button';
import { CompanyLogo } from '../ui/CompanyLogo';
import { FieldLabel, Input, Textarea } from '../ui/FormField';
import { StatusBadge } from '../ui/StatusBadge';

const DRAWER_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'description', label: 'Job Description' },
  { id: 'notes', label: 'Notes & Contacts' },
  { id: 'activity', label: 'Activity' },
];

function formatTimelineDate(iso) {
  if (!iso) return '';
  if (iso.length <= 10) return iso;
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

function DrawerBody({
  app,
  onClose,
  updateApplicationStatus,
  updateApplication,
  duplicateApplication,
  requestDeleteApplication,
  openEditModal,
  openFollowUpModal,
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [notes, setNotes] = useState(app.notes || '');
  const [recruiterName, setRecruiterName] = useState(app.recruiterName || '');
  const [recruiterContact, setRecruiterContact] = useState(app.recruiterContact || '');
  const [deadlineDate, setDeadlineDate] = useState(app.deadlineDate || '');
  const [interviewDate, setInterviewDate] = useState(app.interviewDate || '');
  const [followUpDate, setFollowUpDate] = useState(app.followUpDate || '');
  const [savingNotes, setSavingNotes] = useState(false);

  const hasNotesChanges =
    notes !== (app.notes || '') ||
    recruiterName !== (app.recruiterName || '') ||
    recruiterContact !== (app.recruiterContact || '');

  const handleSaveNotesAndContacts = async () => {
    if (!hasNotesChanges) return;
    setSavingNotes(true);
    try {
      await updateApplication(app.id, {
        notes,
        recruiterName,
        recruiterContact,
      });
    } finally {
      setSavingNotes(false);
    }
  };

  const handleDateChange = (field, value) => {
    if (field === 'deadlineDate') setDeadlineDate(value);
    if (field === 'interviewDate') setInterviewDate(value);
    if (field === 'followUpDate') setFollowUpDate(value);

    const updates = { [field]: value };
    if (field === 'followUpDate') {
      updates.followUpCompleted = false;
    }
    updateApplication(app.id, updates);
  };

  const followUpDiff = followUpDate ? diffDaysFromToday(followUpDate) : null;
  const isFollowUpOverdue =
    followUpDiff !== null && followUpDiff < 0 && !app.followUpCompleted;
  const timeline = Array.isArray(app.statusHistory) ? [...app.statusHistory].reverse() : [];

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="border-b border-[var(--cq-border)] px-6 pt-5 pb-0">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <CompanyLogo
              company={app.company}
              initials={app.initials}
              brandColor={app.brandColor}
              size="lg"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display truncate text-base font-bold text-[var(--cq-text)]">
                  {app.company}
                </h2>
                <StatusBadge status={app.status} size="sm" />
                {app.isDemo && (
                  <span className="rounded-md bg-[var(--cq-brand-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--cq-brand-deep)] dark:text-[#C4B5FD]">
                    Demo
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-xs text-[var(--cq-text-secondary)]">{app.role}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close application details"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--cq-text-secondary)] transition hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Header Quick Actions */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Edit3 className="h-3.5 w-3.5" />}
            onClick={() => {
              onClose();
              openEditModal(app);
            }}
          >
            Edit
          </Button>
          {app.jobUrl && (
            <a
              href={app.jobUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-[10px] border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-3 text-xs font-semibold text-[var(--cq-brand)] transition hover:border-[var(--cq-brand-border)] dark:text-[#C4B5FD]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Job Posting
            </a>
          )}
        </div>

        {/* Drawer Tabs */}
        <div role="tablist" aria-label="Application sections" className="mt-4 flex gap-5 overflow-x-auto">
          {DRAWER_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`relative border-b-2 pb-2.5 text-xs font-semibold whitespace-nowrap transition ${
                  active
                    ? 'border-[var(--cq-brand)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]'
                    : 'border-transparent text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
                }`}
              >
                {tab.label}
                {tab.id === 'activity' && timeline.length > 0 && (
                  <span className="ml-1.5 rounded bg-[var(--cq-elevated)] px-1.5 py-0.5 text-[10px] tabular-nums text-[var(--cq-text-secondary)]">
                    {timeline.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Tab Body */}
      <div className="flex-1 overflow-y-auto px-6 py-5">
        {activeTab === 'overview' && (
          <div className="space-y-5">
            {/* Quick Stage Switcher */}
            <div>
              <p className="mb-2 text-xs font-semibold text-[var(--cq-text)]">Pipeline Stage</p>
              <div className="flex flex-wrap gap-1.5">
                {PIPELINE_STAGES.map((stage) => {
                  const active = app.status === stage.id;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => updateApplicationStatus(app.id, stage.id)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                        active
                          ? 'border-[var(--cq-brand)] bg-[var(--cq-brand)] text-white shadow-[var(--cq-shadow-xs)]'
                          : 'border-[var(--cq-border)] bg-[var(--cq-surface)] text-[var(--cq-text-secondary)] hover:border-[var(--cq-brand-border)] hover:text-[var(--cq-text)]'
                      }`}
                    >
                      {stage.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Job Information */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[var(--cq-border)] p-3">
                <span className="flex items-center gap-1 text-[11px] text-[var(--cq-text-secondary)]">
                  <MapPin className="h-3 w-3" />
                  Location &amp; Arrangement
                </span>
                <p className="mt-1 text-xs font-semibold text-[var(--cq-text)]">
                  {app.location || 'Remote'} · {app.arrangement || 'Remote'}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--cq-border)] p-3">
                <span className="flex items-center gap-1 text-[11px] text-[var(--cq-text-secondary)]">
                  <Briefcase className="h-3 w-3" />
                  Employment Type
                </span>
                <p className="mt-1 text-xs font-semibold text-[var(--cq-text)]">
                  {app.employmentType || 'Full-time'}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--cq-border)] p-3">
                <span className="flex items-center gap-1 text-[11px] text-[var(--cq-text-secondary)]">
                  <DollarSign className="h-3 w-3" />
                  Salary / Stipend
                </span>
                <p className="mt-1 text-xs font-semibold text-[var(--cq-text)]">
                  {app.salary || 'Not specified'}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--cq-border)] p-3">
                <span className="text-[11px] text-[var(--cq-text-secondary)]">
                  Priority &amp; Source
                </span>
                <p className="mt-1 text-xs font-semibold text-[var(--cq-text)]">
                  {app.priority || 'Medium'} · {app.source || 'Company Website'}
                </p>
              </div>
            </div>

            {/* Important Dates & Follow-up Management */}
            <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/65 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cq-text)]">
                  <Calendar className="h-3.5 w-3.5 text-[var(--cq-brand)] dark:text-[var(--cq-brand-deep)]" />
                  Important Dates
                </span>
                {followUpDate && !app.followUpCompleted && (
                  <button
                    type="button"
                    onClick={() => updateApplication(app.id, { followUpCompleted: true })}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--cq-success-border)] bg-[var(--cq-success-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--cq-success)] transition hover:brightness-95"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    Mark Follow-Up Done
                  </button>
                )}
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel>Application Date</FieldLabel>
                  <p className="flex h-9 items-center rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] px-3 text-xs font-semibold tabular-nums text-[var(--cq-text)]">
                    {app.appliedDate || '—'}
                  </p>
                </div>

                <div>
                  <FieldLabel htmlFor="drawer-deadline">Deadline</FieldLabel>
                  <Input
                    id="drawer-deadline"
                    type="date"
                    value={deadlineDate}
                    onChange={(e) => handleDateChange('deadlineDate', e.target.value)}
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="drawer-interview">Interview Date</FieldLabel>
                  <Input
                    id="drawer-interview"
                    type="date"
                    value={interviewDate}
                    onChange={(e) => handleDateChange('interviewDate', e.target.value)}
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="drawer-followup"
                      className="text-xs font-medium text-[var(--cq-text)]"
                    >
                      Follow-Up Date
                    </label>
                    {isFollowUpOverdue && (
                      <span className="text-[10px] font-semibold text-[var(--cq-error)]">
                        {formatRelativeDay(followUpDiff)}
                      </span>
                    )}
                    {app.followUpCompleted && (
                      <span className="text-[10px] font-semibold text-[var(--cq-success)]">
                        Completed
                      </span>
                    )}
                  </div>
                  <Input
                    id="drawer-followup"
                    type="date"
                    value={followUpDate}
                    onChange={(e) => handleDateChange('followUpDate', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'description' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cq-text)]">
                <FileText className="h-3.5 w-3.5 text-[var(--cq-brand)] dark:text-[var(--cq-brand-deep)]" />
                Role Description
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  onClose();
                  openEditModal(app);
                }}
              >
                {app.description ? 'Edit description' : 'Add description'}
              </Button>
            </div>
            {app.description ? (
              <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/50 p-4 text-xs leading-relaxed whitespace-pre-line text-[var(--cq-text)]">
                {app.description}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[var(--cq-border-strong)] p-8 text-center">
                <p className="text-xs font-medium text-[var(--cq-text-secondary)]">
                  No job description saved yet.
                </p>
                <p className="mt-1 text-[11px] text-[var(--cq-text-muted)]">
                  Click Edit to paste role requirements and keep them handy for interview prep.
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="space-y-5">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="drawer-personal-notes"
                  className="text-xs font-semibold text-[var(--cq-text)]"
                >
                  Personal Notes
                </label>
              </div>
              <Textarea
                id="drawer-personal-notes"
                rows={5}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Capture interview feedback, talking points, or next steps..."
              />
            </div>

            <div className="space-y-3 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cq-text)]">
                <UserCheck className="h-3.5 w-3.5 text-[var(--cq-success)]" />
                Recruiter &amp; Contact Information
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="drawer-recruiter-name">Recruiter Name</FieldLabel>
                  <Input
                    id="drawer-recruiter-name"
                    type="text"
                    value={recruiterName}
                    onChange={(e) => setRecruiterName(e.target.value)}
                    placeholder="e.g., Claire Brennan"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="drawer-recruiter-contact">Contact Details</FieldLabel>
                  <Input
                    id="drawer-recruiter-contact"
                    type="text"
                    value={recruiterContact}
                    onChange={(e) => setRecruiterContact(e.target.value)}
                    placeholder="Email or LinkedIn URL"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                variant="primary"
                size="md"
                loading={savingNotes}
                disabled={!hasNotesChanges}
                leftIcon={<Save className="h-3.5 w-3.5" />}
                onClick={handleSaveNotesAndContacts}
              >
                Save Notes &amp; Contact
              </Button>
            </div>
          </div>
        )}

        {activeTab === 'activity' && (
          <div>
            <div className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-[var(--cq-text)]">
              <History className="h-3.5 w-3.5 text-[var(--cq-brand)] dark:text-[var(--cq-brand-deep)]" />
              Status History
            </div>
            {timeline.length === 0 ? (
              <p className="text-xs text-[var(--cq-text-secondary)]">
                No stage transitions recorded yet.
              </p>
            ) : (
              <div className="space-y-3 border-l-2 border-[var(--cq-border)] pl-4">
                {timeline.map((entry, idx) => (
                  <div key={`${entry.changedAt}-${idx}`} className="relative">
                    <span className="absolute top-1.5 -left-[21px] h-2 w-2 rounded-full bg-[var(--cq-brand)] ring-4 ring-[var(--cq-surface)]" />
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={entry.status} size="sm" />
                      <span className="text-[10px] tabular-nums text-[var(--cq-text-muted)]">
                        {formatTimelineDate(entry.changedAt)}
                      </span>
                    </div>
                    {entry.note && (
                      <p className="mt-1 text-xs text-[var(--cq-text-secondary)]">{entry.note}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cq-border)] px-6 py-4">
        <Button
          variant="destructiveOutline"
          size="sm"
          leftIcon={<Trash2 className="h-3.5 w-3.5" />}
          onClick={() => requestDeleteApplication(app)}
        >
          Delete
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Copy className="h-3.5 w-3.5" />}
            onClick={() => duplicateApplication(app)}
          >
            Duplicate
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<CalendarClock className="h-3.5 w-3.5" />}
            onClick={() => openFollowUpModal(app)}
          >
            {app.followUpDate ? 'Reschedule Follow-Up' : 'Schedule Follow-Up'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ApplicationDetailModal() {
  const {
    applications,
    selectedApplicationId,
    setSelectedApplicationId,
    updateApplicationStatus,
    updateApplication,
    duplicateApplication,
    requestDeleteApplication,
    openEditModal,
    openFollowUpModal,
  } = useCareerQuest();

  const app = applications.find((a) => a.id === selectedApplicationId);

  useEffect(() => {
    if (!app) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') setSelectedApplicationId(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [app, setSelectedApplicationId]);

  return (
    <AnimatePresence>
      {app && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setSelectedApplicationId(null)}
            className="fixed inset-0 bg-[#0F111B]/50 backdrop-blur-[2px]"
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={`${app.company} details`}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 h-full w-full max-w-xl border-l border-[var(--cq-border)] bg-[var(--cq-surface)] shadow-[var(--cq-shadow-overlay)]"
          >
            <DrawerBody
              key={app.id}
              app={app}
              onClose={() => setSelectedApplicationId(null)}
              updateApplicationStatus={updateApplicationStatus}
              updateApplication={updateApplication}
              duplicateApplication={duplicateApplication}
              requestDeleteApplication={requestDeleteApplication}
              openEditModal={openEditModal}
              openFollowUpModal={openFollowUpModal}
            />
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
