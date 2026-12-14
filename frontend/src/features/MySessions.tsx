import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BookOpenCheck,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  Coins,
  List,
  ShieldAlert,
  Sparkles,
  Star,
  Timer,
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
import { formatSlotWindow, formatTimestamp, getMemberName } from './formatters.ts';
import { computeRefundBreakdown } from './refundMath.ts';
import { SmartCalendar } from './SmartCalendar.tsx';

interface MySessionsProps {
  workspace: WorkspaceState;
  activeMember: Member;
  mutating: boolean;
  onCompleteBooking: (bookingId: string) => Promise<boolean>;
  onCancelBooking: (bookingId: string) => Promise<boolean>;
  onRateBooking: (bookingId: string, payload: RateBookingPayload) => Promise<boolean>;
}

type SessionFilter = 'ALL' | 'BOOKED' | 'COMPLETED' | 'CANCELLED';
type ViewMode = 'list' | 'calendar';

const STATUS_STYLE: Record<BookingStatus, string> = {
  BOOKED:
    'bg-[var(--ss-pending-bg)] text-[var(--ss-pending)] border-[var(--ss-pending-border)]',
  COMPLETED:
    'bg-[var(--ss-completed-bg)] text-[var(--ss-completed)] border-[var(--ss-completed-border)]',
  CANCELLED:
    'bg-[var(--ss-cancelled-bg)] text-[var(--ss-cancelled)] border-[var(--ss-cancelled-border)]'
};

const TIMELINE_NODE_COLOR: Record<BookingStatus, string> = {
  BOOKED: 'bg-[var(--ss-pending)] shadow-[0_0_12px_rgba(77,226,230,0.45)]',
  COMPLETED: 'bg-[var(--ss-completed)] shadow-[0_0_12px_rgba(76,224,123,0.45)]',
  CANCELLED: 'bg-[var(--ss-cancelled)]'
};

const RATING_LABELS: Record<number, string> = {
  1: 'Needs improvement',
  2: 'Fair session',
  3: 'Solid & helpful',
  4: 'Great mentorship',
  5: 'Exceptional session'
};

export function MySessions({
  workspace,
  activeMember,
  mutating,
  onCompleteBooking,
  onCancelBooking,
  onRateBooking
}: MySessionsProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [filter, setFilter] = useState<SessionFilter>('ALL');
  const [ratingTargetId, setRatingTargetId] = useState<string | null>(null);
  const [score, setScore] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [cancelConfirmBooking, setCancelConfirmBooking] = useState<Booking | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!cancelConfirmBooking) return;
    setNowMs(Date.now());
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
      <div className="ss-glass-elevated rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ss-brand-primary)] bg-[var(--ss-bg-accent-soft)] border border-[var(--ss-border-strong)] px-3 py-1 rounded-full">
            <BookOpenCheck className="w-3.5 h-3.5" />
            <span>Session Command Center</span>
          </div>
          <h1 id="sessions-heading" className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ss-ink-primary)]">
            Your learning journey.
          </h1>
          <p className="text-sm text-[var(--ss-ink-secondary)]">
            Viewing commitments for <strong className="text-[var(--ss-ink-primary)]">{activeMember.name}</strong>.
            Manage live cancellations with 2-hour refund intelligence, track calendar slots, and rate completed mentors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* List / Calendar Toggle */}
          <div
            role="group"
            aria-label="Session view mode"
            className="inline-flex items-center rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] p-1"
          >
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === 'list'
                  ? 'ss-cta-glow'
                  : 'text-[var(--ss-ink-secondary)] hover:text-[var(--ss-ink-primary)]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              aria-pressed={viewMode === 'calendar'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === 'calendar'
                  ? 'ss-cta-glow'
                  : 'text-[var(--ss-ink-secondary)] hover:text-[var(--ss-ink-primary)]'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Calendar</span>
            </button>
          </div>

          {viewMode === 'list' && (
            <div
              className="flex flex-wrap lg:flex-nowrap gap-1.5 shrink-0"
              role="group"
              aria-label="Filter sessions by status"
            >
              {(['ALL', 'BOOKED', 'COMPLETED', 'CANCELLED'] as SessionFilter[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer border tabular-nums ${
                    filter === tab
                      ? 'ss-cta-glow border-transparent'
                      : 'bg-[var(--ss-bg-surface)] text-[var(--ss-ink-secondary)] border-[var(--ss-border-subtle)] hover:border-[var(--ss-border-strong)] hover:text-[var(--ss-ink-primary)]'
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
          )}
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <SmartCalendar
          bookings={allMyBookings}
          members={workspace.members}
          activeMemberId={activeMember.id}
        />
      ) : visibleBookings.length === 0 ? (
        <div className="ss-glass rounded-2xl border-dashed border-[var(--ss-border-strong)] p-10 text-center space-y-2">
          <p className="text-base font-bold text-[var(--ss-ink-primary)]">No sessions found</p>
          <p className="text-sm text-[var(--ss-ink-secondary)]">{emptyMessage}</p>
        </div>
      ) : (
        <div className="relative space-y-4 sm:pl-7">
          <div
            aria-hidden="true"
            className="hidden sm:block absolute left-2.5 top-4 bottom-4 w-px bg-gradient-to-b from-[var(--ss-accent-cyan)]/55 via-[var(--ss-accent-teal)]/35 to-[var(--ss-border-subtle)]"
          />
          {visibleBookings.map((booking) => {
            const isLearner = booking.learnerId === activeMember.id;
            const counterpartId = isLearner ? booking.mentorId : booking.learnerId;
            const counterpartName = getMemberName(workspace.members, counterpartId);
            const existingRating = workspace.ratings.find((r) => r.bookingId === booking.id);
            const isRatingOpen = ratingTargetId === booking.id;
            const hasStarted = nowMs > Date.parse(booking.startTime);
            const refundInfo = computeRefundBreakdown(booking, nowMs);

            const refundEntry = workspace.ledgerEntries.find(
              (e) => e.bookingId === booking.id && e.type === 'REFUND'
            );
            const actualRefunded = refundEntry?.amount ?? 0;
            const actualNonRefundable = booking.creditCost - actualRefunded;

            return (
              <div key={booking.id} className="relative">
                <span
                  aria-hidden="true"
                  className={`hidden sm:block absolute -left-[22px] top-6 w-3 h-3 rounded-full ring-4 ring-[var(--ss-bg-canvas)] ${TIMELINE_NODE_COLOR[booking.status]}`}
                />
                <article
                  data-testid={`session-card-${booking.id}`}
                  className="ss-glass-elevated rounded-2xl p-5 space-y-4 transition hover:border-[var(--ss-border-strong)]"
                >
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div className="space-y-2.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${STATUS_STYLE[booking.status]}`}
                        >
                          {booking.status}
                        </span>
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--ss-bg-accent-soft)] border border-[var(--ss-border-subtle)] text-[var(--ss-brand-primary)]">
                          {isLearner ? 'Learner' : 'Mentor'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ss-credit-gold-ink)] tabular-nums bg-[var(--ss-bg-amber-soft)] border border-[var(--ss-credit-gold)]/25 px-2.5 py-0.5 rounded-full">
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
                        <p className="text-sm text-[var(--ss-ink-secondary)] bg-[var(--ss-bg-surface-2)] rounded-xl px-3.5 py-2 border border-[var(--ss-border-subtle)]">
                          “{booking.note}”
                        </p>
                      )}

                      {/* Refund Intelligence Inline Summary */}
                      {booking.status === 'BOOKED' && isLearner && (
                        <div className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-3 space-y-2 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-bold text-[var(--ss-brand-primary)]">
                              <Timer className="w-3.5 h-3.5" />
                              Refund Intelligence · {refundInfo.countdownLabel}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold border ${
                                refundInfo.isFullRefundWindow
                                  ? 'bg-[var(--ss-success-bg)] text-[var(--ss-success)] border-[var(--ss-success-border)]'
                                  : 'bg-[var(--ss-warning-bg)] text-[var(--ss-warning)] border-[var(--ss-warning-border)]'
                              }`}
                            >
                              {refundInfo.isFullRefundWindow ? 'Full Refund (100%)' : 'Late Refund (50% floor)'}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 tabular-nums text-[var(--ss-ink-secondary)]">
                            <div>
                              Full deadline:{' '}
                              <strong className="text-[var(--ss-ink-primary)]">
                                {formatTimestamp(refundInfo.fullRefundDeadlineIso)}
                              </strong>
                            </div>
                            <div>
                              Session cost:{' '}
                              <strong className="text-[var(--ss-ink-primary)]">
                                {booking.creditCost} cr
                              </strong>
                            </div>
                            <div>
                              Current refund:{' '}
                              <strong className="text-[var(--ss-success)]">
                                +{refundInfo.currentEstimatedRefund} cr
                              </strong>{' '}
                              <span className="text-[var(--ss-ink-muted)]">
                                (Full {refundInfo.fullRefundAmount} / Late {refundInfo.lateRefundAmount})
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      {booking.status === 'CANCELLED' && (
                        <div className="text-xs font-medium text-[var(--ss-ink-secondary)] bg-[var(--ss-cancelled-bg)] border border-[var(--ss-cancelled-border)] rounded-xl px-3.5 py-2 inline-flex flex-wrap items-center gap-3 tabular-nums">
                          <span>
                            Refunded:{' '}
                            <strong className="text-[var(--ss-ink-primary)]">{actualRefunded} cr</strong>
                          </span>
                          {actualNonRefundable > 0 && (
                            <span>
                              Non-refundable (Reserve):{' '}
                              <strong className="text-[var(--ss-warning)]">{actualNonRefundable} cr</strong>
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
                            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
                              mutating || !hasStarted
                                ? 'bg-[var(--ss-bg-muted)] text-[var(--ss-ink-muted)] border border-[var(--ss-border-subtle)] cursor-not-allowed'
                                : 'ss-cta-glow cursor-pointer'
                            }`}
                          >
                            <CheckCircle2 className="w-4 h-4" />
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
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--ss-danger-border)] bg-[var(--ss-danger-bg)] text-[var(--ss-danger)] text-xs sm:text-sm font-semibold hover:brightness-110 transition cursor-pointer disabled:opacity-50"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Cancel (Refund {refundInfo.currentEstimatedRefund} cr)</span>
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
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#F2C66D] to-[#E5B04D] text-[#051824] text-xs sm:text-sm font-bold hover:brightness-105 shadow-sm transition cursor-pointer"
                        >
                          <Star className="w-4 h-4 fill-current" />
                          <span>Rate Mentor</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Existing Rating Display */}
                  {existingRating && (
                    <div className="rounded-xl bg-[var(--ss-bg-amber-soft)] border border-[var(--ss-credit-gold)]/35 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
                      <div className="flex flex-wrap items-center gap-2 font-semibold text-[var(--ss-ink-primary)]">
                        <div className="inline-flex items-center gap-0.5 text-[var(--ss-credit-gold)]" aria-hidden="true">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              className={`w-3.5 h-3.5 ${
                                n <= existingRating.score ? 'fill-current' : 'opacity-30'
                              }`}
                            />
                          ))}
                        </div>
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
                      className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-strong)] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-sm font-bold inline-flex items-center gap-1.5 text-[var(--ss-ink-primary)]">
                            <Sparkles className="w-4 h-4 text-[var(--ss-credit-gold)]" />
                            Select Rating:
                          </span>
                          <div
                            className="flex items-center gap-1.5"
                            role="radiogroup"
                            aria-label="Session star rating"
                          >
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
                                    ? 'bg-gradient-to-r from-[#F2C66D] to-[#E5B04D] border-[#F2C66D] text-[#051824] shadow-[0_0_12px_rgba(242,198,109,0.3)]'
                                    : 'bg-[var(--ss-bg-surface)] border-[var(--ss-border-subtle)] text-[var(--ss-ink-secondary)] hover:border-[var(--ss-border-strong)]'
                                }`}
                              >
                                <Star className="w-3.5 h-3.5 fill-current" />
                                {value}
                              </button>
                            ))}
                          </div>
                        </div>
                        <span className="text-xs font-bold text-[var(--ss-credit-gold-ink)]">
                          Selected: {score} / 5 · {RATING_LABELS[score]}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor={`rating-comment-${booking.id}`}
                          className="block text-xs font-semibold text-[var(--ss-ink-primary)]"
                        >
                          Review Comment (Optional)
                        </label>
                        <textarea
                          id={`rating-comment-${booking.id}`}
                          rows={2}
                          maxLength={500}
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          placeholder="Share how this peer session helped you..."
                          className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface)] px-3 py-2 text-sm text-[var(--ss-ink-primary)] focus:outline-none focus:border-[var(--ss-border-strong)]"
                        />
                      </div>

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setRatingTargetId(null)}
                          className="px-3.5 py-1.5 rounded-xl border border-[var(--ss-border-subtle)] text-xs font-semibold text-[var(--ss-ink-secondary)] hover:text-[var(--ss-ink-primary)] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={mutating}
                          className="ss-cta-glow px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          {mutating ? 'Submitting...' : 'Submit Rating'}
                        </button>
                      </div>
                    </form>
                  )}
                </article>
              </div>
            );
          })}
        </div>
      )}

      {/* Refund Intelligence Cancel Confirmation Dialog */}
      <AnimatePresence>
        {cancelConfirmBooking && (
          <div
            className="fixed inset-0 z-[var(--ss-z-modal)] flex items-center justify-center p-4 bg-[#040b14]/75 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-dialog-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className="ss-glass-elevated w-full max-w-md rounded-2xl p-6 space-y-4"
            >
              {(() => {
                const info = computeRefundBreakdown(cancelConfirmBooking, nowMs);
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
                        className="p-1.5 rounded-lg hover:bg-[var(--ss-bg-muted)] text-[var(--ss-ink-secondary)] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-sm text-[var(--ss-ink-secondary)]">
                      Session:{' '}
                      <strong className="text-[var(--ss-ink-primary)]">
                        {cancelConfirmBooking.skillTitle}
                      </strong>
                    </p>

                    <div
                      data-testid="refund-intelligence-panel"
                      className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-4 space-y-2 text-sm tabular-nums"
                    >
                      <div className="flex justify-between gap-2 text-xs">
                        <span className="text-[var(--ss-ink-secondary)]">Session Cost</span>
                        <span className="font-bold text-[var(--ss-ink-primary)]">
                          {cancelConfirmBooking.creditCost} credits
                        </span>
                      </div>
                      <div className="flex justify-between gap-2 text-xs">
                        <span className="text-[var(--ss-ink-secondary)]">Full-Refund Deadline</span>
                        <span className="font-semibold text-right text-[var(--ss-ink-primary)]">
                          {formatTimestamp(info.fullRefundDeadlineIso)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2 text-xs">
                        <span className="text-[var(--ss-ink-secondary)]">Live Countdown</span>
                        <span className="font-semibold text-right text-[var(--ss-brand-primary)]">
                          {info.countdownLabel}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs pt-2 border-t border-[var(--ss-border-subtle)]">
                        <span className="text-[var(--ss-ink-secondary)]">Refund Type</span>
                        <span className="font-bold text-[var(--ss-ink-primary)]">
                          {info.isFullRefundWindow
                            ? 'Full Refund (100% · ≥2h)'
                            : 'Late Refund (floor(cost / 2) · <2h)'}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-[var(--ss-ink-secondary)]">Full / Late Rates</span>
                        <span className="text-[var(--ss-ink-secondary)]">
                          {info.fullRefundAmount} cr (≥2h) / {info.lateRefundAmount} cr (&lt;2h)
                        </span>
                      </div>
                      <div className="flex justify-between pt-1">
                        <span className="font-semibold text-[var(--ss-ink-primary)]">Current Refund</span>
                        <span className="font-bold text-[var(--ss-success)]">
                          +{info.currentEstimatedRefund} credits
                        </span>
                      </div>
                      {info.nonRefundableAmount > 0 && (
                        <div className="flex justify-between">
                          <span className="text-[var(--ss-ink-secondary)]">
                            Non-refundable (Reserve)
                          </span>
                          <span className="font-bold text-[var(--ss-warning)]">
                            {info.nonRefundableAmount} credits
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl bg-[var(--ss-warning-bg)] border border-[var(--ss-warning-border)] p-3 text-xs text-[var(--ss-ink-primary)] space-y-1">
                      <div className="font-bold flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-[var(--ss-warning)] shrink-0" />
                        <span>What happens after cancellation</span>
                      </div>
                      <p className="text-[var(--ss-ink-secondary)] leading-relaxed">
                        {info.isFullRefundWindow
                          ? `+${info.currentEstimatedRefund} credits return immediately to your wallet via a REFUND ledger entry, and the time slot reopens in the Marketplace if still in the future.`
                          : `+${info.currentEstimatedRefund} credits return to your wallet via a REFUND ledger entry, ${info.nonRefundableAmount} credit(s) stay in the Cancellation Reserve, and the slot reopens if still in the future.`}
                      </p>
                    </div>

                    <div className="flex items-center justify-end gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => setCancelConfirmBooking(null)}
                        className="px-4 py-2 rounded-xl border border-[var(--ss-border-subtle)] text-sm font-semibold text-[var(--ss-ink-secondary)] hover:text-[var(--ss-ink-primary)] hover:bg-[var(--ss-bg-muted)] cursor-pointer"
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
                        className="px-4 py-2 rounded-xl bg-[var(--ss-danger)] text-white text-sm font-bold hover:brightness-110 cursor-pointer disabled:opacity-50"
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
