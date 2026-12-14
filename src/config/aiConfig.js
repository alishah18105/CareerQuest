/**
 * Centralized Gemini AI model & request policy configuration.
 * Uses currently supported Firebase AI Logic Gemini Flash models (Gemini Developer API).
 */
export const GEMINI_AI_CONFIG = {
  primaryModel:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GEMINI_MODEL) ||
    'gemini-3.8-flash',
  fallbackModels: ['gemini-3.5-flash-lite'],
  limits: {
    maxPromptChars: 2500,
    maxHistoryTurns: 10,
    maxResumeChars: 18000,
    maxJobDescriptionChars: 10000,
    maxPdfBytes: 5 * 1024 * 1024, // 5 MB
    maxCoachOutputTokens: 2048,
    maxResumeOutputTokens: 2560,
  },
  transientRetryCount: 1,
  transientRetryDelayMs: 900,
};
