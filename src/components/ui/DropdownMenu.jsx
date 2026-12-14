import { useEffect, useRef, useState } from 'react';

export function DropdownMenu({ trigger, children, align = 'right', widthClass = 'w-52' }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <div onClick={() => setOpen((prev) => !prev)}>{trigger}</div>
      {open && (
        <div
          onClick={() => setOpen(false)}
          className={`absolute z-40 mt-2 ${widthClass} ${
            align === 'right' ? 'right-0' : 'left-0'
          } rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-1.5 shadow-[var(--cq-shadow-overlay)]`}
        >
          {children}
        </div>
      )}
    </div>
  );
}
