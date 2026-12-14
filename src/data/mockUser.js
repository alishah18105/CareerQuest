export const INITIAL_USER_PROFILE = {
  name: 'Ayaan Siddiqui',
  initials: 'AS',
  roleTarget: 'Senior Frontend & Design Engineer',
  location: 'Karachi, PK · Open to Remote',
  email: 'ayaan.siddiqui@careerquest.dev',
  careerLevel: 'Level 7 · Momentum Builder',
  avatarBg: 'bg-indigo-600',
  bio: 'Frontend engineer focused on design systems, accessible interfaces, and high-craft product experiences.',
  weeklyTarget: 12,
  dailyTarget: 3,
  compactMode: false,
  emailDigest: true,
  followUpReminders: true,
};

export const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif-1',
    title: 'Stripe interview confirmed',
    description: 'System design round scheduled for Mon, Dec 14 at 11:00 AM.',
    time: '18m ago',
    unread: true,
    type: 'interview',
  },
  {
    id: 'notif-2',
    title: '3 applications due for follow-up',
    description: 'Figma, Raycast, and Retool are ready for a polite check-in.',
    time: '2h ago',
    unread: true,
    type: 'reminder',
  },
  {
    id: 'notif-3',
    title: '9-day streak unlocked',
    description: 'You hit your daily activity cadence 9 days in a row (+75 XP).',
    time: 'Yesterday',
    unread: false,
    type: 'momentum',
  },
];
