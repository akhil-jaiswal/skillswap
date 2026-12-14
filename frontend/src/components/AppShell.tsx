import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BookOpenCheck,
  Coins,
  Compass,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Lock,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  Search,
  Sun,
  Users,
  Wallet,
  X
} from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { ThemePreference } from '../hooks/useTheme.ts';
import type { Member, ModuleTab, WorkspaceState } from '../types/skillswap.ts';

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
  onOpenDemoGuide: () => void;
  headerSearch: string;
  onHeaderSearchChange: (value: string) => void;
  onHeaderSearchSubmit: (query: string) => void;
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
    id: 'dashboard',
    label: 'Home / Dashboard',
    shortLabel: 'Home',
    subtitle: 'Overview, challenge coverage & live metrics',
    icon: LayoutDashboard
  },
  {
    id: 'marketplace',
    label: 'Marketplace',
    shortLabel: 'Market',
    subtitle: 'Browse peer offers & SkillMatch picks',
    icon: Compass
  },
  {
    id: 'wallet',
    label: 'Credit Wallet',
    shortLabel: 'Wallet',
    subtitle: 'Time-credit balance, escrow & CreditGuard',
    icon: Wallet
  },
  {
    id: 'sessions',
    label: 'My Sessions',
    shortLabel: 'Sessions',
    subtitle: 'List, Smart Calendar, refunds & ratings',
    icon: BookOpenCheck
  },
  {
    id: 'mentor',
    label: 'Mentor Desk',
    shortLabel: 'Mentor',
    subtitle: 'Create offers, complete sessions & leaderboard',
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
  onOpenDemoGuide,
  headerSearch,
  onHeaderSearchChange,
  onHeaderSearchSubmit,
  children
}: AppShellProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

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

  const activeBookingsCount =
    workspace && activeMember
      ? workspace.bookings.filter(
          (b) => b.learnerId === activeMember.id && b.status === 'BOOKED'
        ).length
      : 0;

  const handleHeaderSearch = (e: FormEvent) => {
    e.preventDefault();
    onHeaderSearchSubmit(headerSearch);
  };

  return (
    <div className="min-h-screen text-[var(--ss-ink-primary)] flex transition-colors duration-150">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 ss-glass-elevated border-r border-[var(--ss-border-subtle)] z-40">
        {/* Brand Header */}
        <div className="px-5 py-4 border-b border-[var(--ss-border-subtle)] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="flex items-center gap-3 text-left cursor-pointer min-w-0"
          >
            <div className="w-10 h-10 rounded-xl ss-cta-glow flex items-center justify-center shrink-0">
              <Coins className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-xl font-extrabold tracking-tight font-display block leading-tight">
                SkillSwap
              </span>
              <span className="text-[11px] font-medium text-[var(--ss-ink-secondary)] truncate block">
                Knowledge is the new currency
              </span>
            </div>
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Primary navigation" className="px-3 py-3.5 space-y-1">
          {CORE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isCurrent =
              activeTab === item.id || (activeTab === 'booking' && item.id === 'marketplace');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition duration-150 cursor-pointer border ${
                  isCurrent
                    ? 'bg-[var(--ss-bg-accent-soft)] border-[var(--ss-border-strong)] text-[var(--ss-ink-primary)] shadow-[var(--ss-shadow-card)]'
                    : 'border-transparent text-[var(--ss-ink-secondary)] hover:bg-[var(--ss-bg-muted)] hover:text-[var(--ss-ink-primary)]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isCurrent ? 'text-[var(--ss-accent-cyan)]' : 'text-[var(--ss-ink-secondary)]'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenDemoGuide}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition duration-150 cursor-pointer border border-transparent text-[var(--ss-ink-secondary)] hover:bg-[var(--ss-bg-muted)] hover:text-[var(--ss-ink-primary)]"
          >
            <HelpCircle className="w-4 h-4 shrink-0 text-[var(--ss-credit-gold)]" />
            <span>Demo Guide</span>
          </button>
        </nav>

        {/* Current Member & Time Credits Quick Card */}
        {activeMember && (
          <div
            className="mx-3 mb-3 rounded-2xl text-white p-4 space-y-2.5 border border-[var(--ss-border-strong)] shadow-[var(--ss-shadow-card)]"
            style={{ background: 'var(--ss-wallet-card-bg)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-7 h-7 rounded-full text-[11px] font-bold text-white flex items-center justify-center shrink-0 ring-2 ring-white/20"
                  style={{ backgroundColor: activeMember.avatarColor }}
                >
                  {getInitials(activeMember.name)}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{activeMember.name}</div>
                  <div className="text-[10px] text-[#A8C0D6] truncate">
                    Demo Workspace · PostgreSQL
                  </div>
                </div>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-[#4DE2E6] shrink-0">
                v{workspaceVersion || 1}
              </span>
            </div>

            <div className="flex items-baseline justify-between pt-2 border-t border-white/15">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#A8C0D6]">
                  Time Credits
                </div>
                <span className="text-2xl font-extrabold tabular-nums font-display text-[#4DE2E6]">
                  {activeMember.availableCredits}
                </span>
                <span className="text-xs text-white/80 ml-1">avail</span>
              </div>
              <div className="text-right text-xs text-white/85 tabular-nums space-y-0.5">
                <div className="inline-flex items-center gap-1">
                  <Lock className="w-3 h-3 text-[#F2C66D]" />
                  {activeMember.escrowCredits} held
                </div>
                <div className="text-[11px] text-[#A8C0D6]">
                  Bookings: <strong className="text-white">{activeBookingsCount}/3</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Sidebar Demo Member Switcher */}
        {members.length > 0 && activeMember && (
          <div className="flex-1 overflow-y-auto px-3 pb-4 border-t border-[var(--ss-border-subtle)] pt-3">
            <div className="px-1 pb-2 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ss-ink-secondary)] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[var(--ss-accent-cyan)]" />
                Switch Member
              </span>
              <span className="text-[10px] font-mono text-[var(--ss-ink-muted)]">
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
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left transition duration-150 cursor-pointer border ${
                      isActive
                        ? 'bg-[var(--ss-bg-lime-soft)] border-[var(--ss-border-strong)] text-[var(--ss-ink-primary)]'
                        : 'bg-transparent border-transparent hover:bg-[var(--ss-bg-muted)] text-[var(--ss-ink-secondary)]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-6 h-6 rounded-full text-[10px] font-bold text-white flex items-center justify-center shrink-0"
                        style={{ backgroundColor: member.avatarColor }}
                      >
                        {getInitials(member.name)}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--ss-ink-primary)] truncate">
                          {member.name}
                        </div>
                        <div className="text-[10px] text-[var(--ss-ink-muted)] truncate">
                          {member.headline}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-bold tabular-nums px-2 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-[var(--ss-accent-cyan)] text-[#071321]'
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
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 ss-glass border-b border-[var(--ss-border-subtle)]">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 sm:gap-3">
            {/* Left: Roll No + Header Search Bar */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => onSelectTab('dashboard')}
                className="lg:hidden w-8 h-8 rounded-lg ss-cta-glow flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="SkillSwap Home"
              >
                <Coins className="w-4 h-4" />
              </button>

              <span
                data-testid="roll-no-badge"
                className="inline-flex items-center rounded-full bg-[var(--ss-bg-accent-soft)] border border-[var(--ss-border-strong)] text-[var(--ss-accent-cyan)] dark:text-[#4DE2E6] px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-bold font-mono tracking-wide whitespace-nowrap shrink-0"
              >
                Roll No: 2601010023
              </span>

              {/* Global Search / Command Bar */}
              <form
                onSubmit={handleHeaderSearch}
                className="hidden md:flex items-center relative flex-1 max-w-sm"
              >
                <Search className="w-3.5 h-3.5 text-[var(--ss-ink-muted)] absolute left-3 pointer-events-none" />
                <input
                  type="search"
                  value={headerSearch}
                  onChange={(e) => onHeaderSearchChange(e.target.value)}
                  placeholder="Jump to skill or mentor..."
                  aria-label="Quick search skills or mentors"
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] text-xs text-[var(--ss-ink-primary)] placeholder:text-[var(--ss-ink-muted)]"
                />
              </form>
            </div>

            {/* Right: Member Quick Switch + Theme Toggle + How to Demo + Sync + Reset */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {members.length > 0 && activeMember && (
                <div className="hidden xl:flex items-center gap-1.5">
                  <label htmlFor="header-member-select" className="sr-only">
                    Quick switch demo member
                  </label>
                  <select
                    id="header-member-select"
                    value={activeMember.id}
                    onChange={(e) => onSwitchMember(e.target.value)}
                    className="rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-muted)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ss-ink-primary)] cursor-pointer"
                  >
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.availableCredits} cr)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Light / Dark / System Theme Switcher */}
              <div
                role="group"
                aria-label="Theme switcher"
                className="hidden sm:inline-flex items-center rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] p-0.5"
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
                onClick={() =>
                  onChangeTheme(themePreference === 'light' ? 'dark' : 'light')
                }
                aria-label={
                  themePreference === 'light' ? 'Switch to dark theme' : 'Switch to light theme'
                }
                className="sm:hidden inline-flex items-center justify-center rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface)] p-1.5 text-xs font-semibold text-[var(--ss-ink-primary)] cursor-pointer"
              >
                {themePreference === 'light' ? (
                  <Moon className="w-3.5 h-3.5 text-[var(--ss-accent-cyan)]" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-[#F2C66D]" />
                )}
              </button>

              <button
                type="button"
                onClick={onOpenDemoGuide}
                aria-label="How to demo"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface)] hover:bg-[var(--ss-bg-muted)] p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-semibold text-[var(--ss-ink-primary)] transition cursor-pointer"
                title="How to demo SkillSwap"
              >
                <HelpCircle className="w-3.5 h-3.5 text-[var(--ss-accent-cyan)]" />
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
                aria-label="Sync"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface)] hover:bg-[var(--ss-bg-muted)] p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-semibold text-[var(--ss-ink-primary)] transition cursor-pointer disabled:opacity-50"
                title="Refresh workspace from PostgreSQL"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Sync</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                disabled={mutating}
                aria-label="Reset Demo"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface)] hover:bg-[var(--ss-bg-muted)] p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-semibold text-[var(--ss-ink-primary)] transition cursor-pointer disabled:opacity-50"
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
                            ? 'ss-cta-glow border-transparent'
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
                              ? 'bg-[#071321]/20 text-[#071321]'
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
        <footer className="border-t border-[var(--ss-border-subtle)] ss-glass py-4 px-4 sm:px-6 mb-16 lg:mb-0">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--ss-ink-secondary)]">
            <span>
              <strong className="text-[var(--ss-ink-primary)]">SkillSwap</strong> — Teach what you
              know. Learn what you need. Knowledge is the new currency.
            </span>
            <span className="font-mono text-[11px] text-[var(--ss-ink-muted)]">
              WS #{workspaceToken.slice(0, 8)} · PostgreSQL Row-Locked Ledger
            </span>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation (5 Core Destinations) */}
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
                className={`flex flex-col items-center justify-center gap-1 text-[10px] sm:text-[11px] font-semibold transition cursor-pointer ${
                  isCurrent ? 'text-[var(--ss-accent-cyan)]' : 'text-[var(--ss-ink-secondary)]'
                }`}
              >
                <span
                  className={`px-2.5 py-1 rounded-full transition ${
                    isCurrent ? 'bg-[var(--ss-bg-accent-soft)]' : ''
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
            className="fixed inset-0 z-[var(--ss-z-modal)] flex items-center justify-center p-4 bg-[#040b14]/75 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-dialog-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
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
