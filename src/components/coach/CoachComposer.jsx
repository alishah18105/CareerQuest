import { Loader2, Send, Square } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { GEMINI_AI_CONFIG } from '../../config/aiConfig';

export function CoachComposer({
  value,
  onChange,
  onSend,
  onStop,
  isTyping,
  disabled = false,
}) {
  const textareaRef = useRef(null);
  const maxChars = GEMINI_AI_CONFIG.limits.maxPromptChars;
  const charCount = value.length;
  const isOverLimit = charCount > maxChars;
  const canSend = Boolean(value.trim()) && !isTyping && !disabled && !isOverLimit;

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  const handleKeyDown = (e) => {
    if (e.nativeEvent?.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (canSend) {
        onSend();
      }
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (canSend) {
      onSend();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="shrink-0 border-t border-[var(--cq-border)] bg-[var(--cq-surface)] px-4 py-3 sm:px-6"
    >
      <div className="mx-auto max-w-3xl">
        <div
          className={`flex items-end gap-2 rounded-2xl border bg-[var(--cq-elevated)]/70 px-3 py-2 transition focus-within:bg-[var(--cq-surface)] focus-within:ring-2 ${
            isOverLimit
              ? 'border-[var(--cq-error)] focus-within:border-[var(--cq-error)] focus-within:ring-[var(--cq-error)]/20'
              : 'border-[var(--cq-border)] focus-within:border-[var(--cq-brand)] focus-within:ring-[var(--cq-focus-ring)]'
          }`}
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            placeholder="Ask Career Coach anything — press Enter to send, Shift+Enter for new line..."
            aria-label="Message AI Career Coach"
            className="max-h-40 min-h-[24px] min-w-0 flex-1 resize-none bg-transparent py-1 text-xs leading-relaxed text-[var(--cq-text)] placeholder:text-[var(--cq-text-muted)] outline-none sm:text-[13px]"
          />

          <div className="flex shrink-0 items-center gap-1.5 pb-0.5">
            {isTyping ? (
              <button
                type="button"
                onClick={onStop}
                aria-label="Stop generating response"
                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] px-3 text-xs font-semibold text-[var(--cq-text)] transition hover:bg-[var(--cq-elevated)]"
              >
                <Square className="h-3 w-3 fill-current text-[var(--cq-error)]" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!canSend}
                aria-label="Send message"
                className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-[var(--cq-brand)] px-3.5 text-xs font-semibold text-white transition hover:bg-[var(--cq-brand-hover)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {disabled ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>Send</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--cq-text-muted)]">
          <span>
            External AI via Google Gemini · Saved to your account · Private notes &amp; recruiter contacts excluded.
          </span>
          <span
            className={`tabular-nums ${
              isOverLimit ? 'font-semibold text-[var(--cq-error)]' : ''
            }`}
          >
            {charCount}/{maxChars}
          </span>
        </div>
      </div>
    </form>
  );
}
