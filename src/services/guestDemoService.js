import { buildDemoApplications } from '../data/mockApplications.js';

export const GUEST_STORAGE_KEYS = {
  ACTIVE: 'cq_guest_demo_active_v1',
  APPLICATIONS: 'cq_guest_demo_apps_v1',
  PROFILE: 'cq_guest_demo_profile_v1',
  CONVERSATIONS: 'cq_guest_demo_convos_v1',
  MESSAGES: 'cq_guest_demo_messages_v1',
  RESUME_ANALYSES: 'cq_guest_demo_resume_v1',
  EVENTS: 'cq_guest_demo_events_v1',
  NOTIF_STATE: 'cq_guest_demo_notif_state_v1',
  BASELINE_XP: 'cq_guest_demo_baseline_v1',
};

function offsetIso(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createInitialGuestApplications() {
  return buildDemoApplications().map((app, index) => ({
    ...app,
    id: app.demoKey || `guest-demo-${index + 1}`,
    isDemo: true,
    followUpCompleted: Boolean(app.followUpCompleted),
    interviewCompleted: Boolean(app.interviewCompleted),
    deadlineCompleted: Boolean(app.deadlineCompleted),
    createdAtMs: Date.now() - (8 - index) * 86400000,
    updatedAtMs: Date.now() - index * 3600000,
  }));
}

export function createInitialGuestProfile() {
  return {
    name: 'Alex Morgan',
    initials: 'AM',
    email: 'guest.preview@careerquest.demo',
    roleTarget: 'Frontend & Product Engineer',
    location: 'Remote / Hybrid',
    bio: 'Exploring CareerQuest in interactive Guest Demo Mode. Sample records remain isolated on this browser.',
    dailyTarget: 2,
    weeklyTarget: 5,
    flexibleRestDay: true,
    followUpReminderDays: 7,
    isGuestDemo: true,
  };
}

export function createInitialGuestConversations() {
  const now = Date.now();
  return [
    {
      id: 'guest-conv-1',
      title: 'Sample: Checkout Interview Prep with Stripe',
      contextMode: 'application',
      contextAppId: 'demo-stripe',
      messageCount: 2,
      createdAtMs: now - 3600000,
      updatedAtMs: now - 1800000,
      isDemoSample: true,
    },
  ];
}

export function createInitialGuestMessagesMap() {
  const now = Date.now();
  return {
    'guest-conv-1': [
      {
        id: 'guest-msg-1',
        role: 'user',
        toolId: 'interview-prep',
        content: 'Help me prepare for a Frontend Systems Design interview at Stripe.',
        createdAtMs: now - 3600000,
      },
      {
        id: 'guest-msg-2',
        role: 'assistant',
        toolId: 'interview-prep',
        modelUsed: 'Demo Sample (Prerecorded)',
        content: [
          '### Sample Interview Preparation Plan *(Prerecorded Demo)*',
          '',
          '> **Note:** This is a prerecorded demonstration response. Create a free account to ask live Gemini AI tailored to your own applications.',
          '',
          '**1. High-Signal Topics to Review**',
          '- **Accessible Form State**: Keyboard focus management, inline validation timing, and ARIA live announcements for payment errors.',
          '- **Idempotent Submission Flows**: Preventing double charges on slow networks using request keys and disabled/loading state machines.',
          '- **Internationalization & Formatting**: Localized postal fields, currency formatting, and RTL layout resilience.',
          '',
          '**2. Practice Question**',
          'How would you structure client state for a multi-step checkout form that must recover cleanly if the browser refreshes mid-payment?',
        ].join('\n'),
        createdAtMs: now - 3500000,
      },
    ],
  };
}

export function createInitialGuestResumeAnalyses() {
  const now = Date.now();
  return [
    {
      id: 'guest-resume-sample-1',
      title: 'Demo Report · Frontend Engineer Alignment',
      resumeDisplayName: 'Sample_Frontend_Resume.pdf (Demo)',
      targetCompany: 'Stripe',
      targetRole: 'Frontend Engineer, Checkout',
      associatedAppId: 'demo-stripe',
      analysisType: 'job-match',
      modelUsed: 'Demo Sample (Prerecorded)',
      createdAtMs: now - 7200000,
      updatedAtMs: now - 7200000,
      isDemoSample: true,
      results: {
        compatibilityScore: 84,
        summary:
          'Sample demonstration analysis showing how CareerQuest organizes AI-estimated alignment findings. Create an account to run live Gemini evaluations on your own resume.',
        readabilityAssessment:
          'Clear reverse-chronological layout with scannable section headers and concise engineering bullets.',
        experienceAlignment:
          'Strong alignment in React component architecture and design systems; checkout latency telemetry can be highlighted earlier.',
        keywordRelevance:
          'Covers core UI engineering terminology; adding explicit accessibility (WCAG) and localization keywords strengthens alignment.',
        matchingSkills: ['React', 'TypeScript', 'Tailwind CSS', 'Design Systems', 'REST APIs'],
        inferredSkills: ['Cross-functional Collaboration', 'UI Performance Optimization'],
        missingSkills: ['Payment Form Idempotency', 'Internationalization (i18n)'],
        relevantKeywords: ['Accessibility', 'State Machines', 'Core Web Vitals', 'Testing Library'],
        priorityLearningAreas: [
          'Highlight measurable Core Web Vitals or bundle size improvements',
          'Document WCAG 2.1 AA form accessibility practices in project bullets',
        ],
        improvementSuggestions: [
          {
            title: 'Quantify UI performance improvements',
            impact: 'High',
            detail: 'Pair component refactor bullets with concrete latency or Lighthouse gains.',
          },
          {
            title: 'Add accessibility testing evidence',
            impact: 'Medium',
            detail: 'Mention keyboard navigation audits or Playwright accessibility assertions.',
          },
        ],
        personalizedRecommendations: [
          'Reorder your top Stripe-relevant frontend architecture project into the first third of page one.',
          'Keep terminology consistent between your summary and target role requirements.',
        ],
      },
    },
  ];
}

export function createInitialGuestEvents() {
  const today = offsetIso(0);
  return [
    {
      eventId: `guest_prep_${today}`,
      type: 'career_prep',
      source: 'auto',
      dateIso: today,
      title: 'Sample prep: Reviewed accessible checkout architecture',
      xp: 15,
      referenceLabel: 'Demo Preview',
      createdAtMs: Date.now() - 1800000,
    },
  ];
}

export function buildGuestCoachDemoReply(promptText = '') {
  const clean = String(promptText || '').trim().slice(0, 140);
  return [
    '### Demo Career Coach Response *(Prerecorded Sample)*',
    '',
    '> **Demo Mode Notice:** Live Gemini AI requests are disabled in Guest Demo Mode. Create an account to receive personalized, live Gemini AI coaching.',
    '',
    clean ? `**Topic Explored:** *${clean}*` : '',
    '',
    '**Recommended Next Steps:**',
    '1. Prioritize follow-ups on applications older than 7 days with a concise 3-sentence check-in.',
    '2. Tailor the top 3 bullets of your resume to match the explicit technical requirements of the target role.',
    '3. Schedule a dedicated 30-minute interview prep block on your Career Calendar before upcoming rounds.',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildGuestResumeDemoReport({
  resumeDisplayName = 'Sample_Resume.pdf (Demo)',
  targetMode = 'tracked',
  targetCompany = 'Stripe',
  targetRole = 'Frontend Engineer',
} = {}) {
  const sample = createInitialGuestResumeAnalyses()[0];
  return {
    ...sample,
    id: `guest-resume-${Date.now()}`,
    title:
      targetMode === 'general'
        ? `Demo General Review · ${resumeDisplayName}`
        : `Demo Report · ${targetCompany || 'Target'} — ${targetRole || 'Role'}`,
    resumeDisplayName,
    targetCompany: targetMode === 'general' ? '' : targetCompany || 'Sample Company',
    targetRole: targetRole || 'Frontend Engineer',
    analysisType: targetMode === 'general' ? 'general-review' : 'job-match',
    analyzedAt: new Date().toISOString(),
    results: {
      ...sample.results,
      compatibilityScore: targetMode === 'general' ? null : 82,
    },
  };
}

export function buildGuestSmartImportSample() {
  return {
    company: 'Figma (Demo Sample)',
    role: 'Software Engineer, Design Systems',
    description:
      'Prerecorded Smart Job Import sample: Build accessible, high-performance UI primitives and token tooling used across collaborative web products.',
    requiredSkills: ['TypeScript', 'React', 'CSS Architecture', 'Accessibility (WCAG)'],
    preferredSkills: ['Design Tokens', 'Canvas / WebGL', 'Automated Visual Testing'],
    employmentType: 'Full-time',
    arrangement: 'Hybrid',
    location: 'San Francisco, CA',
    salary: '$160k – $195k',
    currency: 'USD',
    deadlineDate: offsetIso(10),
    source: 'Company Website',
    jobUrl: 'https://figma.com/careers',
    experienceRequirements: '3+ years building production React component libraries',
  };
}

function readJson(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function isGuestDemoStoredActive() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(GUEST_STORAGE_KEYS.ACTIVE) === '1';
  } catch {
    return false;
  }
}

export function setGuestDemoStoredActive(active) {
  if (typeof window === 'undefined') return;
  try {
    if (active) {
      window.localStorage.setItem(GUEST_STORAGE_KEYS.ACTIVE, '1');
    } else {
      window.localStorage.removeItem(GUEST_STORAGE_KEYS.ACTIVE);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadGuestWorkspaceState() {
  const apps = readJson(GUEST_STORAGE_KEYS.APPLICATIONS, null);
  const profile = readJson(GUEST_STORAGE_KEYS.PROFILE, null);
  const conversations = readJson(GUEST_STORAGE_KEYS.CONVERSATIONS, null);
  const messagesMap = readJson(GUEST_STORAGE_KEYS.MESSAGES, null);
  const resumeAnalyses = readJson(GUEST_STORAGE_KEYS.RESUME_ANALYSES, null);
  const events = readJson(GUEST_STORAGE_KEYS.EVENTS, null);
  const notifState = readJson(GUEST_STORAGE_KEYS.NOTIF_STATE, { readIds: [], dismissedIds: [] });

  return {
    applications: Array.isArray(apps) ? apps : createInitialGuestApplications(),
    profile: profile && typeof profile === 'object' ? profile : createInitialGuestProfile(),
    conversations: Array.isArray(conversations) ? conversations : createInitialGuestConversations(),
    messagesMap:
      messagesMap && typeof messagesMap === 'object' ? messagesMap : createInitialGuestMessagesMap(),
    resumeAnalyses: Array.isArray(resumeAnalyses)
      ? resumeAnalyses
      : createInitialGuestResumeAnalyses(),
    events: Array.isArray(events) ? events : createInitialGuestEvents(),
    notifState:
      notifState && typeof notifState === 'object'
        ? {
            readIds: Array.isArray(notifState.readIds) ? notifState.readIds : [],
            dismissedIds: Array.isArray(notifState.dismissedIds) ? notifState.dismissedIds : [],
          }
        : { readIds: [], dismissedIds: [] },
  };
}

export function saveGuestWorkspaceSlice(sliceKey, value) {
  if (GUEST_STORAGE_KEYS[sliceKey]) {
    writeJson(GUEST_STORAGE_KEYS[sliceKey], value);
  }
}

export function resetGuestWorkspaceData() {
  const fresh = {
    applications: createInitialGuestApplications(),
    profile: createInitialGuestProfile(),
    conversations: createInitialGuestConversations(),
    messagesMap: createInitialGuestMessagesMap(),
    resumeAnalyses: createInitialGuestResumeAnalyses(),
    events: createInitialGuestEvents(),
    notifState: { readIds: [], dismissedIds: [] },
  };

  writeJson(GUEST_STORAGE_KEYS.APPLICATIONS, fresh.applications);
  writeJson(GUEST_STORAGE_KEYS.PROFILE, fresh.profile);
  writeJson(GUEST_STORAGE_KEYS.CONVERSATIONS, fresh.conversations);
  writeJson(GUEST_STORAGE_KEYS.MESSAGES, fresh.messagesMap);
  writeJson(GUEST_STORAGE_KEYS.RESUME_ANALYSES, fresh.resumeAnalyses);
  writeJson(GUEST_STORAGE_KEYS.EVENTS, fresh.events);
  writeJson(GUEST_STORAGE_KEYS.NOTIF_STATE, fresh.notifState);
  return fresh;
}

export function clearGuestWorkspaceStorage() {
  if (typeof window === 'undefined') return;
  Object.values(GUEST_STORAGE_KEYS).forEach((key) => {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore errors
    }
  });
}
