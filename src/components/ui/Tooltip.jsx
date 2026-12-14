import { useState } from 'react';

export function Tooltip({ label, side = 'top', disabled = false, children }) {
  const [visible, setVisible] = useState(false);

  if (disabled || !label) {
    return children;
  }

  const positionClasses = {
    right: 'left-full top-1/2 -translate-y-1/2 ml-2.5',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2.5',
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    'top-end': 'bottom-full right-0 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
  };

  return (
    <div
      className="relative inline-flex"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && (
        <span
          role="tooltip"
          className={`pointer-events-none absolute z-50 rounded-lg border border-[var(--cq-border)] bg-[var(--cq-text)] px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-[var(--cq-surface)] shadow-md dark:bg-[var(--cq-elevated)] dark:text-[var(--cq-text)] ${
            positionClasses[side] || positionClasses.top
          }`}
        >
          {label}
        </span>
      )}
    </div>
  );
}
