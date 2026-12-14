import { useCallback, useEffect, useState } from 'react';

export type ThemePreference = 'light' | 'dark' | 'system';

const THEME_STORAGE_KEY = 'skillswap_theme_preference';

function readStoredPreference(): ThemePreference {
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === 'light' || stored === 'dark' || stored === 'system') {
    return stored;
  }
  return 'light';
}

function resolveEffectiveTheme(preference: ThemePreference): 'light' | 'dark' {
  if (preference === 'dark') return 'dark';
  if (preference === 'light') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyThemeToDocument(effective: 'light' | 'dark'): void {
  const root = document.documentElement;
  root.setAttribute('data-theme', effective);
  if (effective === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

export function useTheme() {
  const [preference, setPreference] = useState<ThemePreference>(() => readStoredPreference());
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() =>
    resolveEffectiveTheme(readStoredPreference())
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const sync = () => {
      const effective = resolveEffectiveTheme(preference);
      setResolvedTheme(effective);
      applyThemeToDocument(effective);
    };

    sync();
    mediaQuery.addEventListener('change', sync);
    return () => mediaQuery.removeEventListener('change', sync);
  }, [preference]);

  const updateTheme = useCallback((next: ThemePreference) => {
    setPreference(next);
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  }, []);

  return {
    preference,
    resolvedTheme,
    setTheme: updateTheme
  };
}
