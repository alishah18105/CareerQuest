import {
  Check,
  Edit3,
  MessageSquare,
  PanelLeftClose,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { groupConversationsByRecency } from '../../data/coachTools';
import { Button } from '../ui/Button';

export function CoachSidebar({
  conversations,
  conversationsLoading,
  conversationsError,
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onRenameConversation,
  onRequestDeleteConversation,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((conv) => (conv.title || '').toLowerCase().includes(q));
  }, [conversations, searchQuery]);

  const grouped = useMemo(
    () => groupConversationsByRecency(filteredConversations),
    [filteredConversations]
  );

  const startRename = (e, conv) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setEditingTitle(conv.title || '');
  };

  const commitRename = (e, convId) => {
    e?.stopPropagation?.();
    if (editingTitle.trim()) {
      onRenameConversation(convId, editingTitle.trim());
    }
    setEditingId(null);
    setEditingTitle('');
  };

  const cancelRename = (e) => {
    e?.stopPropagation?.();
    setEditingId(null);
    setEditingTitle('');
  };

  const renderPanelContent = (isMobile = false) => (
    <div className="flex h-full min-h-0 flex-col bg-[var(--cq-surface)]">
      {/* Header & New Chat */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--cq-border)] px-3 py-3">
        <Button
          variant="primary"
          size="sm"
          className="flex-1 justify-center"
          leftIcon={<Plus className="h-3.5 w-3.5" />}
          onClick={() => {
            onNewChat();
            if (isMobile) onCloseMobile();
          }}
        >
          New Chat
        </Button>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close conversation history"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--cq-border)] text-[var(--cq-text-secondary)] hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse conversation history"
            title="Collapse conversation history"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--cq-border)] text-[var(--cq-text-secondary)] hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Conversation Search */}
      <div className="border-b border-[var(--cq-border)] px-3 py-2.5">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--cq-text-muted)]"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations"
            className="h-8 w-full rounded-lg border border-[var(--cq-border)] bg-[var(--cq-elevated)] pr-2.5 pl-8 text-xs text-[var(--cq-text)] placeholder:text-[var(--cq-text-muted)] outline-none focus:border-[var(--cq-brand)] focus:bg-[var(--cq-surface)]"
          />
        </div>
      </div>

      {/* Scrollable Grouped Conversations */}
      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2.5">
        {conversationsError && (
          <div className="mb-2 rounded-xl border border-[var(--cq-warning-border)] bg-[var(--cq-warning-soft)] px-2.5 py-2 text-[11px] leading-snug text-[var(--cq-warning)]">
            {conversationsError}
          </div>
        )}

        {conversationsLoading ? (
          <div className="space-y-2 px-1">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-9 animate-pulse rounded-lg bg-[var(--cq-elevated)]"
              />
            ))}
          </div>
        ) : grouped.length === 0 ? (
          <div className="px-2 py-8 text-center">
            <MessageSquare className="mx-auto h-5 w-5 text-[var(--cq-text-muted)]" />
            <p className="mt-2 text-xs font-medium text-[var(--cq-text-secondary)]">
              {searchQuery.trim() ? 'No matching chats' : 'No saved chats yet'}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--cq-text-muted)]">
              {searchQuery.trim()
                ? 'Try a different keyword.'
                : 'Start a conversation or pick a career tool.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {grouped.map((group) => (
              <div key={group.label}>
                <p className="px-2 pb-1 text-[10px] font-semibold tracking-wider uppercase text-[var(--cq-text-muted)]">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((conv) => {
                    const isActive = conv.id === activeConversationId;
                    const isEditing = editingId === conv.id;

                    return (
                      <div
                        key={conv.id}
                        className={`group flex items-center gap-1 rounded-xl border px-2 py-1.5 transition ${
                          isActive
                            ? 'border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]'
                            : 'border-transparent text-[var(--cq-text-secondary)] hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]'
                        }`}
                      >
                        {isEditing ? (
                          <div
                            className="flex min-w-0 flex-1 items-center gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="text"
                              autoFocus
                              maxLength={140}
                              value={editingTitle}
                              onChange={(e) => setEditingTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename(e, conv.id);
                                if (e.key === 'Escape') cancelRename(e);
                              }}
                              className="min-w-0 flex-1 rounded border border-[var(--cq-brand)] bg-[var(--cq-surface)] px-1.5 py-0.5 text-xs text-[var(--cq-text)] outline-none"
                            />
                            <button
                              type="button"
                              onClick={(e) => commitRename(e, conv.id)}
                              aria-label="Save conversation title"
                              className="rounded p-1 text-emerald-600 hover:bg-[var(--cq-surface)]"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={cancelRename}
                              aria-label="Cancel rename"
                              className="rounded p-1 text-[var(--cq-text-muted)] hover:bg-[var(--cq-surface)]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onSelectConversation(conv.id);
                                if (isMobile) onCloseMobile();
                              }}
                              className="flex min-w-0 flex-1 items-center gap-2 text-left"
                            >
                              <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-75" />
                              <span className="truncate text-xs font-medium">
                                {conv.title || 'Career Coaching'}
                              </span>
                            </button>
                            <div className="flex shrink-0 items-center opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                              <button
                                type="button"
                                onClick={(e) => startRename(e, conv)}
                                aria-label={`Rename ${conv.title || 'conversation'}`}
                                className="rounded p-1 text-[var(--cq-text-muted)] hover:bg-[var(--cq-surface)] hover:text-[var(--cq-text)]"
                              >
                                <Edit3 className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onRequestDeleteConversation(conv);
                                }}
                                aria-label={`Delete ${conv.title || 'conversation'}`}
                                className="rounded p-1 text-[var(--cq-text-muted)] hover:bg-[var(--cq-error-soft)] hover:text-[var(--cq-error)]"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Account Storage Disclosure */}
      <div className="border-t border-[var(--cq-border)] px-3 py-2 text-[11px] text-[var(--cq-text-muted)]">
        Conversations are saved to your account.
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Collapsible Panel */}
      {!collapsed && (
        <aside className="hidden w-[256px] shrink-0 overflow-hidden rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-surface)] shadow-[var(--cq-shadow-card)] lg:block xl:w-[272px]">
          {renderPanelContent(false)}
        </aside>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-[#0F111B]/50 backdrop-blur-[2px]"
          />
          <div className="relative z-10 h-full w-72 border-r border-[var(--cq-border)] bg-[var(--cq-surface)] shadow-[var(--cq-shadow-overlay)]">
            {renderPanelContent(true)}
          </div>
        </div>
      )}
    </>
  );
}
