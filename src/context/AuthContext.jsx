import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import { auth, googleProvider } from '../lib/firebase';
import { ensureUserProfile } from '../services/firestoreService';
import {
  clearGuestWorkspaceStorage,
  isGuestDemoStoredActive,
  setGuestDemoStoredActive,
} from '../services/guestDemoService';
import { AuthContext } from './authStore';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isGuestMode, setIsGuestMode] = useState(() => isGuestDemoStoredActive());
  const [authPreferredMode, setAuthPreferredMode] = useState('login'); // 'login' | 'register'

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        setIsGuestMode(false);
        setGuestDemoStoredActive(false);
      }
      setAuthLoading(false);
      if (firebaseUser) {
        try {
          await ensureUserProfile(firebaseUser);
        } catch {
          // Firestore rules might not yet be deployed; profile sync handles gracefully
        }
      }
    });

    return () => unsubscribe();
  }, []);

  const enterGuestDemo = useCallback(() => {
    setGuestDemoStoredActive(true);
    setIsGuestMode(true);
  }, []);

  const exitGuestDemo = useCallback(({ targetAuthMode = 'login', clearDemoStorage = false } = {}) => {
    setGuestDemoStoredActive(false);
    if (clearDemoStorage) {
      clearGuestWorkspaceStorage();
    }
    setAuthPreferredMode(targetAuthMode);
    setIsGuestMode(false);
  }, []);

  const signInWithEmail = useCallback(async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    await ensureUserProfile(cred.user);
    return cred.user;
  }, []);

  const registerWithEmail = useCallback(async ({ name, email, password, roleTarget }) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name?.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    await ensureUserProfile(cred.user, {
      name: name?.trim(),
      roleTarget: roleTarget?.trim(),
    });
    return cred.user;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    await ensureUserProfile(cred.user);
    return cred.user;
  }, []);

  const resetPassword = useCallback(async (email) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const logout = useCallback(async () => {
    setGuestDemoStoredActive(false);
    setIsGuestMode(false);
    setAuthPreferredMode('login');
    await signOut(auth);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        isGuestMode: Boolean(!user && isGuestMode),
        authPreferredMode,
        setAuthPreferredMode,
        enterGuestDemo,
        exitGuestDemo,
        signInWithEmail,
        registerWithEmail,
        signInWithGoogle,
        resetPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
