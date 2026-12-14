import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BookOpenCheck,
  Coins,
  Compass,
  Cpu,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  MapPin,
  Monitor,
  Moon,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Sun,
  Wallet,
  X
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ThemePreference } from '../hooks/useTheme.ts';
import { DATA_MODE } from '../services/apiClient.ts';
import type { Member, ModuleTab, WorkspaceState } from '../types/skillswap.ts';
import { AmbientScene } from './AmbientScene.tsx';
import {
  AnimatedNumber,
  useMotionPreferences,
  type MotionMode
} from './MotionPrimitives.tsx';

interface AppShellProps {
  activeTab: ModuleTab;
  onSelectTab: (tab: ModuleTab) => void;
  workspace: WorkspaceState | null;
  members: Member[];
  activeMember: Member | null;
  onSwitchMember: (memberId: string) => void;
  workspaceToken: string;
  onResetWorkspace: () => Promise<boolean> | void;
  onReloadWorkspace: () => void;
  mutating: boolean;
  themePreference: ThemePreference;
  onChangeTheme: (pref: ThemePreference) => void;
  animateIntro: boolean;
  onOpenDemoGuide: () => void;
  onOpenTechInfo: () => void;
  onStartWalkthrough: () => void;
  children: ReactNode;
}

const CORE_NAV_ITEMS: {
  id: ModuleTab;
  label: string;
  shortLabel: string;
  icon: typeof Compass;
}[] = [
  { id: 'dashboard', label: 'Overview', shortLabel: 'Overview', icon: LayoutDashboard },
  { id: 'marketplace', label: 'Marketplace', shortLabel: 'Market', icon: Compass },
  { id: 'wallet', label: 'Credit Wallet', shortLabel: 'Wallet', icon: Wallet },
  { id: 'sessions', label: 'My Sessions', shortLabel: 'Sessions', icon: BookOpenCheck },
  { id: 'mentor', label: 'Mentor Desk', shortLabel: 'Mentor', icon: GraduationCap }
];

const PAGE_TITLES: Record<ModuleTab, string> = {
  dashboard: 'Overview',
  marketplace: 'Marketplace',
  booking: 'Session Booking',
  wallet: 'Credit Wallet',
  sessions: 'My Sessions',
  mentor: 'Mentor Desk'
};

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light theme', icon: Sun },
  { value: 'dark', label: 'Dark theme', icon: Moon },
  { value: 'system', label: 'System theme', icon: Monitor }
];

const SIDEBAR_COLLAPSE_KEY = 'skillswap_sidebar_collapsed';

export function AppShell({
  activeTab,
  onSelectTab,
  members,
  activeMember,
  onSwitchMember,
  workspaceToken,
  onResetWorkspace,
  onReloadWorkspace,
  mutating,
  themePreference,
  onChangeTheme,
  animateIntro,
  onOpenDemoGuide,
  onOpenTechInfo,
  onStartWalkthrough,
  children
}: AppShellProps) {
  const { motionMode, setMotionMode, reducedMotion } = useMotionPreferences();
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [overflowOpen, setOverflowOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const prevHeaderWalletRef = useRef<{ id: string | null; credits: number }>({
    id: activeMember?.id ?? null,
    credits: activeMember?.availableCredits ?? 0
  });
  const [creditPulse, setCreditPulse] = useState(false);

  useEffect(() => {
    if (!activeMember) return;
    const prev = prevHeaderWalletRef.current;
    if (prev.id === activeMember.id && prev.credits !== activeMember.availableCredits) {
      setCreditPulse(true);
      const timer = window.setTimeout(() => setCreditPulse(false), 1200);
      prevHeaderWalletRef.current = {
        id: activeMember.id,
        credits: activeMember.availableCredits
      };
      return () => window.clearTimeout(timer);
    }
    prevHeaderWalletRef.current = {
      id: activeMember.id,
      credits: activeMember.availableCredits
    };
  }, [activeMember]);

  const overflowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_COLLAPSE_KEY, String(sidebarCollapsed));
    } catch {
      // Ignore storage failures
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    if (!overflowOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (overflowRef.current && !overflowRef.current.contains(e.target as Node)) {
        setOverflowOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOverflowOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [overflowOpen]);

  useEffect(() => {
    if (!confirmResetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmResetOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmResetOpen]);

  const shouldShellIntro = animateIntro && !reducedMotion;

  return (
    <div className="relative min-h-screen text-[var(--ss-ink-primary)] flex transition-colors duration-150">
      <AmbientScene />

      {/* Compact Collapsible Desktop Left Sidebar (sticky, zero mobile padding lag) */}
      <motion.aside
        initial={shouldShellIntro ? { opacity: 0, x: -12 } : false}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.32, delay: shouldShellIntro ? 0.08 : 0, ease: [0.22, 1, 0.36, 1] }}
        data-testid="desktop-sidebar"
        data-collapsed={sidebarCollapsed ? 'true' : 'false'}
        className={`hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen shrink-0 ss-glass-elevated border-r border-[var(--ss-border-subtle)] z-40 transition-[width] duration-150 ${
          sidebarCollapsed ? 'lg:w-[74px]' : 'lg:w-60'
        }`}
      >
        <div
          className={`px-3.5 py-4 border-b border-[var(--ss-border-subtle)] flex items-center ${
            sidebarCollapsed ? 'justify-center' : 'justify-between'
          } gap-2`}
        >
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
            title="SkillSwap Overview"
          >
            <div className="w-9 h-9 rounded-xl ss-cta-glow flex items-center justify-center shrink-0">
              <Coins className="w-4 h-4" />
            </div>
            {!sidebarCollapsed && (
              <span className="text-lg font-extrabold tracking-tight font-display truncate">
                SkillSwap
              </span>
            )}
          </button>

          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              aria-expanded={true}
              data-testid="sidebar-collapse-btn"
              className="p-1.5 rounded-lg text-[var(--ss-ink-secondary)] hover:bg-[var(--ss-bg-muted)] hover:text-[var(--ss-ink-primary)] cursor-pointer shrink-0"
              title="Collapse sidebar to icon rail"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        <nav aria-label="Primary navigation" className="flex-1 px-2.5 py-4 space-y-1.5">
          {CORE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isCurrent =
              activeTab === item.id || (activeTab === 'booking' && item.id === 'marketplace');
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`nav-${item.id}`}
                onClick={() => onSelectTab(item.id)}
                title={item.label}
                aria-label={item.label}
                aria-current={isCurrent ? 'page' : undefined}
                className={`relative w-full flex items-center ${
                  sidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
                } py-2.5 rounded-xl text-sm font-semibold transition duration-150 cursor-pointer ${
                  isCurrent
                    ? 'text-[var(--ss-ink-primary)]'
                    : 'text-[var(--ss-ink-secondary)] hover:bg-[var(--ss-bg-muted)] hover:text-[var(--ss-ink-primary)]'
                }`}
              >
                {isCurrent && (
                  <motion.span
                    layoutId={reducedMotion ? undefined : 'sidebar-active-pill'}
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl bg-[var(--ss-bg-accent-soft)] border border-[var(--ss-border-strong)] z-0"
                  />
                )}
                <Icon
                  className={`relative z-10 w-4 h-4 shrink-0 ${
                    isCurrent ? 'text-[var(--ss-accent-cyan)]' : 'text-[var(--ss-ink-secondary)]'
                  }`}
                />
                {!sidebarCollapsed && <span className="relative z-10 truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {sidebarCollapsed && (
          <div className="p-2.5 border-t border-[var(--ss-border-subtle)] flex justify-center">
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              aria-expanded={false}
              data-testid="sidebar-collapse-btn"
              className="p-2 rounded-xl text-[var(--ss-ink-secondary)] hover:bg-[var(--ss-bg-muted)] hover:text-[var(--ss-ink-primary)] cursor-pointer"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}
      </motion.aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        {/* Minimal Sticky Top Header */}
        <motion.header
          initial={shouldShellIntro ? { opacity: 0, y: -10 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: shouldShellIntro ? 0.1 : 0 }}
          className="sticky top-0 z-[var(--ss-z-sticky)] ss-glass border-b border-[var(--ss-border-subtle)]"
        >
          <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap md:flex-nowrap items-center justify-between gap-2">
            {/* Left: Page Title + Roll Number */}
            <div className="order-1 flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => onSelectTab('dashboard')}
                className="lg:hidden w-8 h-8 rounded-lg ss-cta-glow flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="SkillSwap Overview"
              >
                <Coins className="w-4 h-4" />
              </button>

              <span className="text-sm sm:text-base font-extrabold font-display tracking-tight text-[var(--ss-ink-primary)] truncate">
                {PAGE_TITLES[activeTab]}
              </span>

              <span
                data-testid="roll-no-badge"
                className="inline-flex items-center rounded-full bg-[var(--ss-bg-accent-soft)] border border-[var(--ss-border-strong)] text-[var(--ss-accent-cyan)] px-2.5 py-0.5 text-[11px] sm:text-xs font-bold font-mono tracking-wide whitespace-nowrap shrink-0"
              >
                Roll No: 2601010023
              </span>
            </div>

            {/* Right Primary Controls: Theme Toggle + Overflow Menu */}
            <div className="order-2 md:order-3 flex items-center gap-1.5 shrink-0">
              {/* Desktop/Tablet 3-Mode Theme Switcher */}
              <div
                role="group"
                aria-label="Theme switcher"
                className="hidden sm:inline-flex items-center rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] p-0.5"
              >
                {THEME_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = themePreference === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangeTheme(opt.value)}
                      aria-label={opt.label}
                      aria-pressed={active}
                      title={opt.label}
                      className={`p-1.5 rounded-lg transition cursor-pointer ${
                        active
                          ? 'ss-cta-glow'
                          : 'text-[var(--ss-ink-secondary)] hover:text-[var(--ss-ink-primary)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
              </div>

              {/* Mobile Compact Single-Button Theme Toggle */}
              <button
                type="button"
                onClick={() => onChangeTheme(themePreference === 'light' ? 'dark' : 'light')}
                aria-label={
                  themePreference === 'light' ? 'Switch to dark theme' : 'Switch to light theme'
                }
                className="sm:hidden inline-flex items-center justify-center rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] p-1.5 text-xs font-semibold text-[var(--ss-ink-primary)] cursor-pointer"
              >
                {themePreference === 'light' ? (
                  <Moon className="w-3.5 h-3.5 text-[var(--ss-accent-cyan)]" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-[#F2C66D]" />
                )}
              </button>

              {/* Overflow Menu */}
              <div ref={overflowRef} className="relative">
                <button
                  type="button"
                  onClick={() => setOverflowOpen((prev) => !prev)}
                  aria-expanded={overflowOpen}
                  aria-haspopup="menu"
                  aria-label="More workspace options"
                  data-testid="overflow-menu-button"
                  className="inline-flex items-center justify-center rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] hover:border-[var(--ss-border-strong)] p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-semibold text-[var(--ss-ink-primary)] cursor-pointer transition"
                  title="Reset, Demo Guide, Sync & Info"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>

                <AnimatePresence>
                  {overflowOpen && (
                    <motion.div
                      initial={reducedMotion ? false : { opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.97 }}
                      transition={{ duration: 0.14 }}
                      role="menu"
                      data-testid="overflow-menu-panel"
                      className="absolute right-0 mt-2 w-56 rounded-2xl ss-glass-elevated border border-[var(--ss-border-strong)] shadow-[var(--ss-shadow-elevated)] p-1.5 z-50 text-xs sm:text-sm space-y-0.5"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOverflowOpen(false);
                          onStartWalkthrough();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left font-medium text-[var(--ss-ink-primary)] hover:bg-[var(--ss-bg-muted)] cursor-pointer"
                      >
                        <MapPin className="w-4 h-4 text-[var(--ss-accent-cyan)]" />
                        <span>Interactive Tour</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOverflowOpen(false);
                          onOpenDemoGuide();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left font-medium text-[var(--ss-ink-primary)] hover:bg-[var(--ss-bg-muted)] cursor-pointer"
                      >
                        <HelpCircle className="w-4 h-4 text-[var(--ss-accent-violet)]" />
                        <span>Demo Guide</span>
                      </button>

                      {DATA_MODE !== 'static' && (
                        <button
                          type="button"
                          role="menuitem"
                          disabled={mutating}
                          onClick={() => {
                            setOverflowOpen(false);
                            onReloadWorkspace();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left font-medium text-[var(--ss-ink-primary)] hover:bg-[var(--ss-bg-muted)] cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw className="w-4 h-4 text-[var(--ss-ink-secondary)]" />
                          <span>Sync Workspace</span>
                        </button>
                      )}

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setOverflowOpen(false);
                          onOpenTechInfo();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left font-medium text-[var(--ss-ink-primary)] hover:bg-[var(--ss-bg-muted)] cursor-pointer"
                      >
                        <Cpu className="w-4 h-4 text-[var(--ss-ink-secondary)]" />
                        <span>Technical Info</span>
                      </button>

                      {/* 3-Mode Motion Selector: Cinematic / Balanced / Minimal */}
                      <div className="px-2.5 py-2 space-y-1.5 border-t border-[var(--ss-border-subtle)] mt-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ss-ink-muted)]">
                          <Sparkles className="w-3 h-3 text-[var(--ss-accent-cyan)]" />
                          <span>Motion Quality</span>
                        </div>
                        <div
                          role="radiogroup"
                          aria-label="Motion intensity"
                          className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-0.5"
                        >
                          {(['cinematic', 'balanced', 'minimal'] as MotionMode[]).map((mode) => {
                            const active = motionMode === mode;
                            return (
                              <button
                                key={mode}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                data-testid={`motion-mode-${mode}`}
                                onClick={() => setMotionMode(mode)}
                                className={`px-1.5 py-1 rounded-lg text-[10px] font-bold capitalize cursor-pointer transition ${
                                  active
                                    ? 'ss-cta-glow'
                                    : 'text-[var(--ss-ink-secondary)] hover:text-[var(--ss-ink-primary)]'
                                }`}
                              >
                                {mode}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="my-1 border-t border-[var(--ss-border-subtle)]" />

                      <button
                        type="button"
                        role="menuitem"
                        disabled={mutating}
                        onClick={() => {
                          setOverflowOpen(false);
                          setConfirmResetOpen(true);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left font-semibold text-[var(--ss-danger)] hover:bg-[var(--ss-danger-bg)] cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Reset Demo</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Single Shared Member Dropdown + Compact Credit Indicator */}
            {members.length > 0 && activeMember && (
              <div className="order-3 md:order-2 w-full md:w-auto flex items-center justify-between md:justify-end gap-2 md:ml-auto">
                <div
                  data-testid="header-credit-pill"
                  className={`inline-flex items-center gap-1.5 rounded-xl bg-[var(--ss-bg-surface-2)] border px-2.5 py-1 text-xs font-bold tabular-nums shrink-0 transition-all duration-300 ${
                    creditPulse
                      ? 'border-[var(--ss-accent-cyan)] ring-2 ring-[var(--ss-accent-cyan)]/45 shadow-[0_0_16px_rgba(85,229,223,0.35)]'
                      : 'border-[var(--ss-border-subtle)]'
                  }`}
                  title="Spendable time credits"
                >
                  <Coins className="w-3.5 h-3.5 text-[var(--ss-credit-gold)]" />
                  <span className="text-[var(--ss-accent-cyan)]">
                    <AnimatedNumber value={activeMember.availableCredits} suffix=" cr" />
                  </span>
                </div>

                <label htmlFor="member-switcher-select" className="sr-only">
                  Switch demo member
                </label>
                <select
                  id="member-switcher-select"
                  data-testid="member-switcher-select"
                  aria-label="Switch demo member"
                  value={activeMember.id}
                  onChange={(e) => onSwitchMember(e.target.value)}
                  className="flex-1 md:flex-initial min-w-0 max-w-[240px] rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] px-2.5 py-1 text-xs font-semibold text-[var(--ss-ink-primary)] cursor-pointer focus:border-[var(--ss-border-strong)]"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.availableCredits} cr)
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </motion.header>

        {/* Main Container */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-7 pb-24 lg:pb-12">
          {children}
        </main>

        <footer className="border-t border-[var(--ss-border-subtle)] ss-glass py-4 px-4 sm:px-6 mb-16 lg:mb-0">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--ss-ink-secondary)] lg:pr-36">
            <span>
              <strong className="text-[var(--ss-ink-primary)]">SkillSwap</strong> — Teach what you
              know. Learn what you need.
            </span>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-[var(--ss-z-bottom-nav)] ss-glass-elevated border-t border-[var(--ss-border-subtle)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-16">
          {CORE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isCurrent =
              activeTab === item.id || (activeTab === 'booking' && item.id === 'marketplace');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 text-[10px] sm:text-[11px] font-semibold transition cursor-pointer ${
                  isCurrent ? 'text-[var(--ss-accent-cyan)]' : 'text-[var(--ss-ink-secondary)]'
                }`}
              >
                <span className="relative px-2.5 py-1 rounded-full">
                  {isCurrent && (
                    <motion.span
                      layoutId={reducedMotion ? undefined : 'mobile-nav-indicator'}
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-[var(--ss-bg-accent-soft)] z-0"
                    />
                  )}
                  <Icon className="relative z-10 w-4 h-4" />
                </span>
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Reset Demo Confirmation Modal */}
      <AnimatePresence>
        {confirmResetOpen && (
          <div
            className="fixed inset-0 z-[var(--ss-z-modal)] flex items-center justify-center p-4 bg-[#040914]/75 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-dialog-title"
          >
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className="w-full max-w-md rounded-2xl ss-glass-elevated border border-[var(--ss-border-strong)] shadow-[var(--ss-shadow-elevated)] p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 text-[var(--ss-warning)]">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <h2 id="reset-dialog-title" className="text-lg font-bold text-[var(--ss-ink-primary)]">
                    Reset Demo Workspace?
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(false)}
                  aria-label="Close reset confirmation"
                  className="p-1 rounded-lg hover:bg-[var(--ss-bg-muted)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-[var(--ss-ink-secondary)]">
                This restores the seeded 18 offers, 6 demo members, and fresh slots for your browser
                workspace (<code>#{workspaceToken.slice(0, 6)}</code>). Other browser workspaces stay
                untouched.
              </p>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--ss-border-subtle)] text-sm font-semibold hover:bg-[var(--ss-bg-muted)] cursor-pointer"
                >
                  Keep Current State
                </button>
                <button
                  type="button"
                  disabled={mutating}
                  onClick={async () => {
                    await onResetWorkspace();
                    setConfirmResetOpen(false);
                  }}
                  className="px-4 py-2 rounded-xl ss-cta-glow text-sm font-bold cursor-pointer disabled:opacity-50"
                >
                  Confirm Reset
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
