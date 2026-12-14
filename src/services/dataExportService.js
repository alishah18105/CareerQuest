import { escapeCsvCell } from './advancedAnalyticsService.js';

export const EXPORT_CATEGORY_OPTIONS = [
  {
    id: 'profile',
    label: 'Profile & Preferences',
    description: 'Name, target role, location, bio, and notification settings',
  },
  {
    id: 'applications',
    label: 'Job Applications',
    description: 'Tracked applications, dates, status history, and notes',
  },
  {
    id: 'conversations',
    label: 'Career Coach Conversations',
    description: 'Saved chat threads and messages (excludes system prompts)',
  },
  {
    id: 'resumeAnalyses',
    label: 'Saved Resume Analyses',
    description: 'Stored analysis findings & metadata (raw PDFs are never saved)',
  },
  {
    id: 'gamification',
    label: 'Gamification & Progression',
    description: 'Career level, XP balance, streaks, achievements, and events',
  },
  {
    id: 'goals',
    label: 'Career Goals',
    description: 'Daily and weekly application targets and flexible streak rules',
  },
];

const SENSITIVE_KEY_PATTERN =
  /(password|token|secret|apikey|api_key|appcheck|debugtoken|credential|systemprompt|rawresumetext|resumetext|pdfdata|uid)/i;

/**
 * Recursively strips sensitive credential/internal fields before personal export.
 */
export function sanitizeExportObject(value) {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeExportObject(item));
  }
  if (value && typeof value === 'object') {
    const out = {};
    Object.entries(value).forEach(([key, val]) => {
      if (SENSITIVE_KEY_PATTERN.test(key)) return;
      out[key] = sanitizeExportObject(val);
    });
    return out;
  }
  return value;
}

/**
 * Exports job application records as RFC 4180 CSV with spreadsheet formula-injection protection.
 */
export function buildApplicationsExportCsv(applications = [], { includeDemo = false } = {}) {
  const rowsSource = (Array.isArray(applications) ? applications : []).filter(
    (app) => includeDemo || !app?.isDemo
  );

  const headers = [
    'Company',
    'Role',
    'Status',
    'Employment Type',
    'Work Arrangement',
    'Location',
    'Salary / Stipend',
    'Priority',
    'Source',
    'Applied Date',
    'Deadline Date',
    'Interview Date',
    'Follow-up Date',
    'Follow-up Completed',
    'Job URL',
    'Description',
    'Notes',
    'Demo Record',
  ];

  const rows = rowsSource.map((app) =>
    [
      app.company || '',
      app.role || '',
      app.status || '',
      app.employmentType || '',
      app.arrangement || '',
      app.location || '',
      app.salary || '',
      app.priority || '',
      app.source || '',
      app.appliedDate || '',
      app.deadlineDate || '',
      app.interviewDate || '',
      app.followUpDate || '',
      app.followUpCompleted ? 'Yes' : 'No',
      app.jobUrl || '',
      app.description || '',
      app.notes || '',
      app.isDemo ? 'Yes' : 'No',
    ].map(escapeCsvCell)
  );

  return [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}

/**
 * Builds structured user-owned JSON export excluding secrets, raw PDFs, tokens, and internal prompts.
 */
export function buildPersonalDataJson({
  selectedCategories = ['profile', 'applications', 'conversations', 'resumeAnalyses', 'gamification', 'goals'],
  userProfile = {},
  applications = [],
  conversations = [],
  messagesByConvId = {},
  resumeAnalyses = [],
  gamificationEvents = [],
  gamification = null,
  missingCollections = [],
  appVersion = '2.0.0',
  includeDemo = false,
}) {
  const activeSet = new Set(Array.isArray(selectedCategories) ? selectedCategories : []);
  const payload = {
    exportMetadata: {
      product: 'CareerQuest',
      version: appVersion,
      exportedAt: new Date().toISOString(),
      privacyNotice:
        'This file contains personal career data exported locally in your browser. Store and share it carefully.',
      excludedData: [
        'Passwords and authentication credentials',
        'Firebase auth and App Check tokens',
        'Internal AI system prompts',
        'Raw resume PDF files and raw resume text',
      ],
      selectedCategories: Array.from(activeSet),
      incompleteCollections: Array.isArray(missingCollections) ? missingCollections : [],
    },
    data: {},
  };

  if (activeSet.has('profile')) {
    payload.data.profile = sanitizeExportObject({
      name: userProfile?.name || '',
      email: userProfile?.email || '',
      roleTarget: userProfile?.roleTarget || '',
      location: userProfile?.location || '',
      bio: userProfile?.bio || '',
      notificationPreferences: userProfile?.notificationPreferences || null,
    });
  }

  if (activeSet.has('goals')) {
    payload.data.careerGoals = {
      dailyTarget: Number(userProfile?.dailyTarget) || 2,
      weeklyTarget: Number(userProfile?.weeklyTarget) || 5,
      flexibleRestDay: userProfile?.flexibleRestDay !== false,
      followUpReminderDays: Number(userProfile?.followUpReminderDays) || 7,
    };
  }

  if (activeSet.has('applications')) {
    payload.data.applications = (Array.isArray(applications) ? applications : [])
      .filter((app) => includeDemo || !app?.isDemo)
      .map((app) => sanitizeExportObject(app));
  }

  if (activeSet.has('conversations')) {
    payload.data.conversations = (Array.isArray(conversations) ? conversations : []).map((conv) =>
      sanitizeExportObject({
        ...conv,
        messages: Array.isArray(messagesByConvId?.[conv.id]) ? messagesByConvId[conv.id] : [],
      })
    );
  }

  if (activeSet.has('resumeAnalyses')) {
    payload.data.resumeAnalyses = (Array.isArray(resumeAnalyses) ? resumeAnalyses : []).map((r) =>
      sanitizeExportObject(r)
    );
  }

  if (activeSet.has('gamification')) {
    payload.data.gamification = sanitizeExportObject({
      levelInfo: gamification?.levelInfo || null,
      streak: gamification?.streak || null,
      unlockedAchievements: (gamification?.achievements || []).filter((a) => a.unlocked),
      recordedEvents: Array.isArray(gamificationEvents) ? gamificationEvents : [],
    });
  }

  return payload;
}

export function triggerLocalFileDownload(filename, content, mimeType = 'text/plain;charset=utf-8;') {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
