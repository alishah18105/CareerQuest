import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-[var(--cq-brand)] text-white border border-transparent shadow-[var(--cq-shadow-xs)] hover:bg-[var(--cq-brand-hover)] active:scale-[0.985]',
  secondary:
    'bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] border border-[var(--cq-brand-border)] hover:brightness-97 dark:text-[#C4B5FD]',
  outline:
    'bg-[var(--cq-surface)] text-[var(--cq-text)] border border-[var(--cq-border)] shadow-[var(--cq-shadow-xs)] hover:bg-[var(--cq-elevated)] hover:border-[var(--cq-border-strong)]',
  ghost:
    'bg-transparent text-[var(--cq-text-secondary)] border border-transparent hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]',
  destructive:
    'bg-[var(--cq-error)] text-white border border-transparent shadow-[var(--cq-shadow-xs)] hover:brightness-95 active:scale-[0.985]',
  destructiveOutline:
    'bg-[var(--cq-surface)] text-[var(--cq-error)] border border-[var(--cq-error-border)] hover:bg-[var(--cq-error-soft)]',
};

const SIZE_CLASSES = {
  sm: 'h-8 px-3 text-xs rounded-[10px] gap-1.5',
  md: 'h-9 px-3.5 text-xs rounded-xl gap-1.5',
  lg: 'h-10 px-4 text-[13px] rounded-xl gap-2',
  icon: 'h-9 w-9 p-0 rounded-xl justify-center',
  iconSm: 'h-8 w-8 p-0 rounded-[10px] justify-center',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  className = '',
  ...props
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center font-semibold whitespace-nowrap transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cq-brand)] disabled:pointer-events-none disabled:opacity-55 ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
}
