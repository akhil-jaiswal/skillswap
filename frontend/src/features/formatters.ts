import type { Member, Rating } from '../types/skillswap.ts';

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

export function getMentorRatingSummary(
  ratings: Rating[],
  mentorId: string
): { average: number | null; count: number } {
  const mentorRatings = ratings.filter((r) => r.mentorId === mentorId);
  if (mentorRatings.length === 0) {
    return { average: null, count: 0 };
  }
  const sum = mentorRatings.reduce((acc, r) => acc + r.score, 0);
  return {
    average: Number((sum / mentorRatings.length).toFixed(1)),
    count: mentorRatings.length
  };
}
