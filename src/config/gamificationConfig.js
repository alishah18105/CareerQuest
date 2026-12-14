/**
 * Centralized CareerQuest 2.0 progression levels, XP reward rules,
 * anti-farming caps, quest definitions, and achievement definitions.
 */

export const CAREER_LEVELS = [
  {
    level: 1,
    title: 'Career Starter',
    minXp: 0,
    iconKey: 'sprout',
    summary: 'Setting up your career workspace and tracking your first roles.',
  },
  {
    level: 2,
    title: 'Opportunity Seeker',
    minXp: 100,
    iconKey: 'compass',
    summary: 'Submitting targeted applications and building search rhythm.',
  },
  {
    level: 3,
    title: 'Career Pathfinder',
    minXp: 250,
    iconKey: 'map',
    summary: 'Combining consistent submissions with active follow-ups.',
  },
  {
    level: 4,
    title: 'Career Explorer',
    minXp: 500,
    iconKey: 'navigation',
    summary: 'Refining resumes and reaching employer screening conversations.',
  },
  {
    level: 5,
    title: 'Skill Builder',
    minXp: 1000,
    iconKey: 'layers',
    summary: 'Deepening role alignment, technical prep, and steady execution.',
  },
  {
    level: 6,
    title: 'Interview Ready',
    minXp: 2000,
    iconKey: 'message-square',
    summary: 'Converting applications into active interview loops.',
  },
  {
    level: 7,
    title: 'Career Achiever',
    minXp: 3500,
    iconKey: 'award',
    summary: 'Sustaining disciplined career momentum across advanced stages.',
  },
  {
    level: 8,
    title: 'Career Champion',
    minXp: 5000,
    iconKey: 'trophy',
    summary: 'Mastering the full job search workflow through offers and growth.',
  },
];

export const XP_REWARDS = {
  SUBMIT_APPLICATION: 20,
  COMPLETE_FOLLOW_UP: 15,
  RESUME_ANALYSIS: 25,
  CAREER_PREP_TASK: 15,
  REACH_SCREENING: 25,
  REACH_INTERVIEW: 50,
  RECEIVE_OFFER: 100,
  DAILY_QUEST: 25,
  WEEKLY_QUEST: 100,
};

export const XP_DAILY_CAPS = {
  SUBMIT_APPLICATION: 5, // max 100 XP/day from submissions
  COMPLETE_FOLLOW_UP: 5, // max 75 XP/day from follow-ups
  RESUME_ANALYSIS: 3, // max 75 XP/day from resume reviews
  CAREER_PREP_TASK: 4, // max 60 XP/day from coaching/prep
};

export const ACHIEVEMENT_CATEGORIES = [
  'All',
  'Application Milestones',
  'Consistency Milestones',
  'Resume Improvement',
  'Interview Preparation',
  'Follow-Up Management',
  'Career Progression',
  'Career Outcomes',
];

export const ACHIEVEMENT_DEFINITIONS = [
  {
    id: 'first-step',
    title: 'First Step',
    category: 'Application Milestones',
    description: 'Submit your first real job application beyond Saved.',
    requirement: '1 submitted application',
    iconKey: 'send',
    target: 1,
  },
  {
    id: 'building-momentum',
    title: 'Building Momentum',
    category: 'Application Milestones',
    description: 'Build steady pipeline breadth with 10 submitted applications.',
    requirement: '10 submitted applications',
    iconKey: 'rocket',
    target: 10,
  },
  {
    id: 'opportunity-explorer',
    title: 'Opportunity Explorer',
    category: 'Application Milestones',
    description: 'Reach 25 real submitted applications tracked in CareerQuest.',
    requirement: '25 submitted applications',
    iconKey: 'compass',
    target: 25,
  },
  {
    id: 'consistent-explorer',
    title: 'Consistent Explorer',
    category: 'Consistency Milestones',
    description: 'Maintain a 7-day qualifying career activity streak.',
    requirement: '7-day activity streak',
    iconKey: 'flame',
    target: 7,
  },
  {
    id: 'resume-ready',
    title: 'Resume Ready',
    category: 'Resume Improvement',
    description: 'Complete your first verified AI Resume Lab review.',
    requirement: '1 verified resume review',
    iconKey: 'file-check',
    target: 1,
  },
  {
    id: 'career-strategist',
    title: 'Career Strategist',
    category: 'Interview Preparation',
    description: 'Complete a coaching or interview preparation session.',
    requirement: '1 completed AI coaching or prep task',
    iconKey: 'sparkles',
    target: 1,
  },
  {
    id: 'follow-up-pro',
    title: 'Follow-Up Pro',
    category: 'Follow-Up Management',
    description: 'Complete 5 scheduled or recommended application follow-ups.',
    requirement: '5 completed follow-ups',
    iconKey: 'calendar-check',
    target: 5,
  },
  {
    id: 'interview-milestone',
    title: 'Interview Milestone',
    category: 'Career Outcomes',
    description: 'Reach your first employer interview stage.',
    requirement: '1 application reaching Interview',
    iconKey: 'message-square',
    target: 1,
  },
  {
    id: 'breakthrough',
    title: 'Breakthrough',
    category: 'Career Outcomes',
    description: 'Convert sustained preparation into your first formal offer.',
    requirement: '1 application reaching Offer',
    iconKey: 'award',
    target: 1,
  },
  {
    id: 'career-champion',
    title: 'Career Champion',
    category: 'Career Progression',
    description: 'Reach Level 8 (5,000 XP) through consistent career habits.',
    requirement: 'Reach Level 8 (5,000 XP)',
    iconKey: 'trophy',
    target: 5000,
  },
];
