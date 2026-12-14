import type { Member, Rating, TimeSlot } from '../types/skillswap.ts';

export function formatSlotWindow(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const datePart = start.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
  const startPart = start.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit'
  });
  const endPart = end.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit'
  });
  return `${datePart} · ${startPart} – ${endPart}`;
}

export function formatTimestamp(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function getMemberName(members: Member[], memberId: string): string {
  return members.find((m) => m.id === memberId)?.name ?? 'Unknown Member';
}

export function getOfferRatingSummary(
  ratings: Rating[],
  offerId: string
): { average: number | null; count: number } {
  const offerRatings = ratings.filter((r) => r.offerId === offerId);
  if (offerRatings.length === 0) {
    return { average: null, count: 0 };
  }
  const sum = offerRatings.reduce((acc, r) => acc + r.score, 0);
  return {
    average: Number((sum / offerRatings.length).toFixed(1)),
    count: offerRatings.length
  };
}

export function getOpenFutureSlots(
  slots: TimeSlot[],
  offerId: string,
  nowMs: number = Date.now()
): TimeSlot[] {
  return slots.filter(
    (slot) =>
      slot.offerId === offerId &&
      slot.status === 'OPEN' &&
      Date.parse(slot.startTime) > nowMs
  );
}
