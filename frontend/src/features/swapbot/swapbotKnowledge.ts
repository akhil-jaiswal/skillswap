import type { NoticeBanner } from '../../hooks/useWorkspace.ts';
import type { Member, ModuleTab, WorkspaceState } from '../../types/skillswap.ts';
import type { BotActionLink } from './swapbotTypes.ts';

export interface KnowledgeReply {
  text: string;
  action?: BotActionLink;
  suggestions?: string[];
}

export const SWAPBOT_SUGGESTED_QUESTIONS: string[] = [
  'What is SkillSwap?',
  'Show my current balance.',
  'How do I book a session?',
  'How much refund will I get?',
  'How do I earn credits?',
  'How do I test this project?'
];

export function getLivePageContext(
  tab: ModuleTab,
  activeMember: Member | null,
  workspace: WorkspaceState | null,
  notice: NoticeBanner | null
): { heading: string; tip: string; suggestedPrompts: string[] } {
  const name = activeMember?.name ?? 'Demo Member';
  const credits = activeMember?.availableCredits ?? 10;
  const activeBookings =
    workspace && activeMember
      ? workspace.bookings.filter(
          (b) => b.learnerId === activeMember.id && b.status === 'BOOKED'
        ).length
      : 0;

  if (notice?.tone === 'error') {
    return {
      heading: 'Validation Alert',
      tip: `Booking rule triggered: ${notice.message}`,
      suggestedPrompts: [
        "Why can't I book?",
        'Show my current balance.',
        'How many bookings can I make?'
      ]
    };
  }

  switch (tab) {
    case 'marketplace':
      return {
        heading: 'Marketplace Guide',
        tip: `${name} has ${credits} cr (${activeBookings}/3 active bookings). Search or filter offers, then open a future slot to escrow credits.`,
        suggestedPrompts: [
          'How do I book a session?',
          "Why can't I book?",
          'Show my current balance.'
        ]
      };
    case 'wallet':
      return {
        heading: 'Wallet & Ledger Guide',
        tip: `${name}: ${credits} available + ${activeMember?.escrowCredits ?? 0} held in escrow. Export CSV or expand CreditGuard formula anytime.`,
        suggestedPrompts: [
          'How do credits work?',
          'How do I earn credits?',
          'How much refund will I get?'
        ]
      };
    case 'sessions':
      return {
        heading: 'My Sessions Guide',
        tip: `Cancel >=2h before start for a 100% refund; inside 2h refunds floor(cost / 2). Completed learner sessions can be rated 1–5 stars.`,
        suggestedPrompts: [
          'How do I cancel a booking?',
          'How much refund will I get?',
          'How can I rate my mentor?'
        ]
      };
    case 'mentor':
      return {
        heading: 'Mentor Desk Guide',
        tip: `Publish skills with at least 1 future slot or click Complete after a booked session starts to release escrow into your wallet.`,
        suggestedPrompts: [
          'How do I create an offer?',
          'How do I complete a session?',
          'How do I earn credits?'
        ]
      };
    case 'booking':
      return {
        heading: 'Session Checkout',
        tip: `Choose a skill, pick an open slot, and confirm escrow deduction (${credits} cr currently spendable).`,
        suggestedPrompts: [
          'How do credits work?',
          'How many bookings can I make?',
          'How much refund will I get?'
        ]
      };
    default:
      return {
        heading: 'Overview Context',
        tip: `Acting as ${name} (${credits} cr, ${activeBookings}/3 bookings). Follow Discover -> Book -> Teach -> Earn or launch the 12-step tour.`,
        suggestedPrompts: [
          'What is SkillSwap?',
          'Show my current balance.',
          'How do I test this project?'
        ]
      };
  }
}

function matchesAny(text: string, patterns: string[]): boolean {
  return patterns.some((p) => text.includes(p));
}

export function resolveSwapBotReply(
  rawQuery: string,
  activeMember: Member | null,
  workspace: WorkspaceState | null
): KnowledgeReply {
  const q = rawQuery.trim().toLowerCase();
  const memberName = activeMember?.name ?? 'Selected member';
  const avail = activeMember?.availableCredits ?? 0;
  const held = activeMember?.escrowCredits ?? 0;

  const memberBookings =
    workspace && activeMember
      ? workspace.bookings.filter((b) => b.learnerId === activeMember.id && b.status === 'BOOKED')
      : [];
  const mentorPending =
    workspace && activeMember
      ? workspace.bookings.filter((b) => b.mentorId === activeMember.id && b.status === 'BOOKED')
      : [];
  const completedCount =
    workspace && activeMember
      ? workspace.bookings.filter(
          (b) =>
            (b.learnerId === activeMember.id || b.mentorId === activeMember.id) &&
            b.status === 'COMPLETED'
        ).length
      : 0;

  // 1. Live balance / wallet state (English & Hinglish)
  if (
    matchesAny(q, [
      'current balance',
      'my balance',
      'show balance',
      'how many credits',
      'mera balance',
      'balance kitna',
      'kitne credit',
      'wallet status',
      'credits left'
    ])
  ) {
    return {
      text: `${memberName} currently has ${avail} available credits and ${held} credits held in escrow (${memberBookings.length}/3 active learner bookings, ${mentorPending.length} upcoming teaching session(s), ${completedCount} completed total).`,
      action: { label: 'Open Credit Wallet', tab: 'wallet' },
      suggestions: ['How do credits work?', 'How do I earn credits?']
    };
  }

  // 2. Tour / Walkthrough request
  if (
    matchesAny(q, ['walkthrough', 'tour', 'step by step', 'guide me', 'dikhao'])
  ) {
    return {
      text: 'I can run a 12-step interactive spotlight tour across Member Switching, Marketplace, Booking, Credit Wallet, My Sessions refunds/ratings, and Mentor Desk—without ever auto-modifying your credits.',
      action: { label: 'Launch 12-Step Tour', startWalkthrough: true },
      suggestions: ['What is SkillSwap?', 'How do I test this project?']
    };
  }

  // 3. What is SkillSwap?
  if (
    matchesAny(q, [
      'what is skillswap',
      'about skillswap',
      'skillswap kya hai',
      'kya karta hai',
      'purpose'
    ])
  ) {
    return {
      text: 'SkillSwap is a peer skill-exchange and time-credit platform: teach skills you know to earn credits, and spend those credits to book 30 or 60 minute mentoring sessions—with zero money or login barriers.',
      action: { label: 'Explore Marketplace', tab: 'marketplace' },
      suggestions: ['How do credits work?', 'How do I book a session?']
    };
  }

  // 4. Max bookings / cap (English & Hinglish)
  if (
    matchesAny(q, [
      'how many booking',
      'booking limit',
      'cap',
      'maximum active',
      'kitne booking',
      'kitne session'
    ])
  ) {
    const remaining = Math.max(0, 3 - memberBookings.length);
    return {
      text: `A learner can hold up to 3 concurrent BOOKED sessions at a time. ${memberName} currently has ${memberBookings.length}/3 active bookings (${remaining} remaining capacity). Cancelling or completing a session frees capacity.`,
      action: { label: 'View My Sessions', tab: 'sessions' },
      suggestions: ['Why can’t I book?', 'How do I cancel a booking?']
    };
  }

  // 5. Why can't I book? / Validation rules
  if (
    matchesAny(q, [
      "can't i book",
      'cant i book',
      'cannot book',
      'why not',
      'blocked',
      'rejected',
      'book kyu nahi',
      'nahi ho rahi',
      'overlap',
      'self-book'
    ])
  ) {
    return {
      text: `Booking is blocked if any of 5 official rules fails: (1) Insufficient available credits (${memberName} has ${avail} cr), (2) Occupied or past time slot, (3) 3/3 active learner bookings reached (${memberBookings.length}/3 right now), (4) Time overlap with another learner/mentor session, or (5) Trying to book your own offer.`,
      action: { label: 'Check Marketplace Offers', tab: 'marketplace' },
      suggestions: ['Show my current balance.', 'How many bookings can I make?']
    };
  }

  // 6. Refund calculation / 2-hour rule (English & Hinglish)
  if (
    matchesAny(q, [
      'how much refund',
      'refund rule',
      'refund',
      '2-hour',
      '2 hour',
      'two hour',
      'kitna wapas',
      'wapas milega'
    ])
  ) {
    return {
      text: 'Two-Hour Refund Policy: Cancel at least 2 hours before session start (exact 2:00:00 boundary included) -> 100% full refund. Cancel under 2 hours -> Math.floor(originalCost / 2) refunded (cost 1->0, 2->1, 3->1, 4->2, 5->2) with the remainder kept in Cancellation Reserve.',
      action: { label: 'Inspect My Sessions', tab: 'sessions' },
      suggestions: ['How do I cancel a booking?', 'Show my current balance.']
    };
  }

  // 7. How to cancel
  if (matchesAny(q, ['cancel', 'radd', 'cancel kaise'])) {
    return {
      text: 'Go to My Sessions, locate a BOOKED session where you are the learner, and click Cancel. A live preview shows your exact full/late refund before you confirm. Completed or already cancelled sessions cannot be cancelled.',
      action: { label: 'Go to My Sessions', tab: 'sessions' },
      suggestions: ['How much refund will I get?']
    };
  }

  // 8. How to book
  if (matchesAny(q, ['book a session', 'how do i book', 'book kaise', 'reserve slot'])) {
    return {
      text: 'Open Marketplace, search or filter skills, click Book Session on an affordable peer offer, pick a date and open future slot, and click Confirm & Escrow Credits. Held credits leave your spendable balance immediately.',
      action: { label: 'Open Marketplace', tab: 'marketplace' },
      suggestions: ['Why can’t I book?', 'How do credits work?']
    };
  }

  // 9. How to complete a session
  if (
    matchesAny(q, ['complete a session', 'complete session', 'finish session', 'session complete'])
  ) {
    const readyNow = workspace?.bookings.find((b) => b.id === 'booking-started-recently');
    const tip = readyNow
      ? ` Try switching to Devon Brooks on Mentor Desk right now—"${readyNow.skillTitle}" started recently and is ready to complete for +${readyNow.creditCost} cr.`
      : '';
    return {
      text: `Only the offer's mentor can mark a BOOKED session COMPLETED, and only after real server time passes session start. On completion, held credits immediately transfer to the mentor's wallet.${tip}`,
      action: { label: 'Open Mentor Desk', tab: 'mentor' },
      suggestions: ['How do I earn credits?', 'How can I rate my mentor?']
    };
  }

  // 10. How to earn credits (English & Hinglish)
  if (
    matchesAny(q, ['earn credit', 'get credit', 'make credit', 'kamaye', 'credit kaise', 'earn'])
  ) {
    return {
      text: 'Earn credits by teaching! Publish an offer on Mentor Desk (cost 1–5 cr). Once a learner books and real time passes the session start, click Complete & Earn on Mentor Desk to transfer the escrowed credits to your wallet.',
      action: { label: 'Go to Mentor Desk', tab: 'mentor' },
      suggestions: ['How do I create an offer?', 'How do I complete a session?']
    };
  }

  // 11. How to create an offer
  if (matchesAny(q, ['create an offer', 'new offer', 'offer kaise', 'publish skill', 'teach'])) {
    return {
      text: 'On Mentor Desk, fill in Skill Title, Category, Level, Duration (30 or 60 min), Credit Cost (1–5), description, and at least one future time slot, then click Publish Offer. Past, duplicate, or overlapping mentor slots are blocked.',
      action: { label: 'Open Create Offer', tab: 'mentor' },
      suggestions: ['How do I complete a session?', 'How do I earn credits?']
    };
  }

  // 12. Rating mentor
  if (matchesAny(q, ['rate', 'rating', 'review', 'stars', 'feedback'])) {
    return {
      text: 'After a session reaches COMPLETED status, its learner opens My Sessions, clicks Rate Mentor, selects 1–5 stars (+ optional comment), and submits. Each booking can be rated once and dynamically recalculates the mentor/offer average.',
      action: { label: 'Rate in My Sessions', tab: 'sessions' },
      suggestions: ['How do I complete a session?']
    };
  }

  // 13. How do credits / CreditGuard / CSV work
  if (
    matchesAny(q, [
      'credits work',
      'credit system',
      'escrow',
      'creditguard',
      'ledger',
      'csv',
      'kaisa hai'
    ])
  ) {
    return {
      text: 'Every demo member begins with 10 initial credits. Wallet balances always equal 10 + sum(ledger entries). Booking moves credits into Held Escrow; completion credits the mentor; late cancellation splits refund and Reserve. Total workspace credits stay invariant (members × 10 = 60).',
      action: { label: 'Inspect Credit Wallet', tab: 'wallet' },
      suggestions: ['Show my current balance.', 'How much refund will I get?']
    };
  }

  // 14. How to test this project / judge walkthrough (English & Hinglish)
  if (
    matchesAny(q, ['test', 'judge', 'demo', 'kaise check', 'how to demo', 'reset'])
  ) {
    return {
      text: 'Quick Verification Flow: (1) Select Sana Kapoor (10 cr) and book a 3-cr offer -> balance becomes 7 cr; (2) Reload page to verify persistence; (3) Switch to Devon Brooks -> Mentor Desk -> complete started session for +2 cr; (4) Switch to Elena Vance -> rate 5 stars; (5) Use overflow menu -> Reset Demo anytime.',
      action: { label: 'Launch 12-Step Tour', startWalkthrough: true },
      suggestions: ['Open Judge Demo Guide', 'Show my current balance.']
    };
  }

  if (q === 'open judge demo guide') {
    return {
      text: 'Here is the direct shortcut to the live Judge Demo Guide derived from your workspace state.',
      action: { label: 'Open Demo Guide', openDemoGuide: true }
    };
  }

  // Safe fallback without hallucinating
  return {
    text: `I am SwapBot, SkillSwap's local rule-based guide. Try asking about your live credit balance, booking blocks, the 2-hour refund rule, creating offers, rating sessions, or launching the 12-step interactive tour.`,
    action: { label: 'Start 12-Step Tour', startWalkthrough: true },
    suggestions: [
      'Show my current balance.',
      "Why can't I book?",
      'How much refund will I get?',
      'How do I test this project?'
    ]
  };
}
