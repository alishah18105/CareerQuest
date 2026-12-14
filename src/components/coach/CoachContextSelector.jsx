import { Briefcase, Check, ChevronDown, Globe, Layers, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StatusBadge } from '../ui/StatusBadge';

export function CoachContextSelector({
  coachContext,
  onChangeContext,
  applications,
  stats,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const selectedApp = useMemo(
    () =>
      coachContext.mode === 'application'
        ? applications.find((a) => a.id === coachContext.appId) || null
        : null,
    [applications, coachContext]
  );

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return applications;
    return applications.filter(
      (a) =>
        (a.company || '').toLowerCase().includes(q) ||
        (a.role || '').toLowerCase().includes(q) ||
        (a.status || '').toLowerCase().includes(q)
    );
  }, [applications, query]);

  const activeLabel =
    coachContext.mode === 'general'
      ? 'General guidance'
      : coachContext.mode === 'application' && selectedApp
        ? `${selectedApp.company} — ${selectedApp.role}`
        : `My pipeline (${stats.total})`;

  const ActiveIcon =
    coachContext.mode === 'general'
      ? Globe
      : coachContext.mode === 'application' && selectedApp
        ? Briefcase
        : Layers;

  return (
    <div ref={containerRef} className="relative inline-flex max-w-full items-center gap-1">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Select application context for AI Career Coach"
        className="inline-flex h-8 max-w-[260px] items-center gap-1.5 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2.5 text-xs font-medium text-[var(--cq-text)] transition hover:border-[var(--cq-brand-border)] hover:bg-[var(--cq-surface)] disabled:opacity-60 sm:max-w-[320px]"
      >
        <ActiveIcon className="h-3.5 w-3.5 shrink-0 text-[var(--cq-brand)] dark:text-[#C4B5FD]" />
        <span className="truncate">{activeLabel}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--cq-text-muted)]" />
      </button>

      {coachContext.mode !== 'general' && (
        <button
          type="button"
          onClick={() => onChangeContext({ mode: 'general', appId: '' })}
          aria-label="Clear application context"
          title="Switch to general career guidance (no application context)"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--cq-border)] bg-[var(--cq-surface)] text-[var(--cq-text-muted)] transition hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {open && (
        <div className="absolute top-full left-0 z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-2 shadow-[var(--cq-shadow-overlay)] sm:right-0 sm:left-auto">
          <p className="px-2.5 pt-1 pb-1.5 text-[10px] font-semibold tracking-wider uppercase text-[var(--cq-text-muted)]">
            Context Sent to Gemini
          </p>

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                onChangeContext({ mode: 'general', appId: '' });
                setOpen(false);
              }}
              className={`flex w-full items-start justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition ${
                coachContext.mode === 'general'
                  ? 'bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]'
                  : 'hover:bg-[var(--cq-elevated)]'
              }`}
            >
              <div className="flex items-start gap-2">
                <Globe className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold">General career guidance</p>
                  <p className="text-[11px] text-[var(--cq-text-secondary)]">
                    No job application data shared
                  </p>
                </div>
              </div>
              {coachContext.mode === 'general' && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
            </button>

            <button
              type="button"
              onClick={() => {
                onChangeContext({ mode: 'pipeline', appId: '' });
                setOpen(false);
              }}
              className={`flex w-full items-start justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition ${
                coachContext.mode === 'pipeline'
                  ? 'bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]'
                  : 'hover:bg-[var(--cq-elevated)]'
              }`}
            >
              <div className="flex items-start gap-2">
                <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold">My application pipeline</p>
                  <p className="text-[11px] text-[var(--cq-text-secondary)]">
                    Summarized stats &amp; active opportunities ({stats.total})
                  </p>
                </div>
              </div>
              {coachContext.mode === 'pipeline' && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
            </button>
          </div>

          <div className="my-2 border-t border-[var(--cq-border)]" />

          <div className="px-1.5 pb-1.5">
            <p className="px-1 pb-1.5 text-[10px] font-semibold tracking-wider uppercase text-[var(--cq-text-muted)]">
              Specific Job Application
            </p>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--cq-text-muted)]"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter tracked applications..."
                className="h-8 w-full rounded-lg border border-[var(--cq-border)] bg-[var(--cq-elevated)] pr-2.5 pl-8 text-xs text-[var(--cq-text)] placeholder:text-[var(--cq-text-muted)] outline-none focus:border-[var(--cq-brand)]"
              />
            </div>
          </div>

          <div className="max-h-48 space-y-0.5 overflow-y-auto px-1 pb-1">
            {filteredApps.length === 0 ? (
              <p className="px-2 py-3 text-center text-[11px] text-[var(--cq-text-muted)]">
                {applications.length === 0
                  ? 'No tracked applications yet.'
                  : 'No matching applications.'}
              </p>
            ) : (
              filteredApps.map((app) => {
                const isSelected =
                  coachContext.mode === 'application' && coachContext.appId === app.id;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      onChangeContext({ mode: 'application', appId: app.id });
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-left transition ${
                      isSelected
                        ? 'bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]'
                        : 'hover:bg-[var(--cq-elevated)]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[var(--cq-text)]">
                        {app.company}
                      </p>
                      <p className="truncate text-[11px] text-[var(--cq-text-secondary)]">
                        {app.role}
                      </p>
                    </div>
                    <StatusBadge status={app.status} size="sm" />
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
