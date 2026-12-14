import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useCareerQuest } from '../../hooks/useCareerQuest';

export function ToastContainer() {
  const { toasts, dismissToast } = useCareerQuest();

  const toneConfig = {
    emerald: {
      icon: <CheckCircle2 className="h-4 w-4 text-[var(--cq-success)] shrink-0" />,
      border: 'border-[var(--cq-success-border)]',
    },
    amber: {
      icon: <AlertCircle className="h-4 w-4 text-[var(--cq-warning)] shrink-0" />,
      border: 'border-[var(--cq-warning-border)]',
    },
    indigo: {
      icon: <Info className="h-4 w-4 text-[var(--cq-brand)] dark:text-[var(--cq-brand-deep)] shrink-0" />,
      border: 'border-[var(--cq-border)]',
    },
  };

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2 sm:right-6 sm:bottom-6"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const cfg = toneConfig[toast.tone] || toneConfig.indigo;
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${cfg.border} bg-[var(--cq-surface)] p-3.5 shadow-[var(--cq-shadow-overlay)]`}
            >
              <div className="mt-0.5">{cfg.icon}</div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[var(--cq-text)]">{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="rounded-md p-1 text-[var(--cq-text-muted)] transition-colors hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
