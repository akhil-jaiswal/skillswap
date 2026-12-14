import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Coins, Lock, RotateCcw, Sparkles } from 'lucide-react';
import type { TransactionVisualEvent } from '../hooks/useWorkspace.ts';
import { useMotionPreferences } from './MotionPrimitives.tsx';

interface CreditTransferEffectProps {
  event: TransactionVisualEvent | null;
}

export function CreditTransferEffect({ event }: CreditTransferEffectProps) {
  const { reducedMotion } = useMotionPreferences();

  return (
    <AnimatePresence>
      {event && (
        <motion.div
          key={event.id}
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.97 }}
          transition={{ duration: 0.24 }}
          role="status"
          aria-live="polite"
          data-testid="credit-transfer-effect"
          className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-[var(--ss-z-toast)] w-[calc(100vw-24px)] max-w-md"
        >
          <div className="rounded-2xl ss-glass-elevated border border-[var(--ss-border-strong)] px-4 py-3 shadow-[var(--ss-shadow-elevated)] space-y-2">
            {/* Flow Header */}
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-[var(--ss-ink-primary)] truncate">
                {event.kind === 'BOOKING' ? (
                  <Lock className="w-3.5 h-3.5 text-[#F2C66D] shrink-0" />
                ) : event.kind === 'CANCEL' ? (
                  <RotateCcw className="w-3.5 h-3.5 text-[#55E5DF] shrink-0" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-[#4CE07B] shrink-0" />
                )}
                <span className="truncate">
                  {event.kind === 'BOOKING'
                    ? `Escrow Locked · ${event.skillTitle}`
                    : event.kind === 'CANCEL'
                      ? event.isFullRefund
                        ? `Full Refund · ${event.skillTitle}`
                        : `Partial Refund · ${event.skillTitle}`
                      : `Earnings Released · ${event.skillTitle}`}
                </span>
              </div>

              <span
                className={`font-extrabold font-mono tabular-nums shrink-0 ${
                  event.kind === 'BOOKING'
                    ? 'text-[#F2C66D]'
                    : event.kind === 'CANCEL'
                      ? 'text-[#55E5DF]'
                      : 'text-[#4CE07B]'
                }`}
              >
                {event.kind === 'BOOKING' ? `-${event.amount} cr` : `+${event.amount} cr`}
              </span>
            </div>

            {/* Animated Particle Stream Track */}
            <div className="flex items-center gap-2 text-[11px] font-semibold">
              <span className="px-2 py-0.5 rounded-md bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] text-[var(--ss-ink-secondary)] shrink-0">
                {event.kind === 'BOOKING' ? 'Wallet' : 'Escrow'}
              </span>

              <div className="relative flex-1 h-2 rounded-full bg-[var(--ss-bg-surface-2)] overflow-hidden">
                {!reducedMotion &&
                  [0, 1, 2, 3].map((idx) => (
                    <motion.span
                      key={idx}
                      initial={{ left: '-8%', opacity: 0 }}
                      animate={{ left: '104%', opacity: [0, 1, 1, 0] }}
                      transition={{
                        duration: 0.72,
                        delay: idx * 0.11,
                        ease: 'easeInOut'
                      }}
                      className={`absolute top-1/2 -translate-y-1/2 w-2.5 h-2 rounded-full ${
                        event.kind === 'BOOKING'
                          ? 'bg-[#F2C66D] shadow-[0_0_8px_#F2C66D]'
                          : event.kind === 'CANCEL'
                            ? 'bg-[#55E5DF] shadow-[0_0_8px_#55E5DF]'
                            : 'bg-[#4CE07B] shadow-[0_0_8px_#4CE07B]'
                      }`}
                    />
                  ))}
              </div>

              <ArrowRight className="w-3.5 h-3.5 text-[var(--ss-ink-muted)] shrink-0" />

              <span className="px-2 py-0.5 rounded-md bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] text-[var(--ss-ink-primary)] inline-flex items-center gap-1 shrink-0">
                <Coins className="w-3 h-3 text-[#F2C66D]" />
                {event.kind === 'BOOKING'
                  ? 'Booked Session'
                  : event.kind === 'CANCEL'
                    ? 'Learner Wallet'
                    : 'Mentor Wallet'}
              </span>
            </div>

            {event.kind === 'CANCEL' && event.nonRefundable > 0 && (
              <div className="text-[10px] font-medium text-[var(--ss-warning)]">
                Late cancellation: {event.nonRefundable} cr retained in Cancellation Reserve.
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
