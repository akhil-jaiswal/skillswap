import {
  AlertCircle,
  Award,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Coins,
  GraduationCap,
  PauseCircle,
  PlayCircle,
  Plus,
  Star,
  Trash2
} from 'lucide-react';
import { useMemo, useRef, useState, type FormEvent } from 'react';
import type {
  CreateOfferPayload,
  CreateSlotPayload,
  Member,
  OfferDurationMinutes,
  OfferStatus,
  SkillLevel,
  WorkspaceState
} from '../types/skillswap.ts';
import { formatSlotWindow, getMemberName } from './formatters.ts';
import { computeMentorLeaderboard } from './leaderboard.ts';

interface MentorDeskProps {
  workspace: WorkspaceState;
  activeMember: Member;
  mutating: boolean;
  onCreateOffer: (payload: CreateOfferPayload) => Promise<boolean>;
  onToggleOfferStatus: (offerId: string, status: OfferStatus) => Promise<boolean>;
  onCreateSlot: (offerId: string, payload: CreateSlotPayload) => Promise<boolean>;
  onDeleteSlot: (slotId: string) => Promise<boolean>;
  onCompleteBooking: (bookingId: string) => Promise<boolean>;
}

function defaultSlotLocalInput(hoursAhead = 24): string {
  const target = new Date(Date.now() + hoursAhead * 3600 * 1000);
  target.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(target.getDate())}T${pad(target.getHours())}:00`;
}

export function MentorDesk({
  workspace,
  activeMember,
  mutating,
  onCreateOffer,
  onToggleOfferStatus,
  onCreateSlot,
  onDeleteSlot,
  onCompleteBooking
}: MentorDeskProps) {
  const myOffers = workspace.offers.filter((offer) => offer.mentorId === activeMember.id);

  // Mentor bookings sorted chronologically by start time
  const mentorBookings = useMemo(() => {
    return workspace.bookings
      .filter((booking) => booking.mentorId === activeMember.id)
      .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));
  }, [activeMember.id, workspace.bookings]);

  const leaderboard = useMemo(() => computeMentorLeaderboard(workspace), [workspace]);

  const completedMentorSessionsCount = mentorBookings.filter(
    (b) => b.status === 'COMPLETED'
  ).length;

  const creditsEarned = workspace.ledgerEntries
    .filter((entry) => entry.memberId === activeMember.id && entry.type === 'EARNING')
    .reduce((sum, entry) => sum + entry.amount, 0);

  // Create Offer form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Programming');
  const [level, setLevel] = useState<SkillLevel>('Intermediate');
  const [durationMinutes, setDurationMinutes] = useState<OfferDurationMinutes>(60);
  const [creditCost, setCreditCost] = useState(2);
  const [tagsText, setTagsText] = useState('Peer Review, Live Coding');
  const [description, setDescription] = useState('');
  const [initialSlotInputs, setInitialSlotInputs] = useState<string[]>([
    defaultSlotLocalInput(26)
  ]);
  const [formValidationError, setFormValidationError] = useState<string | null>(null);

  // Per-offer new slot datetime state
  const [slotStartByOffer, setSlotStartByOffer] = useState<Record<string, string>>({});

  const titleInputRef = useRef<HTMLInputElement | null>(null);

  const focusCreateOffer = () => {
    titleInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => titleInputRef.current?.focus(), 160);
  };

  const handleCreateOffer = async (e: FormEvent) => {
    e.preventDefault();
    setFormValidationError(null);

    if (title.trim().length < 3) {
      setFormValidationError('Skill title must be at least 3 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setFormValidationError('Description must be at least 10 characters.');
      return;
    }

    const initialSlots = initialSlotInputs
      .map((localValue) => {
        const parsed = new Date(localValue);
        if (Number.isNaN(parsed.getTime())) return null;
        return { startTime: parsed.toISOString() };
      })
      .filter((item): item is { startTime: string } => item !== null);

    if (initialSlots.length === 0) {
      setFormValidationError('At least one valid future time slot is required.');
      return;
    }

    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const ok = await onCreateOffer({
      mentorId: activeMember.id,
      title: title.trim(),
      category: category.trim(),
      level,
      description: description.trim(),
      durationMinutes,
      creditCost,
      tags,
      initialSlots
    });

    if (ok) {
      setTitle('');
      setDescription('');
      setInitialSlotInputs([defaultSlotLocalInput(26)]);
    }
  };

  const handleAddSlot = async (offerId: string) => {
    const localInput = slotStartByOffer[offerId] || defaultSlotLocalInput(24);
    const startDate = new Date(localInput);
    if (Number.isNaN(startDate.getTime())) return;

    await onCreateSlot(offerId, {
      actorMemberId: activeMember.id,
      startTime: startDate.toISOString()
    });
  };

  const nowMs = Date.now();

  return (
    <section aria-labelledby="mentor-desk-heading" className="space-y-6">
      {/* Studio Header */}
      <div className="ss-glass-elevated rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ss-brand-primary)] bg-[var(--ss-bg-accent-soft)] border border-[var(--ss-border-strong)] px-3 py-1 rounded-full">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Creator Studio · Mentor Desk</span>
            </div>
            <h1 id="mentor-desk-heading" className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ss-ink-primary)]">
              Share your knowledge.
            </h1>
            <p className="text-sm text-[var(--ss-ink-secondary)]">
              Turn what you know into opportunities for others. Acting as{' '}
              <strong className="text-[var(--ss-ink-primary)]">{activeMember.name}</strong>.
            </p>
          </div>

          <button
            type="button"
            onClick={focusCreateOffer}
            className="ss-cta-glow inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create Offer</span>
          </button>
        </div>

        {/* Live Mentor Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-3.5">
            <div className="text-xs text-[var(--ss-ink-secondary)]">Published Offers</div>
            <div className="text-2xl font-extrabold tabular-nums mt-0.5 text-[var(--ss-ink-primary)]">{myOffers.length}</div>
          </div>
          <div className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-3.5">
            <div className="text-xs text-[var(--ss-ink-secondary)]">Incoming Bookings</div>
            <div className="text-2xl font-extrabold tabular-nums mt-0.5 text-[var(--ss-ink-primary)]">
              {mentorBookings.length}
            </div>
          </div>
          <div className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-3.5">
            <div className="text-xs text-[var(--ss-ink-secondary)]">Completed Sessions</div>
            <div className="text-2xl font-extrabold tabular-nums mt-0.5 text-[var(--ss-brand-primary)]">
              {completedMentorSessionsCount}
            </div>
          </div>
          <div className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-3.5">
            <div className="text-xs text-[var(--ss-ink-secondary)]">Credits Earned</div>
            <div className="text-2xl font-extrabold tabular-nums mt-0.5 text-[var(--ss-success)]">
              +{creditsEarned}
            </div>
          </div>
        </div>
      </div>

      {/* Incoming Bookings (Sorted Chronologically) */}
      <div className="ss-glass-elevated rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold flex items-center gap-2 text-[var(--ss-ink-primary)]">
            <CalendarCheck className="w-5 h-5 text-[var(--ss-brand-primary)]" />
            <span>Incoming Bookings ({mentorBookings.length})</span>
          </h2>
          <span className="text-xs text-[var(--ss-ink-secondary)]">Chronological order</span>
        </div>

        {mentorBookings.length === 0 ? (
          <p className="text-sm text-[var(--ss-ink-secondary)]">
            No learners have booked {activeMember.name}&apos;s offers yet.
          </p>
        ) : (
          <div className="space-y-3">
            {mentorBookings.map((booking) => {
              const learnerName = getMemberName(workspace.members, booking.learnerId);
              const startMs = Date.parse(booking.startTime);
              const hasStarted = nowMs > startMs;

              return (
                <div
                  key={booking.id}
                  data-testid={`mentor-booking-${booking.id}`}
                  className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition hover:border-[var(--ss-border-strong)]"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold px-2.5 py-0.5 rounded-full bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] text-[var(--ss-ink-primary)]">
                        {booking.status}
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-[var(--ss-credit-gold-ink)] tabular-nums">
                        <Coins className="w-3.5 h-3.5" />
                        {booking.creditCost} credits
                      </span>
                      {booking.status === 'BOOKED' && (
                        <span
                          className={`font-semibold px-2.5 py-0.5 rounded-full border ${
                            hasStarted
                              ? 'bg-[var(--ss-success-bg)] text-[var(--ss-success)] border-[var(--ss-success-border)]'
                              : 'bg-[var(--ss-warning-bg)] text-[var(--ss-warning)] border-[var(--ss-warning-border)]'
                          }`}
                        >
                          {hasStarted ? 'Started — Eligible for Completion' : 'Scheduled Future'}
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-sm text-[var(--ss-ink-primary)]">
                      {booking.skillTitle}
                    </div>
                    <div className="text-xs text-[var(--ss-ink-secondary)]">
                      Learner: <strong className="text-[var(--ss-ink-primary)]">{learnerName}</strong> ·{' '}
                      {formatSlotWindow(booking.startTime, booking.endTime)}
                    </div>
                  </div>

                  {booking.status === 'BOOKED' && (
                    <div className="flex flex-col items-start sm:items-end gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={mutating || !hasStarted}
                        onClick={() => void onCompleteBooking(booking.id)}
                        className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
                          mutating || !hasStarted
                            ? 'bg-[var(--ss-bg-muted)] text-[var(--ss-ink-muted)] border border-[var(--ss-border-subtle)] cursor-not-allowed'
                            : 'ss-cta-glow cursor-pointer'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Complete &amp; Earn {booking.creditCost} cr</span>
                      </button>
                      {!hasStarted && (
                        <span className="text-[11px] text-[var(--ss-ink-secondary)] inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Unavailable until session starts
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Demo Workspace Mentor Leaderboard */}
      <div
        data-testid="mentor-leaderboard"
        className="ss-glass-elevated rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[var(--ss-credit-gold)]" />
            <h2 className="text-lg font-bold text-[var(--ss-ink-primary)]">Demo Workspace Mentor Leaderboard</h2>
          </div>
          <span className="text-xs text-[var(--ss-ink-secondary)]">
            Ranked by completed sessions, earned credits &amp; peer rating
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--ss-border-subtle)] text-xs uppercase tracking-wider text-[var(--ss-ink-secondary)]">
                <th className="py-2.5 pr-3">Rank</th>
                <th className="py-2.5 px-3">Mentor</th>
                <th className="py-2.5 px-3 text-right">Completed</th>
                <th className="py-2.5 px-3 text-right">Earned</th>
                <th className="py-2.5 pl-3 text-right">Avg Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ss-border-subtle)]">
              {leaderboard.map((row) => {
                const isCurrent = row.memberId === activeMember.id;
                return (
                  <tr
                    key={row.memberId}
                    data-testid={`leaderboard-row-${row.memberId}`}
                    className={isCurrent ? 'bg-[var(--ss-bg-accent-soft)]' : 'hover:bg-[var(--ss-bg-surface-2)]/60'}
                  >
                    <td className="py-2.5 pr-3 font-mono font-bold tabular-nums text-[var(--ss-ink-primary)]">#{row.rank}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-[var(--ss-ink-primary)]">
                        {row.name}
                        {isCurrent && (
                          <span className="ml-2 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[var(--ss-bg-accent-soft)] border border-[var(--ss-border-strong)] text-[var(--ss-brand-primary)]">
                            You
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[var(--ss-ink-secondary)]">{row.headline}</div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold tabular-nums text-[var(--ss-ink-primary)]">
                      {row.completedSessions}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold tabular-nums text-[var(--ss-success)]">
                      +{row.earnedCredits} cr
                    </td>
                    <td className="py-2.5 pl-3 text-right tabular-nums">
                      {row.averageRating !== null ? (
                        <span className="inline-flex items-center justify-end gap-1 font-semibold text-[var(--ss-credit-gold-ink)]">
                          <Star className="w-3.5 h-3.5 fill-[var(--ss-credit-gold)] text-[var(--ss-credit-gold)]" />
                          {row.averageRating} ({row.ratingCount})
                        </span>
                      ) : (
                        <span className="text-xs text-[var(--ss-ink-muted)]">New</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Publish Offer Form */}
        <form
          onSubmit={handleCreateOffer}
          className="lg:col-span-5 ss-glass-elevated rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <h2 className="text-lg font-bold flex items-center gap-2 text-[var(--ss-ink-primary)]">
            <Plus className="w-5 h-5 text-[var(--ss-brand-primary)]" />
            <span>Create Offer</span>
          </h2>

          {formValidationError && (
            <div
              role="alert"
              className="rounded-xl bg-[var(--ss-danger-bg)] border border-[var(--ss-danger-border)] p-3 text-xs text-[var(--ss-danger)] flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formValidationError}</span>
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="offer-title" className="block text-xs font-semibold uppercase text-[var(--ss-ink-secondary)]">
              Skill Title
            </label>
            <input
              ref={titleInputRef}
              id="offer-title"
              type="text"
              required
              minLength={3}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. TypeScript API Contracts & Zod"
              className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] text-[var(--ss-ink-primary)] px-3.5 py-2 text-sm focus:outline-none focus:border-[var(--ss-border-strong)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="offer-category" className="block text-xs font-semibold uppercase text-[var(--ss-ink-secondary)]">
                Category
              </label>
              <select
                id="offer-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] text-[var(--ss-ink-primary)] px-3 py-2 text-sm focus:outline-none focus:border-[var(--ss-border-strong)]"
              >
                <option value="Programming">Programming</option>
                <option value="Web & UI">Web &amp; UI</option>
                <option value="Design">Design</option>
                <option value="Developer Tools">Developer Tools</option>
                <option value="Communication">Communication</option>
                <option value="Data & Analytics">Data &amp; Analytics</option>
                <option value="Creative Arts">Creative Arts</option>
                <option value="Career">Career</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="offer-level" className="block text-xs font-semibold uppercase text-[var(--ss-ink-secondary)]">
                Level
              </label>
              <select
                id="offer-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as SkillLevel)}
                className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] text-[var(--ss-ink-primary)] px-3 py-2 text-sm focus:outline-none focus:border-[var(--ss-border-strong)]"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="offer-duration" className="block text-xs font-semibold uppercase text-[var(--ss-ink-secondary)]">
                Duration
              </label>
              <select
                id="offer-duration"
                value={durationMinutes}
                onChange={(e) =>
                  setDurationMinutes(Number(e.target.value) as OfferDurationMinutes)
                }
                className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] text-[var(--ss-ink-primary)] px-3 py-2 text-sm focus:outline-none focus:border-[var(--ss-border-strong)]"
              >
                <option value={30}>30 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="offer-credits" className="block text-xs font-semibold uppercase text-[var(--ss-ink-secondary)]">
                Credit Cost (1–5)
              </label>
              <input
                id="offer-credits"
                type="number"
                min={1}
                max={5}
                required
                value={creditCost}
                onChange={(e) => setCreditCost(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] text-[var(--ss-ink-primary)] px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[var(--ss-border-strong)]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase text-[var(--ss-ink-secondary)]">
                Initial Future Slots (≥ 1 required)
              </label>
              <button
                type="button"
                onClick={() =>
                  setInitialSlotInputs((prev) => [
                    ...prev,
                    defaultSlotLocalInput(26 + prev.length * 2)
                  ])
                }
                className="text-xs font-bold text-[var(--ss-brand-primary)] hover:underline cursor-pointer"
              >
                + Add Slot
              </button>
            </div>
            <div className="space-y-2">
              {initialSlotInputs.map((slotVal, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="datetime-local"
                    required
                    aria-label={`Initial future slot ${idx + 1}`}
                    value={slotVal}
                    onChange={(e) =>
                      setInitialSlotInputs((prev) =>
                        prev.map((v, i) => (i === idx ? e.target.value : v))
                      )
                    }
                    className="flex-1 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] text-[var(--ss-ink-primary)] px-3 py-1.5 text-xs sm:text-sm focus:outline-none focus:border-[var(--ss-border-strong)]"
                  />
                  {initialSlotInputs.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setInitialSlotInputs((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove initial slot"
                      className="p-1.5 text-[var(--ss-danger)] hover:bg-[var(--ss-danger-bg)] rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="offer-tags" className="block text-xs font-semibold uppercase text-[var(--ss-ink-secondary)]">
              Tags (comma separated)
            </label>
            <input
              id="offer-tags"
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] text-[var(--ss-ink-primary)] px-3.5 py-2 text-sm focus:outline-none focus:border-[var(--ss-border-strong)]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="offer-description" className="block text-xs font-semibold uppercase text-[var(--ss-ink-secondary)]">
              What Learners Will Gain
            </label>
            <textarea
              id="offer-description"
              required
              minLength={10}
              maxLength={600}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the session format, prerequisites, and practical takeaway..."
              className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] text-[var(--ss-ink-primary)] px-3.5 py-2 text-sm focus:outline-none focus:border-[var(--ss-border-strong)]"
            />
          </div>

          <button
            type="submit"
            disabled={mutating}
            className="ss-cta-glow w-full py-2.5 px-4 rounded-xl text-sm font-bold transition cursor-pointer disabled:opacity-50"
          >
            {mutating ? 'Publishing...' : 'Publish Offer'}
          </button>
        </form>

        {/* Active Member Offers & Slot Management */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-lg font-bold text-[var(--ss-ink-primary)]">
            Your Teaching Offers ({myOffers.length})
          </h2>

          {myOffers.length === 0 ? (
            <div className="ss-glass rounded-2xl border-dashed border-[var(--ss-border-strong)] p-8 text-center text-sm text-[var(--ss-ink-secondary)]">
              {activeMember.name} has not published any offers yet. Use the Create Offer studio to
              publish one.
            </div>
          ) : (
            myOffers.map((offer) => {
              const offerSlots = workspace.slots.filter((slot) => slot.offerId === offer.id);
              const inputValue = slotStartByOffer[offer.id] ?? defaultSlotLocalInput(24);

              return (
                <article
                  key={offer.id}
                  className="ss-glass-elevated rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                            offer.status === 'ACTIVE'
                              ? 'bg-[var(--ss-success-bg)] text-[var(--ss-success)] border-[var(--ss-success-border)]'
                              : 'bg-[var(--ss-cancelled-bg)] text-[var(--ss-cancelled)] border-[var(--ss-cancelled-border)]'
                          }`}
                        >
                          {offer.status}
                        </span>
                        <span className="text-xs text-[var(--ss-ink-secondary)] tabular-nums">
                          {offer.category} · {offer.level} · {offer.durationMinutes}m ·{' '}
                          {offer.creditCost} cr
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-[var(--ss-ink-primary)]">
                        {offer.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      disabled={mutating}
                      onClick={() =>
                        void onToggleOfferStatus(
                          offer.id,
                          offer.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] text-xs font-semibold text-[var(--ss-ink-primary)] hover:border-[var(--ss-border-strong)] cursor-pointer disabled:opacity-50"
                    >
                      {offer.status === 'ACTIVE' ? (
                        <>
                          <PauseCircle className="w-3.5 h-3.5" />
                          <span>Pause Offer</span>
                        </>
                      ) : (
                        <>
                          <PlayCircle className="w-3.5 h-3.5" />
                          <span>Activate Offer</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Slots List */}
                  <div className="space-y-2 pt-3 border-t border-[var(--ss-border-subtle)]">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ss-ink-secondary)]">
                      Time Slots ({offerSlots.length})
                    </div>

                    {offerSlots.length === 0 ? (
                      <p className="text-xs text-[var(--ss-ink-secondary)]">
                        No slots yet. Add an open future slot below so learners can book.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {offerSlots.map((slot) => (
                          <div
                            key={slot.id}
                            className="flex items-center justify-between rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] px-3 py-2 text-xs sm:text-sm"
                          >
                            <span className="text-[var(--ss-ink-primary)]">{formatSlotWindow(slot.startTime, slot.endTime)}</span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-semibold px-2 py-0.5 rounded-full text-xs ${
                                  slot.status === 'OPEN'
                                    ? 'bg-[var(--ss-success-bg)] text-[var(--ss-success)]'
                                    : 'bg-[var(--ss-pending-bg)] text-[var(--ss-pending)]'
                                }`}
                              >
                                {slot.status}
                              </span>
                              {slot.status === 'OPEN' && (
                                <button
                                  type="button"
                                  disabled={mutating}
                                  onClick={() => void onDeleteSlot(slot.id)}
                                  aria-label="Delete open slot"
                                  className="p-1 text-[var(--ss-danger)] hover:bg-[var(--ss-danger-bg)] rounded-lg cursor-pointer disabled:opacity-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Add Slot Control */}
                    <div className="flex flex-col sm:flex-row gap-2 pt-2">
                      <input
                        type="datetime-local"
                        aria-label={`New slot start time for ${offer.title}`}
                        value={inputValue}
                        onChange={(e) =>
                          setSlotStartByOffer((prev) => ({
                            ...prev,
                            [offer.id]: e.target.value
                          }))
                        }
                        className="flex-1 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] text-[var(--ss-ink-primary)] px-3 py-1.5 text-xs sm:text-sm focus:outline-none focus:border-[var(--ss-border-strong)]"
                      />
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void handleAddSlot(offer.id)}
                        className="ss-cta-glow inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer disabled:opacity-50"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        <span>Add {offer.durationMinutes}m Slot</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
