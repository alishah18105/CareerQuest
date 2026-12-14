import { Info, Sparkles, Trophy, X } from 'lucide-react';
import { AchievementsAndTimelineSection } from '../components/gamification/AchievementsAndTimelineSection';
import { LevelProgressionCard } from '../components/gamification/LevelProgressionCard';
import { QuestsAndStreakSection } from '../components/gamification/QuestsAndStreakSection';
import { useCareerQuest } from '../hooks/useCareerQuest';

export function GoalsAchievementsPage() {
  const {
    gamification,
    gamificationRulesPending,
    gamificationCelebration,
    setGamificationCelebration,
    userProfile,
    updateUserProfile,
    completeQuestTask,
    logManualPrepTask,
    openAddModal,
    setActivePage,
  } = useCareerQuest();

  const handleQuestAction = (actionType) => {
    switch (actionType) {
      case 'open-add-modal':
        openAddModal('applied');
        break;
      case 'nav-applications':
        setActivePage('applications');
        break;
      case 'nav-coach':
        setActivePage('coach');
        break;
      case 'nav-resume':
        setActivePage('resume');
        break;
      case 'nav-analytics':
        setActivePage('analytics');
        break;
      case 'nav-overview':
      default:
        setActivePage('overview');
        break;
    }
  };

  return (
    <div className="min-w-0 space-y-4">
      {/* Subtle Celebration Banner (only shown for newly unlocked achievements/quests/levels) */}
      {gamificationCelebration && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)] px-4 py-3 text-xs shadow-[var(--cq-shadow-xs)]"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--cq-brand)] text-white">
              {gamificationCelebration.type === 'level' ? (
                <Trophy className="h-4 w-4" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
            </div>
            <div>
              <p className="font-semibold text-[var(--cq-text)]">
                {gamificationCelebration.title}
              </p>
              <p className="text-[11px] text-[var(--cq-text-secondary)]">
                {gamificationCelebration.subtitle}
                {gamificationCelebration.xp > 0 && gamificationCelebration.type === 'quest'
                  ? ` · +${gamificationCelebration.xp} XP`
                  : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setGamificationCelebration(null)}
            aria-label="Dismiss notification"
            className="rounded-lg p-1 text-[var(--cq-text-muted)] hover:bg-[var(--cq-surface)] hover:text-[var(--cq-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {gamificationRulesPending && (
        <div className="flex items-start gap-2 rounded-xl border border-[var(--cq-warning-border)] bg-[var(--cq-warning-soft)] px-3.5 py-2.5 text-xs text-[var(--cq-warning)]">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Firestore rules for gamificationEvents are pending deployment. Core XP from your
            applications, follow-ups, Resume Lab, and Coach syncs automatically, and manual quests
            are stored locally in this browser until rules are published.
          </span>
        </div>
      )}

      <LevelProgressionCard
        levelInfo={gamification.levelInfo}
        unlockedCount={gamification.unlockedAchievementsCount}
        totalAchievements={gamification.achievements.length}
      />

      <QuestsAndStreakSection
        dailyQuests={gamification.dailyQuests}
        weeklyQuests={gamification.weeklyQuests}
        streak={gamification.streak}
        userProfile={userProfile}
        onCompleteQuest={completeQuestTask}
        onLogManualPrep={logManualPrepTask}
        onQuestAction={handleQuestAction}
        onUpdateGoals={updateUserProfile}
      />

      <AchievementsAndTimelineSection
        achievements={gamification.achievements}
        xpTimeline={gamification.xpTimeline}
      />
    </div>
  );
}
