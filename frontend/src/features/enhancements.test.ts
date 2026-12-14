import { describe, expect, it } from 'vitest';
import type { LedgerEntry, WorkspaceState } from '../types/skillswap.ts';
import { buildMemberLedgerCsv, escapeCsvTextCell } from './csvExport.ts';
import { computeMentorLeaderboard } from './leaderboard.ts';
import { TWO_HOURS_MS, computeRefundBreakdown } from './refundMath.ts';
import { computeSkillMatchRecommendations } from './skillMatch.ts';
import { resolveSwapBotReply } from './swapbot/swapbotKnowledge.ts';
import { WALKTHROUGH_STEPS } from './swapbot/walkthroughSteps.ts';

function buildFixtureWorkspace(nowMs: number): WorkspaceState {
  const iso = (offsetMins: number) => new Date(nowMs + offsetMins * 60_000).toISOString();

  return {
    schemaVersion: 2,
    workspaceToken: 'test-token-12345678',
    initialCreditsPerMember: 10,
    cancellationReserve: 0,
    createdAt: iso(-120),
    updatedAt: iso(0),
    members: [
      {
        id: 'member-sana',
        name: 'Sana Kapoor',
        headline: 'Illustration',
        bio: '',
        avatarColor: '#BE185D',
        skillsOffered: ['Illustration'],
        skillsWanted: ['Python Fundamentals'],
        availableCredits: 10,
        escrowCredits: 0
      },
      {
        id: 'member-arjun',
        name: 'Arjun Mehta',
        headline: 'Python & SQL',
        bio: '',
        avatarColor: '#1D4ED8',
        skillsOffered: ['Python'],
        skillsWanted: ['Design'],
        availableCredits: 13,
        escrowCredits: 0
      },
      {
        id: 'member-maya',
        name: 'Maya Lin',
        headline: 'Frontend',
        bio: '',
        avatarColor: '#0F5257',
        skillsOffered: ['React'],
        skillsWanted: ['SQL'],
        availableCredits: 7,
        escrowCredits: 0
      }
    ],
    offers: [
      {
        id: 'offer-python',
        mentorId: 'member-arjun',
        mentorName: 'Arjun Mehta',
        title: 'Python Fundamentals',
        category: 'Programming',
        level: 'Beginner',
        description: 'Python basics',
        durationMinutes: 60,
        creditCost: 2,
        tags: ['Python'],
        status: 'ACTIVE',
        createdAt: iso(-1000)
      },
      {
        id: 'offer-expensive',
        mentorId: 'member-maya',
        mentorName: 'Maya Lin',
        title: 'Expensive System Architecture',
        category: 'Architecture',
        level: 'Advanced',
        description: 'Costly offer',
        durationMinutes: 60,
        creditCost: 5,
        tags: ['Arch'],
        status: 'ACTIVE',
        createdAt: iso(-1000)
      },
      {
        id: 'offer-sana-own',
        mentorId: 'member-sana',
        mentorName: 'Sana Kapoor',
        title: 'Digital Illustration',
        category: 'Creative Arts',
        level: 'Beginner',
        description: 'Own offer',
        durationMinutes: 60,
        creditCost: 3,
        tags: ['Art'],
        status: 'ACTIVE',
        createdAt: iso(-1000)
      }
    ],
    slots: [
      {
        id: 'slot-py-1',
        offerId: 'offer-python',
        mentorId: 'member-arjun',
        startTime: iso(240),
        endTime: iso(300),
        status: 'OPEN'
      },
      {
        id: 'slot-exp-1',
        offerId: 'offer-expensive',
        mentorId: 'member-maya',
        startTime: iso(360),
        endTime: iso(420),
        status: 'OPEN'
      },
      {
        id: 'slot-sana-own',
        offerId: 'offer-sana-own',
        mentorId: 'member-sana',
        startTime: iso(480),
        endTime: iso(540),
        status: 'OPEN'
      }
    ],
    bookings: [
      {
        id: 'booking-1',
        offerId: 'offer-python',
        slotId: 'slot-past',
        mentorId: 'member-arjun',
        learnerId: 'member-maya',
        skillTitle: 'Python Fundamentals',
        creditCost: 3,
        startTime: iso(-120),
        endTime: iso(-60),
        status: 'COMPLETED',
        note: '',
        createdAt: iso(-200),
        completedAt: iso(-60),
        cancelledAt: null,
        cancelledByMemberId: null
      }
    ],
    ledgerEntries: [
      {
        id: 'ledger-1',
        memberId: 'member-arjun',
        bookingId: 'booking-1',
        type: 'EARNING',
        amount: 3,
        balanceAfter: 13,
        escrowAfter: 0,
        description: 'Earned teaching "Python Fundamentals"',
        createdAt: iso(-60)
      },
      {
        id: 'ledger-2',
        memberId: 'member-maya',
        bookingId: 'booking-1',
        type: 'BOOKING',
        amount: -3,
        balanceAfter: 7,
        escrowAfter: 0,
        description: 'Booked "Python Fundamentals"',
        createdAt: iso(-200)
      }
    ],
    ratings: [
      {
        id: 'rating-1',
        bookingId: 'booking-1',
        offerId: 'offer-python',
        mentorId: 'member-arjun',
        learnerId: 'member-maya',
        score: 5,
        comment: 'Great',
        createdAt: iso(-50)
      }
    ]
  };
}

describe('Phase 4.1 Frontend Enhancements Unit Tests', () => {
  it('SkillMatch excludes own offers, unaffordable offers, and marks discovery for members without history', () => {
    const nowMs = Date.parse('2026-12-14T12:00:00.000Z');
    const ws = buildFixtureWorkspace(nowMs);
    const sana = ws.members.find((m) => m.id === 'member-sana')!;
    sana.availableCredits = 4; // cannot afford 5-cr offer-expensive

    const result = computeSkillMatchRecommendations(ws, sana, nowMs);
    expect(result.hasBookingHistory).toBe(false);
    expect(result.recommendations).toHaveLength(1);
    expect(result.recommendations[0]?.offer.id).toBe('offer-python');
    expect(result.recommendations[0]?.isDiscovery).toBe(true);
  });

  it('CSV Export properly escapes quotes and prevents spreadsheet formula injection', () => {
    expect(escapeCsvTextCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(escapeCsvTextCell('+cmd|" /C calc"!A0')).toBe('"\'+cmd|"" /C calc""!A0"');
    expect(escapeCsvTextCell('@IMPORTXML()')).toBe('"\'@IMPORTXML()"');

    const entries: LedgerEntry[] = [
      {
        id: 'txn-1',
        memberId: 'member-sana',
        bookingId: 'bk-1',
        type: 'BOOKING',
        amount: -3,
        balanceAfter: 7,
        escrowAfter: 3,
        description: '=HYPERLINK("http://evil.example","Click")',
        createdAt: '2026-12-14T10:00:00.000Z'
      }
    ];

    const csv = buildMemberLedgerCsv(entries, '-MaliciousName');
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe(
      'Transaction ID,Booking ID,Transaction Type,Signed Amount,Timestamp,Member,Description'
    );
    expect(lines[1]).toContain('"-3"');
    expect(lines[1]).toContain('"\'-MaliciousName"');
    expect(lines[1]).toContain('"\'=HYPERLINK(""http://evil.example"",""Click"")"');
  });

  it('Mentor Leaderboard ranks by completed sessions, earned credits, rating, and member ID', () => {
    const nowMs = Date.parse('2026-12-14T12:00:00.000Z');
    const ws = buildFixtureWorkspace(nowMs);
    const board = computeMentorLeaderboard(ws);

    expect(board[0]?.memberId).toBe('member-arjun');
    expect(board[0]?.rank).toBe(1);
    expect(board[0]?.completedSessions).toBe(1);
    expect(board[0]?.earnedCredits).toBe(3);
    expect(board[0]?.averageRating).toBe(5);
    expect(board[1]?.memberId).toBe('member-maya');
    expect(board[2]?.memberId).toBe('member-sana');
  });

  it('Refund Intelligence respects exact 2-hour boundary and late refund floor math', () => {
    const startMs = Date.parse('2026-12-14T15:00:00.000Z');
    const booking = { startTime: new Date(startMs).toISOString(), creditCost: 3 };

    const exact = computeRefundBreakdown(booking, startMs - TWO_HOURS_MS);
    expect(exact.isFullRefundWindow).toBe(true);
    expect(exact.currentEstimatedRefund).toBe(3);
    expect(exact.nonRefundableAmount).toBe(0);

    const oneMsLate = computeRefundBreakdown(booking, startMs - TWO_HOURS_MS + 1);
    expect(oneMsLate.isFullRefundWindow).toBe(false);
    expect(oneMsLate.currentEstimatedRefund).toBe(1);
    expect(oneMsLate.nonRefundableAmount).toBe(2);
  });

  it('SwapBot knowledge answers live member balance, Hinglish queries, refund math, and fallback topics', () => {
    const nowMs = Date.parse('2026-12-14T12:00:00.000Z');
    const ws = buildFixtureWorkspace(nowMs);
    const sana = ws.members[0]!;

    const bal = resolveSwapBotReply('Show my current balance.', sana, ws);
    expect(bal.text).toContain('Sana Kapoor');
    expect(bal.text).toContain('10 available credits');
    expect(bal.action?.tab).toBe('wallet');

    const hinglishRefund = resolveSwapBotReply('refund kitna milega?', sana, ws);
    expect(hinglishRefund.text).toContain('Math.floor(originalCost / 2)');
    expect(hinglishRefund.action?.tab).toBe('sessions');

    const unknown = resolveSwapBotReply('tell me a random poem about Mars', sana, ws);
    expect(unknown.text).toContain('SwapBot');
    expect(unknown.suggestions?.length).toBeGreaterThanOrEqual(3);
  });

  it('Walkthrough defines all 12 sequential interactive steps across app modules', () => {
    expect(WALKTHROUGH_STEPS).toHaveLength(12);
    expect(WALKTHROUGH_STEPS[0]?.tab).toBe('dashboard');
    expect(WALKTHROUGH_STEPS[1]?.tab).toBe('marketplace');
    expect(WALKTHROUGH_STEPS[6]?.tab).toBe('wallet');
    expect(WALKTHROUGH_STEPS[7]?.tab).toBe('sessions');
    expect(WALKTHROUGH_STEPS[9]?.tab).toBe('mentor');
  });
});
