import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { COMPANY_COLOR_SWATCHES, buildDemoApplications } from '../data/mockApplications';
import { db } from '../lib/firebase';
import { validateSavedResumeAnalysisPayload } from './geminiAiHelpers';

function getInitials(company) {
  return (
    company
      .trim()
      .split(/\s+/)
      .map((word) => word[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'CQ'
  );
}

function pickBrandColor(company) {
  let hash = 0;
  for (let i = 0; i < company.length; i += 1) {
    hash = company.charCodeAt(i) + ((hash << 5) - hash);
  }
  return COMPANY_COLOR_SWATCHES[Math.abs(hash) % COMPANY_COLOR_SWATCHES.length];
}

export function getUserDocRef(userId) {
  return doc(db, 'users', userId);
}

export function getApplicationsColRef(userId) {
  return collection(db, 'users', userId, 'applications');
}

export async function ensureUserProfile(user, extra = {}) {
  if (!user?.uid) return;
  const userRef = getUserDocRef(user.uid);
  const snap = await getDoc(userRef);

  const displayName = extra.name || user.displayName || user.email?.split('@')[0] || 'Job Seeker';

  if (!snap.exists()) {
    await setDoc(userRef, {
      uid: user.uid,
      name: displayName,
      initials: getInitials(displayName),
      email: user.email || '',
      photoURL: user.photoURL || '',
      roleTarget: extra.roleTarget || 'Software & Product Engineer',
      location: 'Remote / Flexible',
      bio: 'Tracking every opportunity with consistency and momentum.',
      dailyTarget: 2,
      weeklyTarget: 8,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
    });
  } else {
    await updateDoc(userRef, {
      lastLoginAt: serverTimestamp(),
      email: user.email || snap.data().email || '',
      photoURL: user.photoURL || snap.data().photoURL || '',
    });
  }
}

export function subscribeUserProfile(userId, onData, onError) {
  const userRef = getUserDocRef(userId);
  return onSnapshot(
    userRef,
    (snapshot) => {
      onData(snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function updateUserProfileDoc(userId, updates) {
  const userRef = getUserDocRef(userId);
  const cleanUpdates = { ...updates };
  if (cleanUpdates.name) {
    cleanUpdates.initials = getInitials(cleanUpdates.name);
  }
  await setDoc(
    userRef,
    {
      ...cleanUpdates,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

function normalizeTimestampMillis(value) {
  if (!value) return Date.now();
  if (typeof value.toMillis === 'function') return value.toMillis();
  if (typeof value === 'string') return new Date(value).getTime() || 0;
  return Date.now();
}

export function subscribeUserApplications(userId, onData, onError) {
  const colRef = getApplicationsColRef(userId);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));

      // Sort newest first using appliedDate then createdAt
      items.sort((a, b) => {
        const dateA = a.appliedDate || '';
        const dateB = b.appliedDate || '';
        if (dateA !== dateB) return dateB.localeCompare(dateA);
        return normalizeTimestampMillis(b.createdAt) - normalizeTimestampMillis(a.createdAt);
      });

      onData(items);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function createApplicationDoc(userId, payload) {
  const company = payload.company.trim();
  const role = payload.role.trim();
  const status = payload.status || 'applied';
  const todayIso = new Date().toISOString().slice(0, 10);

  const docData = {
    company,
    role,
    initials: getInitials(company),
    brandColor: payload.brandColor || pickBrandColor(company),
    description: (payload.description || '').trim(),
    jobUrl: (payload.jobUrl || '').trim(),
    location: (payload.location || '').trim() || 'Remote',
    arrangement: payload.arrangement || 'Remote',
    employmentType: payload.employmentType || 'Full-time',
    salary: (payload.salary || '').trim(),
    appliedDate: status === 'saved' ? (payload.appliedDate || '') : (payload.appliedDate || todayIso),
    deadlineDate: payload.deadlineDate || '',
    interviewDate: payload.interviewDate || '',
    followUpDate: payload.followUpDate || '',
    followUpCompleted: Boolean(payload.followUpCompleted),
    interviewCompleted: Boolean(payload.interviewCompleted),
    deadlineCompleted: Boolean(payload.deadlineCompleted),
    source: payload.source || 'Company Website',
    priority: payload.priority || 'Medium',
    status,
    recruiterName: (payload.recruiterName || '').trim(),
    recruiterContact: (payload.recruiterContact || '').trim(),
    notes: (payload.notes || '').trim(),
    isDemo: Boolean(payload.isDemo),
    xpModelVersion: 2,
    statusHistory: [
      {
        status,
        changedAt: new Date().toISOString(),
        note: 'Application added',
      },
    ],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const colRef = getApplicationsColRef(userId);
  const created = await addDoc(colRef, docData);
  return { id: created.id, ...docData };
}

export async function updateApplicationDoc(userId, appId, updates, options = {}) {
  const docRef = doc(db, 'users', userId, 'applications', appId);
  const payload = { ...updates, updatedAt: serverTimestamp() };

  if (payload.company) {
    payload.company = payload.company.trim();
    payload.initials = getInitials(payload.company);
    if (!payload.brandColor) {
      payload.brandColor = pickBrandColor(payload.company);
    }
  }
  if (payload.role) {
    payload.role = payload.role.trim();
  }

  if (options.previousStatus && payload.status && options.previousStatus !== payload.status) {
    const existingHistory = Array.isArray(options.existingHistory) ? options.existingHistory : [];
    payload.statusHistory = [
      ...existingHistory,
      {
        status: payload.status,
        changedAt: new Date().toISOString(),
        note: options.timelineNote || `Moved from ${options.previousStatus} to ${payload.status}`,
      },
    ];
  }

  await updateDoc(docRef, payload);
}

export async function deleteApplicationDoc(userId, appId) {
  const docRef = doc(db, 'users', userId, 'applications', appId);
  await deleteDoc(docRef);
}

export async function duplicateApplicationDoc(userId, sourceApp) {
  const copyPayload = {
    company: sourceApp.company,
    role: `${sourceApp.role} (Copy)`,
    brandColor: sourceApp.brandColor,
    description: sourceApp.description || '',
    jobUrl: sourceApp.jobUrl || '',
    location: sourceApp.location || 'Remote',
    arrangement: sourceApp.arrangement || 'Remote',
    employmentType: sourceApp.employmentType || 'Full-time',
    salary: sourceApp.salary || '',
    appliedDate: new Date().toISOString().slice(0, 10),
    deadlineDate: sourceApp.deadlineDate || '',
    interviewDate: '',
    followUpDate: '',
    source: sourceApp.source || 'Company Website',
    priority: sourceApp.priority || 'Medium',
    status: 'saved',
    recruiterName: sourceApp.recruiterName || '',
    recruiterContact: sourceApp.recruiterContact || '',
    notes: sourceApp.notes || '',
    isDemo: false,
  };
  return createApplicationDoc(userId, copyPayload);
}

export async function loadDemoApplicationsBatch(userId, existingApps = []) {
  const existingDemoKeys = new Set(
    existingApps.filter((a) => a.isDemo && a.demoKey).map((a) => a.demoKey)
  );
  const demoItems = buildDemoApplications().filter((item) => !existingDemoKeys.has(item.demoKey));

  if (demoItems.length === 0) {
    return { addedCount: 0 };
  }

  const batch = writeBatch(db);
  demoItems.forEach((item) => {
    const docRef = doc(db, 'users', userId, 'applications', item.demoKey);
    batch.set(docRef, {
      ...item,
      followUpCompleted: false,
      interviewCompleted: false,
      deadlineCompleted: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  await batch.commit();
  return { addedCount: demoItems.length };
}

export async function removeDemoApplicationsBatch(userId, existingApps = []) {
  const demoApps = existingApps.filter((app) => app.isDemo);
  if (demoApps.length === 0) {
    return { removedCount: 0 };
  }

  const batch = writeBatch(db);
  demoApps.forEach((app) => {
    const docRef = doc(db, 'users', userId, 'applications', app.id);
    batch.delete(docRef);
  });

  await batch.commit();
  return { removedCount: demoApps.length };
}

/* -------------------------------------------------------------------------- */
/*  AI Career Coach Conversations Persistence                                 */
/* -------------------------------------------------------------------------- */

export function getConversationsColRef(userId) {
  return collection(db, 'users', userId, 'conversations');
}

export function getConversationDocRef(userId, conversationId) {
  return doc(db, 'users', userId, 'conversations', conversationId);
}

export function getConversationMessagesColRef(userId, conversationId) {
  return collection(db, 'users', userId, 'conversations', conversationId, 'messages');
}

export function subscribeUserConversations(userId, onData, onError) {
  const colRef = getConversationsColRef(userId);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));

      items.sort(
        (a, b) =>
          (Number(b.updatedAtMs) || normalizeTimestampMillis(b.updatedAt)) -
          (Number(a.updatedAtMs) || normalizeTimestampMillis(a.updatedAt))
      );

      onData(items);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export function subscribeConversationMessages(userId, conversationId, onData, onError) {
  const colRef = getConversationMessagesColRef(userId, conversationId);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));

      items.sort(
        (a, b) =>
          (Number(a.createdAtMs) || normalizeTimestampMillis(a.createdAt)) -
          (Number(b.createdAtMs) || normalizeTimestampMillis(b.createdAt))
      );

      onData(items);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function createConversationDoc(
  userId,
  { title, contextMode = 'pipeline', contextAppId = '' } = {}
) {
  const cleanTitle = String(title || 'Career Coaching')
    .trim()
    .slice(0, 140) || 'Career Coaching';
  const nowMs = Date.now();

  const docData = {
    title: cleanTitle,
    contextMode: ['general', 'pipeline', 'application'].includes(contextMode)
      ? contextMode
      : 'pipeline',
    contextAppId: String(contextAppId || ''),
    messageCount: 0,
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const created = await addDoc(getConversationsColRef(userId), docData);
  return { id: created.id, ...docData };
}

export async function updateConversationDoc(userId, conversationId, updates) {
  const docRef = getConversationDocRef(userId, conversationId);
  const payload = {
    updatedAtMs: Date.now(),
    updatedAt: serverTimestamp(),
  };

  if (typeof updates.title === 'string') {
    const clean = updates.title.trim().slice(0, 140);
    if (clean) payload.title = clean;
  }
  if (updates.contextMode && ['general', 'pipeline', 'application'].includes(updates.contextMode)) {
    payload.contextMode = updates.contextMode;
  }
  if (typeof updates.contextAppId === 'string') {
    payload.contextAppId = updates.contextAppId;
  }
  if (typeof updates.messageCount === 'number' && updates.messageCount >= 0) {
    payload.messageCount = Math.floor(updates.messageCount);
  }

  await updateDoc(docRef, payload);
}

export async function addConversationMessageDoc(
  userId,
  conversationId,
  { role, content, modelUsed = '', toolId = '', nextMessageCount } = {}
) {
  const cleanContent = String(content || '').trim().slice(0, 20000);
  if (!cleanContent) return null;

  const nowMs = Date.now();
  const msgData = {
    role: role === 'assistant' ? 'assistant' : 'user',
    content: cleanContent,
    modelUsed: String(modelUsed || '').slice(0, 80),
    toolId: String(toolId || '').slice(0, 60),
    createdAtMs: nowMs,
    createdAt: serverTimestamp(),
  };

  const created = await addDoc(getConversationMessagesColRef(userId, conversationId), msgData);
  const convUpdate = {
    updatedAtMs: nowMs,
    updatedAt: serverTimestamp(),
  };
  if (typeof nextMessageCount === 'number' && nextMessageCount >= 0) {
    convUpdate.messageCount = Math.floor(nextMessageCount);
  }
  await updateDoc(getConversationDocRef(userId, conversationId), convUpdate);

  return { id: created.id, ...msgData };
}

export async function deleteConversationMessagesBatch(userId, conversationId, messageIds = []) {
  const ids = (Array.isArray(messageIds) ? messageIds : []).filter(Boolean);
  if (ids.length === 0) return;

  for (let i = 0; i < ids.length; i += 450) {
    const chunk = ids.slice(i, i + 450);
    const batch = writeBatch(db);
    chunk.forEach((msgId) => {
      batch.delete(doc(db, 'users', userId, 'conversations', conversationId, 'messages', msgId));
    });
    await batch.commit();
  }
}

export async function deleteConversationWithMessages(userId, conversationId) {
  const messagesSnap = await getDocs(getConversationMessagesColRef(userId, conversationId));
  const msgRefs = messagesSnap.docs.map((d) => d.ref);

  // Batch delete messages in safe chunks (Firestore max 500 ops/batch)
  for (let i = 0; i < msgRefs.length; i += 450) {
    const chunk = msgRefs.slice(i, i + 450);
    const batch = writeBatch(db);
    chunk.forEach((ref) => batch.delete(ref));
    await batch.commit();
  }

  await deleteDoc(getConversationDocRef(userId, conversationId));
}

export async function fetchConversationMessagesOnce(userId, conversationId) {
  const snap = await getDocs(getConversationMessagesColRef(userId, conversationId));
  const items = snap.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data(),
  }));
  items.sort(
    (a, b) =>
      (Number(a.createdAtMs) || normalizeTimestampMillis(a.createdAt)) -
      (Number(b.createdAtMs) || normalizeTimestampMillis(b.createdAt))
  );
  return items;
}

/* -------------------------------------------------------------------------- */
/*  AI Resume Lab Saved Reports Persistence                                   */
/* -------------------------------------------------------------------------- */

export function getResumeAnalysesColRef(userId) {
  return collection(db, 'users', userId, 'resumeAnalyses');
}

export function getResumeAnalysisDocRef(userId, analysisId) {
  return doc(db, 'users', userId, 'resumeAnalyses', analysisId);
}

export function subscribeUserResumeAnalyses(userId, onData, onError) {
  const colRef = getResumeAnalysesColRef(userId);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));

      items.sort(
        (a, b) =>
          (Number(b.createdAtMs) || normalizeTimestampMillis(b.createdAt)) -
          (Number(a.createdAtMs) || normalizeTimestampMillis(a.createdAt))
      );

      onData(items);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function createResumeAnalysisDoc(userId, reportPayload) {
  const sanitized = validateSavedResumeAnalysisPayload(reportPayload);
  const nowMs = Date.now();
  const docData = {
    ...sanitized,
    createdAtMs: nowMs,
    updatedAtMs: nowMs,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const created = await addDoc(getResumeAnalysesColRef(userId), docData);
  return { id: created.id, ...docData };
}

export async function renameResumeAnalysisDoc(userId, analysisId, newTitle) {
  const cleanTitle = String(newTitle || '').trim().slice(0, 140);
  if (!cleanTitle) return;
  await updateDoc(getResumeAnalysisDocRef(userId, analysisId), {
    title: cleanTitle,
    updatedAtMs: Date.now(),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteResumeAnalysisDoc(userId, analysisId) {
  await deleteDoc(getResumeAnalysisDocRef(userId, analysisId));
}

/* -------------------------------------------------------------------------- */
/*  CareerQuest Gamification Events Ledger                                    */
/* -------------------------------------------------------------------------- */

export function getGamificationEventsColRef(userId) {
  return collection(db, 'users', userId, 'gamificationEvents');
}

export function subscribeGamificationEvents(userId, onData, onError) {
  const colRef = getGamificationEventsColRef(userId);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
      items.sort(
        (a, b) =>
          (Number(b.createdAtMs) || normalizeTimestampMillis(b.createdAt)) -
          (Number(a.createdAtMs) || normalizeTimestampMillis(a.createdAt))
      );
      onData(items);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function recordGamificationEventDoc(
  userId,
  { eventId, type, source = 'auto', dateIso, title, xp = 0, questKey = '', referenceLabel = '' }
) {
  const cleanId = String(eventId || '')
    .trim()
    .replace(/[^a-zA-Z0-9:_-]/g, '_')
    .slice(0, 120);
  if (!cleanId) return null;

  const docRef = doc(db, 'users', userId, 'gamificationEvents', cleanId);
  const existing = await getDoc(docRef);
  if (existing.exists()) {
    return { id: existing.id, ...existing.data(), alreadyExisted: true };
  }

  const payload = {
    eventId: cleanId,
    type,
    source: source === 'manual' ? 'manual' : 'auto',
    dateIso: String(dateIso || new Date().toISOString().slice(0, 10)).slice(0, 10),
    title: String(title || 'Career activity').trim().slice(0, 140),
    xp: Math.max(0, Math.floor(Number(xp) || 0)),
    questKey: String(questKey || '').slice(0, 120),
    referenceLabel: String(referenceLabel || '').slice(0, 120),
    createdAtMs: Date.now(),
    createdAt: serverTimestamp(),
  };

  await setDoc(docRef, payload);
  return { id: cleanId, ...payload };
}
