import { BookOpenCheck, CheckCircle2, Coins, Star, XCircle } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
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
  BOOKED: 'bg-blue-50 text-blue-800 border-blue-200',
  COMPLETED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  CANCELLED: 'bg-slate-100 text-slate-700 border-slate-300'
};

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

  const myBookings = useMemo(() => {
    return workspace.bookings.filter((booking) => {
      const involved =
        booking.learnerId === activeMember.id || booking.mentorId === activeMember.id;
      if (!involved) return false;
      if (filter !== 'ALL' && booking.status !== filter) return false;
      return true;
    });
  }, [activeMember.id, filter, workspace.bookings]);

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
  const twoHoursMs = 2 * 60 * 60 * 1000;

  return (
    <section aria-labelledby="sessions-heading" className="space-y-6">
      <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-6 shadow-[var(--ss-shadow-card)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ss-brand-primary)] bg-[var(--ss-bg-accent-soft)] px-3 py-1 rounded-full">
            <BookOpenCheck className="w-3.5 h-3.5" />
            <span>My Sessions</span>
          </div>
          <h1 id="sessions-heading" className="text-2xl font-extrabold tracking-tight">
            {activeMember.name} — Learning & Teaching Sessions
          </h1>
          <p className="text-sm text-[var(--ss-ink-secondary)]">
            Learners can cancel BOOKED sessions (100% refund ≥ 2h before start; 50% rounded down
            later) or rate COMPLETED mentors. Mentors complete sessions after start time.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 'BOOKED', 'COMPLETED', 'CANCELLED'] as SessionFilter[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer border ${
                filter === tab
                  ? 'bg-[var(--ss-ink-primary)] text-white border-[var(--ss-ink-primary)]'
                  : 'bg-[var(--ss-bg-muted)] text-[var(--ss-ink-secondary)] border-[var(--ss-border-subtle)]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {myBookings.length === 0 ? (
        <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-dashed border-[var(--ss-border-strong)] p-10 text-center space-y-2">
          <p className="font-semibold">No sessions match the selected filter.</p>
          <p className="text-sm text-[var(--ss-ink-secondary)]">
            Book a peer offer in the Skill Marketplace or switch active members to inspect their
            sessions.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {myBookings.map((booking) => {
            const isLearner = booking.learnerId === activeMember.id;
            const counterpartId = isLearner ? booking.mentorId : booking.learnerId;
            const counterpartName = getMemberName(workspace.members, counterpartId);
            const existingRating = workspace.ratings.find((r) => r.bookingId === booking.id);
            const isRatingOpen = ratingTargetId === booking.id;
            const msUntilStart = Date.parse(booking.startTime) - nowMs;
            const hasStarted = msUntilStart < 0;
            const projectedRefund =
              msUntilStart >= twoHoursMs
                ? booking.creditCost
                : Math.floor(booking.creditCost / 2);

            return (
              <article
                key={booking.id}
                data-testid={`session-card-${booking.id}`}
                className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-5 shadow-[var(--ss-shadow-card)] space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${STATUS_STYLE[booking.status]}`}
                      >
                        {booking.status}
                      </span>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--ss-bg-muted)] text-[var(--ss-ink-secondary)]">
                        Role: {isLearner ? 'Learner' : 'Mentor'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ss-credit-gold)]">
                        <Coins className="w-3.5 h-3.5" />
                        {booking.creditCost} {booking.creditCost === 1 ? 'credit' : 'credits'}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold">{booking.skillTitle}</h2>
                    <p className="text-sm text-[var(--ss-ink-secondary)]">
                      {isLearner ? 'Mentor' : 'Learner'}: <strong>{counterpartName}</strong> ·{' '}
                      {formatSlotWindow(booking.startTime, booking.endTime)}
                    </p>
                    {booking.note && (
                      <p className="text-sm text-[var(--ss-ink-secondary)] bg-[var(--ss-bg-muted)] rounded-xl px-3 py-2 border border-[var(--ss-border-subtle)]">
                        “{booking.note}”
                      </p>
                    )}
                  </div>

                  {/* Role-Enforced Functional Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {booking.status === 'BOOKED' && !isLearner && (
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void onCompleteBooking(booking.id)}
                        title={
                          hasStarted
                            ? 'Mark session completed and release credits'
                            : 'Completion only allowed after session start time'
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-800 transition cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Complete Session</span>
                      </button>
                    )}

                    {booking.status === 'BOOKED' && isLearner && (
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void onCancelBooking(booking.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-300 bg-red-50 text-red-800 text-xs sm:text-sm font-semibold hover:bg-red-100 transition cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Cancel (Refund {projectedRefund} cr)</span>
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
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs sm:text-sm font-bold hover:bg-amber-400 transition cursor-pointer"
                      >
                        <Star className="w-4 h-4" />
                        <span>Rate Mentor</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Existing Rating Display */}
                {existingRating && (
                  <div className="rounded-xl bg-amber-50/70 border border-amber-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2 font-semibold text-amber-900">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                      <span>Rated {existingRating.score}/5</span>
                      {existingRating.comment && (
                        <span className="font-normal text-amber-950">
                          — “{existingRating.comment}”
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Inline Rating Form */}
                {isRatingOpen && (
                  <form
                    onSubmit={(e) => void submitRating(e, booking)}
                    className="rounded-xl bg-[var(--ss-bg-muted)] border border-[var(--ss-border-subtle)] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">Rating:</span>
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setScore(value)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                            score >= value
                              ? 'bg-amber-400 border-amber-500 text-slate-950'
                              : 'bg-white border-[var(--ss-border-subtle)] text-[var(--ss-ink-secondary)]'
                          }`}
                        >
                          <Star className="w-3.5 h-3.5 fill-current" />
                          {value}
                        </button>
                      ))}
                    </div>

                    <textarea
                      rows={2}
                      maxLength={500}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Write a brief takeaway about your mentor's session..."
                      className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-white px-3 py-2 text-sm"
                    />

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setRatingTargetId(null)}
                        className="px-3 py-1.5 rounded-lg border border-[var(--ss-border-subtle)] text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={mutating}
                        className="px-4 py-1.5 rounded-lg bg-[var(--ss-brand-primary)] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        Submit Rating
                      </button>
                    </div>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
