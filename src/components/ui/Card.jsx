export function Card({ children, className = '', hover = false, onClick }) {
  const interactive = hover || onClick;
  return (
    <div
      onClick={onClick}
      className={`rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-surface)] shadow-[var(--cq-shadow-card)] ${
        interactive
          ? 'transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--cq-brand-border)] hover:shadow-[var(--cq-shadow-hover)]'
          : ''
      } ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {children}
    </div>
  );
}
