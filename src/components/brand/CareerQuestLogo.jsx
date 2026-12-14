/**
 * Original CareerQuest Brand Mark
 * Combines a chamfered geometric portal frame with an ascending trajectory
 * vector representing progression, opportunity, and direction.
 */
export function CareerQuestMark({ size = 34, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" fill="var(--cq-brand)" />
      {/* Subtle geometric corner highlight */}
      <path
        d="M10 9.5H15.5M9.5 10V15.5"
        stroke="rgba(255,255,255,0.32)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Ascending career trajectory */}
      <path
        d="M9.5 23.5L15 18L18.5 21.5L26.5 11.5"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Directional apex arrow */}
      <path
        d="M21 11.5H26.5V17"
        stroke="#EEE9FF"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CareerQuestLogo({
  variant = 'full', // 'full' | 'compact' | 'auth'
  showTagline = false,
  className = '',
}) {
  if (variant === 'compact') {
    return <CareerQuestMark size={34} className={className} />;
  }

  const markSize = variant === 'auth' ? 40 : 34;

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <CareerQuestMark size={markSize} />
      <div className="min-w-0 text-left">
        <span
          className={`font-display block font-bold tracking-tight text-[var(--cq-text)] ${
            variant === 'auth' ? 'text-lg leading-tight' : 'text-[15px] leading-tight'
          }`}
        >
          CareerQuest
        </span>
        {showTagline ? (
          <span className="block text-[11px] font-medium text-[var(--cq-brand-deep)] dark:text-[var(--cq-brand-deep)]">
            Your career. Your next chapter.
          </span>
        ) : (
          <span className="block text-[10px] font-semibold tracking-wider uppercase text-[var(--cq-text-secondary)]">
            Career Workspace
          </span>
        )}
      </div>
    </div>
  );
}
