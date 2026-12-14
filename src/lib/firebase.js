import { getAI, GoogleAIBackend } from 'firebase/ai';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
} from 'firebase/app-check';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const recaptchaEnterpriseSiteKey = import.meta.env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY;

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

export const isAppCheckConfigured = Boolean(recaptchaEnterpriseSiteKey);

// Singleton store prevents duplicate initialization across Vite HMR reloads
const GLOBAL_KEY = '__careerquestFirebaseServices';
const cached = globalThis[GLOBAL_KEY] || {};

// 1. Initialize Firebase app once
const app = cached.app || (getApps().length > 0 ? getApp() : initializeApp(firebaseConfig));

// 2. Localhost-only App Check debug mode (completely excluded from production builds)
if (import.meta.env.DEV && typeof window !== 'undefined') {
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') {
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
}

// 3. Initialize App Check with reCAPTCHA Enterprise BEFORE Firebase AI Logic
let appCheckInstance = cached.appCheck || null;
if (!appCheckInstance && typeof window !== 'undefined' && recaptchaEnterpriseSiteKey) {
  try {
    appCheckInstance = initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(recaptchaEnterpriseSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    if (import.meta.env.DEV) {
      console.error('[CareerQuest App Check Init Error]', err);
    }
  }
}

// 4. Initialize Firebase AI Logic SDK AFTER App Check
const aiInstance =
  cached.ai ||
  getAI(app, {
    backend: new GoogleAIBackend(),
  });

// 5. Initialize Auth & Firestore
const authInstance = cached.auth || getAuth(app);
if (!cached.auth) {
  setPersistence(authInstance, browserLocalPersistence).catch(() => {
    // Fallback safely in restricted browser environments
  });
}

const dbInstance = cached.db || getFirestore(app);
const googleProviderInstance = cached.googleProvider || new GoogleAuthProvider();
if (!cached.googleProvider) {
  googleProviderInstance.setCustomParameters({ prompt: 'select_account' });
}

if (!cached.analyticsInitialized && typeof window !== 'undefined' && firebaseConfig.measurementId) {
  isSupported()
    .then((supported) => {
      if (supported) {
        globalThis[GLOBAL_KEY].analytics = getAnalytics(app);
      }
    })
    .catch(() => {
      // Analytics optional
    });
}

globalThis[GLOBAL_KEY] = {
  app,
  appCheck: appCheckInstance,
  ai: aiInstance,
  auth: authInstance,
  db: dbInstance,
  googleProvider: googleProviderInstance,
  analytics: cached.analytics || null,
  analyticsInitialized: true,
};

export const appCheck = appCheckInstance;
export const ai = aiInstance;
export const auth = authInstance;
export const db = dbInstance;
export const googleProvider = googleProviderInstance;

export function getFirebaseAnalytics() {
  return globalThis[GLOBAL_KEY]?.analytics || null;
}

export default app;
