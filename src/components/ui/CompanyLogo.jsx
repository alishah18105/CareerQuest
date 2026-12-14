export function CompanyLogo({ company, initials, brandColor = '#6D4AFF', size = 'md' }) {
  const sizeClasses = {
    sm: 'h-7 w-7 text-[11px] rounded-lg',
    md: 'h-9 w-9 text-xs rounded-xl',
    lg: 'h-11 w-11 text-sm rounded-xl',
  };

  const label = initials || (company ? company.slice(0, 2).toUpperCase() : 'CQ');
  const isVeryDark =
    brandColor === '#171717' ||
    brandColor === '#191919' ||
    brandColor === '#111827' ||
    brandColor === '#111111' ||
    brandColor === '#0F172A';

  const resolvedColor = isVeryDark ? '#6D4AFF' : brandColor;

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center border border-[var(--cq-border)] font-semibold tracking-tight shadow-[var(--cq-shadow-xs)] select-none ${
        sizeClasses[size] || sizeClasses.md
      }`}
      style={{
        backgroundColor: `${resolvedColor}16`,
        color: resolvedColor,
      }}
      aria-hidden="true"
    >
      {label}
    </div>
  );
}
