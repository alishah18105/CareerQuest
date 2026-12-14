import { AnimatePresence, motion } from 'framer-motion';
import { LogOut, RotateCcw, Sparkles, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { AddApplicationModal } from '../components/applications/AddApplicationModal';
import { ApplicationDetailModal } from '../components/applications/ApplicationDetailModal';
import { FollowUpModal } from '../components/applications/FollowUpModal';
import { SmartJobImportModal } from '../components/applications/SmartJobImportModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { OfferCelebration } from '../components/ui/OfferCelebration';
import { ToastContainer } from '../components/ui/ToastContainer';
import { useAuth } from '../hooks/useAuth';
import { useCareerQuest } from '../hooks/useCareerQuest';
import { Sidebar } from './Sidebar';
import { TopNav } from './TopNav';

export function AppLayout({ children }) {
  const { exitGuestDemo } = useAuth();
  const {
    isGuestMode,
    resetGuestDemo,
    activePage,
    pendingDeleteApp,
    setPendingDeleteApp,
    confirmDeleteApplication,
    offerCelebration,
    setOfferCelebration,
  } = useCareerQuest();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full overflow-x-clip bg-[var(--cq-bg)] text-[var(--cq-text)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-[var(--cq-brand)] focus:px-3.5 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>
      <Sidebar
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        setMobileOpen={setMobileMenuOpen}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {isGuestMode && (
          <div
            role="region"
            aria-label="Guest Demo Mode controls"
            className="flex w-full min-w-0 max-w-full flex-wrap items-center justify-between gap-2 border-b border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)]/75 px-4 py-2 text-xs sm:px-6"
          >
            <div className="flex min-w-0 flex-1 basis-full items-start gap-2 sm:basis-auto sm:items-center">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--cq-brand)] sm:mt-0 dark:text-[#C4B5FD]" />
              <p className="min-w-0 flex-1 leading-snug font-medium text-[var(--cq-brand-deep)] sm:truncate dark:text-[#EDE9FE]">
                <strong>Demo Mode</strong> · Sample data only (local browser preview; no Firestore or live AI writes)
              </p>
            </div>
            <div className="flex max-w-full flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={resetGuestDemo}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--cq-brand-border)] bg-[var(--cq-surface)] px-2.5 text-[11px] font-semibold text-[var(--cq-text)] transition hover:bg-[var(--cq-elevated)]"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Demo
              </button>
              <button
                type="button"
                onClick={() => exitGuestDemo({ targetAuthMode: 'register' })}
                className="inline-flex h-7 items-center gap-1 rounded-lg bg-[var(--cq-brand)] px-2.5 text-[11px] font-semibold text-white transition hover:bg-[var(--cq-brand-deep)]"
              >
                <UserPlus className="h-3 w-3" />
                Create Account
              </button>
              <button
                type="button"
                onClick={() => exitGuestDemo({ targetAuthMode: 'login' })}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--cq-border)] bg-[var(--cq-surface)] px-2.5 text-[11px] font-semibold text-[var(--cq-text-secondary)] transition hover:text-[var(--cq-text)]"
              >
                <LogOut className="h-3 w-3" />
                Exit Demo
              </button>
            </div>
          </div>
        )}

        <TopNav onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full min-w-0 max-w-[1600px] flex-1 px-4 py-5 outline-none sm:px-6 lg:px-6"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              className="min-w-0"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <AddApplicationModal />
      <SmartJobImportModal />
      <ApplicationDetailModal />
      <FollowUpModal />
      <ConfirmDialog
        isOpen={Boolean(pendingDeleteApp)}
        onClose={() => setPendingDeleteApp(null)}
        onConfirm={confirmDeleteApplication}
        title={`Delete ${pendingDeleteApp?.company || 'application'}?`}
        message={
          isGuestMode
            ? `This will remove the sample ${pendingDeleteApp?.role || ''} card from your local Guest Demo preview.`
            : `This will permanently remove your ${pendingDeleteApp?.role || ''} application and its timeline from Cloud Firestore.`
        }
        confirmLabel="Delete Application"
      />
      <OfferCelebration
        celebration={offerCelebration}
        onClose={() => setOfferCelebration(null)}
      />
      <ToastContainer />
    </div>
  );
}
