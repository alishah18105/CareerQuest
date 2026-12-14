import {
  BarChart3,
  Briefcase,
  CalendarDays,
  FileSearch,
  LayoutDashboard,
  Settings,
  Sparkles,
  Trophy,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'applications', label: 'Applications', icon: Briefcase },
  { id: 'calendar', label: 'Career Calendar', icon: CalendarDays },
  { id: 'coach', label: 'AI Career Coach', icon: Sparkles },
  { id: 'resume-lab', label: 'Resume Lab', icon: FileSearch },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'goals', label: 'Goals & Achievements', icon: Trophy },
  { id: 'settings', label: 'Settings', icon: Settings },
];
