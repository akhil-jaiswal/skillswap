import { motion } from 'framer-motion';
import {
  BookOpenCheck,
  CalendarClock,
  Compass,
  Coins,
  GraduationCap,
  RefreshCw,
  RotateCcw,
  Users
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { Member, ModuleTab } from '../types/skillswap.ts';

interface AppShellProps {
  activeTab: ModuleTab;
  onSelectTab: (tab: ModuleTab) => void;
  members: Member[];
  activeMember: Member | null;
  onSwitchMember: (memberId: string) => void;
  workspaceToken: string;
  workspaceVersion: number;
  onResetWorkspace: () => void;
  onReloadWorkspace: () => void;
  mutating: boolean;
  children: ReactNode;
}

const NAV_ITEMS: { id: ModuleTab; label: string; icon: typeof Compass }[] = [
  { id: 'marketplace', label: 'Skill Marketplace', icon: Compass },
  { id: 'booking', label: 'Session Booking', icon: CalendarClock },
  { id: 'wallet', label: 'Credit Wallet', icon: Coins },
  { id: 'sessions', label: 'My Sessions', icon: BookOpenCheck },
  { id: 'mentor', label: 'Mentor Desk', icon: GraduationCap }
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
  members,
  activeMember,
  onSwitchMember,
  workspaceToken,
  workspaceVersion,
  onResetWorkspace,
  onReloadWorkspace,
  mutating,
  children
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-[var(--ss-bg-canvas)] text-[var(--ss-ink-primary)] flex flex-col">
      {/* Persistent Top Identity Strip — Always visible on desktop AND mobile */}
      <div className="bg-[#0F5257] text-white border-b border-[#0A3C40]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              data-testid="roll-no-badge"
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-300 text-[#131A26] px-3 py-1 text-xs sm:text-sm font-bold tracking-wide font-mono shadow-xs"
            >
              Roll No: 2601010023
            </span>
            <span className="text-xs sm:text-sm text-teal-100 font-medium">
              Teach what you know. Learn what you need. Knowledge is the new currency.
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-teal-100/90 font-mono">
            <span title={`Isolated Browser Workspace Token: ${workspaceToken}`}>
              WS #{workspaceToken.slice(0, 8)} · v{workspaceVersion || 1}
            </span>
            <button
              type="button"
              onClick={onReloadWorkspace}
              disabled={mutating}
              className="inline-flex items-center gap-1 rounded-md bg-white/10 hover:bg-white/20 px-2 py-1 text-xs font-sans font-medium text-white transition cursor-pointer disabled:opacity-50"
              title="Refresh workspace from PostgreSQL"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sync</span>
            </button>
            <button
              type="button"
              onClick={onResetWorkspace}
              disabled={mutating}
              className="inline-flex items-center gap-1 rounded-md bg-white/10 hover:bg-white/20 px-2 py-1 text-xs font-sans font-medium text-white transition cursor-pointer disabled:opacity-50"
              title="Reset isolated demo workspace to initial fictional seed"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Header: Brand + Demo Member Switcher */}
      <header className="sticky top-0 z-30 bg-[var(--ss-bg-surface)]/95 backdrop-blur-md border-b border-[var(--ss-border-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onSelectTab('marketplace')}
              className="flex items-center gap-3 text-left cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[var(--ss-brand-primary)] text-white flex items-center justify-center shadow-sm">
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-extrabold tracking-tight text-[var(--ss-ink-primary)]">
                    SkillSwap
                  </span>
                  <span className="text-[11px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-[var(--ss-bg-accent-soft)] text-[var(--ss-brand-primary)]">
                    Peer Credits
                  </span>
                </div>
                <p className="text-xs text-[var(--ss-ink-muted)]">
                  Zero-login public demo workspace · Shared member state
                </p>
              </div>
            </button>

            {activeMember && (
              <div className="flex lg:hidden items-center gap-2 rounded-xl bg-[var(--ss-bg-amber-soft)] px-3 py-1.5 border border-amber-200">
                <Coins className="w-4 h-4 text-[var(--ss-credit-gold)]" />
                <span className="text-sm font-bold tabular-nums text-[var(--ss-ink-primary)]">
                  {activeMember.availableCredits} cr
                </span>
              </div>
            )}
          </div>

          {/* Demo Member Switcher */}
          {members.length > 0 && activeMember && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--ss-ink-muted)] mr-1">
                <Users className="w-3.5 h-3.5" />
                <span>Active Member:</span>
              </div>
              <div
                role="group"
                aria-label="Demo member switcher"
                className="flex flex-wrap items-center gap-1.5"
              >
                {members.map((member) => {
                  const isActive = member.id === activeMember.id;
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => onSwitchMember(member.id)}
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs sm:text-sm font-medium transition cursor-pointer border ${
                        isActive
                          ? 'bg-[var(--ss-ink-primary)] text-white border-[var(--ss-ink-primary)] shadow-xs'
                          : 'bg-[var(--ss-bg-muted)] text-[var(--ss-ink-primary)] border-[var(--ss-border-subtle)] hover:border-[var(--ss-brand-primary)]'
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded-full text-[10px] font-bold text-white flex items-center justify-center shrink-0"
                        style={{ backgroundColor: member.avatarColor }}
                      >
                        {getInitials(member.name)}
                      </span>
                      <span>{member.name.split(' ')[0]}</span>
                      <span
                        className={`tabular-nums text-xs px-1.5 py-0.5 rounded-full ${
                          isActive
                            ? 'bg-white/20 text-amber-200'
                            : 'bg-white text-[var(--ss-credit-gold)]'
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
        </div>

        {/* 5 Mandatory Modules Navigation Bar */}
        <nav
          aria-label="Primary SkillSwap modules"
          className="max-w-7xl mx-auto px-4 sm:px-6 border-t border-[var(--ss-border-subtle)] overflow-x-auto"
        >
          <div className="flex items-center gap-1 py-2 min-w-max">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isCurrent = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                    isCurrent
                      ? 'text-[var(--ss-brand-primary)] bg-[var(--ss-bg-accent-soft)]'
                      : 'text-[var(--ss-ink-secondary)] hover:text-[var(--ss-ink-primary)] hover:bg-[var(--ss-bg-muted)]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {isCurrent && (
                    <motion.span
                      layoutId="active-module-indicator"
                      className="absolute inset-x-2 -bottom-2 h-0.5 bg-[var(--ss-brand-primary)] rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {children}
      </main>

      <footer className="border-t border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface)] py-4 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--ss-ink-muted)]">
          <span>
            SkillSwap · Teach what you know. Learn what you need. Knowledge is the new currency.
          </span>
          <span className="font-mono">
            Fictional Demo Workspace · Authoritative PostgreSQL Ledger
          </span>
        </div>
      </footer>
    </div>
  );
}
