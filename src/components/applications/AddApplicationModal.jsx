import {
  Briefcase,
  Building2,
  Calendar,
  ChevronDown,
  DollarSign,
  Link2,
  MapPin,
  UserCheck,
} from 'lucide-react';
import { useState } from 'react';
import {
  APPLICATION_SOURCES,
  EMPLOYMENT_TYPES,
  PIPELINE_STAGES,
  PRIORITY_LEVELS,
  WORK_ARRANGEMENTS,
} from '../../data/mockApplications';
import { useCareerQuest } from '../../hooks/useCareerQuest';
import { getTodayIso } from '../../services/followUpService';
import { Button } from '../ui/Button';
import { FieldLabel, Input, Select, Textarea } from '../ui/FormField';
import { Modal } from '../ui/Modal';

function getInitialFormState(editingApp, defaultNewStatus) {
  if (editingApp) {
    return {
      company: editingApp.company || '',
      role: editingApp.role || '',
      description: editingApp.description || '',
      jobUrl: editingApp.jobUrl || '',
      location: editingApp.location || '',
      arrangement: editingApp.arrangement || 'Remote',
      employmentType: editingApp.employmentType || 'Full-time',
      salary: editingApp.salary || '',
      appliedDate: editingApp.appliedDate || getTodayIso(),
      deadlineDate: editingApp.deadlineDate || '',
      interviewDate: editingApp.interviewDate || '',
      followUpDate: editingApp.followUpDate || '',
      source: editingApp.source || 'Company Website',
      priority: editingApp.priority || 'Medium',
      status: editingApp.status || 'applied',
      recruiterName: editingApp.recruiterName || '',
      recruiterContact: editingApp.recruiterContact || '',
      notes: editingApp.notes || '',
    };
  }
  return {
    company: '',
    role: '',
    description: '',
    jobUrl: '',
    location: 'Remote',
    arrangement: 'Remote',
    employmentType: 'Full-time',
    salary: '',
    appliedDate: getTodayIso(),
    deadlineDate: '',
    interviewDate: '',
    followUpDate: '',
    source: 'LinkedIn',
    priority: 'Medium',
    status: defaultNewStatus || 'applied',
    recruiterName: '',
    recruiterContact: '',
    notes: '',
  };
}

function ApplicationFormBody({
  editingApplication,
  defaultNewStatus,
  onClose,
  addApplication,
  updateApplication,
}) {
  const [form, setForm] = useState(() =>
    getInitialFormState(editingApplication, defaultNewStatus)
  );
  const [showAdditional, setShowAdditional] = useState(() => Boolean(editingApplication));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.company.trim() || !form.role.trim()) {
      setError('Company name and job title are required.');
      return;
    }

    setError('');
    setSaving(true);
    try {
      if (editingApplication) {
        await updateApplication(editingApplication.id, form);
      } else {
        await addApplication(form);
      }
      onClose();
    } catch (err) {
      setError(
        err?.message || 'Unable to save application to Cloud Firestore. Your entries are preserved.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--cq-error-border)] bg-[var(--cq-error-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--cq-error)]"
        >
          {error}
        </div>
      )}

      {/* Default Visible Quick-Add Fields */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <FieldLabel htmlFor="app-company" required>
            Company Name
          </FieldLabel>
          <Input
            id="app-company"
            type="text"
            icon={<Building2 className="h-3.5 w-3.5" />}
            value={form.company}
            onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
            placeholder="e.g., Stripe, Vercel"
            autoFocus
          />
        </div>

        <div>
          <FieldLabel htmlFor="app-role" required>
            Job Title
          </FieldLabel>
          <Input
            id="app-role"
            type="text"
            icon={<Briefcase className="h-3.5 w-3.5" />}
            value={form.role}
            onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
            placeholder="e.g., Frontend Engineer"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <FieldLabel htmlFor="app-status">Application Status</FieldLabel>
          <Select
            id="app-status"
            value={form.status}
            onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
          >
            {PIPELINE_STAGES.map((stage) => (
              <option key={stage.id} value={stage.id}>
                {stage.label}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <FieldLabel htmlFor="app-employment-type">Employment Type</FieldLabel>
          <Select
            id="app-employment-type"
            value={form.employmentType}
            onChange={(e) => setForm((f) => ({ ...f, employmentType: e.target.value }))}
          >
            {EMPLOYMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Job Posting URL (slot reserved for future AI URL import in a later phase) */}
      <div data-ai-import-slot="job-posting-url">
        <FieldLabel htmlFor="app-job-url">
          Job Posting URL{' '}
          <span className="font-normal text-[var(--cq-text-muted)]">(optional)</span>
        </FieldLabel>
        <Input
          id="app-job-url"
          type="url"
          icon={<Link2 className="h-3.5 w-3.5" />}
          value={form.jobUrl}
          onChange={(e) => setForm((f) => ({ ...f, jobUrl: e.target.value }))}
          placeholder="https://company.com/careers/role"
        />
      </div>

      {/* Expandable Additional Details */}
      <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/45">
        <button
          type="button"
          aria-expanded={showAdditional}
          onClick={() => setShowAdditional((prev) => !prev)}
          className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-[var(--cq-elevated)]"
        >
          <div>
            <p className="text-xs font-semibold text-[var(--cq-text)]">Additional details</p>
            <p className="text-[11px] text-[var(--cq-text-secondary)]">
              Job details, important dates, recruiter contact, and personal notes
            </p>
          </div>
          <ChevronDown
            className={`h-4 w-4 text-[var(--cq-text-secondary)] transition-transform duration-150 ${
              showAdditional ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showAdditional && (
          <div className="space-y-5 border-t border-[var(--cq-border)] bg-[var(--cq-surface)] p-4">
            {/* Group 1: Job Details */}
            <div className="space-y-3">
              <p className="text-[11px] font-semibold tracking-wider uppercase text-[var(--cq-text-secondary)]">
                Job details
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="app-location">Location</FieldLabel>
                  <Input
                    id="app-location"
                    type="text"
                    icon={<MapPin className="h-3.5 w-3.5" />}
                    value={form.location}
                    onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                    placeholder="Remote / Karachi"
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="app-arrangement">Work Arrangement</FieldLabel>
                  <Select
                    id="app-arrangement"
                    value={form.arrangement}
                    onChange={(e) => setForm((f) => ({ ...f, arrangement: e.target.value }))}
                  >
                    {WORK_ARRANGEMENTS.map((arr) => (
                      <option key={arr} value={arr}>
                        {arr}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <FieldLabel htmlFor="app-salary">Salary or Stipend</FieldLabel>
                  <Input
                    id="app-salary"
                    type="text"
                    icon={<DollarSign className="h-3.5 w-3.5" />}
                    value={form.salary}
                    onChange={(e) => setForm((f) => ({ ...f, salary: e.target.value }))}
                    placeholder="e.g., $130k – $160k"
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="app-source">Application Source</FieldLabel>
                  <Select
                    id="app-source"
                    value={form.source}
                    onChange={(e) => setForm((f) => ({ ...f, source: e.target.value }))}
                  >
                    {APPLICATION_SOURCES.map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div>
                <FieldLabel htmlFor="app-description">Job Description</FieldLabel>
                <Textarea
                  id="app-description"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Paste role responsibilities or required tech stack..."
                />
              </div>
            </div>

            {/* Group 2: Important Dates */}
            <div className="space-y-3 border-t border-[var(--cq-border)] pt-4">
              <p className="text-[11px] font-semibold tracking-wider uppercase text-[var(--cq-text-secondary)]">
                Important dates
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="app-applied-date">Application Date</FieldLabel>
                  <Input
                    id="app-applied-date"
                    type="date"
                    icon={<Calendar className="h-3.5 w-3.5" />}
                    value={form.appliedDate}
                    onChange={(e) => setForm((f) => ({ ...f, appliedDate: e.target.value }))}
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="app-deadline-date">Deadline</FieldLabel>
                  <Input
                    id="app-deadline-date"
                    type="date"
                    value={form.deadlineDate}
                    onChange={(e) => setForm((f) => ({ ...f, deadlineDate: e.target.value }))}
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="app-interview-date">Interview Date</FieldLabel>
                  <Input
                    id="app-interview-date"
                    type="date"
                    value={form.interviewDate}
                    onChange={(e) => setForm((f) => ({ ...f, interviewDate: e.target.value }))}
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="app-followup-date">Follow-Up Date</FieldLabel>
                  <Input
                    id="app-followup-date"
                    type="date"
                    value={form.followUpDate}
                    onChange={(e) => setForm((f) => ({ ...f, followUpDate: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            {/* Group 3: Recruiter & Personal Information */}
            <div className="space-y-3 border-t border-[var(--cq-border)] pt-4">
              <p className="text-[11px] font-semibold tracking-wider uppercase text-[var(--cq-text-secondary)]">
                Recruiter and personal information
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <FieldLabel htmlFor="app-recruiter-name">Recruiter Name</FieldLabel>
                  <Input
                    id="app-recruiter-name"
                    type="text"
                    icon={<UserCheck className="h-3.5 w-3.5" />}
                    value={form.recruiterName}
                    onChange={(e) => setForm((f) => ({ ...f, recruiterName: e.target.value }))}
                    placeholder="Optional"
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="app-recruiter-contact">Contact Info</FieldLabel>
                  <Input
                    id="app-recruiter-contact"
                    type="text"
                    value={form.recruiterContact}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, recruiterContact: e.target.value }))
                    }
                    placeholder="Email or LinkedIn"
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="app-priority">Priority</FieldLabel>
                  <Select
                    id="app-priority"
                    value={form.priority}
                    onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                  >
                    {PRIORITY_LEVELS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div>
                <FieldLabel htmlFor="app-notes">Personal Notes</FieldLabel>
                <Textarea
                  id="app-notes"
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Tailoring angles, referral notes, or interview prep..."
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-[var(--cq-border)] pt-4">
        <Button variant="outline" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {editingApplication ? 'Save Changes' : 'Add Application'}
        </Button>
      </div>
    </form>
  );
}

export function AddApplicationModal() {
  const {
    isAddModalOpen,
    setIsAddModalOpen,
    defaultNewStatus,
    editingApplication,
    setEditingApplication,
    addApplication,
    updateApplication,
  } = useCareerQuest();

  const handleClose = () => {
    setIsAddModalOpen(false);
    setEditingApplication(null);
  };

  return (
    <Modal
      isOpen={isAddModalOpen}
      onClose={handleClose}
      title={editingApplication ? `Edit ${editingApplication.company}` : 'Add Application'}
      subtitle={
        editingApplication
          ? 'Update application details, important dates, and recruiter notes.'
          : 'Enter the essentials first — expand additional details whenever needed.'
      }
      maxWidth="max-w-xl"
    >
      {isAddModalOpen && (
        <ApplicationFormBody
          key={`${editingApplication?.id || 'new'}-${defaultNewStatus}`}
          editingApplication={editingApplication}
          defaultNewStatus={defaultNewStatus}
          onClose={handleClose}
          addApplication={addApplication}
          updateApplication={updateApplication}
        />
      )}
    </Modal>
  );
}
