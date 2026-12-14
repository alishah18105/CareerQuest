import {
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Layers,
  Map as MapIcon,
  MessageSquare,
  Navigation,
  Sprout,
  Trophy,
} from 'lucide-react';
import { useState } from 'react';
import { CAREER_LEVELS } from '../../config/gamificationConfig';
import { Card } from '../ui/Card';

const LEVEL_ICONS = {
  sprout: Sprout,
  compass: Compass,
  map: MapIcon,
  navigation: Navigation,
  layers: Layers,
  'message-square': MessageSquare,
  award: Award,
  trophy: Trophy,
};

export function LevelProgressionCard({ levelInfo, unlockedCount, totalAchievements }) {
  const [roadmapOpen, setRoadmapOpen] = useState(true);
  const LevelIcon = LEVEL_ICONS[levelInfo.iconKey] || Trophy;

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)] text-[var(--cq-brand)] dark:text-[#DDD6FE]">
            <LevelIcon className="h-6 w-6" />
            <span className="absolute -right-1.5 -bottom-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--cq-brand)] px-1 text-[10px] font-bold text-white tabular-nums">
              {levelInfo.level}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]">
                Level {levelInfo.level} · {levelInfo.levelTitle}
              </span>
              <span className="rounded-full border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-[var(--cq-text-secondary)]">
                {unlockedCount}/{totalAchievements} Achievements
              </span>
            </div>
            <h2 className="font-display mt-2 text-xl font-bold tracking-tight text-[var(--cq-text)] sm:text-2xl tabular-nums">
              {levelInfo.currentXp.toLocaleString()} XP
            </h2>
            <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">{levelInfo.summary}</p>
          </div>
        </div>

        <div className="w-full lg:w-80">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--cq-text-secondary)]">
              {levelInfo.isMaxLevel
                ? 'Highest level achieved'
                : `Next: ${levelInfo.nextLevelTitle}`}
            </span>
            <span className="font-semibold tabular-nums text-[var(--cq-text)]">
              {levelInfo.isMaxLevel
                ? '100%'
                : `${levelInfo.xpToNextLevel.toLocaleString()} XP left`}
            </span>
          </div>

          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[var(--cq-elevated)]">
            <div
              className="h-full rounded-full bg-[var(--cq-brand)] transition-all duration-500"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[11px] tabular-nums text-[var(--cq-text-muted)]">
            <span>{levelInfo.currentLevelMinXp.toLocaleString()} XP</span>
            <span>
              {levelInfo.isMaxLevel ? '5,000+ XP' : `${levelInfo.nextLevelXp.toLocaleString()} XP`}
            </span>
          </div>
        </div>
      </div>

      {/* Collapsible 8-Level Career Progression Roadmap */}
      <div className="mt-5 border-t border-[var(--cq-border)] pt-4">
        <button
          type="button"
          onClick={() => setRoadmapOpen((o) => !o)}
          aria-expanded={roadmapOpen}
          className="flex w-full items-center justify-between text-left text-xs font-semibold text-[var(--cq-text)]"
        >
          <span>Career Progression Roadmap (Levels 1–8)</span>
          {roadmapOpen ? (
            <ChevronUp className="h-4 w-4 text-[var(--cq-text-muted)]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[var(--cq-text-muted)]" />
          )}
        </button>

        {roadmapOpen && (
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {CAREER_LEVELS.map((lvl) => {
              const Icon = LEVEL_ICONS[lvl.iconKey] || Trophy;
              const isReached = levelInfo.currentXp >= lvl.minXp;
              const isCurrent = levelInfo.level === lvl.level;

              return (
                <div
                  key={lvl.level}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 transition ${
                    isCurrent
                      ? 'border-[var(--cq-brand)] bg-[var(--cq-brand-soft)]/70 ring-1 ring-[var(--cq-brand-border)]'
                      : isReached
                        ? 'border-[var(--cq-border)] bg-[var(--cq-surface)]'
                        : 'border-[var(--cq-border)] bg-[var(--cq-elevated)]/45 opacity-75'
                  }`}
                >
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs ${
                      isCurrent
                        ? 'bg-[var(--cq-brand)] text-white'
                        : isReached
                          ? 'bg-[var(--cq-success-soft)] text-[var(--cq-success)]'
                          : 'bg-[var(--cq-elevated)] text-[var(--cq-text-muted)]'
                    }`}
                  >
                    {isReached && !isCurrent ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Icon className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--cq-text)]">
                      L{lvl.level} · {lvl.title}
                    </p>
                    <p className="text-[11px] tabular-nums text-[var(--cq-text-secondary)]">
                      {lvl.minXp.toLocaleString()} XP
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Card>
  );
}
