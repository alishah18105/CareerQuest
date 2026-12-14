export const COACH_SUGGESTED_PROMPTS = [
  'Review my current application pipeline and recommend my top 3 priorities for this week.',
  'Help me prepare for an upcoming technical & behavioral interview based on my active roles.',
  'Draft a tailored, concise cover letter for my highest-priority application.',
  'Identify key skill gaps across my target roles and suggest a 2-week improvement plan.',
  'Draft polite follow-up emails for any applications that have been waiting for a response.',
];

export function createCoachWelcomeMessage(name = 'there') {
  return {
    id: 'msg-welcome',
    role: 'assistant',
    isWelcome: true,
    timestamp: 'Ready',
    content: `Hi **${name}** — I'm your **CareerQuest AI Career Coach**, powered by Gemini via Firebase AI Logic.\n\nI have context on your live Firestore pipeline, interviews, and follow-up dates. Ask me for:\n- **Personalized career & application strategy** based on your current conversion rates\n- **Technical & behavioral interview prep** tailored to specific companies\n- **Cover letters & follow-up drafts** grounded in your notes\n- **Skill gap plans** for your target roles`,
  };
}
