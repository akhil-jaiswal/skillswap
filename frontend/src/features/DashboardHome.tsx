import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpenCheck,
  CalendarCheck2,
  CheckCircle2,
  Coins,
  Compass,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sparkles,
  Wand2,
  Wallet
} from 'lucide-react';
import { useMemo } from 'react';
import { HeroExchangeIllustration } from '../components/CategoryArtwork.tsx';
import type { Member, ModuleTab, WorkspaceState } from '../types/skillswap.ts';
import { computeSkillMatchRecommendations } from './skillMatch.ts';

interface DashboardHomeProps {
  workspace: WorkspaceState;
  activeMember: Member;
  onNavigateTab: (tab: ModuleTab) => void;
  onOpenDemoGuide: () => void;
}

const CORE_RULES = [
  '10 starting credits',
  'Max 3 active bookings',
  '2-hour refund rule',
  'Self-booking blocked',
  'Credits move only on completion',
  'All changes tracked in ledger'
];

export function DashboardHome({
  workspace,
  activeMember,
  onNavigateTab,
  onOpenDemoGuide
}: DashboardHomeProps) {
  const activeOffers = useMemo(
    () => workspace.offers.filter((o) => o.status === 'ACTIVE'),
    [workspace.offers]
  );

  const activeBookingsCount = useMemo(
    () =>
      workspace.bookings.filter(
        (b) => b.learnerId === activeMember.id && b.status === 'BOOKED'
      ).length,
    [activeMember.id, workspace.bookings]
  );

  const completedMemberSessions = useMemo(
    () =>
      workspace.bookings.filter(
        (b) =>
          (b.learnerId === activeMember.id || b.mentorId === activeMember.id) &&
          b.status === 'COMPLETED'
      ).length,
    [activeMember.id, workspace.bookings]
  );

  const myOffersCount = useMemo(
    () => workspace.offers.filter((o) => o.mentorId === activeMember.id).length,
    [activeMember.id, workspace.offers]
  );

  const walletTotal = workspace.members.reduce((sum, m) => sum + m.availableCredits, 0);
  const heldTotal = workspace.bookings
    .filter((b) => b.status === 'BOOKED')
    .reduce((sum, b) => sum + b.creditCost, 0);
  const issuedTotal = workspace.members.length * workspace.initialCreditsPerMember;
  const accountingDiff = walletTotal + heldTotal + workspace.cancellationReserve - issuedTotal;

  const skillMatch = useMemo(
    () => computeSkillMatchRecommendations(workspace, activeMember),
    [activeMember, workspace]
  );

  const challengeModules: {
    id: ModuleTab;
    num: string;
    title: string;
    whatItDoes: string;
    whyItMatters: string;
    liveStatus: string;
    icon: typeof Compass;
    accentColor: string;
  }[] = [
    {
      id: 'marketplace',
      num: '01',
      title: 'Skill Marketplace',
      whatItDoes: 'Search, filter, and sort 30/60m peer offers with real open future slots.',
      whyItMatters: 'Turns fragmented campus knowledge into discoverable, credit-priced micro-sessions.',
      liveStatus: `${activeOffers.length} active offers`,
      icon: Compass,
      accentColor: 'var(--ss-accent-cyan)'
    },
    {
      id: 'wallet',
      num: '02',
      title: 'Credit Wallet',
      whatItDoes: 'Tracks 10 + sum(ledger) balances, escrowed credits, CSV export & CreditGuard.',
      whyItMatters: 'Prevents phantom credits with a strict conservation invariant.',
      liveStatus: `${activeMember.availableCredits} avail · ${activeMember.escrowCredits} held`,
      icon: Wallet,
      accentColor: 'var(--ss-credit-gold)'
    },
    {
      id: 'booking',
      num: '03',
      title: 'Session Booking',
      whatItDoes: '4-step date & slot checkout locked atomically by PostgreSQL SELECT FOR UPDATE.',
      whyItMatters: 'Blocks overspending, double-booking, overlaps, >3 active cap, and self-booking.',
      liveStatus: `${activeBookingsCount}/3 active cap`,
      icon: CalendarCheck2,
      accentColor: 'var(--ss-accent-teal)'
    },
    {
      id: 'sessions',
      num: '04',
      title: 'My Sessions',
      whatItDoes: 'List & 7-day Smart Calendar with 2-hour Refund Intelligence and 1–5 peer ratings.',
      whyItMatters: 'Protects both learner fairness and mentor preparation time.',
      liveStatus: `${completedMemberSessions} completed`,
      icon: BookOpenCheck,
      accentColor: 'var(--ss-accent-violet)'
    },
    {
      id: 'mentor',
      num: '05',
      title: 'Mentor Desk',
      whatItDoes: 'Publish offers with future slots, complete started sessions, and view Leaderboard.',
      whyItMatters: 'Every member teaches to earn credits they can spend learning elsewhere.',
      liveStatus: `${myOffersCount} your offers`,
      icon: GraduationCap,
      accentColor: 'var(--ss-accent-green)'
    }
  ];

  return (
    <section aria-labelledby="dashboard-hero-heading" className="space-y-6">
      {/* Premium Hero Banner */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="relative overflow-hidden rounded-3xl ss-glass-elevated border border-[var(--ss-border-strong)] p-6 sm:p-8 shadow-[var(--ss-shadow-card)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-25 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(77,226,230,0.45) 0%, rgba(124,108,255,0.22) 55%, transparent 75%)'
          }}
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ss-bg-lime-soft)] border border-[var(--ss-border-strong)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--ss-accent-cyan)]">
                <Sparkles className="w-3.5 h-3.5" />
                Knowledge is the new currency
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ss-bg-muted)] border border-[var(--ss-border-subtle)] px-3 py-1 text-xs font-semibold text-[var(--ss-ink-secondary)]">
                Active Member:{' '}
                <strong className="text-[var(--ss-ink-primary)]">{activeMember.name}</strong>
              </span>
            </div>

            <div className="space-y-2">
              <h1
                id="dashboard-hero-heading"
                className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[var(--ss-ink-primary)]"
              >
                SkillSwap
              </h1>
              <p className="text-base sm:text-lg font-semibold text-[var(--ss-accent-cyan)]">
                Peer Skill Exchange &amp; Time-Credit Platform
              </p>
              <p className="text-sm sm:text-base text-[var(--ss-ink-secondary)] max-w-2xl leading-relaxed">
                Teach what you know, learn what you need, and exchange value through transparent time
                credits.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigateTab('marketplace')}
                className="ss-cta-glow inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition duration-150 cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                <span>Explore Marketplace</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('mentor')}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--ss-border-strong)] bg-[var(--ss-bg-muted)] hover:bg-[var(--ss-bg-accent-soft)] text-[var(--ss-ink-primary)] px-4 py-2.5 text-sm font-semibold transition duration-150 cursor-pointer"
              >
                <GraduationCap className="w-4 h-4 text-[var(--ss-accent-cyan)]" />
                <span>Open Mentor Desk</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('sessions')}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface)] hover:bg-[var(--ss-bg-muted)] text-[var(--ss-ink-primary)] px-4 py-2.5 text-sm font-semibold transition duration-150 cursor-pointer"
              >
                <BookOpenCheck className="w-4 h-4 text-[var(--ss-accent-violet)]" />
                <span>View My Sessions</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 flex items-center justify-center">
            <div className="w-full rounded-2xl ss-glass border border-[var(--ss-border-subtle)] p-4 flex flex-col items-center gap-2">
              <HeroExchangeIllustration />
              <span className="text-[11px] font-mono text-[var(--ss-ink-secondary)]">
                PostgreSQL Row-Locked Escrow · Zero Auth Friction
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* 6 High-Quality Live Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <div className="rounded-2xl ss-glass border border-[var(--ss-border-subtle)] p-4 shadow-[var(--ss-shadow-card)] space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ss-ink-secondary)]">
            <span>Available Credits</span>
            <Coins className="w-4 h-4 text-[var(--ss-credit-gold)]" />
          </div>
          <div
            data-testid="dash-metric-credits"
            className="text-2xl font-extrabold tabular-nums text-[var(--ss-credit-gold-ink)]"
          >
            {activeMember.availableCredits}
          </div>
          <div className="text-[11px] text-[var(--ss-ink-muted)] tabular-nums">
            {activeMember.escrowCredits} held in escrow
          </div>
        </div>

        <div className="rounded-2xl ss-glass border border-[var(--ss-border-subtle)] p-4 shadow-[var(--ss-shadow-card)] space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ss-ink-secondary)]">
            <span>Active Bookings</span>
            <CalendarCheck2 className="w-4 h-4 text-[var(--ss-accent-cyan)]" />
          </div>
          <div
            data-testid="dash-metric-bookings"
            className="text-2xl font-extrabold tabular-nums text-[var(--ss-ink-primary)]"
          >
            {activeBookingsCount}{' '}
            <span className="text-xs font-semibold text-[var(--ss-ink-secondary)]">/ 3</span>
          </div>
          <div className="text-[11px] text-[var(--ss-ink-muted)]">Learner cap guard</div>
        </div>

        <div className="rounded-2xl ss-glass border border-[var(--ss-border-subtle)] p-4 shadow-[var(--ss-shadow-card)] space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ss-ink-secondary)]">
            <span>Completed</span>
            <CheckCircle2 className="w-4 h-4 text-[var(--ss-accent-green)]" />
          </div>
          <div
            data-testid="dash-metric-completed"
            className="text-2xl font-extrabold tabular-nums text-[var(--ss-success)]"
          >
            {completedMemberSessions}
          </div>
          <div className="text-[11px] text-[var(--ss-ink-muted)]">Your completed sessions</div>
        </div>

        <div className="rounded-2xl ss-glass border border-[var(--ss-border-subtle)] p-4 shadow-[var(--ss-shadow-card)] space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ss-ink-secondary)]">
            <span>Skills Offered</span>
            <Layers className="w-4 h-4 text-[var(--ss-accent-teal)]" />
          </div>
          <div
            data-testid="dash-metric-offers"
            className="text-2xl font-extrabold tabular-nums text-[var(--ss-ink-primary)]"
          >
            {activeOffers.length}
          </div>
          <div className="text-[11px] text-[var(--ss-ink-muted)] tabular-nums">
            {myOffersCount} owned by {activeMember.name.split(' ')[0]}
          </div>
        </div>

        <div className="rounded-2xl ss-glass border border-[var(--ss-border-subtle)] p-4 shadow-[var(--ss-shadow-card)] space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ss-ink-secondary)]">
            <span>Wallet Integrity</span>
            <ShieldCheck className="w-4 h-4 text-[var(--ss-success)]" />
          </div>
          <div
            data-testid="dash-metric-integrity"
            className={`text-lg font-extrabold tabular-nums ${
              accountingDiff === 0 ? 'text-[var(--ss-success)]' : 'text-[var(--ss-danger)]'
            }`}
          >
            {accountingDiff === 0 ? 'Verified' : `Diff ${accountingDiff}`}
          </div>
          <div className="text-[11px] text-[var(--ss-ink-muted)] tabular-nums">
            {issuedTotal} issued · diff {accountingDiff}
          </div>
        </div>

        <div className="rounded-2xl ss-glass border border-[var(--ss-border-subtle)] p-4 shadow-[var(--ss-shadow-card)] space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ss-ink-secondary)]">
            <span>SkillMatch Picks</span>
            <Wand2 className="w-4 h-4 text-[var(--ss-accent-violet)]" />
          </div>
          <div
            data-testid="dash-metric-matches"
            className="text-2xl font-extrabold tabular-nums text-[var(--ss-accent-cyan)]"
          >
            {skillMatch.recommendations.length}
          </div>
          <div className="text-[11px] text-[var(--ss-ink-muted)]">
            Conflict-free matches
          </div>
        </div>
      </div>

      {/* Challenge Coverage / Why SkillSwap Works */}
      <div className="rounded-3xl ss-glass border border-[var(--ss-border-subtle)] p-5 sm:p-6 shadow-[var(--ss-shadow-card)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--ss-accent-cyan)]">
              Challenge Coverage
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--ss-ink-primary)]">
              Why SkillSwap Works
            </h2>
            <p className="text-sm text-[var(--ss-ink-secondary)]">
              Five integrated modules backed by atomic PostgreSQL credit conservation. Click any
              module to jump directly inside.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenDemoGuide}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ss-border-strong)] bg-[var(--ss-bg-muted)] hover:bg-[var(--ss-bg-accent-soft)] px-4 py-2 text-xs font-semibold text-[var(--ss-ink-primary)] cursor-pointer shrink-0"
          >
            <span>Open Judge Demo Guide</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3.5">
          {challengeModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigateTab(mod.id)}
                className="text-left rounded-2xl ss-glass-elevated border border-[var(--ss-border-subtle)] hover:border-[var(--ss-border-strong)] hover:shadow-[var(--ss-shadow-card-hover)] p-4 flex flex-col justify-between gap-3 transition duration-150 cursor-pointer group"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span
                      className="w-8 h-8 rounded-xl flex items-center justify-center bg-[var(--ss-bg-muted)] border border-[var(--ss-border-subtle)]"
                      style={{ color: mod.accentColor }}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-[11px] font-mono font-bold text-[var(--ss-ink-muted)]">
                      {mod.num}
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[var(--ss-ink-primary)] group-hover:text-[var(--ss-accent-cyan)] transition">
                    {mod.title}
                  </h3>
                  <p className="text-xs text-[var(--ss-ink-secondary)] leading-relaxed">
                    {mod.whatItDoes}
                  </p>
                  <p className="text-[11px] text-[var(--ss-ink-muted)] leading-relaxed">
                    {mod.whyItMatters}
                  </p>
                </div>

                <div className="pt-2 border-t border-[var(--ss-border-subtle)] flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-[var(--ss-accent-cyan)] tabular-nums">{mod.liveStatus}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--ss-ink-secondary)] group-hover:translate-x-0.5 transition" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Core Rules Strip */}
        <div className="pt-2 border-t border-[var(--ss-border-subtle)] flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ss-ink-muted)] mr-1">
            Enforced Rules:
          </span>
          {CORE_RULES.map((rule) => (
            <span
              key={rule}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ss-bg-muted)] border border-[var(--ss-border-subtle)] px-3 py-1 text-xs font-medium text-[var(--ss-ink-primary)]"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--ss-accent-teal)]" />
              {rule}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
