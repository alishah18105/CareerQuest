import {
  Bell,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCheck,
  Clock,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sparkles,
  Sun,
  Trophy,
  UserPlus,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../components/ui/Button';
import { CompanyLogo } from '../components/ui/CompanyLogo';
import { DropdownMenu } from '../components/ui/DropdownMenu';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Tooltip } from '../components/ui/Tooltip';
import { NAV_ITEMS } from '../data/navigation';
import { useAuth } from '../hooks/useAuth';
import { useCareerQuest } from '../hooks/useCareerQuest';
import { useTheme } from '../hooks/useTheme';

export function TopNav({ onOpenMobileMenu }) {
  const {
    isGuestMode,
    activePage,
    setActivePage,
    globalSearch,
    setGlobalSearch,
    applications,
    setSelectedApplicationId,
    openAddModal,
    openImportModal,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    userProfile,
    momentum,
  } = useCareerQuest();

  const { logout, exitGuestDemo } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifFilter, setNotifFilter] = useState('all'); // 'all' | 'unread'

  const currentTitle = NAV_ITEMS.find((n) => n.id === activePage)?.label || 'Overview';

  const visibleNotifications = useMemo(() => {
    if (notifFilter === 'unread') {
      return notifications.filter((n) => !n.read);
    }
    return notifications;
  }, [notifFilter, notifications]);

  const quickResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    return applications
      .filter(
        (a) =>
          (a.company || '').toLowerCase().includes(q) ||
          (a.role || '').toLowerCase().includes(q) ||
          (a.status || '').toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [applications, globalSearch]);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-[var(--cq-border)] bg-[var(--cq-surface)]/95 px-3 backdrop-blur-sm sm:gap-3 sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] text-[var(--cq-text-secondary)] transition hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="min-w-0">
          <h1 className="cq-page-title truncate">{currentTitle}</h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        {/* Global Search */}
        <div className="relative hidden md:block">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--cq-text-muted)]"
          />
          <input
            type="search"
            value={globalSearch}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => window.setTimeout(() => setSearchFocused(false), 160)}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Search companies, roles..."
            aria-label="Global search"
            className="h-9 w-56 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] pr-3 pl-9 text-xs text-[var(--cq-text)] placeholder:text-[var(--cq-text-muted)] outline-none transition-all duration-150 focus:w-72 focus:border-[var(--cq-brand)] focus:bg-[var(--cq-surface)] focus:ring-2 focus:ring-[var(--cq-focus-ring)] lg:w-64"
          />

          {searchFocused && globalSearch.trim().length > 0 && (
            <div className="absolute right-0 left-0 z-40 mt-2 overflow-hidden rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] shadow-[var(--cq-shadow-overlay)]">
              {quickResults.length === 0 ? (
                <div className="px-3.5 py-3 text-xs text-[var(--cq-text-secondary)]">
                  No applications matching &ldquo;{globalSearch}&rdquo;
                </div>
              ) : (
                <div className="divide-y divide-[var(--cq-border)]">
                  {quickResults.map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      onMouseDown={() => setSelectedApplicationId(app.id)}
                      className="flex w-full items-center justify-between gap-2.5 px-3 py-2.5 text-left transition hover:bg-[var(--cq-elevated)]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <CompanyLogo
                          company={app.company}
                          initials={app.initials}
                          brandColor={app.brandColor}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[var(--cq-text)]">
                            {app.company}
                          </p>
                          <p className="truncate text-[11px] text-[var(--cq-text-secondary)]">
                            {app.role}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={app.status} size="sm" />
                    </button>
                  ))}
                  <button
                    type="button"
                    onMouseDown={() => setActivePage('applications')}
                    className="block w-full bg-[var(--cq-elevated)] px-3 py-2 text-center text-[11px] font-semibold text-[var(--cq-brand)] hover:underline dark:text-[var(--cq-brand-deep)]"
                  >
                    View all results in Applications
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Notification Center */}
        <DropdownMenu
          widthClass="w-[min(22rem,calc(100vw-1.5rem))] sm:w-96"
          trigger={
            <button
              type="button"
              aria-label={`Notifications (${unreadNotificationCount} unread)`}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] text-[var(--cq-text-secondary)] shadow-[var(--cq-shadow-xs)] transition hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
            >
              <Bell className="h-4 w-4" />
              {unreadNotificationCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--cq-brand)] px-1 text-[10px] font-bold text-white ring-2 ring-[var(--cq-surface)]">
                  {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                </span>
              )}
            </button>
          }
        >
          <div className="border-b border-[var(--cq-border)] px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[var(--cq-text)]">
                  Notification Center
                </span>
                <span className="rounded-full bg-[var(--cq-brand-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]">
                  {unreadNotificationCount} unread
                </span>
              </div>
              <div className="flex items-center gap-2">
                {unreadNotificationCount > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      markAllNotificationsRead();
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--cq-brand)] hover:underline dark:text-[#C4B5FD]"
                  >
                    <CheckCheck className="h-3 w-3" />
                    Mark all read
                  </button>
                )}
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border border-[var(--cq-border)] bg-[var(--cq-elevated)] p-0.5">
                {[
                  { id: 'all', label: `All (${notifications.length})` },
                  { id: 'unread', label: `Unread (${unreadNotificationCount})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setNotifFilter(tab.id);
                    }}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                      notifFilter === tab.id
                        ? 'bg-[var(--cq-surface)] text-[var(--cq-brand-deep)] shadow-[var(--cq-shadow-xs)] dark:text-[#DDD6FE]'
                        : 'text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActivePage('calendar')}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]"
              >
                <CalendarDays className="h-3 w-3" />
                Calendar
              </button>
            </div>
          </div>

          <div className="max-h-80 divide-y divide-[var(--cq-border)] overflow-y-auto">
            {visibleNotifications.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs text-[var(--cq-text-secondary)]">
                {notifFilter === 'unread'
                  ? 'You are all caught up — zero unread notifications.'
                  : 'No reminders or new milestones right now.'}
              </p>
            ) : (
              visibleNotifications.slice(0, 12).map((item) => {
                const Icon =
                  item.category === 'interview'
                    ? CalendarDays
                    : item.category === 'achievement'
                      ? Trophy
                      : item.category === 'deadline'
                        ? Clock
                        : CalendarClock;
                return (
                  <div
                    key={item.id}
                    className={`flex items-start gap-2.5 px-3 py-2.5 transition ${
                      item.read
                        ? 'opacity-75 hover:bg-[var(--cq-elevated)]/60'
                        : item.isOverdue
                          ? 'bg-[var(--cq-warning-soft)]/70 hover:bg-[var(--cq-warning-soft)]'
                          : 'bg-[var(--cq-brand-soft)]/35 hover:bg-[var(--cq-elevated)]'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                        item.category === 'interview'
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300'
                          : item.category === 'achievement'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                            : item.isOverdue
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                              : 'bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        markNotificationRead(item.id);
                        if (item.appId) {
                          setSelectedApplicationId(item.appId);
                        } else if (item.targetPage) {
                          setActivePage(item.targetPage);
                        }
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="text-xs font-semibold text-[var(--cq-text)]">{item.title}</p>
                      <p className="mt-0.5 text-[11px] text-[var(--cq-text-secondary)]">
                        {item.description}
                      </p>
                    </button>
                    <div className="flex shrink-0 items-center gap-1">
                      {!item.read && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            markNotificationRead(item.id);
                          }}
                          aria-label="Mark notification as read"
                          className="rounded-md p-1 text-[var(--cq-text-muted)] hover:bg-[var(--cq-surface)] hover:text-[var(--cq-brand)]"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          dismissNotification(item.id);
                        }}
                        aria-label="Dismiss notification"
                        className="rounded-md p-1 text-[var(--cq-text-muted)] hover:bg-[var(--cq-surface)] hover:text-[var(--cq-error)]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-between border-t border-[var(--cq-border)] bg-[var(--cq-elevated)]/60 px-3 py-2 text-[10px] text-[var(--cq-text-muted)]">
            <span>Generated in-app while open</span>
            <button
              type="button"
              onClick={() => setActivePage('settings')}
              className="font-semibold text-[var(--cq-brand)] hover:underline dark:text-[#C4B5FD]"
            >
              Preferences
            </button>
          </div>
        </DropdownMenu>

        {/* Theme Toggle */}
        <Tooltip
          label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          side="bottom"
        >
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] text-[var(--cq-text-secondary)] shadow-[var(--cq-shadow-xs)] transition hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </Tooltip>

        {/* User Profile Pill */}
        <DropdownMenu
          widthClass="w-56"
          trigger={
            <button
              type="button"
              aria-label="User profile menu"
              className="hidden h-9 items-center gap-2 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] pr-2.5 pl-1.5 text-left shadow-[var(--cq-shadow-xs)] transition hover:bg-[var(--cq-elevated)] sm:flex"
            >
              <div className="flex h-6.5 w-6.5 items-center justify-center rounded-lg bg-[var(--cq-brand)] text-[11px] font-bold text-white">
                {userProfile.initials}
              </div>
              <div className="hidden xl:block">
                <p className="text-xs font-semibold leading-none text-[var(--cq-text)]">
                  {userProfile.name.split(' ')[0]}
                </p>
                <p className="mt-0.5 text-[10px] leading-none text-[var(--cq-text-secondary)]">
                  Lvl {momentum.level}
                </p>
              </div>
            </button>
          }
        >
          <div className="border-b border-[var(--cq-border)] px-2.5 py-2">
            <p className="truncate text-xs font-semibold text-[var(--cq-text)]">
              {userProfile.name}
            </p>
            <p className="truncate text-[11px] text-[var(--cq-text-secondary)]">
              {userProfile.email || userProfile.roleTarget}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActivePage('goals')}
            className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--cq-text)] hover:bg-[var(--cq-elevated)]"
          >
            <Trophy className="h-3.5 w-3.5 text-[var(--cq-brand)] dark:text-[var(--cq-brand-deep)]" />
            Goals &amp; Milestones
          </button>
          <button
            type="button"
            onClick={() => setActivePage('settings')}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--cq-text)] hover:bg-[var(--cq-elevated)]"
          >
            <Settings className="h-3.5 w-3.5 text-[var(--cq-text-secondary)]" />
            Profile &amp; Appearance
          </button>
          <div className="my-1 border-t border-[var(--cq-border)]" />
          {isGuestMode ? (
            <>
              <button
                type="button"
                onClick={() => exitGuestDemo({ targetAuthMode: 'register' })}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--cq-brand-deep)] hover:bg-[var(--cq-brand-soft)]/50 dark:text-[#DDD6FE]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Create Account
              </button>
              <button
                type="button"
                onClick={() => exitGuestDemo({ targetAuthMode: 'login' })}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--cq-error)] hover:bg-[var(--cq-error-soft)]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Exit Demo
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={logout}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--cq-error)] hover:bg-[var(--cq-error-soft)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          )}
        </DropdownMenu>

        {/* Smart Job Import CTA (hidden on <640px; available inside Applications page on mobile) */}
        <div className="hidden sm:block">
          <Button
            variant="outline"
            size="md"
            leftIcon={<Sparkles className="h-3.5 w-3.5 text-[var(--cq-brand)] dark:text-[#C4B5FD]" />}
            onClick={openImportModal}
          >
            <span className="hidden xl:inline">Import with AI</span>
            <span className="xl:hidden">Import</span>
          </Button>
        </div>

        {/* Primary CTA */}
        <Button
          variant="primary"
          size="md"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={openAddModal}
        >
          <span className="hidden sm:inline">Add Application</span>
          <span className="sm:hidden">Add</span>
        </Button>
      </div>
    </header>
  );
}
