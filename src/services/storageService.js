const PREFIX = 'careerquest_';

export const STORAGE_KEYS = {
  THEME: `${PREFIX}theme`,
  APPLICATIONS: `${PREFIX}applications_v1`,
  TASKS: `${PREFIX}tasks_v1`,
  MOMENTUM: `${PREFIX}momentum_v1`,
  USER: `${PREFIX}user_v1`,
  NOTIFICATIONS: `${PREFIX}notifications_v1`,
  COACH_MESSAGES: `${PREFIX}coach_messages_v1`,
};

export function loadFromStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function saveToStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function removeFromStorage(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore errors
  }
}
