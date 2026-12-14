import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BookOpenCheck,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  ShieldAlert,
  Star,
  X,
  XCircle
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type {
  Booking,
  BookingStatus,
  Member,
  RateBookingPayload,
  WorkspaceState
} from '../types/skillswap.ts';
import { formatSlotWindow, getMemberName } from './formatters.ts';

interface MySessionsProps {
  workspace: WorkspaceState;
  activeMember: Member;
  mutating: boolean;
  onCompleteBooking: (bookingId: string) => Promise<boolean>;
  onCancelBooking: (bookingId: string) => Promise<boolean>;
  onRateBooking: (bookingId: string, payload: RateBookingPayload) => Promise<boolean>;
}

type SessionFilter = 'ALL' | 'BOOKED' | 'COMPLETED' | 'CANCELLED';

const STATUS_STYLE: Record<BookingStatus, string> = {
  BOOKED:
    'bg-[var(--ss-pending-bg)] text-[var(--ss-pending)] border-[var(--ss-pending-border)]',
  COMPLETED:
    'bg-[var(--ss-completed-bg)] text-[var(--ss-completed)] border-[var(--ss-completed-border)]',
  CANCELLED:
    'bg-[var(--ss-cancelled-bg)] text-[var(--ss-cancelled)] border-[var(--ss-cancelled-border)]'
};

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

export function MySessions({
  workspace,
  activeMember,
  mutating,
  onCompleteBooking,
  onCancelBooking,
  onRateBooking
}: MySessionsProps) {
  const [filter, setFilter] = useState<SessionFilter>('ALL');
  const [ratingTargetId, setRatingTargetId] = useState<string | null>(null);
  const [score, setScore] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [cancelConfirmBooking, setCancelConfirmBooking] = useState<Booking | null>(null);

  useEffect(() => {
    if (!cancelConfirmBooking) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCancelConfirmBooking(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cancelConfirmBooking]);

  const allMyBookings = useMemo(() => {
    return workspace.bookings.filter(
      (booking) => booking.learnerId === activeMember.id || booking.mentorId === activeMember.id
    );
  }, [activeMember.id, workspace.bookings]);

  const counts = useMemo(
    () => ({
      ALL: allMyBookings.length,
      BOOKED: allMyBookings.filter((b) => b.status === 'BOOKED').length,
      COMPLETED: allMyBookings.filter((b) => b.status === 'COMPLETED').length,
      CANCELLED: allMyBookings.filter((b) => b.status === 'CANCELLED').length
    }),
    [allMyBookings]
  );

  const visibleBookings = useMemo(() => {
    if (filter === 'ALL') return allMyBookings;
    return allMyBookings.filter((booking) => booking.status === filter);
  }, [allMyBookings, filter]);

  const submitRating = async (e: FormEvent, booking: Booking) => {
    e.preventDefault();
    const ok = await onRateBooking(booking.id, {
      learnerId: activeMember.id,
      score,
      comment
    });
    if (ok) {
      setRatingTargetId(null);
      setScore(5);
      setComment('');
    }
  };

  const nowMs = Date.now();

  const computeRefundPreview = (booking: Booking) => {
    const msUntilStart = Date.parse(booking.startTime) - nowMs;
    const isFullRefund = msUntilStart >= TWO_HOURS_MS;
    const expectedRefund = isFullRefund ? booking.creditCost : Math.floor(booking.creditCost / 2);
    const nonRefundable = booking.creditCost - expectedRefund;
    return { isFullRefund, expectedRefund, nonRefundable };
  };

  const emptyMessage =
    filter === 'BOOKED'
      ? 'No active booked sessions right now. Explore the Marketplace to schedule one.'
      : filter === 'COMPLETED'
        ? 'No completed sessions yet. Completed mentoring or learning sessions appear here.'
        : filter === 'CANCELLED'
          ? 'No cancelled sessions in your history.'
          : 'You have not participated in any sessions yet. Explore the Marketplace to get started.';

  return (
    <section aria-labelledby="sessions-heading" className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ss-brand-primary)] bg-[var(--ss-bg-lime-soft)] px-3 py-1 rounded-full">
            <BookOpenCheck className="w-3.5 h-3.5" />
            <span>My Sessions</span>
          </div>
          <h1 id="sessions-heading" className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Your learning journey.
          </h1>
          <p className="text-sm text-[var(--ss-ink-secondary)]">
            Viewing sessions for <strong>{activeMember.name}</strong>. Cancel booked sessions per
            the 2-hour policy, complete started teaching sessions, or rate completed mentors.
          </p>
        </div>

        <div className="flex flex-wrap lg:flex-nowrap gap-1.5 shrink-0" role="group" aria-label="Filter sessions by status">
          {(['ALL', 'BOOKED', 'COMPLETED', 'CANCELLED'] as SessionFilter[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer border tabular-nums ${
                filter === tab
                  ? 'bg-[var(--ss-brand-primary)] text-white border-[var(--ss-brand-primary)]'
                  : 'bg-[var(--ss-bg-surface)] text-[var(--ss-ink-secondary)] border-[var(--ss-border-subtle)] hover:text-[var(--ss-ink-primary)]'
              }`}
            >
              {tab === 'ALL'
                ? `All (${counts.ALL})`
                : tab === 'BOOKED'
                  ? `Booked (${counts.BOOKED})`
                  : tab === 'COMPLETED'
                    ? `Completed (${counts.COMPLETED})`
                    : `Cancelled (${counts.CANCELLED})`}
            </button>
          ))}
        </div>
      </div>

      {visibleBookings.length === 0 ? (
        <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-dashed border-[var(--ss-border-strong)] p-10 text-center space-y-2">
          <p className="text-base font-bold text-[var(--ss-ink-primary)]">No sessions found</p>
          <p className="text-sm text-[var(--ss-ink-secondary)]">{emptyMessage}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleBookings.map((booking) => {
            const isLearner = booking.learnerId === activeMember.id;
            const counterpartId = isLearner ? booking.mentorId : booking.learnerId;
            const counterpartName = getMemberName(workspace.members, counterpartId);
            const existingRating = workspace.ratings.find((r) => r.bookingId === booking.id);
            const isRatingOpen = ratingTargetId === booking.id;
            const hasStarted = nowMs > Date.parse(booking.startTime);
            const preview = computeRefundPreview(booking);

            const refundEntry = workspace.ledgerEntries.find(
              (e) => e.bookingId === booking.id && e.type === 'REFUND'
            );
            const actualRefunded = refundEntry?.amount ?? 0;
            const actualNonRefundable = booking.creditCost - actualRefunded;

            return (
              <article
                key={booking.id}
                data-testid={`session-card-${booking.id}`}
                className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-5 shadow-[var(--ss-shadow-card)] space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${STATUS_STYLE[booking.status]}`}
                      >
                        {booking.status}
                      </span>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--ss-bg-muted)] text-[var(--ss-ink-secondary)]">
                        {isLearner ? 'Learner' : 'Mentor'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ss-credit-gold-ink)] tabular-nums">
                        <Coins className="w-3.5 h-3.5" />
                        {booking.creditCost} {booking.creditCost === 1 ? 'credit' : 'credits'}
                      </span>
                      <span className="text-xs font-mono text-[var(--ss-ink-muted)]">
                        {booking.id}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-[var(--ss-ink-primary)]">
                      {booking.skillTitle}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[var(--ss-ink-secondary)]">
                      <span>
                        {isLearner ? 'Mentor' : 'Learner'}:{' '}
                        <strong className="text-[var(--ss-ink-primary)]">{counterpartName}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[var(--ss-brand-primary)]" />
                        {formatSlotWindow(booking.startTime, booking.endTime)}
                      </span>
                    </div>

                    {booking.note && (
                      <p className="text-sm text-[var(--ss-ink-secondary)] bg-[var(--ss-bg-canvas)] rounded-xl px-3.5 py-2 border border-[var(--ss-border-subtle)]">
                        “{booking.note}”
                      </p>
                    )}

                    {booking.status === 'BOOKED' && isLearner && (
                      <p className="text-xs text-[var(--ss-ink-secondary)]">
                        Cancellation policy:{' '}
                        {preview.isFullRefund
                          ? `Full refund (${preview.expectedRefund} cr) available if cancelled ≥ 2 hours before start.`
                          : `Inside 2-hour window — late cancellation refunds ${preview.expectedRefund} cr (${preview.nonRefundable} cr retained in reserve).`}
                      </p>
                    )}

                    {booking.status === 'CANCELLED' && (
                      <div className="text-xs font-medium text-[var(--ss-ink-secondary)] bg-[var(--ss-cancelled-bg)] border border-[var(--ss-cancelled-border)] rounded-xl px-3 py-2 inline-flex flex-wrap items-center gap-3">
                        <span>
                          Refunded: <strong className="tabular-nums">{actualRefunded} cr</strong>
                        </span>
                        {actualNonRefundable > 0 && (
                          <span>
                            Non-refundable (Reserve):{' '}
                            <strong className="tabular-nums">{actualNonRefundable} cr</strong>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Role-Enforced Functional Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {booking.status === 'BOOKED' && !isLearner && (
                      <div className="flex flex-col items-start md:items-end gap-1">
                        <button
                          type="button"
                          disabled={mutating || !hasStarted}
                          onClick={() => void onCompleteBooking(booking.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--ss-brand-primary)] text-white text-xs sm:text-sm font-semibold hover:bg-[var(--ss-brand-primary-hover)] transition cursor-pointer disabled:bg-[var(--ss-bg-muted)] disabled:text-[var(--ss-ink-secondary)] disabled:cursor-not-allowed"
                        >
                          <CheckCircle2 className="w-4 h-4 text-[var(--ss-accent-lime)]" />
                          <span>Complete Session</span>
                        </button>
                        {!hasStarted && (
                          <span className="text-[11px] text-[var(--ss-ink-secondary)] inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Unlocks after start time
                          </span>
                        )}
                      </div>
                    )}

                    {booking.status === 'BOOKED' && isLearner && (
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => setCancelConfirmBooking(booking)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--ss-danger-border)] bg-[var(--ss-danger-bg)] text-[var(--ss-danger)] text-xs sm:text-sm font-semibold hover:bg-red-100 transition cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Cancel (Refund {preview.expectedRefund} cr)</span>
                      </button>
                    )}

                    {booking.status === 'COMPLETED' && isLearner && !existingRating && (
                      <button
                        type="button"
                        onClick={() => {
                          setRatingTargetId(isRatingOpen ? null : booking.id);
                          setScore(5);
                          setComment('');
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--ss-credit-gold)] text-[#15251F] text-xs sm:text-sm font-bold hover:brightness-95 transition cursor-pointer"
                      >
                        <Star className="w-4 h-4" />
                        <span>Rate Mentor</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Existing Rating Display */}
                {existingRating && (
                  <div className="rounded-xl bg-[var(--ss-bg-amber-soft)] border border-[var(--ss-credit-gold)]/40 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2 font-semibold text-[var(--ss-ink-primary)]">
                      <Star className="w-4 h-4 fill-[var(--ss-credit-gold)] text-[var(--ss-credit-gold)] shrink-0" />
                      <span>Rated {existingRating.score} / 5</span>
                      {existingRating.comment && (
                        <span className="font-normal text-[var(--ss-ink-secondary)]">
                          — “{existingRating.comment}”
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Accessible Rating Selector */}
                {isRatingOpen && (
                  <form
                    onSubmit={(e) => void submitRating(e, booking)}
                    className="rounded-xl bg-[var(--ss-bg-canvas)] border border-[var(--ss-border-subtle)] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold">Select Rating:</span>
                        <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Session star rating">
                          {[1, 2, 3, 4, 5].map((value) => (
                            <button
                              key={value}
                              type="button"
                              role="radio"
                              aria-checked={score === value}
                              aria-label={`Rate ${value} out of 5`}
                              onClick={() => setScore(value)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition ${
                                score >= value
                                  ? 'bg-[var(--ss-credit-gold)] border-[var(--ss-credit-gold)] text-[#15251F]'
                                  : 'bg-white border-[var(--ss-border-subtle)] text-[var(--ss-ink-secondary)]'
                              }`}
                            >
                              <Star className="w-3.5 h-3.5 fill-current" />
                              {value}
                            </button>
                          ))}
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[var(--ss-brand-primary)]">
                        Selected: {score} / 5
                      </span>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor={`rating-comment-${booking.id}`} className="block text-xs font-semibold">
                        Review Comment (Optional)
                      </label>
                      <textarea
                        id={`rating-comment-${booking.id}`}
                        rows={2}
                        maxLength={500}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Share how this peer session helped you..."
                        className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-white px-3 py-2 text-sm"
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setRatingTargetId(null)}
                        className="px-3.5 py-1.5 rounded-xl border border-[var(--ss-border-subtle)] text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={mutating}
                        className="px-4 py-1.5 rounded-xl bg-[var(--ss-brand-primary)] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {mutating ? 'Submitting...' : 'Submit Rating'}
                      </button>
                    </div>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Cancel Session Confirmation Dialog */}
      <AnimatePresence>
        {cancelConfirmBooking && (
          <div
            className="fixed inset-0 z-[var(--ss-z-modal)] flex items-center justify-center p-4 bg-[#15251F]/55 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-dialog-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className="w-full max-w-md rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] shadow-[var(--ss-shadow-elevated)] p-6 space-y-4"
            >
              {(() => {
                const { isFullRefund, expectedRefund, nonRefundable } =
                  computeRefundPreview(cancelConfirmBooking);
                return (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 text-[var(--ss-danger)]">
                        <ShieldAlert className="w-5 h-5 shrink-0" />
                        <h2
                          id="cancel-dialog-title"
                          className="text-lg font-extrabold text-[var(--ss-ink-primary)]"
                        >
                          Cancel Booked Session?
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCancelConfirmBooking(null)}
                        aria-label="Close cancel confirmation"
                        className="p-1 rounded-lg hover:bg-[var(--ss-bg-muted)] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-sm text-[var(--ss-ink-secondary)]">
                      Session: <strong className="text-[var(--ss-ink-primary)]">{cancelConfirmBooking.skillTitle}</strong>
                    </p>

                    <div className="rounded-xl bg-[var(--ss-bg-canvas)] border border-[var(--ss-border-subtle)] p-4 space-y-2 text-sm tabular-nums">
                      <div className="flex justify-between">
                        <span className="text-[var(--ss-ink-secondary)]">Original Cost</span>
                        <span className="font-semibold">{cancelConfirmBooking.creditCost} credits</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--ss-ink-secondary)]">Expected Refund</span>
                        <span className="font-bold text-[var(--ss-success)]">
                          +{expectedRefund} credits
                        </span>
                      </div>
                      {nonRefundable > 0 && (
                        <div className="flex justify-between">
                          <span className="text-[var(--ss-ink-secondary)]">
                            Non-refundable (Reserve)
                          </span>
                          <span className="font-bold text-[var(--ss-warning)]">
                            {nonRefundable} credits
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl bg-[var(--ss-warning-bg)] border border-[var(--ss-warning-border)] p-3 text-xs text-[var(--ss-ink-primary)] flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-[var(--ss-warning)] shrink-0 mt-0.5" />
                      <span>
                        {isFullRefund
                          ? 'Because start time is at least 2 hours away, you receive a 100% credit refund. The final refund is verified atomically by the backend.'
                          : 'Because start time is under 2 hours away, the late cancellation rule applies: refund = Math.floor(originalCost / 2). Non-refundable credits remain in the cancellation reserve.'}
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => setCancelConfirmBooking(null)}
                        className="px-4 py-2 rounded-xl border border-[var(--ss-border-subtle)] text-sm font-semibold hover:bg-[var(--ss-bg-muted)] cursor-pointer"
                      >
                        Keep Booking
                      </button>
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={async () => {
                          const targetId = cancelConfirmBooking.id;
                          const ok = await onCancelBooking(targetId);
                          if (ok) {
                            setCancelConfirmBooking(null);
                          }
                        }}
                        className="px-4 py-2 rounded-xl bg-[var(--ss-danger)] text-white text-sm font-semibold hover:brightness-95 cursor-pointer disabled:opacity-50"
                      >
                        {mutating ? 'Cancelling...' : 'Confirm Cancellation'}
                      </button>
                    </div>
                  </>
                );
              })()}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
