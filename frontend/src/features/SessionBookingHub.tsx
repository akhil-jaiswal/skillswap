import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Coins,
  ShieldCheck
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { BookingMutationResult } from '../hooks/useWorkspace.ts';
import type { Booking, BookSessionPayload, Member, WorkspaceState } from '../types/skillswap.ts';
import { formatSlotWindow, getOpenFutureSlots } from './formatters.ts';

interface SessionBookingHubProps {
  workspace: WorkspaceState;
  activeMember: Member;
  mutating: boolean;
  onConfirmBooking: (payload: BookSessionPayload) => Promise<BookingMutationResult>;
  onNavigateToSessions: () => void;
}

export function SessionBookingHub({
  workspace,
  activeMember,
  mutating,
  onConfirmBooking,
  onNavigateToSessions
}: SessionBookingHubProps) {
  const nowMs = Date.now();
  const bookableOffers = workspace.offers.filter(
    (offer) =>
      offer.status === 'ACTIVE' &&
      offer.mentorId !== activeMember.id &&
      getOpenFutureSlots(workspace.slots, offer.id, nowMs).length > 0
  );

  const [selectedOfferId, setSelectedOfferId] = useState<string>(bookableOffers[0]?.id ?? '');
  const selectedOffer =
    bookableOffers.find((o) => o.id === selectedOfferId) ?? bookableOffers[0] ?? null;

  const openSlotsForOffer = selectedOffer
    ? getOpenFutureSlots(workspace.slots, selectedOffer.id, nowMs)
    : [];

  const [selectedSlotId, setSelectedSlotId] = useState<string>(openSlotsForOffer[0]?.id ?? '');
  const resolvedSlotId = openSlotsForOffer.some((s) => s.id === selectedSlotId)
    ? selectedSlotId
    : (openSlotsForOffer[0]?.id ?? '');

  const [note, setNote] = useState('');
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [confirmedReceipt, setConfirmedReceipt] = useState<{
    booking: Booking;
    updatedCredits: number;
  } | null>(null);

  const activeBookingsCount = workspace.bookings.filter(
    (b) => b.learnerId === activeMember.id && b.status === 'BOOKED'
  ).length;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOffer || !resolvedSlotId || mutating) return;
    setInlineError(null);
    const res = await onConfirmBooking({
      learnerId: activeMember.id,
      offerId: selectedOffer.id,
      slotId: resolvedSlotId,
      note
    });
    if (res.ok) {
      setNote('');
      setConfirmedReceipt({
        booking: res.booking,
        updatedCredits: res.updatedAvailableCredits
      });
    } else {
      setInlineError(res.error);
    }
  };

  return (
    <section aria-labelledby="booking-hub-heading" className="space-y-6">
      <div className="ss-glass-elevated rounded-2xl p-6 space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ss-brand-primary)] bg-[var(--ss-bg-accent-soft)] border border-[var(--ss-border-strong)] px-3 py-1 rounded-full">
          <CalendarClock className="w-3.5 h-3.5" />
          <span>Session Booking</span>
        </div>
        <h1 id="booking-hub-heading" className="text-2xl font-extrabold tracking-tight text-[var(--ss-ink-primary)]">
          Reserve a peer session with escrowed time credits
        </h1>
        <p className="text-sm text-[var(--ss-ink-secondary)]">
          Booking as <strong className="text-[var(--ss-ink-primary)]">{activeMember.name}</strong> ({activeMember.availableCredits}{' '}
          available · {activeBookingsCount}/3 active bookings).
        </p>
      </div>

      {confirmedReceipt && (
        <div className="ss-glass rounded-2xl bg-[var(--ss-success-bg)] border border-[var(--ss-success-border)] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-bold text-[var(--ss-success)]">
              <CheckCircle2 className="w-5 h-5" />
              <span>Booking Confirmed ({confirmedReceipt.booking.id})</span>
            </div>
            <p className="text-sm text-[var(--ss-ink-primary)]">
              Held -{confirmedReceipt.booking.creditCost} credits · Updated balance:{' '}
              <strong>{confirmedReceipt.updatedCredits} credits</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateToSessions}
            className="ss-cta-glow inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer shrink-0"
          >
            <span>View My Sessions</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {bookableOffers.length === 0 ? (
        <div className="ss-glass rounded-2xl border-dashed border-[var(--ss-border-strong)] p-10 text-center space-y-2">
          <p className="font-semibold text-[var(--ss-ink-primary)]">No peer offers currently have open future slots.</p>
          <p className="text-sm text-[var(--ss-ink-secondary)]">
            Switch members or add open slots from Mentor Desk to test booking flows.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
          <div className="lg:col-span-3 ss-glass-elevated rounded-2xl p-6 space-y-5">
            {inlineError && (
              <div
                role="alert"
                className="rounded-xl bg-[var(--ss-danger-bg)] border border-[var(--ss-danger-border)] p-3.5 flex items-start gap-2 text-sm text-[var(--ss-danger)]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{inlineError}</span>
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="hub-offer-select" className="block text-sm font-semibold text-[var(--ss-ink-primary)]">
                1. Choose Skill Offer
              </label>
              <select
                id="hub-offer-select"
                value={selectedOffer?.id ?? ''}
                onChange={(e) => {
                  setSelectedOfferId(e.target.value);
                  setInlineError(null);
                }}
                className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] text-[var(--ss-ink-primary)] px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:border-[var(--ss-border-strong)]"
              >
                {bookableOffers.map((offer) => (
                  <option key={offer.id} value={offer.id}>
                    {offer.title} — {offer.mentorName} ({offer.creditCost} cr ·{' '}
                    {offer.durationMinutes}m)
                  </option>
                ))}
              </select>
            </div>

            {selectedOffer && (
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-[var(--ss-ink-primary)]">2. Choose an Open Future Slot</label>
                <div className="space-y-2">
                  {openSlotsForOffer.map((slot) => (
                    <label
                      key={slot.id}
                      className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                        resolvedSlotId === slot.id
                          ? 'border-[var(--ss-border-strong)] bg-[var(--ss-bg-accent-soft)]'
                          : 'bg-[var(--ss-bg-surface-2)] border-[var(--ss-border-subtle)] hover:border-[var(--ss-border-strong)]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 text-sm font-medium text-[var(--ss-ink-primary)]">
                        <input
                          type="radio"
                          name="hubSlot"
                          checked={resolvedSlotId === slot.id}
                          onChange={() => {
                            setSelectedSlotId(slot.id);
                            setInlineError(null);
                          }}
                          className="accent-[var(--ss-brand-primary)]"
                        />
                        {formatSlotWindow(slot.startTime, slot.endTime)}
                      </span>
                      <span className="text-xs font-semibold text-[var(--ss-success)] bg-[var(--ss-success-bg)] border border-[var(--ss-success-border)] px-2 py-0.5 rounded-full">
                        OPEN
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="hub-note" className="block text-sm font-semibold text-[var(--ss-ink-primary)]">
                3. Session Goal / Context
              </label>
              <textarea
                id="hub-note"
                rows={3}
                maxLength={400}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="What specific problem, code review, or concept do you want to cover?"
                className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] text-[var(--ss-ink-primary)] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[var(--ss-border-strong)]"
              />
            </div>
          </div>

          {selectedOffer && (
            <aside className="lg:col-span-2 ss-glass-elevated rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--ss-brand-primary)]">
                <ShieldCheck className="w-4 h-4" />
                <span>4. Review & Confirm Escrow</span>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[var(--ss-ink-secondary)]">Mentor</span>
                  <span className="font-semibold text-[var(--ss-ink-primary)]">{selectedOffer.mentorName}</span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span className="text-[var(--ss-ink-secondary)]">Active Bookings</span>
                  <span className="font-semibold text-[var(--ss-ink-primary)]">{activeBookingsCount} / 3</span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span className="text-[var(--ss-ink-secondary)]">Session Cost</span>
                  <span className="font-bold text-[var(--ss-credit-gold-ink)] inline-flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5" />
                    {selectedOffer.creditCost} credits
                  </span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span className="text-[var(--ss-ink-secondary)]">Your Available Credits</span>
                  <span className="font-semibold text-[var(--ss-ink-primary)]">{activeMember.availableCredits} credits</span>
                </div>
                <div className="flex justify-between tabular-nums pt-2 border-t border-[var(--ss-border-subtle)]">
                  <span className="font-semibold text-[var(--ss-ink-primary)]">Balance After Booking</span>
                  <span className="font-bold text-[var(--ss-brand-primary)]">
                    {activeMember.availableCredits - selectedOffer.creditCost} credits
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={
                  mutating ||
                  !resolvedSlotId ||
                  activeMember.availableCredits < selectedOffer.creditCost
                }
                className={`w-full py-3 px-4 rounded-xl text-sm font-bold transition ${
                  mutating ||
                  !resolvedSlotId ||
                  activeMember.availableCredits < selectedOffer.creditCost
                    ? 'bg-[var(--ss-bg-muted)] text-[var(--ss-ink-muted)] border border-[var(--ss-border-subtle)] cursor-not-allowed'
                    : 'ss-cta-glow cursor-pointer'
                }`}
              >
                {activeMember.availableCredits < selectedOffer.creditCost
                  ? 'Insufficient Available Credits'
                  : mutating
                    ? 'Booking...'
                    : 'Confirm Session & Lock Escrow'}
              </button>
            </aside>
          )}
        </form>
      )}
    </section>
  );
}
