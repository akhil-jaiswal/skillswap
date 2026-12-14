import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BookOpenCheck,
  Coins,
  Compass,
  GraduationCap,
  HelpCircle,
  Lock,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  Users,
  Wallet,
  X
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import type { ThemePreference } from '../hooks/useTheme.ts';
import type { Member, ModuleTab, WorkspaceState } from '../types/skillswap.ts';
import { DemoGuideModal } from './DemoGuideModal.tsx';

interface AppShellProps {
  activeTab: ModuleTab;
  onSelectTab: (tab: ModuleTab) => void;
  workspace: WorkspaceState | null;
  members: Member[];
  activeMember: Member | null;
  onSwitchMember: (memberId: string) => void;
  workspaceToken: string;
  workspaceVersion: number;
  onResetWorkspace: () => Promise<boolean> | void;
  onReloadWorkspace: () => void;
  mutating: boolean;
  themePreference: ThemePreference;
  onChangeTheme: (pref: ThemePreference) => void;
  children: ReactNode;
}

const CORE_NAV_ITEMS: {
  id: ModuleTab;
  label: string;
  shortLabel: string;
  subtitle: string;
  icon: typeof Compass;
}[] = [
  {
    id: 'marketplace',
    label: 'Marketplace',
    shortLabel: 'Market',
    subtitle: 'Browse peer offers & book sessions',
    icon: Compass
  },
  {
    id: 'wallet',
    label: 'Credit Wallet',
    shortLabel: 'Wallet',
    subtitle: 'Time-credit balance, escrow & ledger',
    icon: Wallet
  },
  {
    id: 'sessions',
    label: 'My Sessions',
    shortLabel: 'Sessions',
    subtitle: 'Upcoming, completed & cancelled sessions',
    icon: BookOpenCheck
  },
  {
    id: 'mentor',
    label: 'Mentor Desk',
    shortLabel: 'Mentor',
    subtitle: 'Publish offers, slots & complete sessions',
    icon: GraduationCap
  }
];

const THEME_OPTIONS: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light theme', icon: Sun },
  { value: 'dark', label: 'Dark theme', icon: Moon },
  { value: 'system', label: 'System theme', icon: Monitor }
];

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function AppShell({
  activeTab,
  onSelectTab,
  workspace,
  members,
  activeMember,
  onSwitchMember,
  workspaceToken,
  workspaceVersion,
  onResetWorkspace,
  onReloadWorkspace,
  mutating,
  themePreference,
  onChangeTheme,
  children
}: AppShellProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [demoGuideOpen, setDemoGuideOpen] = useState(false);

  useEffect(() => {
    if (!confirmResetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConfirmResetOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmResetOpen]);

  const currentPageMeta =
    activeTab === 'booking'
      ? { label: 'Session Booking', subtitle: 'Reserve a peer mentoring time slot' }
      : (CORE_NAV_ITEMS.find((item) => item.id === activeTab) ?? CORE_NAV_ITEMS[0]!);

  const activeBookingsCount =
    workspace && activeMember
      ? workspace.bookings.filter(
          (b) => b.learnerId === activeMember.id && b.status === 'BOOKED'
        ).length
      : 0;

  return (
    <div className="min-h-screen bg-[var(--ss-bg-canvas)] text-[var(--ss-ink-primary)] flex transition-colors duration-150">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-[var(--ss-bg-surface)] border-r border-[var(--ss-border-subtle)] z-40">
        {/* Brand Header */}
        <div className="px-5 py-5 border-b border-[var(--ss-border-subtle)]">
          <button
            type="button"
            onClick={() => onSelectTab('marketplace')}
            className="flex items-center gap-3 text-left cursor-pointer w-full"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--ss-brand-primary)] text-[var(--ss-accent-lime)] flex items-center justify-center shrink-0 shadow-xs">
              <Coins className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold tracking-tight font-display">
                  SkillSwap.
                </span>
              </div>
              <p className="text-[11px] font-medium text-[var(--ss-ink-secondary)] truncate">
                Knowledge is the new currency.
              </p>
            </div>
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Primary navigation" className="px-3 py-4 space-y-1">
          {CORE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isCurrent =
              activeTab === item.id || (activeTab === 'booking' && item.id === 'marketplace');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition duration-150 cursor-pointer ${
                  isCurrent
                    ? 'bg-[var(--ss-brand-primary)] text-white shadow-xs'
                    : 'text-[var(--ss-ink-secondary)] hover:bg-[var(--ss-bg-muted)] hover:text-[var(--ss-ink-primary)]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isCurrent ? 'text-[var(--ss-accent-lime)]' : 'text-[var(--ss-ink-secondary)]'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Compact Live Wallet Summary */}
        {activeMember && (
          <div className="mx-3 mb-4 rounded-xl bg-[var(--ss-wallet-card-bg)] text-white p-4 space-y-3 border border-[var(--ss-border-subtle)]">
            <div className="flex items-center justify-between text-xs text-[var(--ss-accent-lime)] font-semibold uppercase tracking-wider">
              <span>Live Wallet</span>
              <span className="font-mono">Time Credits</span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-extrabold tabular-nums font-display">
                {activeMember.availableCredits}
                <span className="text-xs font-semibold text-white/80 ml-1">avail</span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-white/90 tabular-nums">
                <Lock className="w-3 h-3 text-[var(--ss-credit-gold)]" />
                {activeMember.escrowCredits} held
              </span>
            </div>
            <div className="pt-2 border-t border-white/15 flex items-center justify-between text-xs text-white/85 tabular-nums">
              <span>Active learner bookings</span>
              <span className="font-bold text-[var(--ss-accent-lime)]">
                {activeBookingsCount} / 3
              </span>
            </div>
          </div>
        )}

        {/* Sidebar Demo Member Switcher */}
        {members.length > 0 && activeMember && (
          <div className="flex-1 overflow-y-auto px-3 pb-4 border-t border-[var(--ss-border-subtle)] pt-3">
            <div className="px-1 pb-2 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ss-ink-secondary)] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                Demo Members
              </span>
              <span className="text-[11px] font-mono text-[var(--ss-ink-muted)]">
                WS #{workspaceToken.slice(0, 6)}
              </span>
            </div>

            <div role="group" aria-label="Demo member switcher" className="space-y-1">
              {members.map((member) => {
                const isActive = member.id === activeMember.id;
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => onSwitchMember(member.id)}
                    aria-pressed={isActive}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left transition duration-150 cursor-pointer border ${
                      isActive
                        ? 'bg-[var(--ss-bg-lime-soft)] border-[var(--ss-brand-primary)]/40 text-[var(--ss-ink-primary)]'
                        : 'bg-transparent border-transparent hover:bg-[var(--ss-bg-muted)] text-[var(--ss-ink-secondary)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-7 h-7 rounded-full text-[11px] font-bold text-white flex items-center justify-center shrink-0"
                        style={{ backgroundColor: member.avatarColor }}
                      >
                        {getInitials(member.name)}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--ss-ink-primary)] truncate">
                          {member.name}
                        </div>
                        <div className="text-[11px] text-[var(--ss-ink-secondary)] truncate">
                          {member.headline}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-bold tabular-nums px-2 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-[var(--ss-brand-primary)] text-[var(--ss-accent-lime)]'
                          : 'bg-[var(--ss-bg-muted)] text-[var(--ss-ink-primary)]'
                      }`}
                    >
                      {member.availableCredits}c
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-72">
        {/* Top Header Bar (Always visible on desktop, tablet, and mobile) */}
        <header className="sticky top-0 z-30 bg-[var(--ss-bg-surface)]/95 backdrop-blur-md border-b border-[var(--ss-border-subtle)]">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 sm:gap-3">
            {/* Left: Roll No + Brand (on mobile) + Page Context (on desktop) */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => onSelectTab('marketplace')}
                className="lg:hidden w-8 h-8 rounded-lg bg-[var(--ss-brand-primary)] text-[var(--ss-accent-lime)] flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="SkillSwap Home"
              >
                <Coins className="w-4 h-4" />
              </button>

              <span
                data-testid="roll-no-badge"
                className="inline-flex items-center rounded-full bg-[var(--ss-brand-primary)] text-[var(--ss-accent-lime)] px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-bold font-mono tracking-wide whitespace-nowrap shrink-0"
              >
                Roll No: 2601010023
              </span>

              <div className="hidden md:block min-w-0 border-l border-[var(--ss-border-subtle)] pl-3">
                <div className="text-sm font-bold text-[var(--ss-ink-primary)] truncate">
                  {currentPageMeta.label}
                </div>
                <div className="text-xs text-[var(--ss-ink-secondary)] truncate">
                  {currentPageMeta.subtitle}
                </div>
              </div>
            </div>

            {/* Right: Active Member Pill + Theme Switcher + How to Demo + Sync + Reset */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {activeMember && (
                <div className="hidden xl:inline-flex items-center gap-2 rounded-full bg-[var(--ss-bg-muted)] border border-[var(--ss-border-subtle)] px-3 py-1">
                  <span
                    className="w-5 h-5 rounded-full text-[10px] font-bold text-white flex items-center justify-center shrink-0"
                    style={{ backgroundColor: activeMember.avatarColor }}
                  >
                    {getInitials(activeMember.name)}
                  </span>
                  <span className="text-xs font-semibold text-[var(--ss-ink-primary)]">
                    {activeMember.name}
                  </span>
                  <span className="text-xs font-bold tabular-nums text-[var(--ss-ink-primary)] bg-[var(--ss-bg-lime-soft)] px-2 py-0.5 rounded-full">
                    {activeMember.availableCredits} cr
                  </span>
                </div>
              )}

              {/* Light / Dark / System Theme Switcher */}
              <div
                role="group"
                aria-label="Theme switcher"
                className="inline-flex items-center rounded-lg border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] p-0.5"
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
                      className={`p-1.5 rounded-md transition cursor-pointer ${
                        active
                          ? 'bg-[var(--ss-brand-primary)] text-[var(--ss-accent-lime)]'
                          : 'text-[var(--ss-ink-secondary)] hover:text-[var(--ss-ink-primary)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setDemoGuideOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface)] hover:bg-[var(--ss-bg-muted)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ss-ink-primary)] transition cursor-pointer"
                title="How to demo SkillSwap"
              >
                <HelpCircle className="w-3.5 h-3.5 text-[var(--ss-brand-primary)] dark:text-[var(--ss-accent-lime)]" />
                <span className="hidden sm:inline">How to demo</span>
              </button>

              <span
                className="hidden 2xl:inline-block text-[11px] font-mono text-[var(--ss-ink-muted)] px-1"
                title={`Isolated workspace token: ${workspaceToken}`}
              >
                v{workspaceVersion || 1}
              </span>

              <button
                type="button"
                onClick={onReloadWorkspace}
                disabled={mutating}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface)] hover:bg-[var(--ss-bg-muted)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ss-ink-primary)] transition cursor-pointer disabled:opacity-50"
                title="Refresh workspace from PostgreSQL"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Sync</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                disabled={mutating}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface)] hover:bg-[var(--ss-bg-muted)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ss-ink-primary)] transition cursor-pointer disabled:opacity-50"
                title="Reset demo workspace"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Reset Demo</span>
              </button>
            </div>
          </div>

          {/* Mobile & Tablet Accessible Member Switcher Strip */}
          {members.length > 0 && activeMember && (
            <div className="lg:hidden border-t border-[var(--ss-border-subtle)] bg-[var(--ss-bg-elevated)] px-3 sm:px-6 py-2">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ss-ink-secondary)] shrink-0">
                  Member:
                </span>
                <div
                  role="group"
                  aria-label="Mobile demo member switcher"
                  className="flex items-center gap-1.5 shrink-0"
                >
                  {members.map((member) => {
                    const isActive = member.id === activeMember.id;
                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => onSwitchMember(member.id)}
                        aria-pressed={isActive}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition cursor-pointer border whitespace-nowrap ${
                          isActive
                            ? 'bg-[var(--ss-brand-primary)] text-white border-[var(--ss-brand-primary)]'
                            : 'bg-[var(--ss-bg-surface)] text-[var(--ss-ink-primary)] border-[var(--ss-border-subtle)]'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full text-[9px] font-bold text-white flex items-center justify-center shrink-0"
                          style={{ backgroundColor: member.avatarColor }}
                        >
                          {getInitials(member.name)}
                        </span>
                        <span>{member.name.split(' ')[0]}</span>
                        <span
                          className={`tabular-nums text-[11px] px-1.5 rounded-full ${
                            isActive
                              ? 'bg-white/20 text-[var(--ss-accent-lime)]'
                              : 'bg-[var(--ss-bg-muted)] text-[var(--ss-ink-primary)]'
                          }`}
                        >
                          {member.availableCredits}c
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </header>

        {/* Main Workspace Container */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-24 lg:pb-10">
          {children}
        </main>

        {/* Footer */}
        <footer className="border-t border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface)] py-4 px-4 sm:px-6 mb-16 lg:mb-0">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--ss-ink-secondary)]">
            <span>
              <strong>SkillSwap.</strong> — Teach what you know. Learn what you need. Knowledge is
              the new currency.
            </span>
            <span className="font-mono text-[11px]">
              WS #{workspaceToken.slice(0, 8)} · PostgreSQL Authoritative Ledger
            </span>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation (4 Core Destinations) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-[var(--ss-z-bottom-nav)] bg-[var(--ss-bg-surface)]/95 backdrop-blur-md border-t border-[var(--ss-border-subtle)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-16">
          {CORE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isCurrent =
              activeTab === item.id || (activeTab === 'booking' && item.id === 'marketplace');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition cursor-pointer ${
                  isCurrent ? 'text-[var(--ss-brand-primary)] dark:text-[var(--ss-accent-lime)]' : 'text-[var(--ss-ink-secondary)]'
                }`}
              >
                <span
                  className={`px-3 py-1 rounded-full transition ${
                    isCurrent ? 'bg-[var(--ss-bg-lime-soft)]' : ''
                  }`}
                >
                  <Icon className="w-4 h-4" />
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
            className="fixed inset-0 z-[var(--ss-z-modal)] flex items-center justify-center p-4 bg-[#15251F]/55 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-dialog-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className="w-full max-w-md rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] shadow-[var(--ss-shadow-elevated)] p-6 space-y-4"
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
                This resets only your isolated workspace (<code>WS #{workspaceToken.slice(0, 8)}</code>)
                back to the initial 18 offers, 6 members, and freshly timed slots. Other browser
                workspaces are unaffected.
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
                  className="px-4 py-2 rounded-xl bg-[var(--ss-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--ss-brand-primary-hover)] cursor-pointer disabled:opacity-50"
                >
                  Confirm Reset
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Judge-Friendly Demo Guide Modal */}
      <DemoGuideModal
        open={demoGuideOpen}
        onClose={() => setDemoGuideOpen(false)}
        workspace={workspace}
      />
    </div>
  );
}
