import { AlertTriangle } from 'lucide-react';
import { ActivityChart } from '../components/dashboard/ActivityChart';
import { AiInsightsCard } from '../components/dashboard/AiInsightsCard';
import { ApplicationPipeline } from '../components/dashboard/ApplicationPipeline';
import { CareerMomentumCard } from '../components/dashboard/CareerMomentumCard';
import { RecentApplicationsTable } from '../components/dashboard/RecentApplicationsTable';
import { StatCards } from '../components/dashboard/StatCards';
import { UpcomingTasksCard } from '../components/dashboard/UpcomingTasksCard';
import { WelcomeBanner } from '../components/dashboard/WelcomeBanner';
import { DashboardSkeleton } from '../components/ui/DashboardSkeleton';
import { useCareerQuest } from '../hooks/useCareerQuest';

export function OverviewPage() {
  const { appsLoading, appsError } = useCareerQuest();

  if (appsLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-5">
      {appsError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[var(--cq-warning-border)] bg-[var(--cq-warning-soft)] px-4 py-3 text-xs text-[var(--cq-warning)]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Firestore sync issue</p>
            <p className="mt-0.5 opacity-90">{appsError}</p>
          </div>
        </div>
      )}

      {/* 1. Compact Personalized Welcome Banner */}
      <WelcomeBanner />

      {/* 2. Four Key Statistics Cards */}
      <StatCards />

      {/* 3. Application Activity & Today's Priorities */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <ActivityChart />
        </div>
        <div className="xl:col-span-5">
          <UpcomingTasksCard />
        </div>
      </div>

      {/* 4. Application Pipeline & Career Momentum */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <ApplicationPipeline />
        </div>
        <div className="xl:col-span-5">
          <CareerMomentumCard />
        </div>
      </div>

      {/* 5. AI Career Coach Entry Point */}
      <AiInsightsCard />

      {/* 6. Recent Applications */}
      <RecentApplicationsTable />
    </div>
  );
}
