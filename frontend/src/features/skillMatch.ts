import type { Member, Offer, TimeSlot, WorkspaceState } from '../types/skillswap.ts';
import { getOfferRatingSummary, getOpenFutureSlots } from './formatters.ts';

export interface SkillMatchRecommendation {
  offer: Offer;
  recommendedSlot: TimeSlot;
  reason: string;
  isDiscovery: boolean;
  averageRating: number | null;
  ratingCount: number;
}

function intervalsOverlap(aStartMs: number, aEndMs: number, bStartMs: number, bEndMs: number): boolean {
  return aStartMs < bEndMs && aEndMs > bStartMs;
}

/**
 * Computes up to 3 personalized (or discovery) offer recommendations using only
 * persisted workspace state: booking history, member skillsWanted, wallet credits,
 * offer ratings, and non-conflicting future slots.
 */
export function computeSkillMatchRecommendations(
  workspace: WorkspaceState,
  activeMember: Member,
  nowMs: number = Date.now()
): { recommendations: SkillMatchRecommendation[]; hasBookingHistory: boolean; reachedBookingCap: boolean } {
  const memberActiveBookings = workspace.bookings.filter(
    (b) => b.learnerId === activeMember.id && b.status === 'BOOKED'
  );

  if (memberActiveBookings.length >= 3) {
    return {
      recommendations: [],
      hasBookingHistory: workspace.bookings.some((b) => b.learnerId === activeMember.id),
      reachedBookingCap: true
    };
  }

  const learnerHistoryBookings = workspace.bookings.filter(
    (b) => b.learnerId === activeMember.id && b.status !== 'CANCELLED'
  );
  const hasBookingHistory = learnerHistoryBookings.length > 0;

  const preferredCategories = new Set<string>();
  const bookedOfferIds = new Set<string>();
  for (const booking of learnerHistoryBookings) {
    bookedOfferIds.add(booking.offerId);
    const offer = workspace.offers.find((o) => o.id === booking.offerId);
    if (offer) {
      preferredCategories.add(offer.category);
    }
  }

  const wantedKeywords = activeMember.skillsWanted.map((s) => s.toLowerCase());

  // All active commitments involving the learner (as learner or mentor) or the candidate offer's mentor
  const activeCommitments = workspace.bookings.filter((b) => b.status === 'BOOKED');

  const candidates: { score: number; rec: SkillMatchRecommendation }[] = [];

  for (const offer of workspace.offers) {
    if (offer.status !== 'ACTIVE') continue;
    if (offer.mentorId === activeMember.id) continue;
    if (offer.creditCost > activeMember.availableCredits) continue;
    if (bookedOfferIds.has(offer.id)) continue;

    const openFutureSlots = getOpenFutureSlots(workspace.slots, offer.id, nowMs);
    if (openFutureSlots.length === 0) continue;

    const nonConflictingSlot = openFutureSlots.find((slot) => {
      const startMs = Date.parse(slot.startTime);
      const endMs = startMs + offer.durationMinutes * 60 * 1000;

      return !activeCommitments.some((commitment) => {
        const cStart = Date.parse(commitment.startTime);
        const cEnd = Date.parse(commitment.endTime);
        if (!intervalsOverlap(startMs, endMs, cStart, cEnd)) return false;

        const involvesLearner =
          commitment.learnerId === activeMember.id || commitment.mentorId === activeMember.id;
        const involvesMentor =
          commitment.mentorId === offer.mentorId || commitment.learnerId === offer.mentorId;
        return involvesLearner || involvesMentor;
      });
    });

    if (!nonConflictingSlot) continue;

    const ratingSummary = getOfferRatingSummary(workspace.ratings, offer.id);
    const matchesCategoryHistory = preferredCategories.has(offer.category);
    const haystack = `${offer.title} ${offer.category} ${offer.tags.join(' ')}`.toLowerCase();
    const matchesWantedSkill = wantedKeywords.some((kw) =>
      kw.split(/\s+/).some((word) => word.length > 2 && haystack.includes(word))
    );

    let score = 0;
    if (matchesCategoryHistory) score += 35;
    if (matchesWantedSkill) score += 25;
    if (ratingSummary.average !== null) score += ratingSummary.average * 6 + ratingSummary.count * 2;
    score += Math.max(0, 6 - offer.creditCost);

    const reason = !hasBookingHistory
      ? matchesWantedSkill
        ? 'Discovery Recommendation · Matches your learning goals'
        : 'Discovery Recommendation · Fits your 10 cr balance'
      : matchesCategoryHistory
        ? `Matches your ${offer.category} history`
        : matchesWantedSkill
          ? 'Aligned with your wanted skills'
          : ratingSummary.average !== null
            ? `Rated ${ratingSummary.average}/5 by peers`
            : 'Conflict-free slot fits your wallet';

    candidates.push({
      score,
      rec: {
        offer,
        recommendedSlot: nonConflictingSlot,
        reason,
        isDiscovery: !hasBookingHistory,
        averageRating: ratingSummary.average,
        ratingCount: ratingSummary.count
      }
    });
  }

  candidates.sort(
    (a, b) => b.score - a.score || a.rec.offer.id.localeCompare(b.rec.offer.id)
  );

  return {
    recommendations: candidates.slice(0, 3).map((item) => item.rec),
    hasBookingHistory,
    reachedBookingCap: false
  };
}
