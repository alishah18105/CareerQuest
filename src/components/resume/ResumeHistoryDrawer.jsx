import { ArrowUpDown, Check, Edit3, FileText, History, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatCompactDate } from '../../services/followUpService';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';

export function ResumeHistoryDrawer({
  isOpen,
  onClose,
  reports,
  loading,
  error,
  onOpenReport,
  onRenameReport,
  onDeleteReport,
}) {
  const [query, setQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filteredAndSorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? reports.filter(
          (r) =>
            (r.title || '').toLowerCase().includes(q) ||
            (r.resumeDisplayName || '').toLowerCase().includes(q) ||
            (r.targetCompany || '').toLowerCase().includes(q) ||
            (r.targetRole || '').toLowerCase().includes(q)
        )
      : [...reports];

    list.sort((a, b) => {
      const ta = Number(a.createdAtMs) || 0;
      const tb = Number(b.createdAtMs) || 0;
      return sortOrder === 'oldest' ? ta - tb : tb - ta;
    });
    return list;
  }, [query, reports, sortOrder]);

  const commitRename = async (id) => {
    if (editTitle.trim()) {
      await onRenameReport(id, editTitle.trim());
    }
    setEditingId(null);
    setEditTitle('');
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await onDeleteReport(pendingDelete.id);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Saved Resume Analysis History"
        subtitle="Metadata and validated AI findings saved explicitly by you."
        maxWidth="max-w-2xl"
      >
        <div className="space-y-3">
          {error && (
            <div className="rounded-xl border border-[var(--cq-warning-border)] bg-[var(--cq-warning-soft)] px-3 py-2 text-xs text-[var(--cq-warning)]">
              {error}
            </div>
          )}

          {/* Search & Sort Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[180px] flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--cq-text-muted)]"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search saved reports by title, company, or role..."
                className="h-9 w-full rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] pr-3 pl-8 text-xs text-[var(--cq-text)] placeholder:text-[var(--cq-text-muted)] outline-none focus:border-[var(--cq-brand)] focus:bg-[var(--cq-surface)]"
              />
            </div>

            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-3 text-xs font-medium text-[var(--cq-text)] hover:bg-[var(--cq-surface)]"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-[var(--cq-text-muted)]" />
              {sortOrder === 'newest' ? 'Most recent' : 'Oldest first'}
            </button>
          </div>

          {/* Reports List */}
          <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
            {loading ? (
              <div className="space-y-2 py-2">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-16 animate-pulse rounded-xl bg-[var(--cq-elevated)]"
                  />
                ))}
              </div>
            ) : filteredAndSorted.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--cq-border-strong)] py-10 text-center">
                <History className="mx-auto h-6 w-6 text-[var(--cq-text-muted)]" />
                <p className="mt-2 text-xs font-semibold text-[var(--cq-text)]">
                  {query.trim() ? 'No matching saved reports' : 'No saved resume analyses yet'}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--cq-text-muted)]">
                  Run an analysis and click &ldquo;Save Analysis&rdquo; to keep a report here.
                </p>
              </div>
            ) : (
              filteredAndSorted.map((report) => {
                const isEditing = editingId === report.id;
                const score = report.results?.compatibilityScore;
                const dateIso = report.createdAtMs
                  ? new Date(report.createdAtMs).toISOString().slice(0, 10)
                  : '';

                return (
                  <div
                    key={report.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/40 p-3 transition hover:border-[var(--cq-brand-border)]"
                  >
                    {isEditing ? (
                      <div className="flex min-w-0 flex-1 items-center gap-1.5">
                        <input
                          type="text"
                          autoFocus
                          maxLength={140}
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitRename(report.id);
                            if (e.key === 'Escape') {
                              setEditingId(null);
                              setEditTitle('');
                            }
                          }}
                          className="h-8 min-w-0 flex-1 rounded-lg border border-[var(--cq-brand)] bg-[var(--cq-surface)] px-2.5 text-xs text-[var(--cq-text)] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => commitRename(report.id)}
                          aria-label="Save report title"
                          className="rounded-lg p-1.5 text-emerald-600 hover:bg-[var(--cq-surface)]"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel rename"
                          className="rounded-lg p-1.5 text-[var(--cq-text-muted)] hover:bg-[var(--cq-surface)]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onOpenReport(report);
                            onClose();
                          }}
                          className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                        >
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--cq-brand-soft)] text-[var(--cq-brand)] dark:text-[#C4B5FD]">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-[var(--cq-text)]">
                              {report.title}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-[var(--cq-text-secondary)]">
                              {report.resumeDisplayName}
                              {report.targetCompany ? ` · ${report.targetCompany}` : ''}
                              {report.targetRole ? ` — ${report.targetRole}` : ''}
                              {dateIso ? ` · ${formatCompactDate(dateIso)}` : ''}
                            </p>
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="rounded-md border border-[var(--cq-border)] bg-[var(--cq-surface)] px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[var(--cq-text-secondary)]">
                            {typeof score === 'number' ? `${score}% est.` : 'General'}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(report.id);
                              setEditTitle(report.title || '');
                            }}
                            aria-label={`Rename ${report.title}`}
                            className="rounded-lg p-1.5 text-[var(--cq-text-muted)] hover:bg-[var(--cq-surface)] hover:text-[var(--cq-text)]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(report)}
                            aria-label={`Delete ${report.title}`}
                            className="rounded-lg p-1.5 text-[var(--cq-text-muted)] hover:bg-[var(--cq-error-soft)] hover:text-[var(--cq-error)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        onClose={() => !deleting && setPendingDelete(null)}
        onConfirm={confirmDelete}
        title="Delete saved analysis report?"
        message={`This will permanently delete "${
          pendingDelete?.title || 'this report'
        }" from your Firestore history.`}
        confirmLabel="Delete Report"
        loading={deleting}
      />
    </>
  );
}
