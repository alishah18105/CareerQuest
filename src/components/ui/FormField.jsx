import { Search } from 'lucide-react';

const BASE_CONTROL_CLASSES =
  'w-full rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] text-xs text-[var(--cq-text)] placeholder:text-[var(--cq-text-muted)] outline-none transition-colors duration-150 focus:border-[var(--cq-brand)] focus:bg-[var(--cq-surface)] focus:ring-2 focus:ring-[var(--cq-focus-ring)] disabled:cursor-not-allowed disabled:opacity-60';

export function FieldLabel({ children, required = false, htmlFor, className = '' }) {
  return (
    <label
      htmlFor={htmlFor}
      className={`mb-1.5 block text-xs font-medium text-[var(--cq-text)] ${className}`}
    >
      {children}
      {required && <span className="ml-0.5 text-[var(--cq-error)]">*</span>}
    </label>
  );
}

export function Input({ icon, className = '', containerClassName = '', ...props }) {
  return (
    <div className={`relative ${containerClassName}`}>
      {icon && (
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--cq-text-muted)]">
          {icon}
        </span>
      )}
      <input
        className={`${BASE_CONTROL_CLASSES} h-9 px-3 ${icon ? 'pl-9' : ''} ${className}`}
        {...props}
      />
    </div>
  );
}

export function Select({ className = '', children, ...props }) {
  return (
    <select className={`${BASE_CONTROL_CLASSES} h-9 px-3 ${className}`} {...props}>
      {children}
    </select>
  );
}

export function Textarea({ className = '', rows = 3, ...props }) {
  return (
    <textarea
      rows={rows}
      className={`${BASE_CONTROL_CLASSES} resize-none p-3 leading-relaxed ${className}`}
      {...props}
    />
  );
}

export function SearchField({ className = '', containerClassName = '', ...props }) {
  return (
    <div className={`relative ${containerClassName}`}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--cq-text-muted)]"
      />
      <input
        type="search"
        className={`${BASE_CONTROL_CLASSES} h-9 pr-3 pl-9 ${className}`}
        {...props}
      />
    </div>
  );
}
