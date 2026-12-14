export function EmptyState({ icon, title, description, actions, className = '' }) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--cq-border-strong)] bg-[var(--cq-surface)] px-6 py-12 text-center ${className}`}
    >
      {icon && (
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--cq-brand-soft)] text-[var(--cq-brand)] dark:text-[var(--cq-brand-deep)]">
          {icon}
        </div>
      )}
      <h3 className="font-display mt-4 text-base font-semibold tracking-tight text-[var(--cq-text)]">
        {title}
      </h3>
      {description && (
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--cq-text-secondary)]">
          {description}
        </p>
      )}
      {actions && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">{actions}</div>
      )}
    </div>
  );
}
