import {
  AlertTriangle,
  Bell,
  Cloud,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  Info,
  Laptop,
  Lock,
  LogOut,
  Moon,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { FieldLabel, Input, Textarea } from '../components/ui/FormField';
import { useAuth } from '../hooks/useAuth';
import { useCareerQuest } from '../hooks/useCareerQuest';
import { useTheme } from '../hooks/useTheme';
import { isAppCheckConfigured } from '../lib/firebase';
import {
  EXPORT_CATEGORY_OPTIONS,
  buildApplicationsExportCsv,
  triggerLocalFileDownload,
} from '../services/dataExportService';
import { getTodayIso } from '../services/followUpService';

const APP_VERSION = 'CareerQuest 2.0.0';

function StorageScopeBadge({ scope }) {
  const isAccount = scope === 'account';
  return (
    <span
      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
        isAccount
          ? 'border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)] text-[var(--cq-brand-deep)] dark:text-[#DDD6FE]'
          : 'border-[var(--cq-border)] bg-[var(--cq-elevated)] text-[var(--cq-text-secondary)]'
      }`}
    >
      {isAccount ? 'Synced to Account' : 'Stored Locally in Browser'}
    </span>
  );
}

function ProfileAndGoalsForm({ userProfile, updateUserProfile, isGuestMode }) {
  const [profileForm, setProfileForm] = useState({
    name: userProfile.name || '',
    roleTarget: userProfile.roleTarget || '',
    location: userProfile.location || '',
    email: userProfile.email || '',
    bio: userProfile.bio || '',
  });
  const [goalsForm, setGoalsForm] = useState({
    dailyTarget: userProfile.dailyTarget ?? 2,
    weeklyTarget: userProfile.weeklyTarget ?? 5,
    flexibleRestDay: userProfile.flexibleRestDay !== false,
    followUpReminderDays: userProfile.followUpReminderDays ?? 7,
  });

  const handleSaveProfile = (e) => {
    e.preventDefault();
    updateUserProfile(profileForm);
  };

  const handleSaveGoals = (e) => {
    e.preventDefault();
    updateUserProfile({
      dailyTarget: Math.min(15, Math.max(1, Number(goalsForm.dailyTarget) || 2)),
      weeklyTarget: Math.min(60, Math.max(1, Number(goalsForm.weeklyTarget) || 5)),
      flexibleRestDay: Boolean(goalsForm.flexibleRestDay),
      followUpReminderDays: Math.min(30, Math.max(2, Number(goalsForm.followUpReminderDays) || 7)),
    });
  };

  return (
    <div className="space-y-5">
      {/* 1. Account & Profile */}
      <form onSubmit={handleSaveProfile}>
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="cq-section-title">Account &amp; Profile</h2>
              <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
                {isGuestMode
                  ? 'Guest Demo profile details are kept only on this browser.'
                  : 'Personal workspace profile synced with your Cloud Firestore document.'}
              </p>
            </div>
            <StorageScopeBadge scope={isGuestMode ? 'local' : 'account'} />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="set-name">Full Name</FieldLabel>
              <Input
                id="set-name"
                value={profileForm.name}
                onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>

            <div>
              <FieldLabel htmlFor="set-role">Target Role</FieldLabel>
              <Input
                id="set-role"
                value={profileForm.roleTarget}
                onChange={(e) => setProfileForm((f) => ({ ...f, roleTarget: e.target.value }))}
              />
            </div>

            <div>
              <FieldLabel htmlFor="set-location">Location Preference</FieldLabel>
              <Input
                id="set-location"
                value={profileForm.location}
                onChange={(e) => setProfileForm((f) => ({ ...f, location: e.target.value }))}
              />
            </div>

            <div>
              <FieldLabel htmlFor="set-email">Account Email</FieldLabel>
              <Input id="set-email" type="email" value={profileForm.email} disabled />
            </div>
          </div>

          <div className="mt-4">
            <FieldLabel htmlFor="set-bio">Career Focus Bio</FieldLabel>
            <Textarea
              id="set-bio"
              rows={3}
              value={profileForm.bio}
              onChange={(e) => setProfileForm((f) => ({ ...f, bio: e.target.value }))}
            />
          </div>

          <div className="mt-4 flex justify-end border-t border-[var(--cq-border)] pt-4">
            <Button type="submit" leftIcon={<Save className="h-3.5 w-3.5" />}>
              Save Profile
            </Button>
          </div>
        </Card>
      </form>

      {/* 3. Career Goals */}
      <form onSubmit={handleSaveGoals}>
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-[var(--cq-brand)] dark:text-[#C4B5FD]" />
              <div>
                <h3 className="cq-section-title">Career Goals &amp; Follow-Up Cadence</h3>
                <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
                  Directly updates Welcome Banner progress, Daily/Weekly Quests, and Streak rules.
                </p>
              </div>
            </div>
            <StorageScopeBadge scope={isGuestMode ? 'local' : 'account'} />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <FieldLabel htmlFor="goal-daily">Daily Application Goal</FieldLabel>
              <Input
                id="goal-daily"
                type="number"
                min={1}
                max={15}
                value={goalsForm.dailyTarget}
                onChange={(e) => setGoalsForm((f) => ({ ...f, dailyTarget: e.target.value }))}
              />
            </div>

            <div>
              <FieldLabel htmlFor="goal-weekly">Weekly Application Goal</FieldLabel>
              <Input
                id="goal-weekly"
                type="number"
                min={1}
                max={60}
                value={goalsForm.weeklyTarget}
                onChange={(e) => setGoalsForm((f) => ({ ...f, weeklyTarget: e.target.value }))}
              />
            </div>

            <div>
              <FieldLabel htmlFor="goal-followup">Follow-up Window (Days)</FieldLabel>
              <Input
                id="goal-followup"
                type="number"
                min={2}
                max={30}
                value={goalsForm.followUpReminderDays}
                onChange={(e) =>
                  setGoalsForm((f) => ({ ...f, followUpReminderDays: e.target.value }))
                }
              />
            </div>
          </div>

          <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/55 p-3">
            <input
              type="checkbox"
              checked={goalsForm.flexibleRestDay}
              onChange={(e) =>
                setGoalsForm((f) => ({ ...f, flexibleRestDay: e.target.checked }))
              }
              className="mt-0.5 h-4 w-4 rounded border-[var(--cq-border)] accent-[var(--cq-brand)]"
            />
            <div>
              <p className="text-xs font-semibold text-[var(--cq-text)]">
                Allow 1 flexible rest day per week without breaking streaks
              </p>
              <p className="text-[11px] text-[var(--cq-text-secondary)]">
                Encourages sustainable momentum rather than rewarding guilt or daily spam.
              </p>
            </div>
          </label>

          <div className="mt-4 flex justify-end border-t border-[var(--cq-border)] pt-4">
            <Button type="submit" leftIcon={<Save className="h-3.5 w-3.5" />}>
              Save Career Goals
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}

export function SettingsPage() {
  const {
    isGuestMode,
    resetGuestDemo,
    userProfile,
    updateUserProfile,
    applications,
    hasDemoData,
    demoCount,
    demoActionLoading,
    loadDemoData,
    removeDemoData,
    aiStatus,
    notificationPreferences,
    updateNotificationPreferences,
    exportAccountDataBundle,
    showToast,
  } = useCareerQuest();
  const { logout, exitGuestDemo } = useAuth();
  const { themeMode, setTheme } = useTheme();

  const [confirmRemoveDemoOpen, setConfirmRemoveDemoOpen] = useState(false);
  const [selectedExportCategories, setSelectedExportCategories] = useState(() =>
    EXPORT_CATEGORY_OPTIONS.map((c) => c.id)
  );
  const [includeDemoInExport, setIncludeDemoInExport] = useState(false);
  const [exportingJson, setExportingJson] = useState(false);
  const [lastExportNotice, setLastExportNotice] = useState('');

  const handleConfirmRemoveDemo = async () => {
    await removeDemoData();
    setConfirmRemoveDemoOpen(false);
  };

  const toggleExportCategory = (id) => {
    setSelectedExportCategories((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleDownloadCsv = () => {
    const csv = buildApplicationsExportCsv(applications, {
      includeDemo: isGuestMode || includeDemoInExport,
    });
    const filename = `careerquest-applications-${getTodayIso()}.csv`;
    triggerLocalFileDownload(filename, csv, 'text/csv;charset=utf-8;');
    showToast({
      title: 'Applications CSV exported',
      description: `Saved ${filename} locally with spreadsheet formula protection.`,
      tone: 'emerald',
    });
  };

  const handleDownloadJson = async () => {
    if (selectedExportCategories.length === 0) {
      showToast({
        title: 'Select at least one export category',
        tone: 'amber',
      });
      return;
    }
    setExportingJson(true);
    setLastExportNotice('');
    try {
      const bundle = await exportAccountDataBundle(selectedExportCategories, {
        includeDemo: isGuestMode || includeDemoInExport,
      });
      const filename = `careerquest-account-data-${getTodayIso()}.json`;
      triggerLocalFileDownload(
        filename,
        JSON.stringify(bundle, null, 2),
        'application/json;charset=utf-8;'
      );
      const incomplete = bundle.exportMetadata?.incompleteCollections || [];
      if (incomplete.length > 0) {
        setLastExportNotice(
          `Export completed with partial data: ${incomplete.length} collection item(s) could not be fetched.`
        );
      }
      showToast({
        title: 'Personal JSON export downloaded',
        description: `Saved ${filename} locally. Credentials, tokens, and raw PDFs excluded.`,
        tone: 'emerald',
      });
    } catch (err) {
      showToast({
        title: 'Export failed',
        description: err?.message || 'Unable to prepare account export.',
        tone: 'amber',
      });
    } finally {
      setExportingJson(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Column: Profile, Goals, Privacy & Personal Data Export */}
        <div className="space-y-5 xl:col-span-7">
          <ProfileAndGoalsForm
            key={`${userProfile.name}-${userProfile.dailyTarget}-${userProfile.weeklyTarget}`}
            userProfile={userProfile}
            updateUserProfile={updateUserProfile}
            isGuestMode={isGuestMode}
          />

          {/* 5. Privacy, Data Transparency & Export My Data */}
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-[var(--cq-brand)] dark:text-[#C4B5FD]" />
                <div>
                  <h3 className="cq-section-title">Export My Data &amp; Privacy Controls</h3>
                  <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
                    Download your personal CareerQuest records locally or review how data is stored.
                  </p>
                </div>
              </div>
              <StorageScopeBadge scope="local" />
            </div>

            <div className="mt-4 rounded-xl border border-[var(--cq-warning-border)] bg-[var(--cq-warning-soft)]/70 p-3 text-xs text-[var(--cq-warning)]">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>
                  Exported files may contain personal career details, target roles, and notes. Files are generated strictly in your browser and never transmitted externally. Passwords, auth tokens, App Check debug tokens, internal system prompts, and raw PDF bytes are always excluded.
                </p>
              </div>
            </div>

            {/* Category Checkboxes */}
            <div className="mt-4">
              <p className="text-xs font-semibold text-[var(--cq-text)]">
                Include in Structured JSON Export
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {EXPORT_CATEGORY_OPTIONS.map((cat) => {
                  const checked = selectedExportCategories.includes(cat.id);
                  return (
                    <label
                      key={cat.id}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 transition ${
                        checked
                          ? 'border-[var(--cq-brand-border)] bg-[var(--cq-brand-soft)]/35'
                          : 'border-[var(--cq-border)] bg-[var(--cq-elevated)]/40'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleExportCategory(cat.id)}
                        className="mt-0.5 h-4 w-4 rounded border-[var(--cq-border)] accent-[var(--cq-brand)]"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--cq-text)]">{cat.label}</p>
                        <p className="text-[11px] text-[var(--cq-text-secondary)]">
                          {cat.description}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>

              {hasDemoData && !isGuestMode && (
                <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-[var(--cq-text-secondary)]">
                  <input
                    type="checkbox"
                    checked={includeDemoInExport}
                    onChange={(e) => setIncludeDemoInExport(e.target.checked)}
                    className="h-4 w-4 rounded border-[var(--cq-border)] accent-[var(--cq-brand)]"
                  />
                  Include loaded sample demo applications ({demoCount}) in exported files
                </label>
              )}
            </div>

            {lastExportNotice && (
              <p className="mt-3 rounded-lg border border-[var(--cq-warning-border)] bg-[var(--cq-warning-soft)] px-3 py-2 text-xs text-[var(--cq-warning)]">
                {lastExportNotice}
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2.5 border-b border-[var(--cq-border)] pb-5">
              <Button
                type="button"
                variant="outline"
                onClick={handleDownloadCsv}
                leftIcon={<FileSpreadsheet className="h-3.5 w-3.5" />}
              >
                Export Applications (CSV)
              </Button>
              <Button
                type="button"
                variant="primary"
                loading={exportingJson}
                onClick={handleDownloadJson}
                leftIcon={<FileJson className="h-3.5 w-3.5" />}
              >
                <Download className="hidden" />
                Export Account Data (JSON)
              </Button>
            </div>

            {/* Privacy Explanations */}
            <div className="mt-4 space-y-2.5 text-xs text-[var(--cq-text-secondary)]">
              <p className="font-semibold text-[var(--cq-text)]">Privacy &amp; Data Architecture</p>
              <ul className="space-y-1.5 leading-relaxed">
                <li>
                  <strong className="text-[var(--cq-text)]">Firebase Storage:</strong> Authenticated profile, applications, conversations, saved resume findings, and gamification events are stored under your private <code className="text-[11px]">users/&#123;uid&#125;</code> Firestore paths.
                </li>
                <li>
                  <strong className="text-[var(--cq-text)]">Gemini AI Processing:</strong> Career Coach, Smart Job Import, and Resume Lab transmit only request-scoped text or uploaded PDF bytes to Firebase AI Logic when you click submit. Private notes and recruiter contacts are excluded from Coach context.
                </li>
                <li>
                  <strong className="text-[var(--cq-text)]">Resume &amp; Browser Local Data:</strong> Raw resume PDFs and raw resume text are never written to Firestore. Browser localStorage holds theme mode, user-scoped notification read state, and isolated fallback caches.
                </li>
                <li>
                  <strong className="text-[var(--cq-text)]">Guest Demo &amp; Gamification Limits:</strong> Demo mode stays strictly in <code className="text-[11px]">cq_guest_demo_*</code> keys and is never imported into new accounts. XP is personal and non-competitive without Cloud Functions.
                </li>
              </ul>

              <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/60 p-3">
                <div className="flex items-start gap-2">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--cq-text-secondary)]" />
                  <p className="text-[11px] leading-relaxed">
                    <strong className="text-[var(--cq-text)]">Full Account Deletion (Planned for Phase 10):</strong> Deleting individual applications, conversations, and resume reports is supported in-app. Deleting the entire Firebase Auth account cleanly without leaving orphaned Firestore subcollections requires server-side recursive cleanup and recent-login reauthentication, so no partial Auth-only delete button is exposed here.
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Appearance, Notification Preferences, Demo Data & About */}
        <div className="space-y-5 xl:col-span-5">
          {/* 2. Appearance */}
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="cq-section-title">Appearance</h3>
                <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
                  Choose Light, Dark, or follow your operating system theme.
                </p>
              </div>
              <StorageScopeBadge scope="local" />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {[
                { id: 'light', label: 'Light', sub: 'Soft lavender', icon: Sun, iconColor: 'text-amber-500' },
                { id: 'dark', label: 'Dark', sub: 'Low-glare', icon: Moon, iconColor: 'text-indigo-400' },
                { id: 'system', label: 'System', sub: 'Auto OS', icon: Laptop, iconColor: 'text-[var(--cq-brand)]' },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = themeMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTheme(opt.id)}
                    aria-pressed={active}
                    className={`flex flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-[var(--cq-brand)] bg-[var(--cq-brand-soft)]/50 ring-2 ring-[var(--cq-focus-ring)]'
                        : 'border-[var(--cq-border)] bg-[var(--cq-surface)] hover:bg-[var(--cq-elevated)]'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${opt.iconColor}`} />
                    <div>
                      <p className="text-xs font-bold text-[var(--cq-text)]">{opt.label}</p>
                      <p className="text-[10px] text-[var(--cq-text-secondary)]">{opt.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* 4. Notification Preferences */}
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[var(--cq-brand)] dark:text-[#C4B5FD]" />
                <div>
                  <h3 className="cq-section-title">Notification Preferences</h3>
                  <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
                    Filter in-app Notification Center categories (read state persists locally per user).
                  </p>
                </div>
              </div>
              <StorageScopeBadge scope={isGuestMode ? 'local' : 'account'} />
            </div>

            <div className="mt-4 space-y-2">
              {[
                { key: 'interviews', label: 'Upcoming Interviews', desc: 'Scheduled interview milestones' },
                { key: 'deadlines', label: 'Application Deadlines', desc: 'Closing dates on Saved roles' },
                { key: 'followUps', label: 'Due Follow-ups', desc: 'Scheduled follow-ups & 7-day check-ins' },
                { key: 'overdueFollowUps', label: 'Overdue Reminders', desc: 'Past-due follow-up alerts' },
                { key: 'achievements', label: 'Unlocked Achievements', desc: 'Newly earned milestone notices' },
              ].map((pref) => (
                <label
                  key={pref.key}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/45 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--cq-text)]">{pref.label}</p>
                    <p className="text-[11px] text-[var(--cq-text-secondary)]">{pref.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(notificationPreferences[pref.key])}
                    onChange={(e) =>
                      updateNotificationPreferences({
                        ...notificationPreferences,
                        [pref.key]: e.target.checked,
                      })
                    }
                    className="h-4 w-4 shrink-0 rounded border-[var(--cq-border)] accent-[var(--cq-brand)]"
                  />
                </label>
              ))}
            </div>
          </Card>

          {/* 6. Demo Data Management */}
          <Card className="p-5 sm:p-6">
            <h3 className="cq-section-title">Demo Data Management</h3>
            <p className="mt-0.5 text-xs text-[var(--cq-text-secondary)]">
              {isGuestMode
                ? 'You are exploring CareerQuest in isolated Guest Demo Mode.'
                : 'Load or remove optional sample applications without affecting your real tracked roles.'}
            </p>

            <div className="mt-4 space-y-2.5">
              {isGuestMode ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={resetGuestDemo}
                    leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                  >
                    Reset Demo Workspace
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    className="w-full"
                    onClick={() => exitGuestDemo({ targetAuthMode: 'register' })}
                    leftIcon={<UserPlus className="h-3.5 w-3.5" />}
                  >
                    Create Free Account
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    className="w-full"
                    onClick={() => exitGuestDemo({ targetAuthMode: 'login' })}
                    leftIcon={<LogOut className="h-3.5 w-3.5" />}
                  >
                    Exit Demo Mode
                  </Button>
                </>
              ) : (
                <>
                  {hasDemoData ? (
                    <Button
                      type="button"
                      variant="outline"
                      loading={demoActionLoading}
                      onClick={() => setConfirmRemoveDemoOpen(true)}
                      leftIcon={<Trash2 className="h-3.5 w-3.5 text-[var(--cq-warning)]" />}
                      className="w-full"
                    >
                      {demoActionLoading
                        ? 'Removing Demo Data...'
                        : `Remove Demo Data (${demoCount} sample items)`}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="secondary"
                      loading={demoActionLoading}
                      onClick={loadDemoData}
                      leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                      className="w-full"
                    >
                      {demoActionLoading ? 'Loading Demo Data...' : 'Load Sample Demo Data'}
                    </Button>
                  )}

                  <Button
                    type="button"
                    variant="danger"
                    onClick={logout}
                    leftIcon={<LogOut className="h-3.5 w-3.5" />}
                    className="w-full"
                  >
                    Sign Out
                  </Button>
                </>
              )}
            </div>
          </Card>

          {/* 7. About CareerQuest */}
          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-[var(--cq-brand)] dark:text-[#C4B5FD]" />
              <h3 className="cq-section-title">About CareerQuest</h3>
            </div>
            <p className="mt-1 text-xs text-[var(--cq-text-secondary)]">
              {APP_VERSION} · Originally created at{' '}
              <strong className="text-[var(--cq-text)]">DevFest Karachi 2026</strong>.
            </p>

            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/60 px-3 py-2 text-xs">
                <span className="inline-flex items-center gap-2 font-medium text-[var(--cq-text)]">
                  <ShieldCheck className="h-4 w-4 text-[var(--cq-success)]" />
                  Authentication Mode
                </span>
                <span className="font-semibold text-[var(--cq-text-secondary)]">
                  {isGuestMode ? 'Guest Demo (Offline)' : 'Firebase Auth'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/60 px-3 py-2 text-xs">
                <span className="inline-flex items-center gap-2 font-medium text-[var(--cq-text)]">
                  <Cloud className="h-4 w-4 text-[var(--cq-success)]" />
                  Cloud Firestore Sync
                </span>
                <span className="font-semibold text-[var(--cq-text-secondary)]">
                  {isGuestMode ? 'Disabled in Demo' : 'Real-Time'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)]/60 px-3 py-2 text-xs">
                <span className="inline-flex items-center gap-2 font-medium text-[var(--cq-text)]">
                  <Sparkles className="h-4 w-4 text-[var(--cq-brand)]" />
                  Gemini AI &amp; App Check
                </span>
                <span className="font-semibold text-[var(--cq-text-secondary)]">
                  {isGuestMode
                    ? 'Demo Samples Only'
                    : aiStatus?.state === 'verified'
                      ? `Verified (${aiStatus.model || 'Gemini'})`
                      : aiStatus?.state === 'error'
                        ? 'Attention Needed'
                        : isAppCheckConfigured
                          ? 'Configured · Unverified'
                          : 'Configured'}
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmRemoveDemoOpen}
        onClose={() => !demoActionLoading && setConfirmRemoveDemoOpen(false)}
        onConfirm={handleConfirmRemoveDemo}
        title="Remove sample demo applications?"
        message={`This will delete ${demoCount} sample demo ${
          demoCount === 1 ? 'record' : 'records'
        } from Cloud Firestore. Your real job applications will not be affected.`}
        confirmLabel="Remove Demo Data"
        tone="warning"
        loading={demoActionLoading}
      />
    </div>
  );
}
