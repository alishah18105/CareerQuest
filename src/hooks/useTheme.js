import { useEffect, useState } from 'react';
import { STORAGE_KEYS } from '../services/storageService';

function resolveEffectiveTheme(mode) {
  if (mode === 'dark') return 'dark';
  if (mode === 'light') return 'light';
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function useTheme() {
  const [themeMode, setThemeMode] = useState(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEYS.THEME);
      return saved === 'dark' || saved === 'system' ? saved : 'light';
    } catch {
      return 'light';
    }
  });

  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const effectiveTheme = themeMode === 'system' ? (systemDark ? 'dark' : 'light') : themeMode;

  useEffect(() => {
    const root = document.documentElement;
    if (effectiveTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_KEYS.THEME, themeMode);
    } catch {
      // Ignore storage errors
    }
  }, [effectiveTheme, themeMode]);

  const toggleTheme = () => {
    setThemeMode((prev) => {
      const currentEffective = resolveEffectiveTheme(prev);
      return currentEffective === 'dark' ? 'light' : 'dark';
    });
  };

  return {
    theme: effectiveTheme,
    themeMode,
    setTheme: setThemeMode,
    toggleTheme,
  };
}
