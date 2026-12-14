import {
  ArrowRight,
  Briefcase,
  Copy,
  Edit3,
  Eye,
  MoreHorizontal,
  Plus,
  Trash2,
} from 'lucide-react';
import { PIPELINE_STAGES } from '../../data/mockApplications';
import { useCareerQuest } from '../../hooks/useCareerQuest';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { CompanyLogo } from '../ui/CompanyLogo';
import { DropdownMenu } from '../ui/DropdownMenu';
import { EmptyState } from '../ui/EmptyState';
import { StatusBadge } from '../ui/StatusBadge';

function RowActionMenu({
  app,
  onSelect,
  onEdit,
  onDuplicate,
  onMoveStage,
  onDelete,
}) {
  return (
    <DropdownMenu
      widthClass="w-48"
      trigger={
        <button
          type="button"
          aria-label={`Actions for ${app.company}`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--cq-text-secondary)] transition hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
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
        View Details
      </button>
      <button
        type="button"
        onClick={() => onEdit(app)}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--cq-text)] hover:bg-[var(--cq-elevated)]"
      >
        <Edit3 className="h-3.5 w-3.5 text-[var(--cq-text-secondary)]" />
        Edit
      </button>
      <button
        type="button"
        onClick={() => onDuplicate(app)}
        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--cq-text)] hover:bg-[var(--cq-elevated)]"
      >
        <Copy className="h-3.5 w-3.5 text-[var(--cq-text-secondary)]" />
        Duplicate
      </button>

      <div className="my-1 border-t border-[var(--cq-border)]" />
      <p className="px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase text-[var(--cq-text-muted)]">
        Move Stage
      </p>
      {PIPELINE_STAGES.filter((s) => s.id !== app.status).map((stage) => (
        <button
          key={stage.id}
          type="button"
          onClick={() => onMoveStage(app.id, stage.id)}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-[var(--cq-text-secondary)] hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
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

export function RecentApplicationsTable() {
  const {
    applications,
    setActivePage,
    setSelectedApplicationId,
    updateApplicationStatus,
    duplicateApplication,
    requestDeleteApplication,
    openAddModal,
    openEditModal,
  } = useCareerQuest();

  const recentApps = applications.slice(0, 5);

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cq-border)] px-5 py-4">
        <div>
          <h3 className="cq-section-title">Recent Applications</h3>
          <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
            Showing your {recentApps.length} most recent applications. Click any entry to open details.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
          onClick={() => setActivePage('applications')}
        >
          View All Applications
        </Button>
      </div>

      {recentApps.length === 0 ? (
        <div className="p-5">
          <EmptyState
            icon={<Briefcase className="h-5 w-5" />}
            title="No applications recorded yet"
            description="Add your first job application to track stages, notes, and follow-up dates."
            actions={
              <Button
                variant="primary"
                size="md"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={openAddModal}
              >
                Add Application
              </Button>
            }
          />
        </div>
      ) : (
        <>
          {/* Mobile Card List */}
          <div className="divide-y divide-[var(--cq-border)] md:hidden">
            {recentApps.map((app) => (
              <div
                key={app.id}
                onClick={() => setSelectedApplicationId(app.id)}
                className="flex cursor-pointer flex-col gap-3 p-4 transition hover:bg-[var(--cq-elevated)]/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <CompanyLogo
                      company={app.company}
                      initials={app.initials}
                      brandColor={app.brandColor}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-xs font-semibold text-[var(--cq-text)]">
                          {app.company}
                        </p>
                        {app.isDemo && (
                          <span className="rounded bg-[var(--cq-brand-soft)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--cq-brand-deep)] dark:text-[#C4B5FD]">
                            Demo
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-[var(--cq-text-secondary)]">{app.role}</p>
                    </div>
                  </div>

                  <div onClick={(e) => e.stopPropagation()}>
                    <RowActionMenu
                      app={app}
                      onSelect={setSelectedApplicationId}
                      onEdit={openEditModal}
                      onDuplicate={duplicateApplication}
                      onMoveStage={updateApplicationStatus}
                      onDelete={requestDeleteApplication}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={app.status} size="sm" />
                    <span className="rounded-lg border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--cq-text-secondary)]">
                      {app.employmentType || 'Full-time'}
                    </span>
                  </div>
                  <span className="text-[11px] tabular-nums text-[var(--cq-text-secondary)]">
                    {app.appliedDate || '—'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Tablet & Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--cq-border)] bg-[var(--cq-elevated)]/70 text-[11px] font-semibold tracking-wider uppercase text-[var(--cq-text-secondary)]">
                  <th className="py-3 pr-3 pl-5">Company</th>
                  <th className="px-3 py-3">Job Title</th>
                  <th className="px-3 py-3">Employment Type</th>
                  <th className="px-3 py-3">Application Date</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="py-3 pr-5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cq-border)] text-sm">
                {recentApps.map((app) => (
                  <tr
                    key={app.id}
                    onClick={() => setSelectedApplicationId(app.id)}
                    className="group cursor-pointer transition-colors hover:bg-[var(--cq-elevated)]/60"
                  >
                    <td className="py-3.5 pr-3 pl-5">
                      <div className="flex items-center gap-3">
                        <CompanyLogo
                          company={app.company}
                          initials={app.initials}
                          brandColor={app.brandColor}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-semibold text-[var(--cq-text)] group-hover:text-[var(--cq-brand)] dark:group-hover:text-[var(--cq-brand-deep)]">
                              {app.company}
                            </p>
                            {app.isDemo && (
                              <span className="rounded bg-[var(--cq-brand-soft)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--cq-brand-deep)] dark:text-[#C4B5FD]">
                                Demo
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[var(--cq-text-secondary)]">
                            {app.location || 'Remote'}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3.5 text-xs font-medium text-[var(--cq-text)]">
                      {app.role}
                    </td>

                    <td className="px-3 py-3.5">
                      <span className="inline-flex rounded-lg border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--cq-text-secondary)]">
                        {app.employmentType || 'Full-time'}
                      </span>
                    </td>

                    <td className="px-3 py-3.5 text-xs tabular-nums text-[var(--cq-text-secondary)]">
                      {app.appliedDate || '—'}
                    </td>

                    <td className="px-3 py-3.5">
                      <StatusBadge status={app.status} size="sm" />
                    </td>

                    <td
                      className="py-3.5 pr-5 pl-3 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <RowActionMenu
                        app={app}
                        onSelect={setSelectedApplicationId}
                        onEdit={openEditModal}
                        onDuplicate={duplicateApplication}
                        onMoveStage={updateApplicationStatus}
                        onDelete={requestDeleteApplication}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
}
