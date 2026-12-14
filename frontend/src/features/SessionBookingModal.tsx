import { AnimatePresence, motion } from 'framer-motion';
import { CalendarCheck2, Clock, Coins, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { BookSessionPayload, Member, Offer, WorkspaceState } from '../types/skillswap.ts';
import { formatSlotWindow, getOpenFutureSlots } from './formatters.ts';

interface SessionBookingModalProps {
  offer: Offer | null;
  workspace: WorkspaceState;
  activeMember: Member;
  mutating: boolean;
  onClose: () => void;
  onConfirmBooking: (payload: BookSessionPayload) => Promise<boolean>;
}

export function SessionBookingModal({
  offer,
  workspace,
  activeMember,
  mutating,
  onClose,
  onConfirmBooking
}: SessionBookingModalProps) {
  const openSlots = offer ? getOpenFutureSlots(workspace.slots, offer.id) : [];

  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [note, setNote] = useState<string>('');

  useEffect(() => {
    if (offer) {
      const firstOpen = getOpenFutureSlots(workspace.slots, offer.id)[0];
      setSelectedSlotId(firstOpen?.id ?? '');
      setNote('');
    }
  }, [offer, workspace.slots]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!offer || !selectedSlotId) return;
    const ok = await onConfirmBooking({
      learnerId: activeMember.id,
      offerId: offer.id,
      slotId: selectedSlotId,
      note
    });
    if (ok) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {offer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            className="w-full max-w-lg rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] shadow-[var(--ss-shadow-elevated)] overflow-hidden"
          >
            <div className="px-6 py-4 bg-[var(--ss-bg-muted)] border-b border-[var(--ss-border-subtle)] flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--ss-brand-primary)]">
                  Session Booking
                </p>
                <h2 id="booking-modal-title" className="text-lg font-bold">
                  {offer.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close booking dialog"
                className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--ss-ink-secondary)]">
                <span>
                  Mentor: <strong>{offer.mentorName}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  {offer.durationMinutes} min
                </span>
                <span className="inline-flex items-center gap-1.5 font-bold text-[var(--ss-credit-gold)]">
                  <Coins className="w-4 h-4" />
                  {offer.creditCost} {offer.creditCost === 1 ? 'credit' : 'credits'}
                </span>
              </div>

              {/* Slot Picker */}
              <div className="space-y-2">
                <label className="block text-sm font-semibold">Select an Open Future Slot</label>
                {openSlots.length === 0 ? (
                  <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                    No open future time slots remain for this offer.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {openSlots.map((slot) => (
                      <label
                        key={slot.id}
                        className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                          selectedSlotId === slot.id
                            ? 'border-[var(--ss-brand-primary)] bg-[var(--ss-bg-accent-soft)]'
                            : 'border-[var(--ss-border-subtle)] hover:border-[var(--ss-brand-primary)]/50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 text-sm font-medium">
                          <input
                            type="radio"
                            name="slotId"
                            value={slot.id}
                            checked={selectedSlotId === slot.id}
                            onChange={() => setSelectedSlotId(slot.id)}
                            className="accent-[var(--ss-brand-primary)]"
                          />
                          <span>{formatSlotWindow(slot.startTime, slot.endTime)}</span>
                        </div>
                        <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                          OPEN
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Learning Goal Note */}
              <div className="space-y-1.5">
                <label htmlFor="booking-note" className="block text-sm font-semibold">
                  Learning Goal / Agenda (Optional)
                </label>
                <textarea
                  id="booking-note"
                  rows={2}
                  maxLength={400}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Share what you want to focus on during the session..."
                  className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3.5 py-2 text-sm focus:outline-none focus:border-[var(--ss-brand-primary)]"
                />
              </div>

              {/* Escrow Breakdown */}
              <div className="rounded-xl bg-[var(--ss-bg-muted)] border border-[var(--ss-border-subtle)] p-4 space-y-2 text-sm">
                <div className="flex items-center gap-2 font-semibold text-[var(--ss-brand-primary)]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Escrow Protection Summary ({activeMember.name})</span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span className="text-[var(--ss-ink-secondary)]">Current Available Balance</span>
                  <span className="font-semibold">{activeMember.availableCredits} credits</span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span className="text-[var(--ss-ink-secondary)]">Held on Booking</span>
                  <span className="font-semibold text-[var(--ss-credit-gold)]">
                    -{offer.creditCost} credits
                  </span>
                </div>
                <div className="flex justify-between tabular-nums pt-2 border-t border-[var(--ss-border-subtle)]">
                  <span className="font-semibold">Available After Booking</span>
                  <span className="font-bold">
                    {activeMember.availableCredits - offer.creditCost} credits
                  </span>
                </div>
                <p className="text-xs text-[var(--ss-ink-muted)] pt-1">
                  Cancel ≥ 2h before start for a 100% refund; later cancellations refund 50%
                  (rounded down).
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-[var(--ss-border-subtle)] text-sm font-semibold hover:bg-[var(--ss-bg-muted)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    mutating ||
                    !selectedSlotId ||
                    activeMember.availableCredits < offer.creditCost
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--ss-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--ss-brand-primary-hover)] transition cursor-pointer disabled:opacity-50"
                >
                  <CalendarCheck2 className="w-4 h-4" />
                  <span>{mutating ? 'Confirming...' : 'Confirm & Escrow Credits'}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
