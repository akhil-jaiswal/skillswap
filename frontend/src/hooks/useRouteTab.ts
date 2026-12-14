import { useCallback, useEffect, useState } from 'react';
import type { ModuleTab } from '../types/skillswap.ts';

const PATH_TO_TAB: Record<string, ModuleTab> = {
  '/': 'dashboard',
  '/dashboard': 'dashboard',
  '/overview': 'dashboard',
  '/marketplace': 'marketplace',
  '/booking': 'booking',
  '/wallet': 'wallet',
  '/sessions': 'sessions',
  '/mentor': 'mentor'
};

const TAB_TO_PATH: Record<ModuleTab, string> = {
  dashboard: '/',
  marketplace: '/marketplace',
  booking: '/booking',
  wallet: '/wallet',
  sessions: '/sessions',
  mentor: '/mentor'
};

function getBasePrefix(): string {
  const base = import.meta.env.BASE_URL || '/';
  if (base === './' || base === '/') return '';
  return base.replace(/\/+$/, '');
}

function stripBasePrefix(pathname: string): string {
  const prefix = getBasePrefix();
  if (prefix && pathname.startsWith(prefix)) {
    const stripped = pathname.slice(prefix.length);
    return stripped.length > 0 ? stripped : '/';
  }
  return pathname;
}

function resolveTabFromPathname(pathname: string): ModuleTab {
  const relative = stripBasePrefix(pathname);
  const normalized = relative === '/' ? '/' : relative.replace(/\/+$/, '');
  return PATH_TO_TAB[normalized] ?? 'dashboard';
}

export function useRouteTab(): [ModuleTab, (nextTab: ModuleTab) => void] {
  const [activeTab, setActiveTab] = useState<ModuleTab>(() =>
    resolveTabFromPathname(window.location.pathname)
  );

  useEffect(() => {
    const onPopState = () => {
      setActiveTab(resolveTabFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTab = useCallback((nextTab: ModuleTab) => {
    const prefix = getBasePrefix();
    const relative = TAB_TO_PATH[nextTab];
    const targetPath = prefix ? `${prefix}${relative === '/' ? '/' : relative}` : relative;
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
    setActiveTab(nextTab);
  }, []);

  return [activeTab, navigateTab];
}
