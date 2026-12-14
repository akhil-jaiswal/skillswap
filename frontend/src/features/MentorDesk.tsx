import {
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  Coins,
  GraduationCap,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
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

  // Mentor bookings sorted by start time ascending
  const mentorBookings = useMemo(() => {
    return workspace.bookings
      .filter((booking) => booking.mentorId === activeMember.id)
      .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));
  }, [activeMember.id, workspace.bookings]);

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

  // Per-offer new slot datetime state
  const [slotStartByOffer, setSlotStartByOffer] = useState<Record<string, string>>({});

  const handleCreateOffer = async (e: FormEvent) => {
    e.preventDefault();
    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const initialSlots = initialSlotInputs
      .map((localValue) => {
        const parsed = new Date(localValue);
        if (Number.isNaN(parsed.getTime())) return null;
        return { startTime: parsed.toISOString() };
      })
      .filter((item): item is { startTime: string } => item !== null);

    const ok = await onCreateOffer({
      mentorId: activeMember.id,
      title,
      category,
      level,
      description,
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
      <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-6 shadow-[var(--ss-shadow-card)] space-y-1.5">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ss-brand-primary)] bg-[var(--ss-bg-accent-soft)] px-3 py-1 rounded-full">
          <GraduationCap className="w-3.5 h-3.5" />
          <span>Mentor Desk</span>
        </div>
        <h1 id="mentor-desk-heading" className="text-2xl font-extrabold tracking-tight">
          Teach as {activeMember.name} & Earn Time Credits
        </h1>
        <p className="text-sm text-[var(--ss-ink-secondary)]">
          Publish 30- or 60-minute skill offers (1–5 credits) with at least one future time slot,
          manage upcoming learner bookings, and complete started sessions to earn credits.
        </p>
      </div>

      {/* Bookings on Selected Mentor's Offers (Sorted by Start Time) */}
      <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-6 shadow-[var(--ss-shadow-card)] space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-[var(--ss-brand-primary)]" />
            <span>Bookings on Your Offers ({mentorBookings.length})</span>
          </h2>
          <span className="text-xs text-[var(--ss-ink-muted)]">Sorted by start time</span>
        </div>

        {mentorBookings.length === 0 ? (
          <p className="text-sm text-[var(--ss-ink-secondary)]">
            No learners have booked {activeMember.name}&apos;s offers yet.
          </p>
        ) : (
          <div className="space-y-3">
            {mentorBookings.map((booking) => {
              const learnerName = getMemberName(workspace.members, booking.learnerId);
              const hasStarted = nowMs > Date.parse(booking.startTime);
              return (
                <div
                  key={booking.id}
                  className="rounded-xl bg-[var(--ss-bg-muted)] border border-[var(--ss-border-subtle)] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold px-2 py-0.5 rounded-full bg-white border border-[var(--ss-border-subtle)]">
                        {booking.status}
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-[var(--ss-credit-gold)]">
                        <Coins className="w-3.5 h-3.5" />
                        {booking.creditCost} credits
                      </span>
                      {booking.status === 'BOOKED' && (
                        <span
                          className={`font-semibold px-2 py-0.5 rounded-full ${
                            hasStarted
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {hasStarted ? 'Started — Ready to Complete' : 'Upcoming'}
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-sm">{booking.skillTitle}</div>
                    <div className="text-xs text-[var(--ss-ink-secondary)]">
                      Learner: <strong>{learnerName}</strong> ·{' '}
                      {formatSlotWindow(booking.startTime, booking.endTime)}
                    </div>
                  </div>

                  {booking.status === 'BOOKED' && (
                    <button
                      type="button"
                      disabled={mutating}
                      onClick={() => void onCompleteBooking(booking.id)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-800 transition cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Complete & Earn {booking.creditCost} cr</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Publish Offer Form */}
        <form
          onSubmit={handleCreateOffer}
          className="lg:col-span-5 rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-6 shadow-[var(--ss-shadow-card)] space-y-4"
        >
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Plus className="w-5 h-5 text-[var(--ss-brand-primary)]" />
            <span>Publish New Skill Offer</span>
          </h2>

          <div className="space-y-1">
            <label htmlFor="offer-title" className="block text-xs font-semibold uppercase">
              Session Title
            </label>
            <input
              id="offer-title"
              type="text"
              required
              minLength={3}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. TypeScript API Contracts & Zod"
              className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="offer-category" className="block text-xs font-semibold uppercase">
                Category
              </label>
              <input
                id="offer-category"
                type="text"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="offer-level" className="block text-xs font-semibold uppercase">
                Level
              </label>
              <select
                id="offer-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as SkillLevel)}
                className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3 py-2 text-sm"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="offer-duration" className="block text-xs font-semibold uppercase">
                Duration
              </label>
              <select
                id="offer-duration"
                value={durationMinutes}
                onChange={(e) =>
                  setDurationMinutes(Number(e.target.value) as OfferDurationMinutes)
                }
                className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3 py-2 text-sm"
              >
                <option value={30}>30 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="offer-credits" className="block text-xs font-semibold uppercase">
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
                className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase">
                Initial Future Slots (At least 1 required)
              </label>
              <button
                type="button"
                onClick={() =>
                  setInitialSlotInputs((prev) => [
                    ...prev,
                    defaultSlotLocalInput(26 + prev.length * 2)
                  ])
                }
                className="text-xs font-semibold text-[var(--ss-brand-primary)] hover:underline cursor-pointer"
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
                    className="flex-1 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3 py-1.5 text-xs sm:text-sm"
                  />
                  {initialSlotInputs.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setInitialSlotInputs((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove initial slot"
                      className="p-1.5 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="offer-tags" className="block text-xs font-semibold uppercase">
              Tags (comma separated)
            </label>
            <input
              id="offer-tags"
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3.5 py-2 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="offer-description" className="block text-xs font-semibold uppercase">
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
              className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3.5 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={mutating}
            className="w-full py-2.5 px-4 rounded-xl bg-[var(--ss-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--ss-brand-primary-hover)] transition cursor-pointer disabled:opacity-50"
          >
            {mutating ? 'Publishing...' : 'Publish Offer'}
          </button>
        </form>

        {/* Active Member Offers & Slot Management */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-lg font-bold">Your Teaching Offers ({myOffers.length})</h2>

          {myOffers.length === 0 ? (
            <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-dashed border-[var(--ss-border-strong)] p-8 text-center text-sm text-[var(--ss-ink-secondary)]">
              {activeMember.name} has not published any offers yet. Use the form on the left to
              publish one.
            </div>
          ) : (
            myOffers.map((offer) => {
              const offerSlots = workspace.slots.filter((slot) => slot.offerId === offer.id);
              const inputValue = slotStartByOffer[offer.id] ?? defaultSlotLocalInput(24);

              return (
                <article
                  key={offer.id}
                  className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-5 shadow-[var(--ss-shadow-card)] space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                            offer.status === 'ACTIVE'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-slate-100 text-slate-700 border border-slate-300'
                          }`}
                        >
                          {offer.status}
                        </span>
                        <span className="text-xs text-[var(--ss-ink-muted)] tabular-nums">
                          {offer.durationMinutes} min · {offer.creditCost} credits
                        </span>
                      </div>
                      <h3 className="text-base font-bold">{offer.title}</h3>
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
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--ss-border-subtle)] text-xs font-semibold hover:bg-[var(--ss-bg-muted)] cursor-pointer disabled:opacity-50"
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
                    <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ss-ink-muted)]">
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
                            className="flex items-center justify-between rounded-xl bg-[var(--ss-bg-muted)] px-3 py-2 text-xs sm:text-sm"
                          >
                            <span>{formatSlotWindow(slot.startTime, slot.endTime)}</span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-semibold px-2 py-0.5 rounded-full text-xs ${
                                  slot.status === 'OPEN'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-blue-50 text-blue-700'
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
                                  className="p-1 text-red-700 hover:bg-red-100 rounded-lg cursor-pointer disabled:opacity-50"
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
                        className="flex-1 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3 py-1.5 text-xs sm:text-sm"
                      />
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void handleAddSlot(offer.id)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--ss-ink-primary)] text-white text-xs font-semibold hover:bg-slate-800 transition cursor-pointer disabled:opacity-50"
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
