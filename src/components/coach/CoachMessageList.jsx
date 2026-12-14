import {
  AlertTriangle,
  Check,
  Copy,
  Loader2,
  RefreshCw,
  Sparkles,
  User,
} from 'lucide-react';
import { useState } from 'react';
import { MarkdownContent } from '../ui/MarkdownContent';

function formatMessageTime(msg) {
  const ms = Number(msg.createdAtMs);
  if (!ms) return '';
  return new Date(ms).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function CoachMessageList({
  messages,
  messagesLoading,
  isCoachTyping,
  coachError,
  userFirstName,
  onRegenerate,
  onRetry,
  onStop,
  bottomRef,
  welcomeSlot,
}) {
  const [copiedId, setCopiedId] = useState(null);

  const handleCopy = async (msg) => {
    if (!msg?.content) return;
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === msg.id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const hasStreamingMessage = messages.some((m) => m.isStreaming);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
      {messagesLoading ? (
        <div className="mx-auto max-w-3xl space-y-4 py-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="flex items-start gap-3">
              <div className="h-8 w-8 shrink-0 animate-pulse rounded-xl bg-[var(--cq-elevated)]" />
              <div className="h-20 flex-1 animate-pulse rounded-2xl bg-[var(--cq-elevated)]" />
            </div>
          ))}
        </div>
      ) : messages.length === 0 ? (
        welcomeSlot
      ) : (
        <div className="mx-auto max-w-3xl space-y-4">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const timeLabel = formatMessageTime(msg);
            const isCopied = copiedId === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                    isUser
                      ? 'bg-[var(--cq-text)] text-[var(--cq-surface)]'
                      : 'bg-[var(--cq-brand)] text-white'
                  }`}
                >
                  {isUser ? <User className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                </div>

                <div
                  className={`min-w-0 max-w-[88%] rounded-2xl px-4 py-3 sm:max-w-[82%] ${
                    isUser
                      ? 'bg-[var(--cq-brand)] text-xs leading-relaxed text-white sm:text-[13px]'
                      : 'border border-[var(--cq-border)] bg-[var(--cq-elevated)]/70 text-[var(--cq-text)]'
                  }`}
                >
                  <div
                    className={`mb-1.5 flex items-center justify-between gap-4 text-[10px] ${
                      isUser ? 'text-white/80' : 'text-[var(--cq-text-muted)]'
                    }`}
                  >
                    <span className="font-semibold">
                      {isUser
                        ? userFirstName
                        : msg.modelUsed
                          ? `CareerQuest Coach · ${msg.modelUsed}`
                          : 'CareerQuest Coach'}
                    </span>
                    <span className="tabular-nums">
                      {msg.isStreaming ? 'Streaming...' : timeLabel}
                    </span>
                  </div>

                  {isUser ? (
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                  ) : (
                    <MarkdownContent content={msg.content} />
                  )}

                  {!isUser && !msg.isStreaming && msg.id && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1 border-t border-[var(--cq-border)] pt-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(msg)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--cq-text-secondary)] transition hover:bg-[var(--cq-surface)] hover:text-[var(--cq-text)]"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-500" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isCoachTyping}
                        onClick={() => onRegenerate(msg.id)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--cq-text-secondary)] transition hover:bg-[var(--cq-surface)] hover:text-[var(--cq-text)] disabled:opacity-45"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>Regenerate</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isCoachTyping && !hasStreamingMessage && (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--cq-brand)] text-white">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
                <div className="rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/70 px-4 py-2.5 text-xs text-[var(--cq-text-secondary)]">
                  Thinking with Gemini AI...
                </div>
              </div>
              <button
                type="button"
                onClick={onStop}
                className="rounded-lg border border-[var(--cq-border)] bg-[var(--cq-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--cq-text-secondary)] hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
              >
                Stop
              </button>
            </div>
          )}

          {coachError && !isCoachTyping && (
            <div
              role="alert"
              className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[var(--cq-error-border)] bg-[var(--cq-error-soft)] p-3.5 text-xs text-[var(--cq-error)]"
            >
              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold">Unable to reach Gemini AI</p>
                  <p className="mt-0.5 leading-relaxed break-words opacity-90">{coachError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onRetry}
                className="shrink-0 rounded-lg border border-[var(--cq-error-border)] bg-[var(--cq-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--cq-error)] hover:opacity-90"
              >
                Retry
              </button>
            </div>
          )}
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
