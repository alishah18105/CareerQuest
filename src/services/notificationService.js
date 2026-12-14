import { GUEST_STORAGE_KEYS } from './guestDemoService.js';

export const DEFAULT_NOTIFICATION_PREFS = {
  interviews: true,
  deadlines: true,
  followUps: true,
  overdueFollowUps: true,
  achievements: true,
};

export function normalizeNotificationPrefs(raw) {
  return {
    interviews: raw?.interviews !== false,
    deadlines: raw?.deadlines !== false,
    followUps: raw?.followUps !== false,
    overdueFollowUps: raw?.overdueFollowUps !== false,
    achievements: raw?.achievements !== false,
  };
}

function getNotifStorageKey(userId, isGuestMode) {
  if (isGuestMode) return GUEST_STORAGE_KEYS.NOTIF_STATE;
  if (!userId) return null;
  return `cq_notif_state_${userId}`;
}

export function loadNotificationReadState(userId, isGuestMode = false) {
  const key = getNotifStorageKey(userId, isGuestMode);
  if (!key || typeof window === 'undefined') {
    return { readIds: [], dismissedIds: [] };
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return { readIds: [], dismissedIds: [] };
    const parsed = JSON.parse(raw);
    return {
      readIds: Array.isArray(parsed?.readIds) ? parsed.readIds : [],
      dismissedIds: Array.isArray(parsed?.dismissedIds) ? parsed.dismissedIds : [],
    };
  } catch {
    return { readIds: [], dismissedIds: [] };
  }
}

export function saveNotificationReadState(userId, isGuestMode = false, state = {}) {
  const key = getNotifStorageKey(userId, isGuestMode);
  if (!key || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      key,
      JSON.stringify({
        readIds: Array.isArray(state.readIds) ? state.readIds.slice(-200) : [],
        dismissedIds: Array.isArray(state.dismissedIds) ? state.dismissedIds.slice(-200) : [],
      })
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
}

/**
 * Generates deterministic, preference-filtered in-app notifications from existing records.
 */
export function deriveNotifications({
  smartTasks = [],
  gamification = null,
  prefs = DEFAULT_NOTIFICATION_PREFS,
  readIds = [],
  dismissedIds = [],
}) {
  const normalizedPrefs = normalizeNotificationPrefs(prefs);
  const readSet = new Set(Array.isArray(readIds) ? readIds : []);
  const dismissedSet = new Set(Array.isArray(dismissedIds) ? dismissedIds : []);
  const seenIds = new Set();
  const rawItems = [];

  (Array.isArray(smartTasks) ? smartTasks : []).forEach((task) => {
    if (!task?.appId) return;

    let category = 'follow-up';
    let allowed = true;
    let urgency = 2;

    if (task.type === 'interview') {
      category = 'interview';
      allowed = normalizedPrefs.interviews;
      urgency = task.daysDiff <= 1 ? 0 : 1;
    } else if (task.type === 'deadline') {
      category = 'deadline';
      allowed = normalizedPrefs.deadlines;
      urgency = task.isOverdue || task.daysDiff <= 2 ? 1 : 2;
    } else if (task.isOverdue) {
      category = 'overdue-follow-up';
      allowed = normalizedPrefs.overdueFollowUps;
      urgency = 0;
    } else {
      category = 'follow-up';
      allowed = normalizedPrefs.followUps;
      urgency = task.isToday ? 1 : 2;
    }

    if (!allowed) return;

    const id = `notif:${category}:${task.appId}:${task.date || 'undated'}`;
    if (seenIds.has(id) || dismissedSet.has(id)) return;
    seenIds.add(id);

    rawItems.push({
      id,
      category,
      title: task.title,
      description: `${task.subtitle ? `${task.subtitle} · ` : ''}${task.dueLabel || ''}`,
      dateIso: task.date || '',
      appId: task.appId,
      targetPage: 'applications',
      urgency,
      isOverdue: Boolean(task.isOverdue),
      isUrgent: Boolean(task.isUrgent || task.isOverdue),
      read: readSet.has(id),
    });
  });

  // Include newly unlocked achievements when enabled
  if (normalizedPrefs.achievements && Array.isArray(gamification?.achievements)) {
    gamification.achievements
      .filter((a) => a.unlocked)
      .slice(0, 5)
      .forEach((ach) => {
        const id = `notif:achievement:${ach.id}`;
        if (seenIds.has(id) || dismissedSet.has(id)) return;
        seenIds.add(id);

        rawItems.push({
          id,
          category: 'achievement',
          title: `Achievement Unlocked: ${ach.title}`,
          description: ach.requirement || ach.description,
          dateIso: ach.unlockedDate || '',
          appId: null,
          targetPage: 'goals',
          urgency: 3,
          isOverdue: false,
          isUrgent: false,
          read: readSet.has(id),
        });
      });
  }

  rawItems.sort((a, b) => {
    if (a.read !== b.read) return a.read ? 1 : -1;
    if (a.urgency !== b.urgency) return a.urgency - b.urgency;
    return String(b.dateIso).localeCompare(String(a.dateIso));
  });

  const unreadCount = rawItems.filter((item) => !item.read).length;

  return {
    items: rawItems,
    unreadCount,
  };
}
