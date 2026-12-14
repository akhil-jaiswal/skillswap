import { useCallback, useEffect, useState } from 'react';
import { DATA_MODE } from '../services/apiClient.ts';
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

function resolveTabFromLocation(): ModuleTab {
  if (DATA_MODE === 'static') {
    const rawHash = window.location.hash;
    if (rawHash.startsWith('#')) {
      const hashPath = rawHash.slice(1) || '/';
      const normalized = hashPath.startsWith('/') ? hashPath : `/${hashPath}`;
      const cleaned = normalized === '/' ? '/' : normalized.replace(/\/+$/, '');
      if (PATH_TO_TAB[cleaned]) {
        return PATH_TO_TAB[cleaned];
      }
    }
  }
  return resolveTabFromPathname(window.location.pathname);
}

export function useRouteTab(): [ModuleTab, (nextTab: ModuleTab) => void] {
  const [activeTab, setActiveTab] = useState<ModuleTab>(() => resolveTabFromLocation());

  useEffect(() => {
    const onRouteChange = () => {
      setActiveTab(resolveTabFromLocation());
    };
    window.addEventListener('popstate', onRouteChange);
    window.addEventListener('hashchange', onRouteChange);
    return () => {
      window.removeEventListener('popstate', onRouteChange);
      window.removeEventListener('hashchange', onRouteChange);
    };
  }, []);

  const navigateTab = useCallback((nextTab: ModuleTab) => {
    const relative = TAB_TO_PATH[nextTab];
    if (DATA_MODE === 'static') {
      const targetHash = relative === '/' ? '#/' : `#${relative}`;
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash);
      }
      setActiveTab(nextTab);
      return;
    }

    const prefix = getBasePrefix();
    const targetPath = prefix ? `${prefix}${relative === '/' ? '/' : relative}` : relative;
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
    setActiveTab(nextTab);
  }, []);

  return [activeTab, navigateTab];
}
