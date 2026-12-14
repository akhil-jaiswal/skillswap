import { AnimatePresence, motion } from 'framer-motion';
import { HelpCircle, ShieldCheck, X } from 'lucide-react';
import { useEffect } from 'react';
import { DATA_MODE } from '../services/apiClient.ts';
import type { WorkspaceState } from '../types/skillswap.ts';

interface DemoGuideModalProps {
  open: boolean;
  onClose: () => void;
  workspace: WorkspaceState | null;
}

export function DemoGuideModal({ open, onClose, workspace }: DemoGuideModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const freshMember = workspace?.members.find((m) => m.id === 'member-sana') ?? workspace?.members[5];
  const lowCreditMember = workspace?.members.find((m) => m.id === 'member-maya');
  const capMember = workspace?.members.find((m) => m.id === 'member-devon');
  const fullRefundDemo = workspace?.bookings.find((b) => b.id === 'booking-full-refund-demo');
  const partialRefundDemo = workspace?.bookings.find((b) => b.id === 'booking-partial-refund-demo');
  const readyToCompleteDemo = workspace?.bookings.find((b) => b.id === 'booking-started-recently');
  const unratedCompletedDemo = workspace?.bookings.find((b) => b.id === 'booking-completed-unrated');
  const fullyBookedOffer = workspace?.offers.find((o) => o.id === 'offer-figma-design');

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[var(--ss-z-modal)] flex items-center justify-center p-4 bg-[#040b14]/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-guide-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="ss-glass-elevated w-full max-w-2xl max-h-[88vh] rounded-2xl flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 bg-[var(--ss-bg-surface-2)] border-b border-[var(--ss-border-subtle)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <HelpCircle className="w-5 h-5 text-[var(--ss-brand-primary)]" />
                <div>
                  <h2 id="demo-guide-title" className="text-lg font-extrabold text-[var(--ss-ink-primary)]">
                    How to Demo SkillSwap (Judge Walkthrough)
                  </h2>
                  <p className="text-xs text-[var(--ss-ink-secondary)]">
                    Derived live from your isolated PostgreSQL workspace
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close demo guide"
                className="p-1.5 rounded-lg hover:bg-[var(--ss-bg-muted)] text-[var(--ss-ink-secondary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-sm">
              <div className="rounded-xl bg-[var(--ss-bg-accent-soft)] border border-[var(--ss-border-strong)] p-3.5 flex items-start gap-2.5 text-xs text-[var(--ss-ink-primary)]">
                <ShieldCheck className="w-4 h-4 text-[var(--ss-brand-primary)] shrink-0 mt-0.5" />
                <span>
                  {DATA_MODE === 'static'
                    ? 'Every action runs through the verified domain engine with localStorage persistence. Switching demo members preserves the shared workspace; refreshing keeps all data.'
                    : 'Every action executes real PostgreSQL transactions (`SELECT ... FOR UPDATE`). Switching demo members preserves the shared workspace; refreshing keeps all data.'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-3.5 space-y-1">
                  <div className="font-bold text-xs uppercase tracking-wider text-[var(--ss-brand-primary)]">
                    1. Fresh 10-Credit Booking
                  </div>
                  <p className="text-xs text-[var(--ss-ink-secondary)]">
                    Select <strong>{freshMember?.name ?? 'Sana Kapoor'}</strong> (currently{' '}
                    <strong>{freshMember?.availableCredits ?? 10} cr</strong>). Book any 3-credit
                    offer in Marketplace to verify immediate escrow debit in Credit Wallet.
                  </p>
                </div>

                <div className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-3.5 space-y-1">
                  <div className="font-bold text-xs uppercase tracking-wider text-[var(--ss-brand-primary)]">
                    2. Insufficient Credits Check
                  </div>
                  <p className="text-xs text-[var(--ss-ink-secondary)]">
                    Select <strong>{lowCreditMember?.name ?? 'Maya Lin'}</strong> (currently{' '}
                    <strong>{lowCreditMember?.availableCredits ?? 3} cr</strong>). Higher-cost
                    offers (4 or 5 credits) show insufficient credits and reject booking.
                  </p>
                </div>

                <div className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-3.5 space-y-1">
                  <div className="font-bold text-xs uppercase tracking-wider text-[var(--ss-brand-primary)]">
                    3. Max 3 Active Bookings & Overlap
                  </div>
                  <p className="text-xs text-[var(--ss-ink-secondary)]">
                    Select <strong>{capMember?.name ?? 'Devon Brooks'}</strong> (currently{' '}
                    <strong>
                      {workspace?.bookings.filter(
                        (b) => b.learnerId === capMember?.id && b.status === 'BOOKED'
                      ).length ?? 2}
                      /3
                    </strong>{' '}
                    active). Book 1 more session to reach 3, then test a 4th booking or overlapping
                    slots (e.g. Python &amp; Java at +4h).
                  </p>
                </div>

                <div className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-3.5 space-y-1">
                  <div className="font-bold text-xs uppercase tracking-wider text-[var(--ss-brand-primary)]">
                    4. Self-Booking & Fully Booked
                  </div>
                  <p className="text-xs text-[var(--ss-ink-secondary)]">
                    Own offers show <strong>Your Offer</strong> with self-booking disabled.{' '}
                    <strong>{fullyBookedOffer?.title ?? 'Figma UI/UX Design'}</strong> has 0 open
                    slots and displays <strong>Fully Booked</strong>.
                  </p>
                </div>

                <div className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-3.5 space-y-1">
                  <div className="font-bold text-xs uppercase tracking-wider text-[var(--ss-brand-primary)]">
                    5. Immediate Mentor Completion
                  </div>
                  <p className="text-xs text-[var(--ss-ink-secondary)]">
                    Switch to <strong>Devon Brooks</strong> → <strong>Mentor Desk</strong>. Session{' '}
                    <code>{readyToCompleteDemo?.id ?? 'booking-started-recently'}</code> (
                    {readyToCompleteDemo?.skillTitle ?? 'Excel and Data Analytics'}) started 15m
                    ago and is ready to complete for +{readyToCompleteDemo?.creditCost ?? 2} cr.
                  </p>
                </div>

                <div className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-3.5 space-y-1">
                  <div className="font-bold text-xs uppercase tracking-wider text-[var(--ss-brand-primary)]">
                    6. Rating &amp; Refund Intelligence
                  </div>
                  <p className="text-xs text-[var(--ss-ink-secondary)]">
                    Switch to <strong>Maya Lin</strong> → <strong>My Sessions</strong> to rate{' '}
                    <code>{unratedCompletedDemo?.id ?? 'booking-completed-unrated'}</code> or test
                    full refund on <code>{fullRefundDemo?.id ?? 'booking-full-refund-demo'}</code>{' '}
                    (≥2h). Switch to <strong>Arjun Mehta</strong> for late partial refund on{' '}
                    <code>{partialRefundDemo?.id ?? 'booking-partial-refund-demo'}</code> (&lt;2h).
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[var(--ss-bg-muted)] p-3 text-xs text-[var(--ss-ink-secondary)]">
                <strong>Reset Anytime:</strong> Click <strong>Reset Demo</strong> in the top bar
                to reset only your isolated browser workspace back to clean seeded data.
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
