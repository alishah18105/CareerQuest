import { AlertTriangle } from 'lucide-react';
import { Button } from './Button';
import { Modal } from './Modal';

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  tone = 'danger',
  loading = false,
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-md">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
              tone === 'danger'
                ? 'border-[var(--cq-error-border)] bg-[var(--cq-error-soft)] text-[var(--cq-error)]'
                : 'border-[var(--cq-warning-border)] bg-[var(--cq-warning-soft)] text-[var(--cq-warning)]'
            }`}
          >
            <AlertTriangle className="h-4.5 w-4.5" />
          </div>
          <p className="text-xs leading-relaxed text-[var(--cq-text-secondary)] sm:text-[13px]">
            {message}
          </p>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[var(--cq-border)] pt-4">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant={tone === 'danger' ? 'destructive' : 'primary'}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
