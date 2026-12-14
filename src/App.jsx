import { MotionConfig } from 'framer-motion';
import { Suspense, lazy } from 'react';
import { CareerQuestMark } from './components/brand/CareerQuestLogo';
import { DashboardSkeleton } from './components/ui/DashboardSkeleton';
import { AuthProvider } from './context/AuthContext';
import { CareerQuestProvider } from './context/CareerQuestContext';
import { useAuth } from './hooks/useAuth';
import { useCareerQuest } from './hooks/useCareerQuest';
import { AppLayout } from './layouts/AppLayout';
import { AuthPage } from './pages/AuthPage';

const OverviewPage = lazy(() =>
  import('./pages/OverviewPage').then((m) => ({ default: m.OverviewPage }))
);
const ApplicationsPage = lazy(() =>
  import('./pages/ApplicationsPage').then((m) => ({ default: m.ApplicationsPage }))
);
const CalendarPage = lazy(() =>
  import('./pages/CalendarPage').then((m) => ({ default: m.CalendarPage }))
);
const AiCoachPage = lazy(() =>
  import('./pages/AiCoachPage').then((m) => ({ default: m.AiCoachPage }))
);
const ResumeLabPage = lazy(() =>
  import('./pages/ResumeLabPage').then((m) => ({ default: m.ResumeLabPage }))
);
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const GoalsAchievementsPage = lazy(() =>
  import('./pages/GoalsAchievementsPage').then((m) => ({ default: m.GoalsAchievementsPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

function RouteLoadingFallback() {
  return <DashboardSkeleton />;
}

function PageRouter() {
  const { activePage } = useCareerQuest();

  const renderPage = () => {
    switch (activePage) {
      case 'applications':
        return <ApplicationsPage />;
      case 'calendar':
        return <CalendarPage />;
      case 'coach':
        return <AiCoachPage />;
      case 'resume-lab':
        return <ResumeLabPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'goals':
        return <GoalsAchievementsPage />;
      case 'settings':
        return <SettingsPage />;
      case 'overview':
      default:
        return <OverviewPage />;
    }
  };

  return <Suspense fallback={<RouteLoadingFallback />}>{renderPage()}</Suspense>;
}

function ProtectedAppShell() {
  const { user, authLoading, isGuestMode, authPreferredMode } = useAuth();

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--cq-bg)]">
        <div className="animate-pulse">
          <CareerQuestMark size={44} />
        </div>
        <p className="mt-3 text-xs font-medium text-[var(--cq-text-secondary)]">
          Restoring your CareerQuest workspace...
        </p>
      </div>
    );
  }

  if (!user && !isGuestMode) {
    return <AuthPage key={authPreferredMode || 'login'} />;
  }

  return (
    <CareerQuestProvider key={user?.uid || 'guest-demo'}>
      <AppLayout>
        <PageRouter />
      </AppLayout>
    </CareerQuestProvider>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <ProtectedAppShell />
      </AuthProvider>
    </MotionConfig>
  );
}
