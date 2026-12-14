import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { COACH_TOOL_DEFS, buildToolPrompt } from '../../data/coachTools';
import { Button } from '../ui/Button';
import { FieldLabel, Input, Select, Textarea } from '../ui/FormField';

export function CoachWelcomeView({
  applications,
  stats,
  userProfile,
  onPopulateComposer,
  onSubmitToolPrompt,
  isBusy,
}) {
  const [selectedToolId, setSelectedToolId] = useState(null);
  const [formValues, setFormValues] = useState({
    appId: '',
    targetRole: userProfile?.roleTarget || '',
    jobDescription: '',
    skills: '',
    experience: '',
    tone: 'Professional & Warm',
    length: 'Medium (250-350 words)',
    interviewType: 'Technical',
    difficulty: 'Intermediate',
    prepMode: 'Question bank',
    focusTopics: '',
    messageType: 'Application follow-up',
    channel: 'Email',
    contextNote: '',
    experienceLevel: 'Mid-level / Early career',
    studyHours: '8-10 hours/week',
    timeframe: '8 weeks',
    focusNote: '',
    strategyQuestion: '',
  });

  const activeTool = useMemo(
    () => COACH_TOOL_DEFS.find((t) => t.id === selectedToolId) || null,
    [selectedToolId]
  );

  const selectedApp = useMemo(
    () => applications.find((a) => a.id === formValues.appId) || null,
    [applications, formValues.appId]
  );

  const updateField = (key, val) => {
    setFormValues((prev) => ({ ...prev, [key]: val }));
  };

  const handleSelectTool = (tool) => {
    setSelectedToolId(tool.id);
    if (tool.usesApplicationPicker && !formValues.appId && applications.length > 0) {
      const preferred =
        applications.find((a) => a.status === 'interview') ||
        applications.find((a) => a.status === 'applied') ||
        applications[0];
      if (preferred) {
        setFormValues((prev) => ({
          ...prev,
          appId: preferred.id,
          targetRole: preferred.role || prev.targetRole,
        }));
      }
    }
  };

  const resolveToolContext = (tool) => {
    if (tool.id === 'application-strategy') {
      return { mode: 'pipeline', appId: '' };
    }
    if (tool.usesApplicationPicker && selectedApp) {
      return { mode: 'application', appId: selectedApp.id };
    }
    return { mode: tool.preferredContextMode === 'pipeline' ? 'pipeline' : 'general', appId: '' };
  };

  const handleReviewInComposer = () => {
    if (!activeTool) return;
    const prompt = buildToolPrompt(activeTool.id, formValues, selectedApp);
    onPopulateComposer(prompt, resolveToolContext(activeTool));
  };

  const handleGenerateDirectly = (e) => {
    e.preventDefault();
    if (!activeTool || isBusy) return;
    const prompt = buildToolPrompt(activeTool.id, formValues, selectedApp);
    onSubmitToolPrompt(prompt, {
      toolId: activeTool.id,
      contextOverride: resolveToolContext(activeTool),
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col py-4 sm:py-6">
      {/* Header */}
      <div className="text-center">
        <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--cq-brand-soft)] text-[var(--cq-brand)] dark:text-[#C4B5FD]">
          <Sparkles className="h-5 w-5" />
        </div>
        <h2 className="font-display mt-3 text-xl font-bold tracking-tight text-[var(--cq-text)] sm:text-2xl">
          What&apos;s your next career step?
        </h2>
        <p className="mx-auto mt-1.5 max-w-xl text-xs leading-relaxed text-[var(--cq-text-secondary)] sm:text-sm">
          Get personalized guidance for every stage of your career journey.
        </p>
      </div>

      {/* 6 Career Tool Cards OR Active Guided Form */}
      {!activeTool ? (
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {COACH_TOOL_DEFS.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => handleSelectTool(tool)}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-4 text-left shadow-[var(--cq-shadow-xs)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--cq-brand-border)] hover:shadow-[var(--cq-shadow-hover)]"
              >
                <div>
                  <div
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${tool.accentClass}`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <h3 className="font-display mt-3 text-sm font-semibold text-[var(--cq-text)]">
                    {tool.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--cq-text-secondary)]">
                    {tool.description}
                  </p>
                </div>

                <div className="mt-3.5 inline-flex items-center gap-1 text-xs font-semibold text-[var(--cq-brand)] dark:text-[#C4B5FD]">
                  <span>Configure</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <form
          onSubmit={handleGenerateDirectly}
          className="mt-6 rounded-2xl border border-[var(--cq-border)] bg-[var(--cq-surface)] p-4 shadow-[var(--cq-shadow-card)] sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cq-border)] pb-3">
            <div className="flex items-center gap-2.5">
              <div
                className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${activeTool.accentClass}`}
              >
                <activeTool.icon className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-[var(--cq-text)]">
                  {activeTool.title}
                </h3>
                <p className="text-[11px] text-[var(--cq-text-secondary)]">
                  Review your inputs below, then insert into composer or generate directly.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedToolId(null)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--cq-border)] px-2.5 py-1 text-xs font-medium text-[var(--cq-text-secondary)] hover:bg-[var(--cq-elevated)] hover:text-[var(--cq-text)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All tools
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {activeTool.usesApplicationPicker && (
              <div className="sm:col-span-2">
                <FieldLabel htmlFor="tool-app">Tracked Application (optional)</FieldLabel>
                <Select
                  id="tool-app"
                  value={formValues.appId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    const chosen = applications.find((a) => a.id === nextId);
                    setFormValues((prev) => ({
                      ...prev,
                      appId: nextId,
                      targetRole: chosen?.role || prev.targetRole,
                    }));
                  }}
                >
                  <option value="">Manual entry / no specific tracked application</option>
                  {applications.map((app) => (
                    <option key={app.id} value={app.id}>
                      {app.company} — {app.role} ({app.status})
                    </option>
                  ))}
                </Select>
              </div>
            )}

            {/* Cover Letter Generator */}
            {activeTool.id === 'cover-letter' && (
              <>
                {!selectedApp && (
                  <div className="sm:col-span-2">
                    <FieldLabel htmlFor="cl-role">Target Role</FieldLabel>
                    <Input
                      id="cl-role"
                      value={formValues.targetRole}
                      onChange={(e) => updateField('targetRole', e.target.value)}
                      placeholder="e.g., Frontend Engineer"
                    />
                  </div>
                )}
                <div>
                  <FieldLabel htmlFor="cl-tone">Preferred Tone</FieldLabel>
                  <Select
                    id="cl-tone"
                    value={formValues.tone}
                    onChange={(e) => updateField('tone', e.target.value)}
                  >
                    <option value="Professional & Warm">Professional &amp; Warm</option>
                    <option value="Confident & Direct">Confident &amp; Direct</option>
                    <option value="Concise & Technical">Concise &amp; Technical</option>
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="cl-length">Desired Length</FieldLabel>
                  <Select
                    id="cl-length"
                    value={formValues.length}
                    onChange={(e) => updateField('length', e.target.value)}
                  >
                    <option value="Short (~180 words)">Short (~180 words)</option>
                    <option value="Medium (250-350 words)">Medium (250–350 words)</option>
                    <option value="Detailed (400+ words)">Detailed (400+ words)</option>
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <FieldLabel htmlFor="cl-skills">Your Relevant Skills</FieldLabel>
                  <Input
                    id="cl-skills"
                    value={formValues.skills}
                    onChange={(e) => updateField('skills', e.target.value)}
                    placeholder="e.g., React, TypeScript, Design Systems, Accessibility"
                  />
                </div>
                <div className="sm:col-span-2">
                  <FieldLabel htmlFor="cl-exp">Your Real Experience &amp; Highlights</FieldLabel>
                  <Textarea
                    id="cl-exp"
                    rows={3}
                    value={formValues.experience}
                    onChange={(e) => updateField('experience', e.target.value)}
                    placeholder="Summarize real projects, achievements, or years of experience (Gemini will never invent claims outside what you provide)..."
                  />
                </div>
                {!selectedApp?.description && (
                  <div className="sm:col-span-2">
                    <FieldLabel htmlFor="cl-jd">Job Description (optional)</FieldLabel>
                    <Textarea
                      id="cl-jd"
                      rows={2}
                      value={formValues.jobDescription}
                      onChange={(e) => updateField('jobDescription', e.target.value)}
                      placeholder="Paste key responsibilities from the posting..."
                    />
                  </div>
                )}
              </>
            )}

            {/* Interview Preparation */}
            {activeTool.id === 'interview-prep' && (
              <>
                <div>
                  <FieldLabel htmlFor="ip-role">Target Role</FieldLabel>
                  <Input
                    id="ip-role"
                    value={formValues.targetRole}
                    onChange={(e) => updateField('targetRole', e.target.value)}
                    placeholder="e.g., Full-Stack Engineer"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="ip-type">Interview Type</FieldLabel>
                  <Select
                    id="ip-type"
                    value={formValues.interviewType}
                    onChange={(e) => updateField('interviewType', e.target.value)}
                  >
                    <option value="Technical">Technical</option>
                    <option value="Behavioural">Behavioural</option>
                    <option value="HR">HR</option>
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="ip-diff">Difficulty</FieldLabel>
                  <Select
                    id="ip-diff"
                    value={formValues.difficulty}
                    onChange={(e) => updateField('difficulty', e.target.value)}
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="ip-mode">Preparation Mode</FieldLabel>
                  <Select
                    id="ip-mode"
                    value={formValues.prepMode}
                    onChange={(e) => updateField('prepMode', e.target.value)}
                  >
                    <option value="Question bank">Question bank</option>
                    <option value="Mock interview (one question at a time)">
                      Mock interview (1 question at a time)
                    </option>
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <FieldLabel htmlFor="ip-topics">Focus Topics (optional)</FieldLabel>
                  <Input
                    id="ip-topics"
                    value={formValues.focusTopics}
                    onChange={(e) => updateField('focusTopics', e.target.value)}
                    placeholder="e.g., React state architecture, system design, STAR stories"
                  />
                </div>
              </>
            )}

            {/* Follow-Up Writer */}
            {activeTool.id === 'follow-up' && (
              <>
                <div>
                  <FieldLabel htmlFor="fu-type">Message Type</FieldLabel>
                  <Select
                    id="fu-type"
                    value={formValues.messageType}
                    onChange={(e) => updateField('messageType', e.target.value)}
                  >
                    <option value="Application follow-up">Application follow-up</option>
                    <option value="Interview thank-you message">Interview thank-you message</option>
                    <option value="Recruiter outreach">Recruiter outreach</option>
                    <option value="Interview status inquiry">Interview status inquiry</option>
                    <option value="LinkedIn outreach">LinkedIn outreach</option>
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="fu-channel">Channel</FieldLabel>
                  <Select
                    id="fu-channel"
                    value={formValues.channel}
                    onChange={(e) => updateField('channel', e.target.value)}
                  >
                    <option value="Email">Email</option>
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="Direct Message">Direct Message</option>
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="fu-tone">Tone</FieldLabel>
                  <Select
                    id="fu-tone"
                    value={formValues.tone}
                    onChange={(e) => updateField('tone', e.target.value)}
                  >
                    <option value="Polite & Concise">Polite &amp; Concise</option>
                    <option value="Warm & Enthusiastic">Warm &amp; Enthusiastic</option>
                    <option value="Professional & Direct">Professional &amp; Direct</option>
                  </Select>
                </div>
                {!selectedApp && (
                  <div>
                    <FieldLabel htmlFor="fu-role">Company / Role</FieldLabel>
                    <Input
                      id="fu-role"
                      value={formValues.targetRole}
                      onChange={(e) => updateField('targetRole', e.target.value)}
                      placeholder="e.g., Stripe — Frontend Engineer"
                    />
                  </div>
                )}
                <div className="sm:col-span-2">
                  <FieldLabel htmlFor="fu-note">Context Note (optional)</FieldLabel>
                  <Input
                    id="fu-note"
                    value={formValues.contextNote}
                    onChange={(e) => updateField('contextNote', e.target.value)}
                    placeholder="e.g., Applied 10 days ago, or enjoyed discussing design systems yesterday"
                  />
                </div>
              </>
            )}

            {/* Skill Gap Analysis */}
            {activeTool.id === 'skill-gap' && (
              <>
                {!selectedApp && (
                  <div className="sm:col-span-2">
                    <FieldLabel htmlFor="sg-role">Target Role</FieldLabel>
                    <Input
                      id="sg-role"
                      value={formValues.targetRole}
                      onChange={(e) => updateField('targetRole', e.target.value)}
                      placeholder="e.g., Senior Frontend Engineer"
                    />
                  </div>
                )}
                <div className="sm:col-span-2">
                  <FieldLabel htmlFor="sg-skills">Your Current Skills</FieldLabel>
                  <Textarea
                    id="sg-skills"
                    rows={3}
                    value={formValues.skills}
                    onChange={(e) => updateField('skills', e.target.value)}
                    placeholder="List the languages, frameworks, tools, and domains you actually know..."
                  />
                </div>
                {!selectedApp?.description && (
                  <div className="sm:col-span-2">
                    <FieldLabel htmlFor="sg-jd">Target Job Description (optional)</FieldLabel>
                    <Textarea
                      id="sg-jd"
                      rows={2}
                      value={formValues.jobDescription}
                      onChange={(e) => updateField('jobDescription', e.target.value)}
                      placeholder="Paste requirements from a job posting..."
                    />
                  </div>
                )}
              </>
            )}

            {/* Career Roadmap */}
            {activeTool.id === 'career-roadmap' && (
              <>
                <div>
                  <FieldLabel htmlFor="cr-role">Target Role</FieldLabel>
                  <Input
                    id="cr-role"
                    value={formValues.targetRole}
                    onChange={(e) => updateField('targetRole', e.target.value)}
                    placeholder="e.g., Product Engineer"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="cr-exp">Current Experience</FieldLabel>
                  <Select
                    id="cr-exp"
                    value={formValues.experienceLevel}
                    onChange={(e) => updateField('experienceLevel', e.target.value)}
                  >
                    <option value="Student / Entry-level">Student / Entry-level</option>
                    <option value="Mid-level / Early career">Mid-level / Early career</option>
                    <option value="Experienced / Switching tracks">
                      Experienced / Switching tracks
                    </option>
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="cr-hours">Study Time Available</FieldLabel>
                  <Input
                    id="cr-hours"
                    value={formValues.studyHours}
                    onChange={(e) => updateField('studyHours', e.target.value)}
                    placeholder="e.g., 8-10 hours/week"
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="cr-time">Preferred Timeframe</FieldLabel>
                  <Select
                    id="cr-time"
                    value={formValues.timeframe}
                    onChange={(e) => updateField('timeframe', e.target.value)}
                  >
                    <option value="4 weeks">4 weeks</option>
                    <option value="8 weeks">8 weeks</option>
                    <option value="12 weeks">12 weeks</option>
                    <option value="6 months">6 months</option>
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <FieldLabel htmlFor="cr-focus">Specific Focus Areas (optional)</FieldLabel>
                  <Input
                    id="cr-focus"
                    value={formValues.focusNote}
                    onChange={(e) => updateField('focusNote', e.target.value)}
                    placeholder="e.g., Portfolio projects, testing, system design"
                  />
                </div>
              </>
            )}

            {/* Application Strategy */}
            {activeTool.id === 'application-strategy' && (
              <div className="space-y-3 sm:col-span-2">
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--cq-border)] bg-[var(--cq-elevated)] px-3 py-2 text-xs text-[var(--cq-text-secondary)]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--cq-brand)]" />
                  <span>
                    Using live Firestore metrics: <strong>{stats.total}</strong> total,{' '}
                    <strong>{stats.active}</strong> active, <strong>{stats.interviews}</strong>{' '}
                    interviews, <strong>{stats.offers}</strong> offers.
                  </span>
                </div>
                <div>
                  <FieldLabel htmlFor="as-q">Specific Question or Constraint (optional)</FieldLabel>
                  <Input
                    id="as-q"
                    value={formValues.strategyQuestion}
                    onChange={(e) => updateField('strategyQuestion', e.target.value)}
                    placeholder="e.g., Focus on converting screening calls to technical rounds"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[var(--cq-border)] pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleReviewInComposer}
              disabled={isBusy}
            >
              Review in Composer
            </Button>
            <Button type="submit" variant="primary" size="sm" loading={isBusy}>
              Generate Response
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
