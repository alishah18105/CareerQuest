import { PanelLeftOpen, Plus, ShieldCheck, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CoachComposer } from '../components/coach/CoachComposer';
import { CoachContextSelector } from '../components/coach/CoachContextSelector';
import { CoachMessageList } from '../components/coach/CoachMessageList';
import { CoachSidebar } from '../components/coach/CoachSidebar';
import { CoachWelcomeView } from '../components/coach/CoachWelcomeView';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useCareerQuest } from '../hooks/useCareerQuest';
import { isAppCheckConfigured } from '../lib/firebase';

export function AiCoachPage() {
  const {
    isGuestMode,
    applications,
    stats,
    conversations,
    conversationsLoading,
    conversationsError,
    activeConversationId,
    selectConversation,
    startNewConversation,
    renameConversation,
    deleteConversation,
    coachMessages,
    messagesLoading,
    coachContext,
    updateCoachContext,
    sendCoachMessage,
    cancelCoachRequest,
    retryLastCoachMessage,
    regenerateCoachResponse,
    isCoachTyping,
    coachError,
    aiStatus,
    userProfile,
  } = useCareerQuest();

  const [composerText, setComposerText] = useState('');
  const [historyCollapsed, setHistoryCollapsed] = useState(false);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [pendingDeleteConv, setPendingDeleteConv] = useState(null);
  const [deletingConv, setDeletingConv] = useState(false);
  const bottomRef = useRef(null);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) || null,
    [activeConversationId, conversations]
  );

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    bottomRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }, [coachMessages.length, isCoachTyping, coachError]);

  const handleSendFromComposer = () => {
    const clean = composerText.trim();
    if (!clean || isCoachTyping) return;
    setComposerText('');
    sendCoachMessage(clean);
  };

  const handlePopulateComposer = (promptText, contextOverride) => {
    if (contextOverride) {
      updateCoachContext(contextOverride);
    }
    setComposerText(promptText);
  };

  const handleSubmitToolPrompt = (promptText, options) => {
    if (options?.contextOverride) {
      updateCoachContext(options.contextOverride);
    }
    setComposerText('');
    sendCoachMessage(promptText, options);
  };

  const handleConfirmDeleteConversation = async () => {
    if (!pendingDeleteConv) return;
    setDeletingConv(true);
    try {
      await deleteConversation(pendingDeleteConv.id);
      setPendingDeleteConv(null);
    } finally {
      setDeletingConv(false);
    }
  };

  const userFirstName = (userProfile?.name || 'You').split(' ')[0];

  return (
    <div className="flex h-[calc(100dvh-7.25rem)] min-h-[520px] min-w-0 gap-3 overflow-hidden">
      {/* Collapsible Conversation History Rail + Mobile Drawer */}
      <CoachSidebar
        conversations={conversations}
        conversationsLoading={conversationsLoading}
        conversationsError={conversationsError}
        activeConversationId={activeConversationId}
        onSelectConversation={selectConversation}
        onNewChat={startNewConversation}
        onRenameConversation={renameConversation}
        onRequestDeleteConversation={setPendingDeleteConv}
        collapsed={historyCollapsed}
        onToggleCollapse={() => setHistoryCollapsed(true)}
        mobileOpen={mobileHistoryOpen}
        onCloseMobile={() => setMobileHistoryOpen(false)}
      />

      {/* Main Conversational Workspace */}
      <section className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-surface)] shadow-[var(--cq-shadow-card)]">
        {/* Compact Workspace Header */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--cq-border)] px-3.5 py-2.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            {/* Mobile Drawer Trigger */}
            <button
              type="button"
              onClick={() => setMobileHistoryOpen(true)}
              aria-label="Open conversation history"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--cq-border)] text-[var(--cq-text-secondary)] hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)] lg:hidden"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>

            {/* Desktop Re-open Trigger when Collapsed */}
            {historyCollapsed && (
              <button
                type="button"
                onClick={() => setHistoryCollapsed(false)}
                aria-label="Expand conversation history"
                title="Expand conversation history"
                className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--cq-border)] text-[var(--cq-text-secondary)] hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)] lg:inline-flex"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}

            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--cq-brand)] text-white">
              <Sparkles className="h-4 w-4" />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="font-display truncate text-xs font-bold text-[var(--cq-text)] sm:text-sm">
                  {activeConversation ? activeConversation.title : 'AI Career Coach'}
                </h2>
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    isGuestMode
                      ? 'border-[var(--cq-warning-border)] bg-[var(--cq-warning-soft)] text-[var(--cq-warning)]'
                      : aiStatus?.state === 'verified'
                        ? 'border-[var(--cq-success-border)] bg-[var(--cq-success-soft)] text-[var(--cq-success)]'
                        : aiStatus?.state === 'error'
                          ? 'border-[var(--cq-error-border)] bg-[var(--cq-error-soft)] text-[var(--cq-error)]'
                          : 'border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]'
                  }`}
                >
                  {isGuestMode
                    ? 'Demo Preview · Prerecorded Sample'
                    : aiStatus?.state === 'verified'
                      ? `Verified · ${aiStatus.model || 'Gemini'}`
                      : aiStatus?.state === 'error'
                        ? 'AI Verification Needed'
                        : 'Gemini · Unverified'}
                </span>
                {isAppCheckConfigured && (
                  <span className="hidden items-center gap-1 rounded-full border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2 py-0.5 text-[10px] font-medium text-[var(--cq-text-secondary)] sm:inline-flex">
                    <ShieldCheck className="h-3 w-3 text-[var(--cq-brand)]" />
                    App Check
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex max-w-full items-center gap-2">
            <CoachContextSelector
              coachContext={coachContext}
              onChangeContext={updateCoachContext}
              applications={applications}
              stats={stats}
              disabled={isCoachTyping}
            />

            {activeConversationId && (
              <button
                type="button"
                onClick={startNewConversation}
                aria-label="Start new conversation"
                title="New Chat"
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] px-2.5 text-xs font-semibold text-[var(--cq-text-secondary)] transition hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">New</span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Message Area (or Welcome Screen with 6 Tools) */}
        <CoachMessageList
          messages={coachMessages}
          messagesLoading={messagesLoading}
          isCoachTyping={isCoachTyping}
          coachError={coachError}
          userFirstName={userFirstName}
          onRegenerate={regenerateCoachResponse}
          onRetry={retryLastCoachMessage}
          onStop={cancelCoachRequest}
          bottomRef={bottomRef}
          welcomeSlot={
            <CoachWelcomeView
              applications={applications}
              stats={stats}
              userProfile={userProfile}
              onPopulateComposer={handlePopulateComposer}
              onSubmitToolPrompt={handleSubmitToolPrompt}
              isBusy={isCoachTyping}
            />
          }
        />

        {/* Persistent Bottom Composer */}
        <CoachComposer
          value={composerText}
          onChange={setComposerText}
          onSend={handleSendFromComposer}
          onStop={cancelCoachRequest}
          isTyping={isCoachTyping}
        />
      </section>

      {/* Conversation Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(pendingDeleteConv)}
        onClose={() => !deletingConv && setPendingDeleteConv(null)}
        onConfirm={handleConfirmDeleteConversation}
        title="Delete conversation?"
        message={`This will permanently remove "${
          pendingDeleteConv?.title || 'this conversation'
        }" and all its saved messages from your account.`}
        confirmLabel="Delete Conversation"
        loading={deletingConv}
      />
    </div>
  );
}
