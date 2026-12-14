import type { WorkspaceState } from './types.js';

function isoOffsetHours(baseMs: number, offsetHours: number): string {
  return new Date(baseMs + offsetHours * 3600 * 1000).toISOString();
}

/**
 * Generates an isolated, invariant-consistent fictional demo workspace.
 * Every member starts with 6 seeded credits (24 total credits across 4 members),
 * with one historical completed+rated session and one active confirmed session.
 */
export function createSeedWorkspaceState(
  workspaceToken: string,
  now: Date = new Date()
): WorkspaceState {
  const baseMs = now.getTime();
  const createdAt = now.toISOString();

  return {
    schemaVersion: 1,
    workspaceToken,
    seededTotalCredits: 24,
    createdAt,
    updatedAt: createdAt,
    members: [
      {
        id: 'member-maya',
        name: 'Maya Lin',
        headline: 'Design Systems & React Architecture',
        bio: 'Product engineer focused on accessible UI primitives, CSS token systems, and component ergonomics.',
        avatarColor: '#0F5257',
        skillsOffered: ['Design Systems', 'React Patterns', 'Figma Handoff'],
        skillsWanted: ['PostgreSQL Indexing', 'Product Storytelling'],
        availableCredits: 4,
        escrowCredits: 2
      },
      {
        id: 'member-arjun',
        name: 'Arjun Mehta',
        headline: 'Distributed APIs & PostgreSQL Performance',
        bio: 'Backend architect helping peers debug query plans, transactional locking, and REST API reliability.',
        avatarColor: '#1D4ED8',
        skillsOffered: ['PostgreSQL Tuning', 'TypeScript APIs', 'System Design'],
        skillsWanted: ['Design Systems', 'Technical Writing'],
        availableCredits: 7,
        escrowCredits: 0
      },
      {
        id: 'member-elena',
        name: 'Elena Vance',
        headline: 'Product Storytelling & Pitch Coaching',
        bio: 'Former technical founder coaching demos, crisp product narratives, and structured user interviews.',
        avatarColor: '#B45309',
        skillsOffered: ['Pitch Coaching', 'User Discovery', 'Demo Strategy'],
        skillsWanted: ['Data Visualization', 'TypeScript Testing'],
        availableCredits: 6,
        escrowCredits: 0
      },
      {
        id: 'member-devon',
        name: 'Devon Brooks',
        headline: 'Test Automation & Data Visualization',
        bio: 'Quality engineer specializing in Playwright end-to-end reliability, Vitest suites, and crisp metrics.',
        avatarColor: '#6D28D9',
        skillsOffered: ['Playwright E2E', 'Vitest Strategy', 'Chart Design'],
        skillsWanted: ['PostgreSQL Tuning', 'Figma Handoff'],
        availableCredits: 5,
        escrowCredits: 0
      }
    ],
    offers: [
      {
        id: 'offer-design-tokens',
        mentorId: 'member-maya',
        title: 'Design Tokens & Accessible React Component Systems',
        category: 'Design & UI',
        level: 'Intermediate',
        description:
          'Hands-on walkthrough converting messy styles into scalable design tokens, keyboard-safe dialogs, and clean Tailwind themes.',
        durationMinutes: 60,
        creditCost: 2,
        tags: ['React', 'Tailwind', 'Accessibility'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -48)
      },
      {
        id: 'offer-postgres-tuning',
        mentorId: 'member-arjun',
        title: 'PostgreSQL Query Tuning & Row-Level Locking',
        category: 'Backend & Data',
        level: 'Intermediate',
        description:
          'Learn how EXPLAIN ANALYZE, JSONB indexing, and SELECT FOR UPDATE protect concurrent credit workflows without deadlocks.',
        durationMinutes: 45,
        creditCost: 1,
        tags: ['PostgreSQL', 'Transactions', 'SQL'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -44)
      },
      {
        id: 'offer-pitch-coaching',
        mentorId: 'member-elena',
        title: 'Product Storytelling & 3-Minute Hackathon Pitch Clinic',
        category: 'Communication',
        level: 'Beginner',
        description:
          'Turn technical features into an unforgettable 3-minute live demo narrative with clear problem framing and crisp pacing.',
        durationMinutes: 60,
        creditCost: 2,
        tags: ['Storytelling', 'Demo', 'Product'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -40)
      },
      {
        id: 'offer-playwright-testing',
        mentorId: 'member-devon',
        title: 'Bulletproof E2E Testing with Playwright & Vitest',
        category: 'Quality & Testing',
        level: 'Intermediate',
        description:
          'Design fast domain unit tests paired with deterministic browser verification flows so releases stay calm under deadline.',
        durationMinutes: 45,
        creditCost: 1,
        tags: ['Playwright', 'Vitest', 'CI'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -36)
      },
      {
        id: 'offer-api-contracts',
        mentorId: 'member-arjun',
        title: 'Schema-First REST APIs with Express & Zod',
        category: 'Backend & Data',
        level: 'Beginner',
        description:
          'Structure validation middleware, domain error mapping, and typed client contracts that fail fast and cleanly.',
        durationMinutes: 30,
        creditCost: 1,
        tags: ['Express', 'Zod', 'TypeScript'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -28)
      }
    ],
    slots: [
      {
        id: 'slot-maya-1',
        offerId: 'offer-design-tokens',
        mentorId: 'member-maya',
        startTime: isoOffsetHours(baseMs, 4),
        endTime: isoOffsetHours(baseMs, 5),
        status: 'OPEN'
      },
      {
        id: 'slot-maya-2',
        offerId: 'offer-design-tokens',
        mentorId: 'member-maya',
        startTime: isoOffsetHours(baseMs, 26),
        endTime: isoOffsetHours(baseMs, 27),
        status: 'OPEN'
      },
      {
        id: 'slot-arjun-past',
        offerId: 'offer-postgres-tuning',
        mentorId: 'member-arjun',
        startTime: isoOffsetHours(baseMs, -24),
        endTime: isoOffsetHours(baseMs, -23.25),
        status: 'BOOKED'
      },
      {
        id: 'slot-arjun-1',
        offerId: 'offer-postgres-tuning',
        mentorId: 'member-arjun',
        startTime: isoOffsetHours(baseMs, 6),
        endTime: isoOffsetHours(baseMs, 6.75),
        status: 'OPEN'
      },
      {
        id: 'slot-arjun-2',
        offerId: 'offer-api-contracts',
        mentorId: 'member-arjun',
        startTime: isoOffsetHours(baseMs, 28),
        endTime: isoOffsetHours(baseMs, 28.5),
        status: 'OPEN'
      },
      {
        id: 'slot-elena-confirmed',
        offerId: 'offer-pitch-coaching',
        mentorId: 'member-elena',
        startTime: isoOffsetHours(baseMs, 8),
        endTime: isoOffsetHours(baseMs, 9),
        status: 'BOOKED'
      },
      {
        id: 'slot-elena-2',
        offerId: 'offer-pitch-coaching',
        mentorId: 'member-elena',
        startTime: isoOffsetHours(baseMs, 30),
        endTime: isoOffsetHours(baseMs, 31),
        status: 'OPEN'
      },
      {
        id: 'slot-devon-1',
        offerId: 'offer-playwright-testing',
        mentorId: 'member-devon',
        startTime: isoOffsetHours(baseMs, 10),
        endTime: isoOffsetHours(baseMs, 10.75),
        status: 'OPEN'
      },
      {
        id: 'slot-devon-2',
        offerId: 'offer-playwright-testing',
        mentorId: 'member-devon',
        startTime: isoOffsetHours(baseMs, 50),
        endTime: isoOffsetHours(baseMs, 50.75),
        status: 'OPEN'
      }
    ],
    bookings: [
      {
        id: 'booking-seed-completed',
        offerId: 'offer-postgres-tuning',
        slotId: 'slot-arjun-past',
        mentorId: 'member-arjun',
        learnerId: 'member-devon',
        creditsEscrowed: 1,
        status: 'COMPLETED',
        note: 'Looking to understand EXPLAIN ANALYZE on JSONB workspace lookups.',
        createdAt: isoOffsetHours(baseMs, -30),
        completedAt: isoOffsetHours(baseMs, -23),
        cancelledAt: null,
        cancelledByMemberId: null
      },
      {
        id: 'booking-seed-confirmed',
        offerId: 'offer-pitch-coaching',
        slotId: 'slot-elena-confirmed',
        mentorId: 'member-elena',
        learnerId: 'member-maya',
        creditsEscrowed: 2,
        status: 'CONFIRMED',
        note: 'Preparing a crisp 3-minute architecture walkthrough for SkillSwap.',
        createdAt: isoOffsetHours(baseMs, -6),
        completedAt: null,
        cancelledAt: null,
        cancelledByMemberId: null
      }
    ],
    ledgerEntries: [
      {
        id: 'ledger-seed-maya',
        memberId: 'member-maya',
        type: 'SEED_GRANT',
        amount: 6,
        balanceAfter: 6,
        escrowAfter: 0,
        bookingId: null,
        description: 'Welcome peer learning credit allocation',
        createdAt: isoOffsetHours(baseMs, -72)
      },
      {
        id: 'ledger-seed-arjun',
        memberId: 'member-arjun',
        type: 'SEED_GRANT',
        amount: 6,
        balanceAfter: 6,
        escrowAfter: 0,
        bookingId: null,
        description: 'Welcome peer learning credit allocation',
        createdAt: isoOffsetHours(baseMs, -72)
      },
      {
        id: 'ledger-seed-elena',
        memberId: 'member-elena',
        type: 'SEED_GRANT',
        amount: 6,
        balanceAfter: 6,
        escrowAfter: 0,
        bookingId: null,
        description: 'Welcome peer learning credit allocation',
        createdAt: isoOffsetHours(baseMs, -72)
      },
      {
        id: 'ledger-seed-devon',
        memberId: 'member-devon',
        type: 'SEED_GRANT',
        amount: 6,
        balanceAfter: 6,
        escrowAfter: 0,
        bookingId: null,
        description: 'Welcome peer learning credit allocation',
        createdAt: isoOffsetHours(baseMs, -72)
      },
      {
        id: 'ledger-devon-escrow',
        memberId: 'member-devon',
        type: 'BOOKING_ESCROW',
        amount: -1,
        balanceAfter: 5,
        escrowAfter: 1,
        bookingId: 'booking-seed-completed',
        description: 'Escrowed for "PostgreSQL Query Tuning & Row-Level Locking"',
        createdAt: isoOffsetHours(baseMs, -30)
      },
      {
        id: 'ledger-devon-release',
        memberId: 'member-devon',
        type: 'BOOKING_RELEASE',
        amount: 0,
        balanceAfter: 5,
        escrowAfter: 0,
        bookingId: 'booking-seed-completed',
        description: 'Escrow settled upon completion of "PostgreSQL Query Tuning & Row-Level Locking"',
        createdAt: isoOffsetHours(baseMs, -23)
      },
      {
        id: 'ledger-arjun-earn',
        memberId: 'member-arjun',
        type: 'MENTOR_EARNING',
        amount: 1,
        balanceAfter: 7,
        escrowAfter: 0,
        bookingId: 'booking-seed-completed',
        description: 'Earned teaching "PostgreSQL Query Tuning & Row-Level Locking"',
        createdAt: isoOffsetHours(baseMs, -23)
      },
      {
        id: 'ledger-maya-escrow',
        memberId: 'member-maya',
        type: 'BOOKING_ESCROW',
        amount: -2,
        balanceAfter: 4,
        escrowAfter: 2,
        bookingId: 'booking-seed-confirmed',
        description: 'Escrowed for "Product Storytelling & 3-Minute Hackathon Pitch Clinic"',
        createdAt: isoOffsetHours(baseMs, -6)
      }
    ],
    ratings: [
      {
        id: 'rating-seed-1',
        bookingId: 'booking-seed-completed',
        offerId: 'offer-postgres-tuning',
        mentorId: 'member-arjun',
        learnerId: 'member-devon',
        score: 5,
        comment: 'Clear mental model of row-level locking and practical transaction examples.',
        createdAt: isoOffsetHours(baseMs, -22)
      }
    ]
  };
}
