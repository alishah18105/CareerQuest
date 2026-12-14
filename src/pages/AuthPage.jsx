import { motion } from 'framer-motion';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Moon,
  Sparkles,
  Sun,
  TrendingUp,
  User,
} from 'lucide-react';
import { useState } from 'react';
import { CareerQuestLogo } from '../components/brand/CareerQuestLogo';
import { Button } from '../components/ui/Button';
import { FieldLabel, Input } from '../components/ui/FormField';
import { mapAuthError } from '../context/authStore';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

const PREVIEW_ROWS = [
  {
    company: 'Stripe',
    initials: 'ST',
    role: 'Frontend Engineer, Checkout',
    stage: 'Interview',
    badgeClass:
      'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30',
  },
  {
    company: 'Linear',
    initials: 'LN',
    role: 'Product Engineer',
    stage: 'Offer',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  },
  {
    company: 'Vercel',
    initials: 'VC',
    role: 'Design Engineer, DX',
    stage: 'Applied',
    badgeClass:
      'bg-[#EEE9FF] text-[#4325B8] border-[#D8CEFF] dark:bg-[#9678FF]/15 dark:text-[#C4B5FD] dark:border-[#9678FF]/30',
  },
];

function MiniDashboardPreview() {
  return (
    <div
      aria-hidden="true"
      className="rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-4 shadow-[var(--cq-shadow-card)]"
    >
      {/* Window Header */}
      <div className="flex items-center justify-between border-b border-[var(--cq-border)] pb-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[var(--cq-brand)]" />
          <span className="text-[11px] font-semibold text-[var(--cq-text)]">
            Pipeline Snapshot
          </span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--cq-brand-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--cq-brand-deep)] dark:text-[#C4B5FD]">
          <Sparkles className="h-2.5 w-2.5" />
          Momentum Builder
        </span>
      </div>

      {/* Mini KPI Strip */}
      <div className="mt-3 grid grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] p-2.5">
          <p className="text-[10px] text-[var(--cq-text-secondary)]">Active Roles</p>
          <p className="font-display mt-0.5 text-lg font-bold tabular-nums text-[var(--cq-text)]">
            18
          </p>
        </div>
        <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] p-2.5">
          <p className="text-[10px] text-[var(--cq-text-secondary)]">Interviews</p>
          <p className="font-display mt-0.5 text-lg font-bold tabular-nums text-[var(--cq-brand)] dark:text-[var(--cq-brand-deep)]">
            5
          </p>
        </div>
        <div className="rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] p-2.5">
          <p className="text-[10px] text-[var(--cq-text-secondary)]">Response Rate</p>
          <div className="mt-0.5 flex items-baseline gap-1">
            <p className="font-display text-lg font-bold tabular-nums text-[var(--cq-success)]">
              67%
            </p>
            <TrendingUp className="h-3 w-3 text-[var(--cq-success)]" />
          </div>
        </div>
      </div>

      {/* Mini Pipeline Progress */}
      <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--cq-elevated)]">
        <div className="w-[16%] bg-slate-400" />
        <div className="w-[34%] bg-[#6D4AFF]" />
        <div className="w-[20%] bg-amber-500" />
        <div className="w-[20%] bg-violet-500" />
        <div className="w-[10%] bg-emerald-500" />
      </div>

      {/* Sample Role Rows */}
      <div className="mt-3 space-y-2">
        {PREVIEW_ROWS.map((row) => (
          <div
            key={row.company}
            className="flex items-center justify-between rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] px-3 py-2"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--cq-brand-soft)] text-[10px] font-bold text-[var(--cq-brand-deep)] dark:text-[#C4B5FD]">
                {row.initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold text-[var(--cq-text)]">
                  {row.company}
                </p>
                <p className="truncate text-[10px] text-[var(--cq-text-secondary)]">{row.role}</p>
              </div>
            </div>
            <span
              className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${row.badgeClass}`}
            >
              {row.stage}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AuthPage() {
  const {
    signInWithEmail,
    registerWithEmail,
    signInWithGoogle,
    resetPassword,
    enterGuestDemo,
    authPreferredMode,
  } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [mode, setMode] = useState(() => authPreferredMode || 'login'); // 'login' | 'register' | 'reset'
  const [name, setName] = useState('');
  const [roleTarget, setRoleTarget] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    if (mode !== 'reset' && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'register' && !name.trim()) {
      setError('Please enter your full name.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
      } else if (mode === 'register') {
        await registerWithEmail({ name, email, password, roleTarget });
      } else {
        await resetPassword(email);
        setInfoMessage('Password reset email sent. Check your inbox to continue.');
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setInfoMessage('');
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-[var(--cq-bg)] text-[var(--cq-text)] lg:flex-row">
      {/* Top-right theme toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        className="fixed top-4 right-4 z-30 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--cq-border)] bg-[var(--cq-surface)] text-[var(--cq-text-secondary)] shadow-[var(--cq-shadow-xs)] transition hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
      >
        {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
      </button>

      {/* Left Brand Showcase */}
      <div className="relative hidden flex-1 flex-col justify-between overflow-hidden border-r border-[var(--cq-border)] bg-[var(--cq-surface)] p-10 xl:p-14 lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -left-28 h-80 w-80 rounded-full opacity-60 blur-3xl"
          style={{ background: 'var(--cq-brand-soft)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 -bottom-24 h-72 w-72 rounded-full opacity-45 blur-3xl"
          style={{ background: 'var(--cq-brand-soft)' }}
        />

        <div className="relative">
          <CareerQuestLogo variant="auth" showTagline />
        </div>

        <div className="relative my-8 max-w-lg space-y-6">
          <div className="space-y-3">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--cq-text)] xl:text-[34px] xl:leading-[1.18]">
              Your career. Your next chapter.
            </h1>
            <p className="text-sm leading-relaxed text-[var(--cq-text-secondary)]">
              Stay organized through every stage of the job hunt. Track applications visually,
              maintain steady career momentum, and prepare smarter with intelligent guidance.
            </p>
          </div>

          <MiniDashboardPreview />
        </div>

        <p className="relative text-xs text-[var(--cq-text-secondary)]">
          CareerQuest · Originated at{' '}
          <span className="font-semibold text-[var(--cq-text)]">DevFest Karachi 2026</span>
        </p>
      </div>

      {/* Right Authentication Form */}
      <div className="flex flex-1 flex-col items-center justify-center p-5 sm:p-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="w-full max-w-md rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-6 shadow-[var(--cq-shadow-card)] sm:p-8"
        >
          {/* Mobile Brand Header */}
          <div className="mb-6 lg:hidden">
            <CareerQuestLogo variant="full" showTagline />
          </div>

          <div className="mb-6">
            <h2 className="font-display text-xl font-bold tracking-tight text-[var(--cq-text)]">
              {mode === 'login'
                ? 'Welcome back'
                : mode === 'register'
                  ? 'Create your workspace'
                  : 'Reset your password'}
            </h2>
            <p className="mt-1 text-xs text-[var(--cq-text-secondary)]">
              {mode === 'login'
                ? 'Sign in to access your synced pipeline, reminders, and analytics.'
                : mode === 'register'
                  ? 'Set up your personal CareerQuest workspace in seconds.'
                  : 'Enter your account email and we will send a password reset link.'}
            </p>
          </div>

          {/* Mode Tabs */}
          {mode !== 'reset' && (
            <div className="mb-5 grid grid-cols-2 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setInfoMessage('');
                }}
                className={`h-8 rounded-lg text-xs font-semibold transition ${
                  mode === 'login'
                    ? 'bg-[var(--cq-surface)] text-[var(--cq-brand-deep)] shadow-[var(--cq-shadow-xs)] dark:text-[#DDD6FE]'
                    : 'text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                  setInfoMessage('');
                }}
                className={`h-8 rounded-lg text-xs font-semibold transition ${
                  mode === 'register'
                    ? 'bg-[var(--cq-surface)] text-[var(--cq-brand-deep)] shadow-[var(--cq-shadow-xs)] dark:text-[#DDD6FE]'
                    : 'text-[var(--cq-text-secondary)] hover:text-[var(--cq-text)]'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-[var(--cq-error-border)] bg-[var(--cq-error-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--cq-error)]"
            >
              {error}
            </div>
          )}

          {infoMessage && (
            <div
              role="status"
              className="mb-4 rounded-xl border border-[var(--cq-success-border)] bg-[var(--cq-success-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--cq-success)]"
            >
              {infoMessage}
            </div>
          )}

          {mode !== 'reset' && (
            <>
              <Button
                variant="outline"
                size="lg"
                onClick={handleGoogle}
                disabled={submitting}
                leftIcon={<GoogleGlyph />}
                className="w-full"
              >
                Continue with Google
              </Button>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-[var(--cq-border)]" />
                <span className="text-[11px] font-medium text-[var(--cq-text-muted)]">
                  or continue with email
                </span>
                <div className="h-px flex-1 bg-[var(--cq-border)]" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div>
                  <FieldLabel htmlFor="auth-name" required>
                    Full Name
                  </FieldLabel>
                  <Input
                    id="auth-name"
                    type="text"
                    icon={<User className="h-3.5 w-3.5" />}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Ayaan Siddiqui"
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="auth-role">
                    Target Role{' '}
                    <span className="font-normal text-[var(--cq-text-muted)]">(optional)</span>
                  </FieldLabel>
                  <Input
                    id="auth-role"
                    type="text"
                    value={roleTarget}
                    onChange={(e) => setRoleTarget(e.target.value)}
                    placeholder="e.g., Frontend Engineer"
                  />
                </div>
              </>
            )}

            <div>
              <FieldLabel htmlFor="auth-email" required>
                Email Address
              </FieldLabel>
              <Input
                id="auth-email"
                type="email"
                icon={<Mail className="h-3.5 w-3.5" />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="auth-password"
                    className="text-xs font-medium text-[var(--cq-text)]"
                  >
                    Password
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setError('');
                        setInfoMessage('');
                      }}
                      className="text-[11px] font-semibold text-[var(--cq-brand)] hover:underline dark:text-[var(--cq-brand-deep)]"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--cq-text-muted)]" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    className="h-9 w-full rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] pr-9 pl-9 text-xs text-[var(--cq-text)] placeholder:text-[var(--cq-text-muted)] outline-none transition-colors duration-150 focus:border-[var(--cq-brand)] focus:bg-[var(--cq-surface)] focus:ring-2 focus:ring-[var(--cq-focus-ring)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-0.5 text-[var(--cq-text-muted)] hover:text-[var(--cq-text)]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              rightIcon={!submitting ? <ArrowRight className="h-3.5 w-3.5" /> : null}
              className="mt-2 w-full"
            >
              {mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                  ? 'Create Account'
                  : 'Send Reset Link'}
            </Button>
          </form>

          {mode === 'reset' && (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setInfoMessage('');
              }}
              className="mt-4 block w-full text-center text-xs font-semibold text-[var(--cq-brand)] hover:underline dark:text-[var(--cq-brand-deep)]"
            >
              Back to Sign In
            </button>
          )}

          {mode !== 'reset' && (
            <div className="mt-5 border-t border-[var(--cq-border)] pt-4">
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={enterGuestDemo}
                leftIcon={<Sparkles className="h-3.5 w-3.5 text-[var(--cq-brand)] dark:text-[#C4B5FD]" />}
                className="w-full"
              >
                Explore Interactive Demo
              </Button>
              <p className="mt-2 text-center text-[11px] leading-relaxed text-[var(--cq-text-secondary)]">
                Preview the dashboard, Kanban, analytics, calendar, and sample AI tools without creating an account.
              </p>
            </div>
          )}
        </motion.div>

        <p className="mt-6 text-center text-[11px] text-[var(--cq-text-secondary)] lg:hidden">
          CareerQuest · Originated at DevFest Karachi 2026
        </p>
      </div>
    </div>
  );
}
