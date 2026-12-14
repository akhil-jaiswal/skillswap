import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarCheck2,
  Coins,
  Compass,
  GraduationCap,
  Layers,
  Wallet
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { KnowledgeUniverse } from '../components/KnowledgeUniverse.tsx';
import { MagneticButton } from '../components/MagneticButton.tsx';
import {
  AnimatedNumber,
  InteractiveCard,
  StaggerRevealItem,
  useMotionPreferences
} from '../components/MotionPrimitives.tsx';
import type { Member, ModuleTab, WorkspaceState } from '../types/skillswap.ts';

interface DashboardHomeProps {
  workspace: WorkspaceState;
  activeMember: Member;
  animateIntro: boolean;
  onNavigateTab: (tab: ModuleTab) => void;
}

const WORKFLOW_STEPS: {
  id: 'discover' | 'book' | 'teach' | 'earn';
  label: string;
  explanation: string;
  ctaLabel: string;
  targetTab: ModuleTab;
  icon: typeof Compass;
  accent: string;
}[] = [
  {
    id: 'discover',
    label: 'Discover',
    explanation: 'Browse peer offers priced from 1 to 5 credits and filter by topic or level.',
    ctaLabel: 'Browse Marketplace',
    targetTab: 'marketplace',
    icon: Compass,
    accent: 'text-[var(--ss-accent-cyan)]'
  },
  {
    id: 'book',
    label: 'Book',
    explanation: 'Reserve an open slot using escrowed credits—up to 3 active sessions at once.',
    ctaLabel: 'Book a Session',
    targetTab: 'marketplace',
    icon: CalendarCheck2,
    accent: 'text-[var(--ss-accent-violet)]'
  },
  {
    id: 'teach',
    label: 'Teach',
    explanation: 'Publish your own 30 or 60 minute skill sessions with future time slots.',
    ctaLabel: 'Open Mentor Desk',
    targetTab: 'mentor',
    icon: GraduationCap,
    accent: 'text-[var(--ss-accent-green)]'
  },
  {
    id: 'earn',
    label: 'Earn',
    explanation: 'Complete started teaching sessions to release held credits into your wallet.',
    ctaLabel: 'Inspect Wallet',
    targetTab: 'wallet',
    icon: Wallet,
    accent: 'text-[var(--ss-credit-gold)]'
  }
];

const CORE_RULES = [
  '10 initial credits per member',
  'Maximum 3 active learner bookings',
  'Full refund at least 2 hours before start',
  'Mentor earns credits on completion'
];

export function DashboardHome({
  workspace,
  activeMember,
  animateIntro,
  onNavigateTab
}: DashboardHomeProps) {
  const { reducedMotion } = useMotionPreferences();
  const [focusedStepId, setFocusedStepId] = useState<'discover' | 'book' | 'teach' | 'earn'>(
    'discover'
  );

  // Track real credit deltas only for the same member (never on member switch)
  const prevSnapshotRef = useRef<{ memberId: string; credits: number }>({
    memberId: activeMember.id,
    credits: activeMember.availableCredits
  });
  const [creditDelta, setCreditDelta] = useState<number | null>(null);

  useEffect(() => {
    const prev = prevSnapshotRef.current;
    if (prev.memberId === activeMember.id && prev.credits !== activeMember.availableCredits) {
      const diff = activeMember.availableCredits - prev.credits;
      setCreditDelta(diff);
      const timer = window.setTimeout(() => setCreditDelta(null), 2400);
      prevSnapshotRef.current = {
        memberId: activeMember.id,
        credits: activeMember.availableCredits
      };
      return () => window.clearTimeout(timer);
    }
    prevSnapshotRef.current = {
      memberId: activeMember.id,
      credits: activeMember.availableCredits
    };
    setCreditDelta(null);
  }, [activeMember.availableCredits, activeMember.id]);

  const activeOffersCount = useMemo(
    () => workspace.offers.filter((o) => o.status === 'ACTIVE').length,
    [workspace.offers]
  );

  const activeBookingsCount = useMemo(
    () =>
      workspace.bookings.filter(
        (b) => b.learnerId === activeMember.id && b.status === 'BOOKED'
      ).length,
    [activeMember.id, workspace.bookings]
  );

  const activeStep =
    WORKFLOW_STEPS.find((s) => s.id === focusedStepId) ?? WORKFLOW_STEPS[0]!;

  const shouldRunIntro = animateIntro && !reducedMotion;

  return (
    <section aria-labelledby="overview-hero-title" className="space-y-6">
      {/* Compact Spatial Hero */}
      <div className="relative overflow-hidden rounded-3xl ss-glass p-6 sm:p-8 lg:p-9">
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-4 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-3 overflow-hidden">
              <motion.h1
                id="overview-hero-title"
                initial={shouldRunIntro ? { opacity: 0, y: 26 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: shouldRunIntro ? 0.2 : 0, ease: [0.22, 1, 0.36, 1] }}
                className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[var(--ss-ink-primary)]"
              >
                Learn. Teach. Exchange.
              </motion.h1>
              <motion.p
                initial={shouldRunIntro ? { opacity: 0, y: 12 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.38, delay: shouldRunIntro ? 0.3 : 0, ease: [0.22, 1, 0.36, 1] }}
                className="text-sm sm:text-base text-[var(--ss-ink-secondary)] max-w-xl leading-relaxed"
              >
                Exchange skills using time credits instead of money.
              </motion.p>
            </div>

            <motion.div
              initial={shouldRunIntro ? { opacity: 0, y: 10 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: shouldRunIntro ? 0.38 : 0 }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <MagneticButton
                type="button"
                onClick={() => onNavigateTab('marketplace')}
                className="ss-cta-glow inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition cursor-pointer"
              >
                <span>Explore Marketplace</span>
                <ArrowRight className="w-4 h-4" />
              </MagneticButton>

              <MagneticButton
                type="button"
                onClick={() => onNavigateTab('mentor')}
                maxShiftPx={4}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] hover:border-[var(--ss-border-strong)] px-4 py-2.5 text-sm font-semibold text-[var(--ss-ink-primary)] transition cursor-pointer"
              >
                <GraduationCap className="w-4 h-4 text-[var(--ss-accent-violet)]" />
                <span>Offer a Skill</span>
              </MagneticButton>
            </motion.div>
          </div>

          {/* KnowledgeUniverse occupies ~42% of Desktop Hero */}
          <motion.div
            initial={shouldRunIntro ? { opacity: 0, scale: 0.92 } : false}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.58, delay: shouldRunIntro ? 0.3 : 0, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 flex items-center justify-center"
          >
            <KnowledgeUniverse onNavigateTab={onNavigateTab} />
          </motion.div>
        </div>
      </div>

      {/* Three Primary Workspace KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StaggerRevealItem index={0} baseDelay={shouldRunIntro ? 0.4 : 0}>
          <InteractiveCard
            className={`h-full rounded-2xl ss-glass-elevated p-5 ${
              creditDelta !== null ? 'ring-2 ring-[var(--ss-accent-cyan)]/60' : ''
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--ss-ink-secondary)]">
                <span>Available Credits</span>
                <div className="flex items-center gap-2">
                  {creditDelta !== null && (
                    <span
                      data-testid="dash-credit-delta"
                      className={`text-[11px] font-bold font-mono px-2 py-0.5 rounded-full ${
                        creditDelta > 0
                          ? 'bg-[var(--ss-success-bg)] text-[var(--ss-success)]'
                          : 'bg-[var(--ss-warning-bg)] text-[var(--ss-warning)]'
                      }`}
                    >
                      {creditDelta > 0 ? `+${creditDelta}` : creditDelta} cr
                    </span>
                  )}
                  <Coins className="w-4 h-4 text-[var(--ss-credit-gold)]" />
                </div>
              </div>
              <div
                data-testid="dash-metric-credits"
                className="text-3xl font-extrabold tabular-nums text-[var(--ss-accent-cyan)]"
              >
                <AnimatedNumber value={activeMember.availableCredits} />
              </div>
              <div className="text-xs text-[var(--ss-ink-muted)] tabular-nums">
                {activeMember.escrowCredits} held in escrow
              </div>
            </div>
          </InteractiveCard>
        </StaggerRevealItem>

        <StaggerRevealItem index={1} baseDelay={shouldRunIntro ? 0.4 : 0}>
          <InteractiveCard className="h-full rounded-2xl ss-glass-elevated p-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--ss-ink-secondary)]">
                <span>Active Bookings</span>
                <CalendarCheck2 className="w-4 h-4 text-[var(--ss-accent-violet)]" />
              </div>
              <div
                data-testid="dash-metric-bookings"
                className="text-3xl font-extrabold tabular-nums text-[var(--ss-ink-primary)]"
              >
                <AnimatedNumber value={activeBookingsCount} />{' '}
                <span className="text-sm font-semibold text-[var(--ss-ink-secondary)]">/ 3</span>
              </div>
              <div className="text-xs text-[var(--ss-ink-muted)]">Learner session limit</div>
            </div>
          </InteractiveCard>
        </StaggerRevealItem>

        <StaggerRevealItem index={2} baseDelay={shouldRunIntro ? 0.4 : 0}>
          <InteractiveCard className="h-full rounded-2xl ss-glass-elevated p-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--ss-ink-secondary)]">
                <span>Available Skills</span>
                <Layers className="w-4 h-4 text-[var(--ss-accent-teal)]" />
              </div>
              <div
                data-testid="dash-metric-offers"
                className="text-3xl font-extrabold tabular-nums text-[var(--ss-ink-primary)]"
              >
                <AnimatedNumber value={activeOffersCount} />
              </div>
              <div className="text-xs text-[var(--ss-ink-muted)]">Live peer offers ready to book</div>
            </div>
          </InteractiveCard>
        </StaggerRevealItem>
      </div>

      {/* Animated Knowledge Workflow: Discover -> Book -> Teach -> Earn */}
      <motion.div
        data-testid="workflow-section"
        initial={shouldRunIntro ? { opacity: 0, y: 12 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: shouldRunIntro ? 0.6 : 0 }}
        className="rounded-2xl ss-glass p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-bold text-[var(--ss-ink-primary)]">
            How SkillSwap Works
          </h2>
          <span className="text-xs text-[var(--ss-ink-muted)]">
            Hover or click any stage to jump directly in
          </span>
        </div>

        {/* Connecting Animated Light Trail (Desktop/Tablet) */}
        <div className="relative">
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-1/2 left-8 right-8 h-[2px] -translate-y-1/2 bg-[var(--ss-border-subtle)] overflow-hidden z-0"
          >
            <div className="ss-anim-workflow-pulse w-28 h-full bg-gradient-to-r from-transparent via-[#55E5DF] to-transparent" />
          </div>

          <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-3">
            {WORKFLOW_STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isSelected = step.id === focusedStepId;
              return (
                <button
                  key={step.id}
                  type="button"
                  data-testid={`workflow-step-${step.id}`}
                  onMouseEnter={() => setFocusedStepId(step.id)}
                  onFocus={() => setFocusedStepId(step.id)}
                  onClick={() => {
                    setFocusedStepId(step.id);
                    onNavigateTab(step.targetTab);
                  }}
                  className="relative text-left rounded-xl p-3.5 border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] hover:border-[var(--ss-border-strong)] transition duration-150 cursor-pointer flex items-center justify-between gap-2 overflow-hidden"
                >
                  {isSelected && (
                    <motion.span
                      layoutId={reducedMotion ? undefined : 'workflow-active-highlight'}
                      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl bg-[var(--ss-bg-accent-soft)] border border-[var(--ss-border-strong)] z-0"
                    />
                  )}
                  <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-lg bg-[var(--ss-bg-elevated)] border border-[var(--ss-border-subtle)] flex items-center justify-center shrink-0 transition-transform duration-200 ${
                        isSelected ? 'scale-105' : ''
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${step.accent}`} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono text-[var(--ss-ink-muted)]">
                        0{idx + 1}
                      </div>
                      <div className="text-sm font-bold text-[var(--ss-ink-primary)] truncate">
                        {step.label}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="relative z-10 w-3.5 h-3.5 text-[var(--ss-ink-secondary)] shrink-0" />
                </button>
              );
            })}
          </div>
        </div>

        {/* One-line Contextual Stage Explanation */}
        <div
          data-testid="workflow-detail-bar"
          className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-xs sm:text-sm"
        >
          <p className="text-[var(--ss-ink-secondary)]">
            <strong className="text-[var(--ss-ink-primary)]">{activeStep.label}:</strong>{' '}
            {activeStep.explanation}
          </p>
          <button
            type="button"
            onClick={() => onNavigateTab(activeStep.targetTab)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ss-accent-cyan)] hover:underline cursor-pointer shrink-0"
          >
            <span>{activeStep.ctaLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Compact Core-Rules Strip */}
        <div className="pt-2 border-t border-[var(--ss-border-subtle)] flex flex-wrap items-center gap-2">
          {CORE_RULES.map((rule) => (
            <span
              key={rule}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] px-3 py-1 text-xs font-medium text-[var(--ss-ink-secondary)]"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--ss-accent-cyan)]" />
              {rule}
            </span>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
