import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { XP_REWARDS } from '../config/gamificationConfig';
import { deriveConversationTitle } from '../data/coachTools';
import { INITIAL_USER_PROFILE } from '../data/mockUser';
import { useAuth } from '../hooks/useAuth';
import {
  buildMonthlyActivitySeries,
  buildSourceResponseBreakdown,
  buildWeeklyActivitySeries,
  computeDashboardStats,
} from '../services/analyticsService';
import { buildPersonalDataJson } from '../services/dataExportService';
import {
  addConversationMessageDoc,
  createApplicationDoc,
  createConversationDoc,
  createResumeAnalysisDoc,
  deleteApplicationDoc,
  deleteConversationMessagesBatch,
  deleteConversationWithMessages,
  deleteResumeAnalysisDoc,
  duplicateApplicationDoc,
  fetchConversationMessagesOnce,
  loadDemoApplicationsBatch,
  recordGamificationEventDoc,
  removeDemoApplicationsBatch,
  renameResumeAnalysisDoc,
  subscribeConversationMessages,
  subscribeGamificationEvents,
  subscribeUserApplications,
  subscribeUserConversations,
  subscribeUserProfile,
  subscribeUserResumeAnalyses,
  updateApplicationDoc,
  updateConversationDoc,
  updateUserProfileDoc,
} from '../services/firestoreService';
import { deriveSmartTasks, getTodayIso } from '../services/followUpService';
import { computeGamificationState } from '../services/gamificationService';
import {
  askCareerCoach,
  classifyGeminiError,
  formatGeminiError,
  isAbortError,
} from '../services/geminiAiService';
import {
  buildGuestCoachDemoReply,
  loadGuestWorkspaceState,
  resetGuestWorkspaceData,
  saveGuestWorkspaceSlice,
} from '../services/guestDemoService';
import {
  DEFAULT_NOTIFICATION_PREFS,
  deriveNotifications,
  loadNotificationReadState,
  normalizeNotificationPrefs,
  saveNotificationReadState,
} from '../services/notificationService';
import { CareerQuestContext } from './careerQuestStore';

function CareerQuestProviderInner({ user, isGuestMode = false, children }) {
  const userId = user?.uid || null;
  const isGuestSession = Boolean(!userId && isGuestMode);
  const [guestSnapshot] = useState(() => (isGuestSession ? loadGuestWorkspaceState() : null));

  const [activePage, setActivePage] = useState('overview');
  const [globalSearch, setGlobalSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [defaultNewStatus, setDefaultNewStatus] = useState('applied');
  const [editingApplication, setEditingApplication] = useState(null);
  const [followUpModalApp, setFollowUpModalApp] = useState(null);
  const [selectedApplicationId, setSelectedApplicationId] = useState(null);
  const [pendingDeleteApp, setPendingDeleteApp] = useState(null);
  const [offerCelebration, setOfferCelebration] = useState(null);
  const [isCoachTyping, setIsCoachTyping] = useState(false);

  const [applications, setApplications] = useState(() => guestSnapshot?.applications || []);
  const [appsLoading, setAppsLoading] = useState(() => Boolean(userId && !isGuestSession));
  const [appsError, setAppsError] = useState('');
  const [demoActionLoading, setDemoActionLoading] = useState(false);

  const [profileDoc, setProfileDoc] = useState(() => guestSnapshot?.profile || null);
  const [profileLoaded, setProfileLoaded] = useState(!userId || isGuestSession);
  const [notifReadState, setNotifReadState] = useState(() =>
    loadNotificationReadState(userId, isGuestSession)
  );
  const [conversations, setConversations] = useState(() => guestSnapshot?.conversations || []);
  const [guestMessagesMap, setGuestMessagesMap] = useState(() => guestSnapshot?.messagesMap || {});
  const [conversationsLoading, setConversationsLoading] = useState(
    () => Boolean(userId && !isGuestSession)
  );
  const [conversationsError, setConversationsError] = useState('');
  const [resumeAnalyses, setResumeAnalyses] = useState(() => guestSnapshot?.resumeAnalyses || []);
  const [resumeAnalysesLoading, setResumeAnalysesLoading] = useState(
    () => Boolean(userId && !isGuestSession)
  );
  const [resumeAnalysesError, setResumeAnalysesError] = useState('');
  const [gamificationEvents, setGamificationEvents] = useState(() => guestSnapshot?.events || []);
  const [localGamificationEvents, setLocalGamificationEvents] = useState(() => {
    if (!userId || typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(`cq_gamification_events_${userId}`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [localBaselineXp, setLocalBaselineXp] = useState(() => {
    if (!userId || typeof window === 'undefined') return 0;
    try {
      const raw = window.localStorage.getItem(`cq_gamification_baseline_${userId}`);
      return Math.max(0, Number(raw) || 0);
    } catch {
      return 0;
    }
  });
  const [gamificationEventsHydrated, setGamificationEventsHydrated] = useState(
    !userId || isGuestSession
  );
  const [gamificationRulesPending, setGamificationRulesPending] = useState(false);
  const [gamificationCelebration, setGamificationCelebration] = useState(null);
  const seenProgressionRef = useRef({ initialized: false, level: 0, unlockedIds: new Set() });
  const syncedBaselineRef = useRef(0);
  const syncedLocalEventIdsRef = useRef(new Set());
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [loadedMessagesState, setLoadedMessagesState] = useState({
    conversationId: null,
    items: [],
  });
  const [sessionFallbackMessages, setSessionFallbackMessages] = useState([]);
  const [streamingCoachMessage, setStreamingCoachMessage] = useState(null);
  const [pendingUserMessage, setPendingUserMessage] = useState(null);
  const [coachContext, setCoachContext] = useState({ mode: 'pipeline', appId: '' });
  const [coachError, setCoachError] = useState('');
  const [aiStatus, setAiStatus] = useState({
    state: 'unverified', // 'unverified' | 'verified' | 'error'
    model: '',
    lastErrorCategory: '',
  });
  const coachAbortRef = useRef(null);
  const coachRequestSeqRef = useRef(0);
  const activeCoachRequestRef = useRef({ requestId: 0, conversationId: null });
  const lastFailedCoachRef = useRef(null);
  const [toasts, setToasts] = useState([]);

  const markAiVerified = useCallback((model) => {
    setAiStatus({
      state: 'verified',
      model: model || '',
      lastErrorCategory: '',
    });
  }, []);

  const markAiError = useCallback((category) => {
    setAiStatus((prev) => ({
      state: 'error',
      model: prev.model,
      lastErrorCategory: category || 'SERVICE_UNAVAILABLE',
    }));
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, description = '', tone = 'indigo' }) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3800);
    },
    [dismissToast]
  );

  // Real-time Firestore listeners scoped to the authenticated user
  useEffect(() => {
    if (!userId) return undefined;

    const unsubApps = subscribeUserApplications(
      userId,
      (items) => {
        setApplications(items);
        setAppsLoading(false);
        setAppsError('');
      },
      (err) => {
        setAppsLoading(false);
        setAppsError(err?.message || 'Unable to sync applications from Firestore.');
      }
    );

    const unsubProfile = subscribeUserProfile(
      userId,
      (docData) => {
        setProfileDoc(docData);
        setProfileLoaded(true);
      },
      () => {
        setProfileLoaded(true);
      }
    );

    const unsubConversations = subscribeUserConversations(
      userId,
      (items) => {
        setConversations(items);
        setConversationsLoading(false);
        setConversationsError('');
      },
      (err) => {
        setConversationsLoading(false);
        const code = String(err?.code || '').toLowerCase();
        setConversationsError(
          code.includes('permission-denied')
            ? 'Firestore security rules for saved conversations are pending deployment. In-session chat remains available.'
            : err?.message || 'Unable to sync conversation history.'
        );
      }
    );

    const unsubResumeAnalyses = subscribeUserResumeAnalyses(
      userId,
      (items) => {
        setResumeAnalyses(items);
        setResumeAnalysesLoading(false);
        setResumeAnalysesError('');
      },
      (err) => {
        setResumeAnalysesLoading(false);
        const code = String(err?.code || '').toLowerCase();
        setResumeAnalysesError(
          code.includes('permission-denied')
            ? 'Firestore security rules for saved resume analyses are pending deployment. Local analysis and PDF export work normally.'
            : err?.message || 'Unable to sync saved resume analyses.'
        );
      }
    );

    const unsubGamification = subscribeGamificationEvents(
      userId,
      (items) => {
        setGamificationEvents(items);
        setGamificationEventsHydrated(true);
        setGamificationRulesPending(false);
      },
      (err) => {
        setGamificationEventsHydrated(true);
        const code = String(err?.code || '').toLowerCase();
        if (code.includes('permission-denied')) {
          setGamificationRulesPending(true);
        }
      }
    );

    return () => {
      unsubApps();
      unsubProfile();
      unsubConversations();
      unsubResumeAnalyses();
      unsubGamification();
    };
  }, [userId]);

  // Subscribe to messages for the selected conversation
  useEffect(() => {
    if (!userId || !activeConversationId) {
      return undefined;
    }

    const targetId = activeConversationId;
    const unsubMessages = subscribeConversationMessages(
      userId,
      targetId,
      (items) => {
        setLoadedMessagesState({ conversationId: targetId, items });
        setPendingUserMessage((prev) =>
          prev && prev.conversationId === targetId ? null : prev
        );
      },
      () => {
        setLoadedMessagesState({ conversationId: targetId, items: [] });
      }
    );

    return () => {
      unsubMessages();
    };
  }, [activeConversationId, userId]);

  const conversationMessages = useMemo(() => {
    if (!activeConversationId) return [];
    if (isGuestSession) {
      return Array.isArray(guestMessagesMap[activeConversationId])
        ? guestMessagesMap[activeConversationId]
        : [];
    }
    return loadedMessagesState.conversationId === activeConversationId
      ? loadedMessagesState.items
      : [];
  }, [activeConversationId, guestMessagesMap, isGuestSession, loadedMessagesState]);

  const messagesLoading = Boolean(
    userId &&
      !isGuestSession &&
      activeConversationId &&
      loadedMessagesState.conversationId !== activeConversationId
  );

  const userProfile = useMemo(() => {
    const authName = user?.displayName || user?.email?.split('@')[0] || INITIAL_USER_PROFILE.name;
    const name = profileDoc?.name || authName;
    const initials =
      profileDoc?.initials ||
      name
        .trim()
        .split(/\s+/)
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() ||
      'CQ';

    return {
      ...INITIAL_USER_PROFILE,
      ...profileDoc,
      name,
      initials,
      email: profileDoc?.email || user?.email || '',
      photoURL: profileDoc?.photoURL || user?.photoURL || '',
    };
  }, [profileDoc, user]);

  const stats = useMemo(() => computeDashboardStats(applications), [applications]);
  const smartTasks = useMemo(() => deriveSmartTasks(applications), [applications]);
  const weeklyActivity = useMemo(() => buildWeeklyActivitySeries(applications), [applications]);
  const monthlyActivity = useMemo(() => buildMonthlyActivitySeries(applications), [applications]);
  const sourceBreakdown = useMemo(() => buildSourceResponseBreakdown(applications), [applications]);
  const hasDemoData = useMemo(() => applications.some((app) => app.isDemo), [applications]);
  const demoCount = useMemo(
    () => applications.filter((app) => app.isDemo).length,
    [applications]
  );

  const mergedGamificationEvents = useMemo(() => {
    const byId = new Map();
    gamificationEvents.forEach((ev) => {
      if (ev?.eventId) byId.set(ev.eventId, ev);
    });
    localGamificationEvents.forEach((ev) => {
      if (ev?.eventId && !byId.has(ev.eventId)) byId.set(ev.eventId, ev);
    });
    return Array.from(byId.values());
  }, [gamificationEvents, localGamificationEvents]);

  const gamification = useMemo(
    () =>
      computeGamificationState({
        applications,
        resumeAnalyses,
        conversations,
        recordedEvents: mergedGamificationEvents,
        userProfile,
        localBaselineXp,
        includeDemoForPreview: isGuestSession,
      }),
    [
      applications,
      conversations,
      isGuestSession,
      localBaselineXp,
      mergedGamificationEvents,
      resumeAnalyses,
      userProfile,
    ]
  );

  const momentum = gamification.momentum;

  const notificationPreferences = useMemo(
    () =>
      normalizeNotificationPrefs(
        userProfile?.notificationPreferences || DEFAULT_NOTIFICATION_PREFS
      ),
    [userProfile?.notificationPreferences]
  );

  const notificationFeed = useMemo(
    () =>
      deriveNotifications({
        smartTasks,
        gamification,
        prefs: notificationPreferences,
        readIds: notifReadState.readIds,
        dismissedIds: notifReadState.dismissedIds,
      }),
    [gamification, notifReadState.dismissedIds, notifReadState.readIds, notificationPreferences, smartTasks]
  );

  const notifications = notificationFeed.items;
  const unreadNotificationCount = notificationFeed.unreadCount;

  const persistAppFloorXp = useCallback(
    async (targetAppFloor) => {
      if (!userId || isGuestSession) return;
      const safeFloor = Math.max(0, Math.floor(Number(targetAppFloor) || 0));
      const existingFloor = Math.max(
        Number(profileDoc?.gamificationAppFloorXp) || 0,
        localBaselineXp,
        syncedBaselineRef.current
      );
      if (safeFloor <= existingFloor) return;

      syncedBaselineRef.current = safeFloor;
      setLocalBaselineXp(safeFloor);
      try {
        window.localStorage.setItem(`cq_gamification_baseline_${userId}`, String(safeFloor));
      } catch {
        // Ignore storage quota errors
      }
      try {
        await updateUserProfileDoc(userId, { gamificationAppFloorXp: safeFloor });
      } catch {
        // Local floor cache retains progress if offline
      }
    },
    [isGuestSession, localBaselineXp, profileDoc?.gamificationAppFloorXp, userId]
  );

  // Preserve legitimate application XP across sessions, refreshes, and application deletions
  useEffect(() => {
    if (!userId || appsLoading || !gamificationEventsHydrated || !profileLoaded) return;
    const currentFloor = gamification.appFloorXp || 0;
    const knownFloor = Math.max(
      Number(profileDoc?.gamificationAppFloorXp) || 0,
      localBaselineXp,
      syncedBaselineRef.current
    );
    if (currentFloor > knownFloor) {
      persistAppFloorXp(currentFloor);
    }
  }, [
    appsLoading,
    gamification.appFloorXp,
    gamificationEventsHydrated,
    localBaselineXp,
    persistAppFloorXp,
    profileDoc?.gamificationAppFloorXp,
    profileLoaded,
    userId,
  ]);

  // Backfill local fallback events into Firestore once permissions/connectivity are available (no duplication)
  useEffect(() => {
    if (!userId || !gamificationEventsHydrated || gamificationRulesPending) return;
    if (localGamificationEvents.length === 0) return;

    const remoteIds = new Set(gamificationEvents.map((e) => e?.eventId).filter(Boolean));
    const missing = localGamificationEvents.filter(
      (ev) =>
        ev?.eventId &&
        !remoteIds.has(ev.eventId) &&
        !syncedLocalEventIdsRef.current.has(`${userId}:${ev.eventId}`)
    );
    if (missing.length === 0) return;

    missing.forEach((ev) => {
      syncedLocalEventIdsRef.current.add(`${userId}:${ev.eventId}`);
      recordGamificationEventDoc(userId, ev).catch(() => {
        // Non-blocking sync retry on next reload if offline
      });
    });
  }, [gamificationEvents, gamificationEventsHydrated, gamificationRulesPending, localGamificationEvents, userId]);

  const recordGamificationEvent = useCallback(
    async ({ eventId, type, source = 'auto', dateIso, title, xp = 0, questKey = '', referenceLabel = '' }) => {
      if (!eventId || (!userId && !isGuestSession)) return null;
      const safeDate = dateIso || getTodayIso();
      const entry = {
        eventId,
        type,
        source,
        dateIso: safeDate,
        title,
        xp,
        questKey,
        referenceLabel,
        createdAtMs: Date.now(),
      };

      if (isGuestSession) {
        let already = false;
        setGamificationEvents((prev) => {
          if (prev.some((e) => e.eventId === eventId)) {
            already = true;
            return prev;
          }
          const next = [entry, ...prev].slice(0, 120);
          saveGuestWorkspaceSlice('EVENTS', next);
          return next;
        });
        return already ? { ...entry, alreadyExisted: true } : entry;
      }

      setLocalGamificationEvents((prev) => {
        if (prev.some((e) => e.eventId === eventId)) return prev;
        const next = [entry, ...prev].slice(0, 120);
        try {
          window.localStorage.setItem(`cq_gamification_events_${userId}`, JSON.stringify(next));
        } catch {
          // Non-blocking storage fallback
        }
        return next;
      });

      try {
        return await recordGamificationEventDoc(userId, entry);
      } catch {
        // Firestore fallback handled via local cache until rules are deployed
        return entry;
      }
    },
    [isGuestSession, userId]
  );

  const recordVerifiedResumeActivity = useCallback(
    async (reportTitle, analyzedAtIso) => {
      const dateIso = analyzedAtIso ? analyzedAtIso.slice(0, 10) : getTodayIso();
      const safeStamp = String(analyzedAtIso || Date.now()).replace(/[^a-zA-Z0-9_-]/g, '_');
      return recordGamificationEvent({
        eventId: `resume_run_${safeStamp}`,
        type: 'resume_analysis',
        source: 'auto',
        dateIso,
        title: reportTitle ? `Resume Lab review: ${reportTitle}` : 'Completed Resume Lab review',
        xp: XP_REWARDS.RESUME_ANALYSIS,
        referenceLabel: 'Resume Lab',
      });
    },
    [recordGamificationEvent]
  );

  const completeQuestTask = useCallback(
    async (quest) => {
      if (!quest || quest.completed) return;
      const isWeekly = quest.scope === 'weekly';
      const created = await recordGamificationEvent({
        eventId: `quest_${quest.questKey}`,
        type: isWeekly ? 'weekly_quest' : 'daily_quest',
        source: quest.trackingMode === 'auto' ? 'auto' : 'manual',
        dateIso: getTodayIso(),
        title: `${quest.title}`,
        xp: quest.xp,
        questKey: quest.questKey,
        referenceLabel: isWeekly ? 'Weekly Quest' : 'Daily Quest',
      });
      if (created && !created.alreadyExisted) {
        setGamificationCelebration({
          type: 'quest',
          title: 'Quest Completed',
          subtitle: quest.title,
          xp: quest.xp,
        });
        window.setTimeout(() => setGamificationCelebration(null), 4200);
        showToast({
          title: `Quest completed (+${quest.xp} XP)`,
          description: quest.title,
          tone: 'emerald',
        });
      }
    },
    [recordGamificationEvent, showToast]
  );

  const logManualPrepTask = useCallback(
    async (taskTitle) => {
      const clean = String(taskTitle || '').trim();
      if (!clean) return;
      const dateIso = getTodayIso();
      const created = await recordGamificationEvent({
        eventId: `prep_${dateIso}_${Date.now()}`,
        type: 'career_prep',
        source: 'manual',
        dateIso,
        title: clean,
        xp: XP_REWARDS.CAREER_PREP_TASK,
        referenceLabel: 'Self-reported Prep',
      });
      if (created) {
        showToast({
          title: `Prep logged (+${XP_REWARDS.CAREER_PREP_TASK} XP)`,
          description: clean,
          tone: 'indigo',
        });
      }
    },
    [recordGamificationEvent, showToast]
  );

  // Subtle celebration notifications ONLY for newly earned achievements or level-ups in-session
  useEffect(() => {
    if (!userId || appsLoading || !gamificationEventsHydrated) return;

    const currentLevel = gamification.levelInfo.level;
    const unlocked = gamification.achievements.filter((a) => a.unlocked);
    const unlockedIds = new Set(unlocked.map((a) => a.id));
    const storageKey = `cq_seen_prog_${userId}`;

    if (!seenProgressionRef.current.initialized) {
      let persisted = null;
      try {
        const raw = window.localStorage.getItem(storageKey);
        persisted = raw ? JSON.parse(raw) : null;
      } catch {
        persisted = null;
      }

      const baselineLevel = persisted?.level ? Math.max(persisted.level, currentLevel) : currentLevel;
      const baselineIds = new Set([...(persisted?.unlockedIds || []), ...unlockedIds]);
      seenProgressionRef.current = {
        initialized: true,
        level: baselineLevel,
        unlockedIds: baselineIds,
      };
      try {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({ level: baselineLevel, unlockedIds: Array.from(baselineIds) })
        );
      } catch {
        // Ignore storage errors
      }
      return;
    }

    const newlyUnlocked = unlocked.filter((a) => !seenProgressionRef.current.unlockedIds.has(a.id));
    const leveledUp = currentLevel > seenProgressionRef.current.level;

    if (newlyUnlocked.length > 0 || leveledUp) {
      newlyUnlocked.forEach((a) => seenProgressionRef.current.unlockedIds.add(a.id));
      seenProgressionRef.current.level = Math.max(seenProgressionRef.current.level, currentLevel);
      try {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({
            level: seenProgressionRef.current.level,
            unlockedIds: Array.from(seenProgressionRef.current.unlockedIds),
          })
        );
      } catch {
        // Ignore storage errors
      }

      if (leveledUp) {
        setGamificationCelebration({
          type: 'level',
          title: `Level ${currentLevel} Reached`,
          subtitle: gamification.levelInfo.levelTitle,
          xp: gamification.levelInfo.currentXp,
        });
        window.setTimeout(() => setGamificationCelebration(null), 4600);
        showToast({
          title: `Level Up: Level ${currentLevel} · ${gamification.levelInfo.levelTitle}`,
          description: 'Your consistent career momentum unlocked a new level.',
          tone: 'emerald',
        });
      } else if (newlyUnlocked.length > 0) {
        const first = newlyUnlocked[0];
        setGamificationCelebration({
          type: 'achievement',
          title: `Achievement Unlocked: ${first.title}`,
          subtitle: first.requirement,
          xp: 0,
        });
        window.setTimeout(() => setGamificationCelebration(null), 4400);
        showToast({
          title: `Achievement Unlocked: ${first.title}`,
          description: first.description,
          tone: 'indigo',
        });
      }
    }
  }, [appsLoading, gamification, gamificationEventsHydrated, showToast, userId]);

  const addApplication = useCallback(
    async (payload) => {
      if (isGuestSession) {
        const company = (payload.company || '').trim();
        const initials =
          company
            .split(/\s+/)
            .map((w) => w[0])
            .join('')
            .slice(0, 2)
            .toUpperCase() || 'CQ';
        const status = payload.status || 'applied';
        const nowIso = new Date().toISOString();
        const created = {
          ...payload,
          id: `guest-app-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          initials,
          brandColor: payload.brandColor || '#6D4AFF',
          status,
          isDemo: true,
          statusHistory: [{ status, changedAt: nowIso, note: 'Added in Guest Demo Mode' }],
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        };
        setApplications((prev) => {
          const next = [created, ...prev];
          saveGuestWorkspaceSlice('APPLICATIONS', next);
          return next;
        });
        showToast({
          title: `${created.company} added (Demo)`,
          description: 'Saved locally in Guest Demo Mode.',
          tone: 'emerald',
        });
        if (created.status === 'offer') {
          setOfferCelebration({ company: created.company, role: created.role });
          window.setTimeout(() => setOfferCelebration(null), 4800);
        }
        return created;
      }

      if (!userId) return null;
      try {
        const created = await createApplicationDoc(userId, payload);
        showToast({
          title: `${created.company} added`,
          description: `Saved to ${created.status} in Cloud Firestore.`,
          tone: 'emerald',
        });
        if (created.status === 'offer') {
          setOfferCelebration({ company: created.company, role: created.role });
          window.setTimeout(() => setOfferCelebration(null), 4800);
        }
        return created;
      } catch (err) {
        showToast({
          title: 'Failed to add application',
          description: err?.message || 'Please check your connection and Firestore rules.',
          tone: 'amber',
        });
        throw err;
      }
    },
    [isGuestSession, showToast, userId]
  );

  const updateApplication = useCallback(
    async (id, updates) => {
      if (isGuestSession) {
        const existing = applications.find((a) => a.id === id);
        if (!existing) return;
        const statusChanged = updates.status && updates.status !== existing.status;
        const nextHistory = statusChanged
          ? [
              ...(existing.statusHistory || []),
              {
                status: updates.status,
                changedAt: new Date().toISOString(),
                note: `Moved from ${existing.status} to ${updates.status}`,
              },
            ]
          : existing.statusHistory || [];
        setApplications((prev) => {
          const next = prev.map((a) =>
            a.id === id
              ? { ...a, ...updates, statusHistory: nextHistory, updatedAtMs: Date.now() }
              : a
          );
          saveGuestWorkspaceSlice('APPLICATIONS', next);
          return next;
        });
        showToast({
          title: 'Application updated (Demo)',
          description: 'Changes saved locally in Guest Demo Mode.',
          tone: 'indigo',
        });
        if (updates.status === 'offer' && existing.status !== 'offer') {
          setOfferCelebration({
            company: updates.company || existing.company || 'Offer',
            role: updates.role || existing.role || '',
          });
          window.setTimeout(() => setOfferCelebration(null), 4800);
        }
        return;
      }

      if (!userId) return;
      const existing = applications.find((a) => a.id === id);
      try {
        await updateApplicationDoc(userId, id, updates, {
          previousStatus: existing?.status,
          existingHistory: existing?.statusHistory,
        });
        showToast({
          title: 'Application updated',
          description: 'Changes synced to Firestore.',
          tone: 'indigo',
        });
        if (updates.status === 'offer' && existing?.status !== 'offer') {
          setOfferCelebration({
            company: updates.company || existing?.company || 'Offer',
            role: updates.role || existing?.role || '',
          });
          window.setTimeout(() => setOfferCelebration(null), 4800);
        }
      } catch (err) {
        showToast({
          title: 'Could not save changes',
          description: err?.message || 'Firestore write failed.',
          tone: 'amber',
        });
        throw err;
      }
    },
    [applications, isGuestSession, showToast, userId]
  );

  const updateApplicationStatus = useCallback(
    async (id, nextStatus, timelineNote) => {
      if (!userId && !isGuestSession) return;
      const target = applications.find((a) => a.id === id);
      if (!target || target.status === nextStatus) return;

      const previousSnapshot = applications;
      const newHistoryEntry = {
        status: nextStatus,
        changedAt: new Date().toISOString(),
        note: timelineNote || `Moved from ${target.status} to ${nextStatus}`,
      };

      // Optimistic update
      const updatedList = applications.map((app) =>
        app.id === id
          ? {
              ...app,
              status: nextStatus,
              statusHistory: [...(app.statusHistory || []), newHistoryEntry],
            }
          : app
      );
      setApplications(updatedList);

      if (isGuestSession) {
        saveGuestWorkspaceSlice('APPLICATIONS', updatedList);
        showToast({
          title: `${target.company} moved to ${nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1)}`,
          description: 'Updated locally in Guest Demo Mode.',
          tone: nextStatus === 'offer' ? 'emerald' : 'indigo',
        });
        if (nextStatus === 'offer') {
          setOfferCelebration({ company: target.company, role: target.role });
          window.setTimeout(() => setOfferCelebration(null), 4800);
        }
        return;
      }

      try {
        await updateApplicationDoc(
          userId,
          id,
          { status: nextStatus },
          {
            previousStatus: target.status,
            existingHistory: target.statusHistory,
            timelineNote,
          }
        );

        showToast({
          title: `${target.company} moved to ${nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1)}`,
          description: 'Pipeline updated in real time.',
          tone: nextStatus === 'offer' ? 'emerald' : 'indigo',
        });

        if (nextStatus === 'offer') {
          setOfferCelebration({ company: target.company, role: target.role });
          window.setTimeout(() => setOfferCelebration(null), 4800);
        }
      } catch (err) {
        // Rollback optimistic change on failure
        setApplications(previousSnapshot);
        showToast({
          title: 'Status update failed — rolled back',
          description: err?.message || 'Unable to persist change to Firestore.',
          tone: 'amber',
        });
      }
    },
    [applications, isGuestSession, showToast, userId]
  );

  const duplicateApplication = useCallback(
    async (app) => {
      if (!app) return;
      if (isGuestSession) {
        const copy = {
          ...app,
          id: `guest-app-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          status: 'saved',
          isDemo: true,
          followUpCompleted: false,
          interviewCompleted: false,
          deadlineCompleted: false,
          statusHistory: [
            { status: 'saved', changedAt: new Date().toISOString(), note: 'Duplicated in Demo Mode' },
          ],
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        };
        setApplications((prev) => {
          const next = [copy, ...prev];
          saveGuestWorkspaceSlice('APPLICATIONS', next);
          return next;
        });
        showToast({
          title: `Duplicated ${app.company} (Demo)`,
          description: 'Created a sample copy in Saved.',
          tone: 'indigo',
        });
        return;
      }

      if (!userId) return;
      try {
        await duplicateApplicationDoc(userId, app);
        showToast({
          title: `Duplicated ${app.company}`,
          description: 'Created a copy in Saved.',
          tone: 'indigo',
        });
      } catch (err) {
        showToast({
          title: 'Duplicate failed',
          description: err?.message || 'Unable to duplicate application.',
          tone: 'amber',
        });
      }
    },
    [isGuestSession, showToast, userId]
  );

  const requestDeleteApplication = useCallback((app) => {
    setPendingDeleteApp(app);
  }, []);

  const confirmDeleteApplication = useCallback(async () => {
    if (!pendingDeleteApp) return;
    const target = pendingDeleteApp;

    if (isGuestSession) {
      setApplications((prev) => {
        const next = prev.filter((a) => a.id !== target.id);
        saveGuestWorkspaceSlice('APPLICATIONS', next);
        return next;
      });
      if (selectedApplicationId === target.id) setSelectedApplicationId(null);
      setPendingDeleteApp(null);
      showToast({
        title: `Removed ${target.company} (Demo)`,
        description: 'Demo sample removed locally.',
        tone: 'amber',
      });
      return;
    }

    if (!userId) return;
    try {
      if (!target.isDemo) {
        await persistAppFloorXp(gamification.appFloorXp);
      }
      await deleteApplicationDoc(userId, target.id);
      if (selectedApplicationId === target.id) {
        setSelectedApplicationId(null);
      }
      setPendingDeleteApp(null);
      showToast({
        title: `Deleted ${target.company}`,
        description: 'Application removed from your account.',
        tone: 'amber',
      });
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description: err?.message || 'Could not remove application.',
        tone: 'amber',
      });
    }
  }, [
    gamification.appFloorXp,
    isGuestSession,
    pendingDeleteApp,
    persistAppFloorXp,
    selectedApplicationId,
    showToast,
    userId,
  ]);

  const completeSmartTask = useCallback(
    async (task) => {
      if (!task?.appId) return;
      if (isGuestSession) {
        setApplications((prev) => {
          const next = prev.map((a) =>
            a.id === task.appId ? { ...a, [task.fieldFlag]: true, updatedAtMs: Date.now() } : a
          );
          saveGuestWorkspaceSlice('APPLICATIONS', next);
          return next;
        });
        showToast({
          title: 'Task completed (Demo)',
          description: `${task.company} reminder marked done locally.`,
          tone: 'emerald',
        });
        return;
      }
      if (!userId) return;
      try {
        await updateApplicationDoc(userId, task.appId, {
          [task.fieldFlag]: true,
        });
        showToast({
          title: 'Task completed',
          description: `${task.company} reminder marked done.`,
          tone: 'emerald',
        });
      } catch (err) {
        showToast({
          title: 'Could not update task',
          description: err?.message || 'Please try again.',
          tone: 'amber',
        });
      }
    },
    [isGuestSession, showToast, userId]
  );

  const rescheduleSmartTask = useCallback(
    async (task, newDate) => {
      if (!task?.appId || !newDate) return;
      if (isGuestSession) {
        setApplications((prev) => {
          const next = prev.map((a) =>
            a.id === task.appId
              ? { ...a, [task.dateField]: newDate, [task.fieldFlag]: false, updatedAtMs: Date.now() }
              : a
          );
          saveGuestWorkspaceSlice('APPLICATIONS', next);
          return next;
        });
        showToast({
          title: 'Reminder rescheduled (Demo)',
          description: `${task.company} updated to ${newDate}.`,
          tone: 'indigo',
        });
        return;
      }
      if (!userId) return;
      try {
        await updateApplicationDoc(userId, task.appId, {
          [task.dateField]: newDate,
          [task.fieldFlag]: false,
        });
        showToast({
          title: 'Reminder rescheduled',
          description: `${task.company} updated to ${newDate}.`,
          tone: 'indigo',
        });
      } catch (err) {
        showToast({
          title: 'Could not reschedule reminder',
          description: err?.message || 'Please try again.',
          tone: 'amber',
        });
      }
    },
    [isGuestSession, showToast, userId]
  );

  const loadDemoData = useCallback(async () => {
    if (!userId) return;
    setDemoActionLoading(true);
    try {
      const { addedCount } = await loadDemoApplicationsBatch(userId, applications);
      if (addedCount === 0) {
        showToast({
          title: 'Demo data already active',
          description: 'No duplicate demo records were created.',
          tone: 'indigo',
        });
      } else {
        showToast({
          title: `Loaded ${addedCount} demo applications`,
          description: 'Explore analytics, Kanban drag-and-drop, and smart follow-ups.',
          tone: 'emerald',
        });
      }
    } catch (err) {
      showToast({
        title: 'Could not load demo data',
        description: err?.message || 'Ensure Firestore rules are deployed.',
        tone: 'amber',
      });
    } finally {
      setDemoActionLoading(false);
    }
  }, [applications, showToast, userId]);

  const removeDemoData = useCallback(async () => {
    if (!userId) return;
    setDemoActionLoading(true);
    try {
      const { removedCount } = await removeDemoApplicationsBatch(userId, applications);
      if (selectedApplicationId) {
        const stillExists = applications.some(
          (a) => a.id === selectedApplicationId && !a.isDemo
        );
        if (!stillExists) setSelectedApplicationId(null);
      }
      showToast({
        title: `Removed ${removedCount} demo applications`,
        description: 'Your personal applications remain untouched.',
        tone: 'indigo',
      });
    } catch (err) {
      showToast({
        title: 'Could not remove demo data',
        description: err?.message || 'Please try again.',
        tone: 'amber',
      });
    } finally {
      setDemoActionLoading(false);
    }
  }, [applications, selectedApplicationId, showToast, userId]);

  const updateUserProfile = useCallback(
    async (updates) => {
      if (isGuestSession) {
        setProfileDoc((prev) => {
          const next = { ...(prev || {}), ...updates };
          saveGuestWorkspaceSlice('PROFILE', next);
          return next;
        });
        showToast({
          title: 'Preferences saved (Demo)',
          description: 'Stored locally in Guest Demo Mode.',
          tone: 'emerald',
        });
        return;
      }

      if (!userId) return;
      try {
        await updateUserProfileDoc(userId, updates);
        showToast({
          title: 'Profile saved',
          description: 'Preferences synced to your Firestore profile.',
          tone: 'emerald',
        });
      } catch (err) {
        showToast({
          title: 'Could not save profile',
          description: err?.message || 'Please try again.',
          tone: 'amber',
        });
      }
    },
    [isGuestSession, showToast, userId]
  );

  const updateNotificationPreferences = useCallback(
    async (nextPrefs) => {
      const normalized = normalizeNotificationPrefs(nextPrefs);
      await updateUserProfile({ notificationPreferences: normalized });
    },
    [updateUserProfile]
  );

  const markNotificationRead = useCallback(
    (notifId) => {
      if (!notifId) return;
      setNotifReadState((prev) => {
        if (prev.readIds.includes(notifId)) return prev;
        const next = { ...prev, readIds: [...prev.readIds, notifId] };
        saveNotificationReadState(userId, isGuestSession, next);
        return next;
      });
    },
    [isGuestSession, userId]
  );

  const dismissNotification = useCallback(
    (notifId) => {
      if (!notifId) return;
      setNotifReadState((prev) => {
        if (prev.dismissedIds.includes(notifId)) return prev;
        const next = {
          readIds: prev.readIds.includes(notifId) ? prev.readIds : [...prev.readIds, notifId],
          dismissedIds: [...prev.dismissedIds, notifId],
        };
        saveNotificationReadState(userId, isGuestSession, next);
        return next;
      });
    },
    [isGuestSession, userId]
  );

  const markAllNotificationsRead = useCallback(() => {
    const allIds = notifications.map((n) => n.id);
    setNotifReadState((prev) => {
      const merged = Array.from(new Set([...prev.readIds, ...allIds]));
      const next = { ...prev, readIds: merged };
      saveNotificationReadState(userId, isGuestSession, next);
      return next;
    });
    showToast({ title: 'All notifications marked as read', tone: 'indigo' });
  }, [isGuestSession, notifications, showToast, userId]);

  // Abort any in-flight Coach request on unmount
  useEffect(() => {
    return () => {
      coachAbortRef.current?.abort();
    };
  }, []);

  const cancelCoachRequest = useCallback(() => {
    coachRequestSeqRef.current += 1;
    activeCoachRequestRef.current = { requestId: coachRequestSeqRef.current, conversationId: null };
    if (coachAbortRef.current) {
      coachAbortRef.current.abort();
      coachAbortRef.current = null;
    }
    setStreamingCoachMessage(null);
    setPendingUserMessage(null);
    setIsCoachTyping(false);
  }, []);

  const updateCoachContext = useCallback(
    async (nextContext) => {
      const normalized = {
        mode: ['general', 'pipeline', 'application'].includes(nextContext?.mode)
          ? nextContext.mode
          : 'pipeline',
        appId: nextContext?.mode === 'application' ? String(nextContext?.appId || '') : '',
      };
      setCoachContext(normalized);

      if (userId && activeConversationId) {
        try {
          await updateConversationDoc(userId, activeConversationId, {
            contextMode: normalized.mode,
            contextAppId: normalized.appId,
          });
        } catch {
          // Non-blocking metadata sync
        }
      }
    },
    [activeConversationId, userId]
  );

  const selectConversation = useCallback(
    (conversationId) => {
      if (conversationId === activeConversationId) return;
      cancelCoachRequest();
      setCoachError('');
      lastFailedCoachRef.current = null;
      setSessionFallbackMessages([]);
      setActiveConversationId(conversationId || null);

      const chosen = conversations.find((c) => c.id === conversationId);
      if (chosen) {
        setCoachContext({
          mode: chosen.contextMode || 'pipeline',
          appId: chosen.contextAppId || '',
        });
      }
    },
    [activeConversationId, cancelCoachRequest, conversations]
  );

  const startNewConversation = useCallback(() => {
    cancelCoachRequest();
    setCoachError('');
    lastFailedCoachRef.current = null;
    setSessionFallbackMessages([]);
    setActiveConversationId(null);
  }, [cancelCoachRequest]);

  const renameConversation = useCallback(
    async (conversationId, newTitle) => {
      const clean = String(newTitle || '').trim();
      if (!conversationId || !clean) return;
      if (isGuestSession) {
        setConversations((prev) => {
          const next = prev.map((c) =>
            c.id === conversationId ? { ...c, title: clean, updatedAtMs: Date.now() } : c
          );
          saveGuestWorkspaceSlice('CONVERSATIONS', next);
          return next;
        });
        showToast({ title: 'Conversation renamed (Demo)', tone: 'indigo' });
        return;
      }
      if (!userId) return;
      try {
        await updateConversationDoc(userId, conversationId, { title: clean });
        showToast({ title: 'Conversation renamed', tone: 'indigo' });
      } catch (err) {
        showToast({
          title: 'Could not rename conversation',
          description: err?.message || 'Please try again.',
          tone: 'amber',
        });
      }
    },
    [isGuestSession, showToast, userId]
  );

  const deleteConversation = useCallback(
    async (conversationId) => {
      if (!conversationId) return;
      if (activeConversationId === conversationId) {
        cancelCoachRequest();
        setActiveConversationId(null);
        setCoachError('');
      }
      if (isGuestSession) {
        setConversations((prev) => {
          const next = prev.filter((c) => c.id !== conversationId);
          saveGuestWorkspaceSlice('CONVERSATIONS', next);
          return next;
        });
        setGuestMessagesMap((prev) => {
          const next = { ...prev };
          delete next[conversationId];
          saveGuestWorkspaceSlice('MESSAGES', next);
          return next;
        });
        showToast({ title: 'Conversation deleted (Demo)', tone: 'indigo' });
        return;
      }
      if (!userId) return;
      try {
        await deleteConversationWithMessages(userId, conversationId);
        showToast({ title: 'Conversation deleted', tone: 'indigo' });
      } catch (err) {
        showToast({
          title: 'Could not delete conversation',
          description: err?.message || 'Please try again.',
          tone: 'amber',
        });
      }
    },
    [activeConversationId, cancelCoachRequest, isGuestSession, showToast, userId]
  );

  const sendCoachMessage = useCallback(
    async (
      rawText,
      {
        toolId = '',
        contextOverride = null,
        skipUserAppend = false,
        historyOverride = null,
        targetConversationIdOverride = undefined,
      } = {}
    ) => {
      const text = (rawText || '').trim();
      if (!text) return;

      cancelCoachRequest();
      const requestId = ++coachRequestSeqRef.current;
      const controller = new AbortController();
      coachAbortRef.current = controller;

      const resolvedContext = contextOverride || coachContext;
      const selectedApp =
        resolvedContext.mode === 'application'
          ? applications.find((a) => a.id === resolvedContext.appId) || null
          : null;

      let targetConvId =
        targetConversationIdOverride !== undefined
          ? targetConversationIdOverride
          : activeConversationId;

      const baseHistory = historyOverride
        ? historyOverride
        : targetConvId
          ? conversationMessages
          : sessionFallbackMessages;

      setCoachError('');
      setIsCoachTyping(true);
      lastFailedCoachRef.current = null;

      if (isGuestSession) {
        let targetId = targetConvId;
        const now = Date.now();
        if (!targetId) {
          targetId = `guest-conv-${now}`;
          const newConv = {
            id: targetId,
            title: deriveConversationTitle(text),
            contextMode: resolvedContext.mode,
            contextAppId: resolvedContext.appId,
            messageCount: 0,
            createdAtMs: now,
            updatedAtMs: now,
            isDemoSample: true,
          };
          setConversations((prev) => {
            const next = [newConv, ...prev];
            saveGuestWorkspaceSlice('CONVERSATIONS', next);
            return next;
          });
          setActiveConversationId(targetId);
        }

        const userMsg = skipUserAppend
          ? null
          : {
              id: `guest-user-${now}`,
              role: 'user',
              content: text,
              toolId,
              createdAtMs: now,
            };

        const aiMsg = {
          id: `guest-ai-${now + 1}`,
          role: 'assistant',
          content: buildGuestCoachDemoReply(text),
          modelUsed: 'Demo Sample (Prerecorded)',
          toolId,
          createdAtMs: now + 1,
        };

        window.setTimeout(() => {
          if (controller.signal.aborted || coachRequestSeqRef.current !== requestId) return;
          setGuestMessagesMap((prev) => {
            const baseList = Array.isArray(prev[targetId]) ? prev[targetId] : [];
            const appended = userMsg ? [...baseList, userMsg, aiMsg] : [...baseList, aiMsg];
            const nextMap = { ...prev, [targetId]: appended };
            saveGuestWorkspaceSlice('MESSAGES', nextMap);
            setConversations((convs) => {
              const updated = convs.map((c) =>
                c.id === targetId
                  ? { ...c, messageCount: appended.length, updatedAtMs: Date.now() }
                  : c
              );
              saveGuestWorkspaceSlice('CONVERSATIONS', updated);
              return updated;
            });
            return nextMap;
          });
          setIsCoachTyping(false);
          coachAbortRef.current = null;
        }, 240);
        return;
      }

      let usingSessionFallback = false;

      if (userId && !targetConvId) {
        try {
          if (!skipUserAppend) {
            setPendingUserMessage({
              conversationId: '__creating__',
              role: 'user',
              content: text,
              toolId,
              createdAtMs: Date.now(),
            });
          }
          const created = await createConversationDoc(userId, {
            title: deriveConversationTitle(text),
            contextMode: resolvedContext.mode,
            contextAppId: resolvedContext.appId,
          });
          if (controller.signal.aborted || coachRequestSeqRef.current !== requestId) {
            return;
          }
          targetConvId = created.id;
          setActiveConversationId(created.id);
        } catch {
          // Graceful fallback to in-session chat if conversation rules aren't deployed yet
          usingSessionFallback = true;
          targetConvId = null;
        }
      } else if (!userId) {
        usingSessionFallback = true;
      }

      activeCoachRequestRef.current = { requestId, conversationId: targetConvId };

      if (!skipUserAppend) {
        if (usingSessionFallback) {
          setPendingUserMessage(null);
          setSessionFallbackMessages((prev) => [
            ...prev,
            {
              id: `local-user-${Date.now()}`,
              role: 'user',
              content: text,
              toolId,
              createdAtMs: Date.now(),
            },
          ]);
        } else if (userId && targetConvId) {
          setPendingUserMessage({
            conversationId: targetConvId,
            role: 'user',
            content: text,
            toolId,
            createdAtMs: Date.now(),
          });
          try {
            await addConversationMessageDoc(userId, targetConvId, {
              role: 'user',
              content: text,
              toolId,
              nextMessageCount: baseHistory.length + 1,
            });
          } catch {
            // Keep pending message visible locally if Firestore write hits permission-denied
          }
        }
      }

      try {
        const { text: aiText, modelUsed } = await askCareerCoach({
          prompt: text,
          historyMessages: baseHistory,
          contextMode: resolvedContext.mode,
          selectedApplication: selectedApp,
          toolId,
          userProfile,
          stats,
          applications,
          smartTasks,
          signal: controller.signal,
          onChunk: (partial, modelName) => {
            if (
              controller.signal.aborted ||
              coachRequestSeqRef.current !== requestId ||
              activeCoachRequestRef.current.conversationId !== targetConvId
            ) {
              return;
            }
            setStreamingCoachMessage({
              conversationId: targetConvId,
              content: partial,
              modelUsed: modelName,
            });
          },
        });

        if (
          controller.signal.aborted ||
          coachRequestSeqRef.current !== requestId ||
          activeCoachRequestRef.current.conversationId !== targetConvId
        ) {
          return;
        }

        setStreamingCoachMessage(null);
        markAiVerified(modelUsed);
        recordGamificationEvent({
          eventId: targetConvId ? `coach_session_${targetConvId}` : `coach_${getTodayIso()}_session`,
          type: 'career_prep',
          source: 'auto',
          dateIso: getTodayIso(),
          title: 'Completed AI Career Coach session',
          xp: XP_REWARDS.CAREER_PREP_TASK,
          referenceLabel: 'AI Career Coach',
        });

        if (usingSessionFallback || !userId || !targetConvId) {
          setSessionFallbackMessages((prev) => [
            ...prev,
            {
              id: `local-ai-${Date.now()}`,
              role: 'assistant',
              content: aiText,
              modelUsed,
              toolId,
              createdAtMs: Date.now(),
            },
          ]);
        } else {
          try {
            await addConversationMessageDoc(userId, targetConvId, {
              role: 'assistant',
              content: aiText,
              modelUsed,
              toolId,
              nextMessageCount: baseHistory.length + (skipUserAppend ? 1 : 2),
            });
          } catch {
            setSessionFallbackMessages((prev) => [
              ...prev,
              {
                id: `local-ai-${Date.now()}`,
                role: 'assistant',
                content: aiText,
                modelUsed,
                toolId,
                createdAtMs: Date.now(),
              },
            ]);
          }
        }
      } catch (err) {
        if (isAbortError(err) || controller.signal.aborted || coachRequestSeqRef.current !== requestId) {
          return;
        }
        setStreamingCoachMessage(null);
        const classified = classifyGeminiError(err);
        const friendlyError = formatGeminiError(classified);
        markAiError(classified.category);
        setCoachError(friendlyError);
        lastFailedCoachRef.current = {
          prompt: text,
          toolId,
          contextOverride: resolvedContext,
          historyOverride: baseHistory,
          targetConversationIdOverride: targetConvId,
        };
        showToast({
          title: 'Gemini AI Coach error',
          description: friendlyError,
          tone: 'amber',
        });
      } finally {
        if (coachRequestSeqRef.current === requestId) {
          coachAbortRef.current = null;
          setIsCoachTyping(false);
          setPendingUserMessage(null);
        }
      }
    },
    [
      activeConversationId,
      applications,
      cancelCoachRequest,
      coachContext,
      conversationMessages,
      isGuestSession,
      markAiError,
      markAiVerified,
      recordGamificationEvent,
      sessionFallbackMessages,
      showToast,
      smartTasks,
      stats,
      userId,
      userProfile,
    ]
  );

  const retryLastCoachMessage = useCallback(() => {
    const failed = lastFailedCoachRef.current;
    if (!failed || isCoachTyping) return;
    sendCoachMessage(failed.prompt, {
      toolId: failed.toolId,
      contextOverride: failed.contextOverride,
      skipUserAppend: true,
      historyOverride: failed.historyOverride,
      targetConversationIdOverride: failed.targetConversationIdOverride,
    });
  }, [isCoachTyping, sendCoachMessage]);

  const regenerateCoachResponse = useCallback(
    async (assistantMessageId) => {
      if (isCoachTyping) return;
      const activeList = activeConversationId ? conversationMessages : sessionFallbackMessages;
      const targetIdx = activeList.findIndex((m) => m.id === assistantMessageId);
      if (targetIdx < 0) return;

      let userIdx = -1;
      for (let i = targetIdx - 1; i >= 0; i -= 1) {
        if (activeList[i].role === 'user') {
          userIdx = i;
          break;
        }
      }
      if (userIdx < 0) return;

      const userPromptMsg = activeList[userIdx];
      const historyBeforeUser = activeList.slice(0, userIdx);
      const messagesToRemove = activeList.slice(userIdx + 1);

      if (activeConversationId && userId) {
        const idsToDelete = messagesToRemove.map((m) => m.id).filter(Boolean);
        if (idsToDelete.length > 0) {
          try {
            await deleteConversationMessagesBatch(userId, activeConversationId, idsToDelete);
          } catch {
            // Non-blocking cleanup
          }
        }
      } else {
        setSessionFallbackMessages(activeList.slice(0, userIdx + 1));
      }

      sendCoachMessage(userPromptMsg.content, {
        toolId: userPromptMsg.toolId || '',
        skipUserAppend: true,
        historyOverride: historyBeforeUser,
        targetConversationIdOverride: activeConversationId,
      });
    },
    [
      activeConversationId,
      conversationMessages,
      isCoachTyping,
      sendCoachMessage,
      sessionFallbackMessages,
      userId,
    ]
  );

  const coachMessages = useMemo(() => {
    const base = activeConversationId ? conversationMessages : sessionFallbackMessages;
    const withPending =
      pendingUserMessage &&
      (pendingUserMessage.conversationId === activeConversationId ||
        (!activeConversationId && pendingUserMessage.conversationId === '__creating__'))
        ? [...base, { id: 'pending-user-msg', ...pendingUserMessage }]
        : base;

    if (streamingCoachMessage && streamingCoachMessage.conversationId === activeConversationId) {
      return [
        ...withPending,
        {
          id: 'streaming-assistant-msg',
          role: 'assistant',
          isStreaming: true,
          content: streamingCoachMessage.content,
          modelUsed: streamingCoachMessage.modelUsed,
        },
      ];
    }

    return withPending;
  }, [
    activeConversationId,
    conversationMessages,
    pendingUserMessage,
    sessionFallbackMessages,
    streamingCoachMessage,
  ]);

  const resetCoachConversation = useCallback(() => {
    startNewConversation();
  }, [startNewConversation]);

  const openCoachWithPrompt = useCallback(
    (promptText, contextOverride = null) => {
      startNewConversation();
      setActivePage('coach');
      if (promptText && promptText.trim()) {
        sendCoachMessage(promptText, {
          contextOverride,
          targetConversationIdOverride: null,
        });
      }
    },
    [sendCoachMessage, startNewConversation]
  );

  const openAddModal = useCallback((preselectedStatus) => {
    setEditingApplication(null);
    setDefaultNewStatus(typeof preselectedStatus === 'string' ? preselectedStatus : 'applied');
    setIsAddModalOpen(true);
  }, []);

  const openEditModal = useCallback((app) => {
    setEditingApplication(app);
    setDefaultNewStatus(app?.status || 'applied');
    setIsAddModalOpen(true);
  }, []);

  const openFollowUpModal = useCallback((app) => {
    setFollowUpModalApp(app || null);
  }, []);

  const closeFollowUpModal = useCallback(() => {
    setFollowUpModalApp(null);
  }, []);

  const saveResumeAnalysis = useCallback(
    async (reportPayload) => {
      if (isGuestSession) {
        const created = {
          ...reportPayload,
          id: `guest-resume-${Date.now()}`,
          isDemoSample: true,
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        };
        setResumeAnalyses((prev) => {
          const next = [created, ...prev];
          saveGuestWorkspaceSlice('RESUME_ANALYSES', next);
          return next;
        });
        showToast({
          title: 'Demo report saved locally',
          description: 'Stored only in Guest Demo browser storage.',
          tone: 'emerald',
        });
        return created;
      }
      if (!userId) {
        throw new Error('Sign in to save resume analysis reports.');
      }
      try {
        const created = await createResumeAnalysisDoc(userId, reportPayload);
        showToast({
          title: 'Analysis saved',
          description: 'Report metadata and AI findings saved to your history.',
          tone: 'emerald',
        });
        return created;
      } catch (err) {
        const msg = err?.message || 'Unable to save analysis report.';
        showToast({
          title: 'Could not save report',
          description: msg,
          tone: 'amber',
        });
        throw err;
      }
    },
    [isGuestSession, showToast, userId]
  );

  const renameResumeAnalysis = useCallback(
    async (analysisId, newTitle) => {
      if (!analysisId) return;
      if (isGuestSession) {
        setResumeAnalyses((prev) => {
          const next = prev.map((r) =>
            r.id === analysisId ? { ...r, title: newTitle, updatedAtMs: Date.now() } : r
          );
          saveGuestWorkspaceSlice('RESUME_ANALYSES', next);
          return next;
        });
        showToast({ title: 'Demo report renamed', tone: 'indigo' });
        return;
      }
      if (!userId) return;
      try {
        await renameResumeAnalysisDoc(userId, analysisId, newTitle);
        showToast({ title: 'Report renamed', tone: 'indigo' });
      } catch (err) {
        showToast({
          title: 'Could not rename report',
          description: err?.message || 'Please try again.',
          tone: 'amber',
        });
      }
    },
    [isGuestSession, showToast, userId]
  );

  const deleteResumeAnalysis = useCallback(
    async (analysisId) => {
      if (!analysisId) return;
      if (isGuestSession) {
        setResumeAnalyses((prev) => {
          const next = prev.filter((r) => r.id !== analysisId);
          saveGuestWorkspaceSlice('RESUME_ANALYSES', next);
          return next;
        });
        showToast({ title: 'Demo report deleted', tone: 'indigo' });
        return;
      }
      if (!userId) return;
      try {
        await deleteResumeAnalysisDoc(userId, analysisId);
        showToast({ title: 'Report deleted', tone: 'indigo' });
      } catch (err) {
        showToast({
          title: 'Could not delete report',
          description: err?.message || 'Please try again.',
          tone: 'amber',
        });
      }
    },
    [isGuestSession, showToast, userId]
  );

  const resetGuestDemo = useCallback(() => {
    if (!isGuestSession) return;
    cancelCoachRequest();
    const fresh = resetGuestWorkspaceData();
    setApplications(fresh.applications);
    setProfileDoc(fresh.profile);
    setConversations(fresh.conversations);
    setGuestMessagesMap(fresh.messagesMap);
    setResumeAnalyses(fresh.resumeAnalyses);
    setGamificationEvents(fresh.events);
    setNotifReadState(fresh.notifState);
    setActiveConversationId(null);
    setSelectedApplicationId(null);
    setPendingDeleteApp(null);
    setOfferCelebration(null);
    setGamificationCelebration(null);
    seenProgressionRef.current = { initialized: false, level: 0, unlockedIds: new Set() };
    showToast({
      title: 'Demo workspace reset',
      description: 'Restored fresh sample applications, calendar events, and previews.',
      tone: 'indigo',
    });
  }, [cancelCoachRequest, isGuestSession, showToast]);

  const exportAccountDataBundle = useCallback(
    async (selectedCategories, { includeDemo = false } = {}) => {
      const missingCollections = [];
      const messagesByConvId = {};

      if (selectedCategories.includes('conversations')) {
        if (isGuestSession) {
          Object.assign(messagesByConvId, guestMessagesMap);
        } else if (userId) {
          for (const conv of conversations) {
            try {
              messagesByConvId[conv.id] = await fetchConversationMessagesOnce(userId, conv.id);
            } catch {
              missingCollections.push(`conversation_messages:${conv.id}`);
            }
          }
        }
      }

      if (appsError && selectedCategories.includes('applications')) {
        missingCollections.push('applications');
      }
      if (conversationsError && selectedCategories.includes('conversations')) {
        missingCollections.push('conversations');
      }
      if (resumeAnalysesError && selectedCategories.includes('resumeAnalyses')) {
        missingCollections.push('resumeAnalyses');
      }

      return buildPersonalDataJson({
        selectedCategories,
        userProfile,
        applications,
        conversations,
        messagesByConvId,
        resumeAnalyses,
        gamificationEvents: mergedGamificationEvents,
        gamification,
        missingCollections,
        includeDemo: isGuestSession || includeDemo,
      });
    },
    [
      applications,
      appsError,
      conversations,
      conversationsError,
      gamification,
      guestMessagesMap,
      isGuestSession,
      mergedGamificationEvents,
      resumeAnalyses,
      resumeAnalysesError,
      userId,
      userProfile,
    ]
  );

  const openImportModal = useCallback(() => {
    setIsImportModalOpen(true);
  }, []);

  const closeImportModal = useCallback(() => {
    setIsImportModalOpen(false);
  }, []);

  const value = {
    isGuestMode: isGuestSession,
    resetGuestDemo,
    activePage,
    setActivePage,
    globalSearch,
    setGlobalSearch,
    stageFilter,
    setStageFilter,
    isAddModalOpen,
    setIsAddModalOpen,
    isImportModalOpen,
    openImportModal,
    closeImportModal,
    defaultNewStatus,
    editingApplication,
    setEditingApplication,
    openAddModal,
    openEditModal,
    followUpModalApp,
    openFollowUpModal,
    closeFollowUpModal,
    selectedApplicationId,
    setSelectedApplicationId,
    pendingDeleteApp,
    setPendingDeleteApp,
    requestDeleteApplication,
    confirmDeleteApplication,
    offerCelebration,
    setOfferCelebration,
    openCoachWithPrompt,
    sendCoachMessage,
    cancelCoachRequest,
    retryLastCoachMessage,
    regenerateCoachResponse,
    resetCoachConversation,
    conversations,
    conversationsLoading,
    conversationsError,
    resumeAnalyses,
    resumeAnalysesLoading,
    resumeAnalysesError,
    saveResumeAnalysis,
    renameResumeAnalysis,
    deleteResumeAnalysis,
    activeConversationId,
    selectConversation,
    startNewConversation,
    renameConversation,
    deleteConversation,
    messagesLoading,
    coachContext,
    updateCoachContext,
    isCoachTyping,
    coachError,
    aiStatus,
    markAiVerified,
    markAiError,
    applications,
    appsLoading,
    appsError,
    addApplication,
    updateApplicationStatus,
    updateApplication,
    duplicateApplication,
    stats,
    smartTasks,
    completeSmartTask,
    rescheduleSmartTask,
    weeklyActivity,
    monthlyActivity,
    sourceBreakdown,
    hasDemoData,
    demoCount,
    demoActionLoading,
    loadDemoData,
    removeDemoData,
    momentum,
    gamification,
    gamificationRulesPending,
    gamificationCelebration,
    setGamificationCelebration,
    recordVerifiedResumeActivity,
    completeQuestTask,
    logManualPrepTask,
    gamificationEvents: mergedGamificationEvents,
    userProfile,
    updateUserProfile,
    notifications,
    unreadNotificationCount,
    notificationPreferences,
    updateNotificationPreferences,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    exportAccountDataBundle,
    coachMessages,
    toasts,
    showToast,
    dismissToast,
  };

  return <CareerQuestContext.Provider value={value}>{children}</CareerQuestContext.Provider>;
}

/**
 * Keying inner provider by userId guarantees complete in-memory and localStorage isolation
 * whenever signing out or switching accounts.
 */
export function CareerQuestProvider({ children }) {
  const { user, isGuestMode } = useAuth();
  const activeKey = user?.uid || (isGuestMode ? 'guest-demo' : 'anon');
  return (
    <CareerQuestProviderInner key={activeKey} user={user} isGuestMode={Boolean(!user && isGuestMode)}>
      {children}
    </CareerQuestProviderInner>
  );
}
