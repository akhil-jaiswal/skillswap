import { useCallback, useEffect, useState } from 'react';
import type { ModuleTab } from '../types/skillswap.ts';

const PATH_TO_TAB: Record<string, ModuleTab> = {
  '/': 'dashboard',
  '/dashboard': 'dashboard',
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

function resolveTabFromPathname(pathname: string): ModuleTab {
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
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
    const targetPath = TAB_TO_PATH[nextTab];
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
    setActiveTab(nextTab);
  }, []);

  return [activeTab, navigateTab];
}
