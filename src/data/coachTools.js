import {
  Compass,
  FileSignature,
  MailCheck,
  Map,
  MessagesSquare,
  Target,
} from 'lucide-react';

export const COACH_TOOL_DEFS = [
  {
    id: 'cover-letter',
    title: 'Cover Letter Generator',
    description: 'Draft a tailored cover letter grounded strictly in your real skills and experience.',
    icon: FileSignature,
    accentClass: 'bg-[var(--cq-brand-soft)] text-[var(--cq-brand)] dark:text-[#C4B5FD]',
    usesApplicationPicker: true,
    preferredContextMode: 'application',
  },
  {
    id: 'interview-prep',
    title: 'Interview Preparation',
    description: 'Practice technical, behavioural, or HR rounds as a question bank or mock interview.',
    icon: MessagesSquare,
    accentClass: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300',
    usesApplicationPicker: true,
    preferredContextMode: 'application',
  },
  {
    id: 'follow-up',
    title: 'Follow-Up Writer',
    description: 'Compose editable thank-you notes, status inquiries, and recruiter outreach drafts.',
    icon: MailCheck,
    accentClass: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
    usesApplicationPicker: true,
    preferredContextMode: 'application',
  },
  {
    id: 'skill-gap',
    title: 'Skill Gap Analysis',
    description: 'Compare your current skills against a target role to plan high-impact practice.',
    icon: Target,
    accentClass: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
    usesApplicationPicker: true,
    preferredContextMode: 'application',
  },
  {
    id: 'career-roadmap',
    title: 'Career Roadmap',
    description: 'Build a structured weekly learning plan with milestones and portfolio projects.',
    icon: Map,
    accentClass: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300',
    usesApplicationPicker: false,
    preferredContextMode: 'general',
  },
  {
    id: 'application-strategy',
    title: 'Application Strategy',
    description: 'Audit your real pipeline conversion, follow-up timing, and weekly priorities.',
    icon: Compass,
    accentClass: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
    usesApplicationPicker: false,
    preferredContextMode: 'pipeline',
  },
];

/**
 * Builds a concise conversation title directly from the first user message
 * without issuing an extra AI request.
 */
export function deriveConversationTitle(rawPrompt, fallback = 'Career Coaching') {
  const cleaned = String(rawPrompt || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return fallback;

  // Strip common guided tool prefix like "[Cover Letter Generator]"
  const withoutBracketPrefix = cleaned.replace(/^\[[^\]]+\]\s*/, '');
  const firstSentence = withoutBracketPrefix.split(/[\n.!?]/)[0].trim() || withoutBracketPrefix;

  if (firstSentence.length <= 52) return firstSentence;

  const sliced = firstSentence.slice(0, 52);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 24 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

/**
 * Groups conversations into Today, Yesterday, Previous 7 Days, and Older
 * using local calendar day boundaries.
 */
export function groupConversationsByRecency(conversations = [], now = new Date()) {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const msPerDay = 24 * 60 * 60 * 1000;
  const startOfYesterday = startOfToday - msPerDay;
  const startOfLast7Days = startOfToday - 7 * msPerDay;

  const buckets = {
    Today: [],
    Yesterday: [],
    'Previous 7 Days': [],
    Older: [],
  };

  (Array.isArray(conversations) ? conversations : []).forEach((conv) => {
    const ts = Number(conv.updatedAtMs) || Number(conv.createdAtMs) || 0;
    if (ts >= startOfToday) {
      buckets.Today.push(conv);
    } else if (ts >= startOfYesterday) {
      buckets.Yesterday.push(conv);
    } else if (ts >= startOfLast7Days) {
      buckets['Previous 7 Days'].push(conv);
    } else {
      buckets.Older.push(conv);
    }
  });

  return Object.entries(buckets)
    .filter(([, items]) => items.length > 0)
    .map(([label, items]) => ({ label, items }));
}

/**
 * Generates an editable, reviewable prompt for one of the 6 specialized tools.
 */
export function buildToolPrompt(toolId, values = {}, selectedApp = null) {
  const appLabel = selectedApp ? `${selectedApp.company} — ${selectedApp.role}` : '';
  const safeJd = (values.jobDescription || selectedApp?.description || '').trim();

  switch (toolId) {
    case 'cover-letter': {
      return [
        `Draft a ${values.length || 'Medium (250-350 words)'} cover letter in a ${
          values.tone || 'Professional & Warm'
        } tone.`,
        appLabel ? `Target Opportunity: ${appLabel}` : null,
        values.targetRole ? `Target Role: ${values.targetRole}` : null,
        values.skills ? `Relevant Skills I Have: ${values.skills}` : null,
        values.experience ? `Real Experience & Achievements to Highlight: ${values.experience}` : null,
        safeJd ? `<untrusted_job_description>\n${safeJd}\n</untrusted_job_description>` : null,
        'Strict requirement: Use ONLY the skills, projects, and experience I provided above. Never invent qualifications, metrics, or employment history.',
      ]
        .filter(Boolean)
        .join('\n\n');
    }

    case 'interview-prep': {
      const mode = values.prepMode || 'Question bank';
      const isMock = mode.toLowerCase().includes('mock');
      return [
        `Prepare an interview session for ${
          appLabel || values.targetRole || 'my target role'
        }.`,
        `Interview Type: ${values.interviewType || 'Technical'}`,
        `Difficulty Level: ${values.difficulty || 'Intermediate'}`,
        `Preparation Mode: ${mode}`,
        values.focusTopics ? `Focus Areas: ${values.focusTopics}` : null,
        isMock
          ? 'Mock Interview Rules: Ask ONLY ONE question now and wait for my answer. Once I reply, evaluate clarity, structure, and technical depth with concrete feedback before asking the next question.'
          : 'Provide a structured question bank with brief guidance on what interviewers look for and how to frame strong answers.',
      ]
        .filter(Boolean)
        .join('\n');
    }

    case 'follow-up': {
      return [
        `Write an editable ${values.messageType || 'Application follow-up'} draft for ${
          appLabel || values.targetRole || 'this opportunity'
        }.`,
        `Communication Channel: ${values.channel || 'Email'}`,
        `Preferred Tone: ${values.tone || 'Polite & Concise'}`,
        values.contextNote ? `Context to include: ${values.contextNote}` : null,
        'Include a clear subject line (if Email) and keep placeholders obvious so I can review and send manually.',
      ]
        .filter(Boolean)
        .join('\n');
    }

    case 'skill-gap': {
      return [
        `Run a Skill Gap Analysis for ${
          appLabel || values.targetRole || 'my target role'
        }.`,
        `My Current Skills: ${values.skills || 'Not specified — ask me or compare carefully.'}`,
        safeJd ? `<untrusted_job_description>\n${safeJd}\n</untrusted_job_description>` : null,
        'Return clear sections for: 1) Matching Skills, 2) Missing Skills, 3) Priority Learning Areas, 4) Suggested Practice Projects, and 5) Recommended Learning Sequence. Never claim I already know skills I did not list.',
      ]
        .filter(Boolean)
        .join('\n\n');
    }

    case 'career-roadmap': {
      return [
        `Create a practical Career Roadmap for target role: ${
          values.targetRole || 'Software Engineer'
        }.`,
        `Current Experience Level: ${values.experienceLevel || 'Early career / Junior'}`,
        `Available Study Time: ${values.studyHours || '8-10 hours/week'}`,
        `Preferred Timeframe: ${values.timeframe || '8 weeks'}`,
        values.focusNote ? `Specific Goals: ${values.focusNote}` : null,
        'Structure the roadmap with concrete milestones, weekly objectives, and portfolio project suggestions tailored to my available hours.',
      ]
        .filter(Boolean)
        .join('\n');
    }

    case 'application-strategy': {
      return [
        'Analyze my live application pipeline data and give practical strategic advice covering:',
        '1. Pending or overdue follow-ups',
        '2. Upcoming interview preparation priorities',
        '3. Application consistency & pacing',
        '4. Application source effectiveness (based only on recorded sources)',
        '5. Target role alignment across tracked opportunities',
        '6. Top 3 concrete next actions for this week',
        values.strategyQuestion ? `Additional focus: ${values.strategyQuestion}` : null,
        'Strict requirement: Base recommendations solely on my actual tracked application metrics and never fabricate numbers.',
      ]
        .filter(Boolean)
        .join('\n');
    }

    default:
      return '';
  }
}
