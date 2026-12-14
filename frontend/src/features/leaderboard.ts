import type { WorkspaceState } from '../types/skillswap.ts';

export interface MentorLeaderboardEntry {
  rank: number;
  memberId: string;
  name: string;
  headline: string;
  avatarColor: string;
  completedSessions: number;
  earnedCredits: number;
  averageRating: number | null;
  ratingCount: number;
}

/**
 * Computes deterministic demo-workspace mentor rankings ordered by:
 * 1. Completed teaching sessions (desc)
 * 2. Earned credits (desc)
 * 3. Average rating (desc)
 * 4. Stable member ID (asc)
 */
export function computeMentorLeaderboard(workspace: WorkspaceState): MentorLeaderboardEntry[] {
  const entries = workspace.members.map((member) => {
    const completedSessions = workspace.bookings.filter(
      (b) => b.mentorId === member.id && b.status === 'COMPLETED'
    ).length;

    const earnedCredits = workspace.ledgerEntries
      .filter((e) => e.memberId === member.id && e.type === 'EARNING')
      .reduce((sum, e) => sum + e.amount, 0);

    const mentorRatings = workspace.ratings.filter((r) => r.mentorId === member.id);
    const ratingCount = mentorRatings.length;
    const averageRating =
      ratingCount > 0
        ? Number((mentorRatings.reduce((sum, r) => sum + r.score, 0) / ratingCount).toFixed(2))
        : null;

    return {
      memberId: member.id,
      name: member.name,
      headline: member.headline,
      avatarColor: member.avatarColor,
      completedSessions,
      earnedCredits,
      averageRating,
      ratingCount
    };
  });

  entries.sort((a, b) => {
    if (b.completedSessions !== a.completedSessions) {
      return b.completedSessions - a.completedSessions;
    }
    if (b.earnedCredits !== a.earnedCredits) {
      return b.earnedCredits - a.earnedCredits;
    }
    const aAvg = a.averageRating ?? 0;
    const bAvg = b.averageRating ?? 0;
    if (bAvg !== aAvg) {
      return bAvg - aAvg;
    }
    return a.memberId.localeCompare(b.memberId);
  });

  return entries.map((entry, idx) => ({
    ...entry,
    rank: idx + 1
  }));
}
