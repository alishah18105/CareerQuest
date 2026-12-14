import { AnimatePresence, motion } from 'framer-motion';
import { Award, X } from 'lucide-react';

const PARTICLES = [
  { x: -110, y: -60, color: '#059669', delay: 0 },
  { x: -70, y: -90, color: '#6D4AFF', delay: 0.05 },
  { x: -25, y: -100, color: '#D97706', delay: 0.08 },
  { x: 30, y: -95, color: '#9678FF', delay: 0.04 },
  { x: 85, y: -85, color: '#059669', delay: 0.09 },
  { x: 120, y: -55, color: '#6D4AFF', delay: 0.03 },
];

export function OfferCelebration({ celebration, onClose }) {
  return (
    <AnimatePresence>
      {celebration && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4">
          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto relative flex max-w-md items-center gap-3.5 overflow-visible rounded-2xl border border-[var(--cq-success-border)] bg-[var(--cq-surface)] px-5 py-4 shadow-[var(--cq-shadow-overlay)]"
          >
            {PARTICLES.map((p, idx) => (
              <motion.span
                key={idx}
                initial={{ opacity: 1, x: 0, y: 0, scale: 0.5 }}
                animate={{ opacity: 0, x: p.x, y: p.y, scale: 1.15 }}
                transition={{ duration: 0.9, delay: p.delay, ease: 'easeOut' }}
                className="pointer-events-none absolute top-1/2 left-1/2 h-2 w-2 rounded-full"
                style={{ backgroundColor: p.color }}
              />
            ))}

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--cq-success-soft)] text-[var(--cq-success)]">
              <Award className="h-6 w-6" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold tracking-wider text-[var(--cq-success)] uppercase">
                Offer Milestone Reached
              </p>
              <p className="font-display truncate text-sm font-bold text-[var(--cq-text)]">
                Congratulations on your {celebration.company} offer
              </p>
              <p className="truncate text-xs text-[var(--cq-text-secondary)]">
                {celebration.role}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close celebration"
              className="rounded-lg p-1 text-[var(--cq-text-muted)] transition hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
