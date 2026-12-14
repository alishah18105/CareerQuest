import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { CareerQuestLogo } from '../components/brand/CareerQuestLogo';
import { Tooltip } from '../components/ui/Tooltip';
import { NAV_ITEMS } from '../data/navigation';
import { useCareerQuest } from '../hooks/useCareerQuest';

export function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const { activePage, setActivePage, userProfile, momentum, stats } = useCareerQuest();

  const handleNav = (id) => {
    setActivePage(id);
    setMobileOpen(false);
  };

  const sidebarContent = (isMobile = false) => {
    const isCompact = collapsed && !isMobile;

    return (
      <div className="flex h-full flex-col justify-between bg-[var(--cq-surface)]">
        <div>
          {/* Brand Header */}
          <div
            className={`flex h-16 items-center border-b border-[var(--cq-border)] ${
              isCompact ? 'justify-center px-2' : 'justify-between px-4'
            }`}
          >
            <button
              type="button"
              onClick={() => handleNav('overview')}
              aria-label="Go to CareerQuest Overview"
              className="rounded-xl p-0.5 text-left transition-opacity hover:opacity-90"
            >
              <CareerQuestLogo variant={isCompact ? 'compact' : 'full'} />
            </button>

            {isMobile ? (
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--cq-text-secondary)] transition hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              !isCompact && (
                <Tooltip label="Collapse sidebar" side="right">
                  <button
                    type="button"
                    onClick={() => setCollapsed(true)}
                    aria-label="Collapse sidebar"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--cq-text-secondary)] transition hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </Tooltip>
              )
            )}
          </div>

          {!isMobile && isCompact && (
            <div className="flex justify-center pt-3">
              <Tooltip label="Expand sidebar" side="right">
                <button
                  type="button"
                  onClick={() => setCollapsed(false)}
                  aria-label="Expand sidebar"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--cq-border)] bg-[var(--cq-surface)] text-[var(--cq-text-secondary)] transition hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </Tooltip>
            </div>
          )}

          {/* Navigation Items */}
          <nav aria-label="Primary navigation" className="space-y-1 px-3 py-4">
            {!isCompact && (
              <p className="px-3 pb-1.5 text-[10px] font-semibold tracking-wider uppercase text-[var(--cq-text-muted)]">
                Workspace
              </p>
            )}
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <Tooltip key={item.id} label={item.label} side="right" disabled={!isCompact}>
                  <button
                    type="button"
                    onClick={() => handleNav(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`group flex h-10 w-full items-center gap-3 rounded-xl border px-3 text-[13px] font-medium transition-all duration-150 ${
                      isCompact ? 'justify-center px-0' : ''
                    } ${
                      isActive
                        ? 'border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)] font-semibold text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]'
                        : 'border-transparent text-[var(--cq-text-secondary)] hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-colors ${
                        isActive
                          ? 'text-[var(--cq-brand)] dark:text-[var(--cq-brand-deep)]'
                          : 'text-[var(--cq-text-muted)] group-hover:text-[var(--cq-text)]'
                      }`}
                    />
                    {!isCompact && <span className="flex-1 truncate text-left">{item.label}</span>}
                    {!isCompact && item.id === 'applications' && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                          isActive
                            ? 'bg-[var(--cq-surface)] text-[var(--cq-brand-deep)] dark:bg-[var(--cq-elevated)] dark:text-[#DDD6FE]'
                            : 'bg-[var(--cq-elevated)] text-[var(--cq-text-secondary)]'
                        }`}
                      >
                        {stats.total}
                      </span>
                    )}
                  </button>
                </Tooltip>
              );
            })}
          </nav>
        </div>

        {/* Bottom User Profile */}
        <div className="border-t border-[var(--cq-border)] p-3">
          <Tooltip
            label={`${userProfile.name} · Level ${momentum.level}`}
            side="right"
            disabled={!isCompact}
          >
            <button
              type="button"
              onClick={() => handleNav('settings')}
              aria-label="Open profile settings"
              className={`flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-[var(--cq-elevated)] ${
                isCompact ? 'justify-center px-0' : ''
              }`}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--cq-brand)] text-xs font-bold text-white ring-2 ring-[var(--cq-brand-soft)]">
                {userProfile.initials}
              </div>
              {!isCompact && (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[var(--cq-text)]">
                    {userProfile.name}
                  </p>
                  <p className="truncate text-[11px] font-medium text-[var(--cq-brand)] dark:text-[var(--cq-brand-deep)]">
                    Level {momentum.level} · {momentum.levelTitle}
                  </p>
                </div>
              )}
            </button>
          </Tooltip>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[var(--cq-border)] transition-all duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-[256px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-[#0F111B]/50 backdrop-blur-[2px]"
          />
          <div className="relative z-10 h-full w-72 border-r border-[var(--cq-border)] shadow-[var(--cq-shadow-overlay)]">
            {sidebarContent(true)}
          </div>
        </div>
      )}
    </>
  );
}
