import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Coins,
  ShieldCheck,
  X
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { MagneticButton } from '../components/MagneticButton.tsx';
import type { BookingMutationResult } from '../hooks/useWorkspace.ts';
import type { Booking, Member, Offer, TimeSlot, WorkspaceState } from '../types/skillswap.ts';
import type { BookSessionPayload } from '../types/skillswap.ts';
import { formatSlotWindow, getOpenFutureSlots } from './formatters.ts';

interface SessionBookingModalProps {
  offer: Offer | null;
  workspace: WorkspaceState;
  activeMember: Member;
  mutating: boolean;
  onClose: () => void;
  onConfirmBooking: (payload: BookSessionPayload) => Promise<BookingMutationResult>;
  onViewMySessions: () => void;
}

function getLocalDateKey(isoString: string): string {
  const d = new Date(isoString);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function formatDateHeading(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
  return dt.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
}

function formatTimeRange(startIso: string, endIso: string): string {
  const start = new Date(startIso).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit'
  });
  const end = new Date(endIso).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit'
  });
  return `${start} – ${end}`;
}

export function SessionBookingModal({
  offer,
  workspace,
  activeMember,
  mutating,
  onClose,
  onConfirmBooking,
  onViewMySessions
}: SessionBookingModalProps) {
  const openSlots = useMemo(
    () => (offer ? getOpenFutureSlots(workspace.slots, offer.id) : []),
    [offer, workspace.slots]
  );

  const groupedDates = useMemo(() => {
    const groups = new Map<string, TimeSlot[]>();
    for (const slot of openSlots) {
      const key = getLocalDateKey(slot.startTime);
      const list = groups.get(key) ?? [];
      list.push(slot);
      groups.set(key, list);
    }
    return Array.from(groups.entries()).map(([dateKey, slots]) => ({
      dateKey,
      label: formatDateHeading(dateKey),
      slots
    }));
  }, [openSlots]);

  const [selectedDateKey, setSelectedDateKey] = useState<string>('');
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [confirmedReceipt, setConfirmedReceipt] = useState<{
    booking: Booking;
    updatedCredits: number;
  } | null>(null);

  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!offer) {
      setConfirmedReceipt(null);
      setInlineError(null);
      return;
    }
    setConfirmedReceipt(null);
    setInlineError(null);
    setNote('');
    const firstDate = groupedDates[0];
    setSelectedDateKey(firstDate?.dateKey ?? '');
    setSelectedSlotId(firstDate?.slots[0]?.id ?? '');
    setTimeout(() => closeBtnRef.current?.focus(), 20);
  }, [offer?.id]);

  // Reset confirmation if active member changes while open
  useEffect(() => {
    setInlineError(null);
  }, [activeMember.id]);

  useEffect(() => {
    if (!offer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [offer, onClose]);

  const slotsForSelectedDate = useMemo(() => {
    const match = groupedDates.find((g) => g.dateKey === selectedDateKey);
    return match?.slots ?? groupedDates[0]?.slots ?? [];
  }, [groupedDates, selectedDateKey]);

  const resolvedSlotId = slotsForSelectedDate.some((s) => s.id === selectedSlotId)
    ? selectedSlotId
    : (slotsForSelectedDate[0]?.id ?? '');

  const selectedSlot = slotsForSelectedDate.find((s) => s.id === resolvedSlotId) ?? null;

  const activeBookingsCount = workspace.bookings.filter(
    (b) => b.learnerId === activeMember.id && b.status === 'BOOKED'
  ).length;

  const handleDateChange = (dateKey: string) => {
    setSelectedDateKey(dateKey);
    const nextGroup = groupedDates.find((g) => g.dateKey === dateKey);
    setSelectedSlotId(nextGroup?.slots[0]?.id ?? '');
    setInlineError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!offer || !resolvedSlotId || mutating) return;
    setInlineError(null);
    const res = await onConfirmBooking({
      learnerId: activeMember.id,
      offerId: offer.id,
      slotId: resolvedSlotId,
      note
    });
    if (res.ok) {
      setConfirmedReceipt({
        booking: res.booking,
        updatedCredits: res.updatedAvailableCredits
      });
    } else {
      setInlineError(res.error);
    }
  };

  return (
    <AnimatePresence>
      {offer && (
        <div
          className="fixed inset-0 z-[var(--ss-z-modal)] flex items-end sm:items-stretch sm:justify-end bg-[#040b14]/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
        >
          <motion.div
            initial={{ x: 24, y: 12 }}
            animate={{ x: 0, y: 0 }}
            exit={{ x: 24, y: 12 }}
            transition={{ duration: 0.16 }}
            className="ss-glass-elevated w-full sm:max-w-xl rounded-t-2xl sm:rounded-none sm:border-l border-[var(--ss-border-subtle)] flex flex-col max-h-[92vh] sm:max-h-full overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 sm:px-6 py-4 bg-[var(--ss-bg-surface-2)] border-b border-[var(--ss-border-subtle)] flex items-start justify-between gap-3 shrink-0">
              <div className="space-y-0.5 min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--ss-brand-primary)]">
                  Session Booking
                </p>
                <h2
                  id="booking-modal-title"
                  className="text-lg font-extrabold text-[var(--ss-ink-primary)] truncate"
                >
                  {offer.title}
                </h2>
                <p className="text-xs text-[var(--ss-ink-secondary)]">
                  Mentor: <strong className="text-[var(--ss-ink-primary)]">{offer.mentorName}</strong> · {offer.durationMinutes} min ·{' '}
                  {offer.creditCost} {offer.creditCost === 1 ? 'credit' : 'credits'}
                </p>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close booking dialog"
                className="p-2 rounded-xl hover:bg-[var(--ss-bg-muted)] text-[var(--ss-ink-secondary)] cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {confirmedReceipt ? (
              /* Success Confirmation State */
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.18 }}
                className="p-6 space-y-5 overflow-y-auto flex-1"
              >
                <div className="rounded-2xl bg-[var(--ss-success-bg)] border border-[var(--ss-success-border)] p-5 space-y-2">
                  <div className="flex items-center gap-2.5 text-[var(--ss-success)] font-bold">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Session Booked & Confirmed</span>
                  </div>
                  <p className="text-sm text-[var(--ss-ink-primary)]">
                    Your booking has been committed atomically to PostgreSQL. Credits are held in
                    escrow until completion.
                  </p>
                </div>

                <div className="rounded-2xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-5 space-y-3 text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--ss-ink-secondary)]">Booking ID</span>
                    <span
                      data-testid="confirmed-booking-id"
                      className="font-mono font-bold text-[var(--ss-ink-primary)]"
                    >
                      {confirmedReceipt.booking.id}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--ss-ink-secondary)]">Scheduled Window</span>
                    <span className="font-semibold text-right text-[var(--ss-ink-primary)]">
                      {formatSlotWindow(
                        confirmedReceipt.booking.startTime,
                        confirmedReceipt.booking.endTime
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 tabular-nums">
                    <span className="text-[var(--ss-ink-secondary)]">Credits Held in Escrow</span>
                    <span className="font-bold text-[var(--ss-credit-gold-ink)]">
                      -{confirmedReceipt.booking.creditCost} credits
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 tabular-nums pt-2 border-t border-[var(--ss-border-subtle)]">
                    <span className="font-semibold text-[var(--ss-ink-primary)]">Updated Wallet Balance</span>
                    <span className="font-extrabold text-[var(--ss-brand-primary)]">
                      {confirmedReceipt.updatedCredits} credits
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onViewMySessions();
                    }}
                    className="ss-cta-glow flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
                  >
                    <span>View My Sessions</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl border border-[var(--ss-border-subtle)] text-sm font-semibold text-[var(--ss-ink-primary)] hover:bg-[var(--ss-bg-muted)] cursor-pointer"
                  >
                    Back to Marketplace
                  </button>
                </div>
              </motion.div>
            ) : (
              /* 4-Step Booking Progression */
              <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
                {inlineError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[var(--ss-danger-bg)] border border-[var(--ss-danger-border)] p-3.5 flex items-start gap-2.5 text-sm text-[var(--ss-danger)]"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{inlineError}</span>
                  </div>
                )}

                {/* Step 1: Select a date */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ss-ink-secondary)]">
                    <span className="w-5 h-5 rounded-full bg-[var(--ss-bg-accent-soft)] border border-[var(--ss-border-strong)] text-[var(--ss-brand-primary)] inline-flex items-center justify-center text-[11px]">
                      1
                    </span>
                    <span>Select a Date</span>
                  </div>

                  {groupedDates.length === 0 ? (
                    <p className="text-sm text-[var(--ss-danger)] bg-[var(--ss-danger-bg)] border border-[var(--ss-danger-border)] rounded-xl p-3">
                      No open future slots remain for this offer.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {groupedDates.map((group) => {
                        const isSelected =
                          (selectedDateKey || groupedDates[0]?.dateKey) === group.dateKey;
                        return (
                          <button
                            key={group.dateKey}
                            type="button"
                            onClick={() => handleDateChange(group.dateKey)}
                            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                              isSelected
                                ? 'ss-cta-glow border-transparent'
                                : 'bg-[var(--ss-bg-surface-2)] text-[var(--ss-ink-primary)] border-[var(--ss-border-subtle)] hover:border-[var(--ss-border-strong)]'
                            }`}
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{group.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Step 2: Select an available slot */}
                {slotsForSelectedDate.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ss-ink-secondary)]">
                      <span className="w-5 h-5 rounded-full bg-[var(--ss-bg-accent-soft)] border border-[var(--ss-border-strong)] text-[var(--ss-brand-primary)] inline-flex items-center justify-center text-[11px]">
                        2
                      </span>
                      <span>Select an Available Slot</span>
                    </div>

                    <div className="space-y-2">
                      {slotsForSelectedDate.map((slot) => (
                        <label
                          key={slot.id}
                          className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                            resolvedSlotId === slot.id
                              ? 'border-[var(--ss-border-strong)] bg-[var(--ss-bg-accent-soft)]'
                              : 'bg-[var(--ss-bg-surface-2)] border-[var(--ss-border-subtle)] hover:border-[var(--ss-border-strong)]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 text-sm font-semibold text-[var(--ss-ink-primary)]">
                            <input
                              type="radio"
                              name="slotId"
                              value={slot.id}
                              checked={resolvedSlotId === slot.id}
                              onChange={() => {
                                setSelectedSlotId(slot.id);
                                setInlineError(null);
                              }}
                              className="accent-[var(--ss-brand-primary)]"
                            />
                            <Clock className="w-4 h-4 text-[var(--ss-brand-primary)]" />
                            <span>{formatTimeRange(slot.startTime, slot.endTime)}</span>
                          </div>
                          <span className="text-[11px] font-bold text-[var(--ss-success)] bg-[var(--ss-success-bg)] border border-[var(--ss-success-border)] px-2 py-0.5 rounded-full">
                            OPEN
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Step 3: Review session details & policy */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ss-ink-secondary)]">
                    <span className="w-5 h-5 rounded-full bg-[var(--ss-bg-accent-soft)] border border-[var(--ss-border-strong)] text-[var(--ss-brand-primary)] inline-flex items-center justify-center text-[11px]">
                      3
                    </span>
                    <span>Review Session & Escrow Summary</span>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="booking-note" className="block text-xs font-semibold text-[var(--ss-ink-primary)]">
                      Learning Goal / Agenda (Optional)
                    </label>
                    <textarea
                      id="booking-note"
                      rows={2}
                      maxLength={400}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Share what you want to focus on during the session..."
                      className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] text-[var(--ss-ink-primary)] px-3.5 py-2 text-sm focus:outline-none focus:border-[var(--ss-border-strong)]"
                    />
                  </div>

                  <div className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-4 space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--ss-ink-secondary)]">Selected Window</span>
                      <span className="font-semibold text-right text-[var(--ss-ink-primary)]">
                        {selectedSlot
                          ? formatSlotWindow(selectedSlot.startTime, selectedSlot.endTime)
                          : '—'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between tabular-nums">
                      <span className="text-[var(--ss-ink-secondary)]">
                        Active Learner Bookings
                      </span>
                      <span className="font-semibold text-[var(--ss-ink-primary)]">{activeBookingsCount} / 3</span>
                    </div>
                    <div className="flex items-center justify-between tabular-nums">
                      <span className="text-[var(--ss-ink-secondary)]">
                        Current Wallet ({activeMember.name})
                      </span>
                      <span className="font-semibold text-[var(--ss-ink-primary)]">{activeMember.availableCredits} credits</span>
                    </div>
                    <div className="flex items-center justify-between tabular-nums">
                      <span className="text-[var(--ss-ink-secondary)]">Session Cost (Held)</span>
                      <span className="font-bold text-[var(--ss-credit-gold-ink)] inline-flex items-center gap-1">
                        <Coins className="w-3.5 h-3.5" />-{offer.creditCost} credits
                      </span>
                    </div>
                    <div className="flex items-center justify-between tabular-nums pt-2 border-t border-[var(--ss-border-subtle)]">
                      <span className="font-bold text-[var(--ss-ink-primary)]">Balance After Booking</span>
                      <span className="font-extrabold text-[var(--ss-brand-primary)]">
                        {activeMember.availableCredits - offer.creditCost} credits
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[var(--ss-bg-accent-soft)] border border-[var(--ss-border-strong)] p-3 text-xs text-[var(--ss-ink-primary)] flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-[var(--ss-brand-primary)] shrink-0 mt-0.5" />
                    <span>
                      <strong>Two-Hour Refund Policy:</strong> Cancel at least 2 hours before start
                      for a 100% refund. Cancellations inside 2 hours refund{' '}
                      <code>Math.floor(cost / 2)</code> credits ({Math.floor(offer.creditCost / 2)}{' '}
                      cr) with remainder retained in the cancellation reserve.
                    </span>
                  </div>
                </div>

                {/* Step 4: Confirm booking */}
                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--ss-border-subtle)]">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl border border-[var(--ss-border-subtle)] text-sm font-semibold text-[var(--ss-ink-secondary)] hover:text-[var(--ss-ink-primary)] hover:bg-[var(--ss-bg-muted)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <MagneticButton
                    type="submit"
                    disabled={
                      mutating ||
                      !resolvedSlotId ||
                      activeMember.availableCredits < offer.creditCost
                    }
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition ${
                      mutating ||
                      !resolvedSlotId ||
                      activeMember.availableCredits < offer.creditCost
                        ? 'bg-[var(--ss-bg-muted)] text-[var(--ss-ink-muted)] border border-[var(--ss-border-subtle)] cursor-not-allowed'
                        : 'ss-cta-glow cursor-pointer'
                    }`}
                  >
                    <CalendarCheck2 className="w-4 h-4" />
                    <span>{mutating ? 'Confirming...' : 'Confirm & Escrow Credits'}</span>
                  </MagneticButton>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
