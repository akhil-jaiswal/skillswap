import { CalendarClock, Coins, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { BookSessionPayload, Member, WorkspaceState } from '../types/skillswap.ts';
import { formatSlotWindow, getMemberName } from './formatters.ts';

interface SessionBookingHubProps {
  workspace: WorkspaceState;
  activeMember: Member;
  mutating: boolean;
  onConfirmBooking: (payload: BookSessionPayload) => Promise<boolean>;
  onNavigateToSessions: () => void;
}

export function SessionBookingHub({
  workspace,
  activeMember,
  mutating,
  onConfirmBooking,
  onNavigateToSessions
}: SessionBookingHubProps) {
  const bookableOffers = workspace.offers.filter(
    (offer) =>
      offer.status === 'ACTIVE' &&
      offer.mentorId !== activeMember.id &&
      workspace.slots.some((slot) => slot.offerId === offer.id && slot.status === 'OPEN')
  );

  const [selectedOfferId, setSelectedOfferId] = useState<string>(bookableOffers[0]?.id ?? '');
  const selectedOffer =
    bookableOffers.find((o) => o.id === selectedOfferId) ?? bookableOffers[0] ?? null;

  const openSlotsForOffer = selectedOffer
    ? workspace.slots.filter((s) => s.offerId === selectedOffer.id && s.status === 'OPEN')
    : [];

  const [selectedSlotId, setSelectedSlotId] = useState<string>(openSlotsForOffer[0]?.id ?? '');
  const resolvedSlotId = openSlotsForOffer.some((s) => s.id === selectedSlotId)
    ? selectedSlotId
    : (openSlotsForOffer[0]?.id ?? '');

  const [note, setNote] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOffer || !resolvedSlotId) return;
    const ok = await onConfirmBooking({
      learnerId: activeMember.id,
      offerId: selectedOffer.id,
      slotId: resolvedSlotId,
      note
    });
    if (ok) {
      setNote('');
      onNavigateToSessions();
    }
  };

  return (
    <section aria-labelledby="booking-hub-heading" className="space-y-6">
      <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-6 shadow-[var(--ss-shadow-card)] space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ss-brand-primary)] bg-[var(--ss-bg-accent-soft)] px-3 py-1 rounded-full">
          <CalendarClock className="w-3.5 h-3.5" />
          <span>Session Booking</span>
        </div>
        <h1 id="booking-hub-heading" className="text-2xl font-extrabold tracking-tight">
          Reserve a peer session with escrowed time credits
        </h1>
        <p className="text-sm text-[var(--ss-ink-secondary)]">
          Booking as <strong>{activeMember.name}</strong> ({activeMember.availableCredits}{' '}
          available credits). Credits are held safely in escrow and released only when completed.
        </p>
      </div>

      {bookableOffers.length === 0 ? (
        <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-dashed border-[var(--ss-border-strong)] p-10 text-center space-y-2">
          <p className="font-semibold">No peer offers currently have open slots.</p>
          <p className="text-sm text-[var(--ss-ink-secondary)]">
            Switch members or add open slots from Mentor Desk to test booking flows.
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start"
        >
          <div className="lg:col-span-3 rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-6 shadow-[var(--ss-shadow-card)] space-y-5">
            <div className="space-y-2">
              <label htmlFor="hub-offer-select" className="block text-sm font-semibold">
                1. Choose Skill Offer
              </label>
              <select
                id="hub-offer-select"
                value={selectedOffer?.id ?? ''}
                onChange={(e) => setSelectedOfferId(e.target.value)}
                className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3.5 py-2.5 text-sm font-medium"
              >
                {bookableOffers.map((offer) => (
                  <option key={offer.id} value={offer.id}>
                    {offer.title} — {getMemberName(workspace.members, offer.mentorId)} (
                    {offer.creditCost} cr · {offer.durationMinutes}m)
                  </option>
                ))}
              </select>
            </div>

            {selectedOffer && (
              <div className="space-y-2">
                <label className="block text-sm font-semibold">2. Choose an Open Time Slot</label>
                <div className="space-y-2">
                  {openSlotsForOffer.map((slot) => (
                    <label
                      key={slot.id}
                      className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer ${
                        resolvedSlotId === slot.id
                          ? 'border-[var(--ss-brand-primary)] bg-[var(--ss-bg-accent-soft)]'
                          : 'border-[var(--ss-border-subtle)]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 text-sm font-medium">
                        <input
                          type="radio"
                          name="hubSlot"
                          checked={resolvedSlotId === slot.id}
                          onChange={() => setSelectedSlotId(slot.id)}
                          className="accent-[var(--ss-brand-primary)]"
                        />
                        {formatSlotWindow(slot.startTime, slot.endTime)}
                      </span>
                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        OPEN
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="hub-note" className="block text-sm font-semibold">
                3. Session Goal / Context
              </label>
              <textarea
                id="hub-note"
                rows={3}
                maxLength={400}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="What specific problem, code review, or concept do you want to cover?"
                className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {selectedOffer && (
            <aside className="lg:col-span-2 rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-6 shadow-[var(--ss-shadow-card)] space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--ss-brand-primary)]">
                <ShieldCheck className="w-4 h-4" />
                <span>Credit Escrow Preview</span>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[var(--ss-ink-secondary)]">Mentor</span>
                  <span className="font-semibold">
                    {getMemberName(workspace.members, selectedOffer.mentorId)}
                  </span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span className="text-[var(--ss-ink-secondary)]">Session Cost</span>
                  <span className="font-bold text-[var(--ss-credit-gold)] inline-flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5" />
                    {selectedOffer.creditCost} credits
                  </span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span className="text-[var(--ss-ink-secondary)]">Your Available Credits</span>
                  <span className="font-semibold">{activeMember.availableCredits} credits</span>
                </div>
                <div className="flex justify-between tabular-nums pt-2 border-t border-[var(--ss-border-subtle)]">
                  <span className="font-semibold">Remaining Available</span>
                  <span className="font-bold">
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
                className="w-full py-3 px-4 rounded-xl bg-[var(--ss-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--ss-brand-primary-hover)] transition cursor-pointer disabled:opacity-50"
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
