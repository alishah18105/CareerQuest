import { CalendarClock, CheckCircle2, Clock } from 'lucide-react';
import { useState } from 'react';
import { useCareerQuest } from '../../hooks/useCareerQuest';
import { diffDaysFromToday, formatRelativeDay } from '../../services/followUpService';
import { Button } from '../ui/Button';
import { FieldLabel, Input } from '../ui/FormField';
import { Modal } from '../ui/Modal';

function addDaysIso(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function FollowUpFormBody({ app, onClose, updateApplication }) {
  const [date, setDate] = useState(app.followUpDate || addDaysIso(3));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const currentDiff = app.followUpDate ? diffDaysFromToday(app.followUpDate) : null;
  const isOverdue = currentDiff !== null && currentDiff < 0 && !app.followUpCompleted;

  const handleSave = async (e) => {
    e.preventDefault();
    if (!date) {
      setError('Please select a follow-up date.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await updateApplication(app.id, {
        followUpDate: date,
        followUpCompleted: false,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to save follow-up schedule.');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkCompleted = async () => {
    setSaving(true);
    setError('');
    try {
      await updateApplication(app.id, {
        followUpCompleted: true,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to update follow-up status.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--cq-error-border)] bg-[var(--cq-error-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--cq-error)]"
        >
          {error}
        </div>
      )}

      {app.followUpDate && (
        <div
          className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
            isOverdue
              ? 'border-[var(--cq-error-border)] bg-[var(--cq-error-soft)] text-[var(--cq-error)]'
              : app.followUpCompleted
                ? 'border-[var(--cq-success-border)] bg-[var(--cq-success-soft)] text-[var(--cq-success)]'
                : 'border-[var(--cq-border)] bg-[var(--cq-elevated)] text-[var(--cq-text-secondary)]'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            {app.followUpCompleted ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <Clock className="h-3.5 w-3.5" />
            )}
            {app.followUpCompleted
              ? `Completed (${app.followUpDate})`
              : `Current: ${app.followUpDate} (${formatRelativeDay(currentDiff)})`}
          </span>
        </div>
      )}

      <div>
        <FieldLabel htmlFor="followup-date-input">Follow-up Date</FieldLabel>
        <Input
          id="followup-date-input"
          type="date"
          icon={<CalendarClock className="h-3.5 w-3.5" />}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {[
            { label: 'Tomorrow', days: 1 },
            { label: 'In 3 days', days: 3 },
            { label: 'Next week', days: 7 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setDate(addDaysIso(preset.days))}
              className="rounded-lg border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--cq-text-secondary)] transition hover:border-[var(--cq-brand-border)] hover:text-[var(--cq-brand-deep)] dark:hover:text-[#DDD6FE]"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cq-border)] pt-4">
        {!app.followUpCompleted ? (
          <Button
            variant="secondary"
            size="md"
            loading={saving}
            leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
            onClick={handleMarkCompleted}
          >
            Mark Completed
          </Button>
        ) : (
          <span className="text-[11px] font-medium text-[var(--cq-success)]">
            Pick a new date to schedule another follow-up.
          </span>
        )}

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {app.followUpDate ? 'Reschedule' : 'Schedule'}
          </Button>
        </div>
      </div>
    </form>
  );
}

export function FollowUpModal() {
  const { followUpModalApp, closeFollowUpModal, updateApplication, applications } = useCareerQuest();
  const liveApp = followUpModalApp
    ? applications.find((a) => a.id === followUpModalApp.id) || followUpModalApp
    : null;

  return (
    <Modal
      isOpen={Boolean(liveApp)}
      onClose={closeFollowUpModal}
      title={liveApp ? `Follow-Up · ${liveApp.company}` : 'Follow-Up'}
      subtitle={liveApp?.role || ''}
      maxWidth="max-w-md"
    >
      {liveApp && (
        <FollowUpFormBody
          key={`${liveApp.id}-${liveApp.followUpDate}-${liveApp.followUpCompleted}`}
          app={liveApp}
          onClose={closeFollowUpModal}
          updateApplication={updateApplication}
        />
      )}
    </Modal>
  );
}
