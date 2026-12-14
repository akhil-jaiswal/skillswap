import { INITIAL_CREDITS_PER_MEMBER, assertWorkspaceInvariants } from './engine.js';
import type { LedgerEntry, OfferDurationMinutes, WorkspaceState } from './types.js';

function isoOffsetMinutes(baseMs: number, offsetMinutes: number): string {
  return new Date(baseMs + offsetMinutes * 60 * 1000).toISOString();
}

function isoOffsetHours(baseMs: number, offsetHours: number): string {
  return isoOffsetMinutes(baseMs, offsetHours * 60);
}

function slotWindow(
  id: string,
  offerId: string,
  mentorId: string,
  baseMs: number,
  startOffsetMinutes: number,
  durationMinutes: OfferDurationMinutes,
  status: 'OPEN' | 'BOOKED' = 'OPEN'
) {
  return {
    id,
    offerId,
    mentorId,
    startTime: isoOffsetMinutes(baseMs, startOffsetMinutes),
    endTime: isoOffsetMinutes(baseMs, startOffsetMinutes + durationMinutes),
    status
  };
}

/**
 * Generates a rich, judge-ready fictional demo workspace relative to real current time:
 * - 6 fictional demo members (60 total issued credits: 10 initial per member)
 * - 18 realistic peer skill offers covering credit costs 1..5 and durations 30/60m
 * - Multiple open slots across the next 7 days, including overlapping cross-offer slots
 * - All required demo scenarios:
 *   1. Fresh member with exactly 10 credits (Sana Kapoor)
 *   2. Member able to test insufficient credits (Maya Lin: 3 available credits)
 *   3. Member able to reach 3 active bookings (Devon Brooks: 2 BOOKED, 6 credits)
 *   4. Future booking eligible for full refund (Maya -> Elena, +5h, cost 3)
 *   5. Future booking eligible for partial refund (Arjun -> Elena, +50m, cost 3)
 *   6. Recently started BOOKED session (Elena -> Devon, started -15m, cost 2)
 *   7. Completed but unrated session (Maya -> Arjun, cost 4)
 *   8. Occupied marketplace slots across seeded bookings
 *   9. Genuinely fully booked offer (Figma UI/UX Design: 1 slot, BOOKED)
 */
export function createSeedWorkspaceState(
  workspaceToken: string,
  now: Date = new Date()
): WorkspaceState {
  const baseMs = now.getTime();
  const createdAt = now.toISOString();

  const state: WorkspaceState = {
    schemaVersion: 2,
    workspaceToken,
    initialCreditsPerMember: INITIAL_CREDITS_PER_MEMBER,
    cancellationReserve: 0,
    createdAt,
    updatedAt: createdAt,
    members: [
      {
        id: 'member-maya',
        name: 'Maya Lin',
        headline: 'Frontend & Figma Design Systems',
        bio: 'Product engineer helping peers build accessible interfaces, clean Figma tokens, and engaging presentations.',
        avatarColor: '#0F5257',
        skillsOffered: ['Frontend Web Development', 'Figma UI/UX Design', 'Presentation Design'],
        skillsWanted: ['SQL and Database Fundamentals', 'Public Speaking'],
        availableCredits: 3,
        escrowCredits: 3
      },
      {
        id: 'member-arjun',
        name: 'Arjun Mehta',
        headline: 'SQL, Algorithms & Python Architecture',
        bio: 'Systems engineer coaching peers on relational modeling, algorithmic thinking, and pragmatic Python.',
        avatarColor: '#1D4ED8',
        skillsOffered: [
          'Python Fundamentals',
          'Data Structures and Algorithms',
          'SQL and Database Fundamentals'
        ],
        skillsWanted: ['Public Speaking', 'Figma UI/UX Design'],
        availableCredits: 11,
        escrowCredits: 3
      },
      {
        id: 'member-elena',
        name: 'Elena Vance',
        headline: 'Public Speaking, English & Career Story',
        bio: 'Communication coach guiding crisp live pitches, spoken English fluency, and impactful resumes.',
        avatarColor: '#B45309',
        skillsOffered: ['Public Speaking', 'Spoken English', 'Resume Building'],
        skillsWanted: ['Excel and Data Analytics', 'Video Editing'],
        availableCredits: 10,
        escrowCredits: 2
      },
      {
        id: 'member-devon',
        name: 'Devon Brooks',
        headline: 'Analytics, Math & Study Productivity',
        bio: 'Data analyst focusing on Excel modeling, developer math, and sustainable study workflows.',
        avatarColor: '#6D28D9',
        skillsOffered: [
          'Excel and Data Analytics',
          'Mathematics for Developers',
          'Productivity and Study Planning'
        ],
        skillsWanted: ['Data Structures and Algorithms', 'Git and GitHub'],
        availableCredits: 7,
        escrowCredits: 3
      },
      {
        id: 'member-liam',
        name: "Liam O'Connor",
        headline: 'Java OOP, Git Workflows & Creative Media',
        bio: 'Full-stack builder and hobbyist musician teaching clean OOP, Git mastery, video cuts, and acoustic guitar.',
        avatarColor: '#0369A1',
        skillsOffered: ['Java & Object-Oriented Programming', 'Git and GitHub', 'Guitar Basics'],
        skillsWanted: ['Figma UI/UX Design', 'Resume Building'],
        availableCredits: 6,
        escrowCredits: 2
      },
      {
        id: 'member-sana',
        name: 'Sana Kapoor',
        headline: 'Digital Illustration, Photography & Editing',
        bio: 'Creative technologist sharing visual composition, Procreate workflows, and clean video storytelling.',
        avatarColor: '#BE185D',
        skillsOffered: ['Digital Illustration', 'Photography Fundamentals', 'Video Editing'],
        skillsWanted: ['Python Fundamentals', 'Frontend Web Development'],
        availableCredits: 10,
        escrowCredits: 0
      }
    ],
    offers: [
      {
        id: 'offer-python-fundamentals',
        mentorId: 'member-arjun',
        mentorName: 'Arjun Mehta',
        title: 'Python Fundamentals',
        category: 'Programming',
        level: 'Beginner',
        description: 'Build fluency with Python data types, list comprehensions, functions, and clean debugging.',
        durationMinutes: 60,
        creditCost: 2,
        tags: ['Python', 'Foundations', 'CLI'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -72)
      },
      {
        id: 'offer-java-oop',
        mentorId: 'member-liam',
        mentorName: "Liam O'Connor",
        title: 'Java & Object-Oriented Programming',
        category: 'Programming',
        level: 'Intermediate',
        description: 'Master encapsulation, interfaces, composition over inheritance, and unit-testable Java classes.',
        durationMinutes: 60,
        creditCost: 3,
        tags: ['Java', 'OOP', 'Architecture'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -70)
      },
      {
        id: 'offer-dsa',
        mentorId: 'member-arjun',
        mentorName: 'Arjun Mehta',
        title: 'Data Structures and Algorithms',
        category: 'Programming',
        level: 'Advanced',
        description: 'Solve graph, tree, and dynamic programming problems with clear time-space complexity proofs.',
        durationMinutes: 60,
        creditCost: 5,
        tags: ['Algorithms', 'Interviews', 'Graphs'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -68)
      },
      {
        id: 'offer-frontend-web',
        mentorId: 'member-maya',
        mentorName: 'Maya Lin',
        title: 'Frontend Web Development',
        category: 'Web & UI',
        level: 'Intermediate',
        description: 'Structure responsive React components, accessible forms, and predictable client-side state.',
        durationMinutes: 60,
        creditCost: 3,
        tags: ['React', 'TypeScript', 'CSS'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -66)
      },
      {
        id: 'offer-figma-design',
        mentorId: 'member-maya',
        mentorName: 'Maya Lin',
        title: 'Figma UI/UX Design',
        category: 'Design',
        level: 'Intermediate',
        description: 'Auto-layout components, typography scales, and clean developer handoff workflows in Figma.',
        durationMinutes: 60,
        creditCost: 2,
        tags: ['Figma', 'UI/UX', 'Prototyping'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -64)
      },
      {
        id: 'offer-git-github',
        mentorId: 'member-liam',
        mentorName: "Liam O'Connor",
        title: 'Git and GitHub',
        category: 'Developer Tools',
        level: 'Beginner',
        description: 'Confidently branch, rebase, resolve merge conflicts, and write clean pull requests.',
        durationMinutes: 30,
        creditCost: 1,
        tags: ['Git', 'GitHub', 'Workflows'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -62)
      },
      {
        id: 'offer-public-speaking',
        mentorId: 'member-elena',
        mentorName: 'Elena Vance',
        title: 'Public Speaking',
        category: 'Communication',
        level: 'Intermediate',
        description: 'Deliver persuasive live demos and structured technical talks with calm vocal pacing.',
        durationMinutes: 60,
        creditCost: 3,
        tags: ['Speaking', 'Demo', 'Confidence'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -60)
      },
      {
        id: 'offer-spoken-english',
        mentorId: 'member-elena',
        mentorName: 'Elena Vance',
        title: 'Spoken English',
        category: 'Communication',
        level: 'Beginner',
        description: 'Conversational fluency practice focused on crisp technical explanations and daily idioms.',
        durationMinutes: 30,
        creditCost: 1,
        tags: ['English', 'Conversation', 'Fluency'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -58)
      },
      {
        id: 'offer-excel-analytics',
        mentorId: 'member-devon',
        mentorName: 'Devon Brooks',
        title: 'Excel and Data Analytics',
        category: 'Data & Analytics',
        level: 'Intermediate',
        description: 'Turn raw spreadsheets into pivot summaries, XLOOKUP models, and executive decision dashboards.',
        durationMinutes: 60,
        creditCost: 2,
        tags: ['Excel', 'Analytics', 'Dashboards'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -56)
      },
      {
        id: 'offer-digital-illustration',
        mentorId: 'member-sana',
        mentorName: 'Sana Kapoor',
        title: 'Digital Illustration',
        category: 'Creative Arts',
        level: 'Beginner',
        description: 'Line weight, color harmony, and shading techniques for crisp editorial illustrations.',
        durationMinutes: 60,
        creditCost: 3,
        tags: ['Illustration', 'Color', 'Drawing'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -54)
      },
      {
        id: 'offer-math-for-devs',
        mentorId: 'member-devon',
        mentorName: 'Devon Brooks',
        title: 'Mathematics for Developers',
        category: 'Data & Analytics',
        level: 'Advanced',
        description: 'Practical discrete math, probability, and linear algebra intuition applied to software systems.',
        durationMinutes: 60,
        creditCost: 4,
        tags: ['Math', 'Probability', 'Linear Algebra'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -52)
      },
      {
        id: 'offer-photography',
        mentorId: 'member-sana',
        mentorName: 'Sana Kapoor',
        title: 'Photography Fundamentals',
        category: 'Creative Arts',
        level: 'Beginner',
        description: 'Master exposure triangle, natural light framing, and candid storytelling composition.',
        durationMinutes: 30,
        creditCost: 2,
        tags: ['Photography', 'Lighting', 'Framing'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -50)
      },
      {
        id: 'offer-resume-building',
        mentorId: 'member-elena',
        mentorName: 'Elena Vance',
        title: 'Resume Building',
        category: 'Career',
        level: 'Beginner',
        description: 'Rewrite project bullet points around measurable impact and tailor your engineering CV.',
        durationMinutes: 30,
        creditCost: 2,
        tags: ['Resume', 'Career', 'Portfolio'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -48)
      },
      {
        id: 'offer-presentation-design',
        mentorId: 'member-maya',
        mentorName: 'Maya Lin',
        title: 'Presentation Design',
        category: 'Design',
        level: 'Beginner',
        description: 'Create clean visual slide decks that highlight core takeaways instead of walls of text.',
        durationMinutes: 30,
        creditCost: 1,
        tags: ['Slides', 'Visuals', 'Storytelling'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -46)
      },
      {
        id: 'offer-sql-databases',
        mentorId: 'member-arjun',
        mentorName: 'Arjun Mehta',
        title: 'SQL and Database Fundamentals',
        category: 'Data & Analytics',
        level: 'Intermediate',
        description: 'Hands-on PostgreSQL joins, indexing, constraints, and row-level locking transactions.',
        durationMinutes: 60,
        creditCost: 4,
        tags: ['PostgreSQL', 'SQL', 'Transactions'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -44)
      },
      {
        id: 'offer-guitar-basics',
        mentorId: 'member-liam',
        mentorName: "Liam O'Connor",
        title: 'Guitar Basics',
        category: 'Creative Arts',
        level: 'Beginner',
        description: 'Open chord transitions, rhythm strumming patterns, and playing your first acoustic song.',
        durationMinutes: 30,
        creditCost: 1,
        tags: ['Music', 'Guitar', 'Acoustic'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -42)
      },
      {
        id: 'offer-video-editing',
        mentorId: 'member-sana',
        mentorName: 'Sana Kapoor',
        title: 'Video Editing',
        category: 'Creative Arts',
        level: 'Intermediate',
        description: 'Pacing cuts, clean audio leveling, and dynamic product walkthrough reels.',
        durationMinutes: 60,
        creditCost: 4,
        tags: ['Video', 'Editing', 'Audio'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -40)
      },
      {
        id: 'offer-productivity-planning',
        mentorId: 'member-devon',
        mentorName: 'Devon Brooks',
        title: 'Productivity and Study Planning',
        category: 'Career',
        level: 'Beginner',
        description: 'Build sustainable time-blocked sprint plans for exams, hackathons, and deep technical work.',
        durationMinutes: 30,
        creditCost: 1,
        tags: ['Productivity', 'Focus', 'Planning'],
        status: 'ACTIVE',
        createdAt: isoOffsetHours(baseMs, -38)
      }
    ],
    slots: [
      // Seeded historical / active booking slots
      slotWindow('slot-seed-arjun-completed', 'offer-sql-databases', 'member-arjun', baseMs, -24 * 60, 60, 'BOOKED'),
      slotWindow('slot-seed-elena-completed', 'offer-resume-building', 'member-elena', baseMs, -28 * 60, 30, 'BOOKED'),
      slotWindow('slot-seed-elena-full-refund', 'offer-public-speaking', 'member-elena', baseMs, 5 * 60, 60, 'BOOKED'),
      slotWindow('slot-seed-elena-partial-refund', 'offer-public-speaking', 'member-elena', baseMs, 50, 60, 'BOOKED'),
      slotWindow('slot-seed-devon-started', 'offer-excel-analytics', 'member-devon', baseMs, -15, 60, 'BOOKED'),
      slotWindow('slot-seed-arjun-devon', 'offer-python-fundamentals', 'member-arjun', baseMs, 24 * 60, 60, 'BOOKED'),
      slotWindow('slot-seed-liam-devon', 'offer-git-github', 'member-liam', baseMs, 48 * 60, 30, 'BOOKED'),
      // Fully booked offer (Figma UI/UX Design has only this single occupied slot!)
      slotWindow('slot-figma-fully-booked', 'offer-figma-design', 'member-maya', baseMs, 30 * 60, 60, 'BOOKED'),

      // Future OPEN slots across the next 7 days (including intentional overlapping windows across offers)
      slotWindow('slot-python-open-1', 'offer-python-fundamentals', 'member-arjun', baseMs, 4 * 60, 60, 'OPEN'),
      slotWindow('slot-python-open-2', 'offer-python-fundamentals', 'member-arjun', baseMs, 52 * 60, 60, 'OPEN'),
      slotWindow('slot-java-open-1', 'offer-java-oop', 'member-liam', baseMs, 4 * 60, 60, 'OPEN'),
      slotWindow('slot-java-open-2', 'offer-java-oop', 'member-liam', baseMs, 72 * 60, 60, 'OPEN'),
      slotWindow('slot-dsa-open-1', 'offer-dsa', 'member-arjun', baseMs, 76 * 60, 60, 'OPEN'),
      slotWindow('slot-frontend-open-1', 'offer-frontend-web', 'member-maya', baseMs, 6 * 60, 60, 'OPEN'),
      slotWindow('slot-frontend-open-2', 'offer-frontend-web', 'member-maya', baseMs, 96 * 60, 60, 'OPEN'),
      slotWindow('slot-git-open-1', 'offer-git-github', 'member-liam', baseMs, 6 * 60 + 30, 30, 'OPEN'),
      slotWindow('slot-git-open-2', 'offer-git-github', 'member-liam', baseMs, 110 * 60, 30, 'OPEN'),
      slotWindow('slot-speaking-open-1', 'offer-public-speaking', 'member-elena', baseMs, 27 * 60, 60, 'OPEN'),
      slotWindow('slot-english-open-1', 'offer-spoken-english', 'member-elena', baseMs, 32 * 60, 30, 'OPEN'),
      slotWindow('slot-excel-open-1', 'offer-excel-analytics', 'member-devon', baseMs, 18 * 60, 60, 'OPEN'),
      slotWindow('slot-illustration-open-1', 'offer-digital-illustration', 'member-sana', baseMs, 8 * 60, 60, 'OPEN'),
      slotWindow('slot-illustration-open-2', 'offer-digital-illustration', 'member-sana', baseMs, 100 * 60, 60, 'OPEN'),
      slotWindow('slot-math-open-1', 'offer-math-for-devs', 'member-devon', baseMs, 56 * 60, 60, 'OPEN'),
      slotWindow('slot-photo-open-1', 'offer-photography', 'member-sana', baseMs, 20 * 60, 30, 'OPEN'),
      slotWindow('slot-resume-open-1', 'offer-resume-building', 'member-elena', baseMs, 36 * 60, 30, 'OPEN'),
      slotWindow('slot-slides-open-1', 'offer-presentation-design', 'member-maya', baseMs, 40 * 60, 30, 'OPEN'),
      slotWindow('slot-sql-open-1', 'offer-sql-databases', 'member-arjun', baseMs, 60 * 60, 60, 'OPEN'),
      slotWindow('slot-guitar-open-1', 'offer-guitar-basics', 'member-liam', baseMs, 14 * 60, 30, 'OPEN'),
      slotWindow('slot-video-open-1', 'offer-video-editing', 'member-sana', baseMs, 80 * 60, 60, 'OPEN'),
      slotWindow('slot-productivity-open-1', 'offer-productivity-planning', 'member-devon', baseMs, 120 * 60, 30, 'OPEN')
    ],
    bookings: [
      {
        id: 'booking-started-recently',
        offerId: 'offer-excel-analytics',
        slotId: 'slot-seed-devon-started',
        mentorId: 'member-devon',
        learnerId: 'member-elena',
        skillTitle: 'Excel and Data Analytics',
        creditCost: 2,
        startTime: isoOffsetMinutes(baseMs, -15),
        endTime: isoOffsetMinutes(baseMs, 45),
        status: 'BOOKED',
        note: 'Walk through pivot table aggregation for hackathon survey results.',
        createdAt: isoOffsetHours(baseMs, -8),
        completedAt: null,
        cancelledAt: null,
        cancelledByMemberId: null
      },
      {
        id: 'booking-partial-refund-demo',
        offerId: 'offer-public-speaking',
        slotId: 'slot-seed-elena-partial-refund',
        mentorId: 'member-elena',
        learnerId: 'member-arjun',
        skillTitle: 'Public Speaking',
        creditCost: 3,
        startTime: isoOffsetMinutes(baseMs, 50),
        endTime: isoOffsetMinutes(baseMs, 110),
        status: 'BOOKED',
        note: 'Rehearsing database architecture pitch opening.',
        createdAt: isoOffsetHours(baseMs, -6),
        completedAt: null,
        cancelledAt: null,
        cancelledByMemberId: null
      },
      {
        id: 'booking-full-refund-demo',
        offerId: 'offer-public-speaking',
        slotId: 'slot-seed-elena-full-refund',
        mentorId: 'member-elena',
        learnerId: 'member-maya',
        skillTitle: 'Public Speaking',
        creditCost: 3,
        startTime: isoOffsetHours(baseMs, 5),
        endTime: isoOffsetHours(baseMs, 6),
        status: 'BOOKED',
        note: 'Practice 3-minute SkillSwap design walkthrough.',
        createdAt: isoOffsetHours(baseMs, -5),
        completedAt: null,
        cancelledAt: null,
        cancelledByMemberId: null
      },
      {
        id: 'booking-devon-active-1',
        offerId: 'offer-python-fundamentals',
        slotId: 'slot-seed-arjun-devon',
        mentorId: 'member-arjun',
        learnerId: 'member-devon',
        skillTitle: 'Python Fundamentals',
        creditCost: 2,
        startTime: isoOffsetHours(baseMs, 24),
        endTime: isoOffsetHours(baseMs, 25),
        status: 'BOOKED',
        note: 'Data cleaning script patterns.',
        createdAt: isoOffsetHours(baseMs, -4),
        completedAt: null,
        cancelledAt: null,
        cancelledByMemberId: null
      },
      {
        id: 'booking-figma-full-offer',
        offerId: 'offer-figma-design',
        slotId: 'slot-figma-fully-booked',
        mentorId: 'member-maya',
        learnerId: 'member-liam',
        skillTitle: 'Figma UI/UX Design',
        creditCost: 2,
        startTime: isoOffsetHours(baseMs, 30),
        endTime: isoOffsetHours(baseMs, 31),
        status: 'BOOKED',
        note: 'Component variant architecture in Figma.',
        createdAt: isoOffsetHours(baseMs, -3),
        completedAt: null,
        cancelledAt: null,
        cancelledByMemberId: null
      },
      {
        id: 'booking-devon-active-2',
        offerId: 'offer-git-github',
        slotId: 'slot-seed-liam-devon',
        mentorId: 'member-liam',
        learnerId: 'member-devon',
        skillTitle: 'Git and GitHub',
        creditCost: 1,
        startTime: isoOffsetHours(baseMs, 48),
        endTime: isoOffsetMinutes(baseMs, 48 * 60 + 30),
        status: 'BOOKED',
        note: 'Interactive rebase workflows.',
        createdAt: isoOffsetHours(baseMs, -2),
        completedAt: null,
        cancelledAt: null,
        cancelledByMemberId: null
      },
      {
        id: 'booking-completed-unrated',
        offerId: 'offer-sql-databases',
        slotId: 'slot-seed-arjun-completed',
        mentorId: 'member-arjun',
        learnerId: 'member-maya',
        skillTitle: 'SQL and Database Fundamentals',
        creditCost: 4,
        startTime: isoOffsetHours(baseMs, -24),
        endTime: isoOffsetHours(baseMs, -23),
        status: 'COMPLETED',
        note: 'Reviewing row-level locks on PostgreSQL JSONB.',
        createdAt: isoOffsetHours(baseMs, -30),
        completedAt: isoOffsetHours(baseMs, -23),
        cancelledAt: null,
        cancelledByMemberId: null
      },
      {
        id: 'booking-completed-rated',
        offerId: 'offer-resume-building',
        slotId: 'slot-seed-elena-completed',
        mentorId: 'member-elena',
        learnerId: 'member-liam',
        skillTitle: 'Resume Building',
        creditCost: 2,
        startTime: isoOffsetHours(baseMs, -28),
        endTime: isoOffsetMinutes(baseMs, -28 * 60 + 30),
        status: 'COMPLETED',
        note: 'Tightening project outcomes on engineering resume.',
        createdAt: isoOffsetHours(baseMs, -34),
        completedAt: isoOffsetMinutes(baseMs, -28 * 60 + 30),
        cancelledAt: null,
        cancelledByMemberId: null
      }
    ],
    ledgerEntries: ([
      {
        id: 'ledger-liam-book-elena',
        memberId: 'member-liam',
        bookingId: 'booking-completed-rated',
        type: 'BOOKING',
        amount: -2,
        balanceAfter: 8,
        escrowAfter: 2,
        description: 'Booked "Resume Building"',
        createdAt: isoOffsetHours(baseMs, -34)
      },
      {
        id: 'ledger-maya-book-arjun',
        memberId: 'member-maya',
        bookingId: 'booking-completed-unrated',
        type: 'BOOKING',
        amount: -4,
        balanceAfter: 6,
        escrowAfter: 4,
        description: 'Booked "SQL and Database Fundamentals"',
        createdAt: isoOffsetHours(baseMs, -30)
      },
      {
        id: 'ledger-elena-earn-liam',
        memberId: 'member-elena',
        bookingId: 'booking-completed-rated',
        type: 'EARNING',
        amount: 2,
        balanceAfter: 12,
        escrowAfter: 0,
        description: 'Earned teaching "Resume Building"',
        createdAt: isoOffsetMinutes(baseMs, -28 * 60 + 30)
      },
      {
        id: 'ledger-arjun-earn-maya',
        memberId: 'member-arjun',
        bookingId: 'booking-completed-unrated',
        type: 'EARNING',
        amount: 4,
        balanceAfter: 14,
        escrowAfter: 0,
        description: 'Earned teaching "SQL and Database Fundamentals"',
        createdAt: isoOffsetHours(baseMs, -23)
      },
      {
        id: 'ledger-elena-book-devon',
        memberId: 'member-elena',
        bookingId: 'booking-started-recently',
        type: 'BOOKING',
        amount: -2,
        balanceAfter: 10,
        escrowAfter: 2,
        description: 'Booked "Excel and Data Analytics"',
        createdAt: isoOffsetHours(baseMs, -8)
      },
      {
        id: 'ledger-arjun-book-elena',
        memberId: 'member-arjun',
        bookingId: 'booking-partial-refund-demo',
        type: 'BOOKING',
        amount: -3,
        balanceAfter: 11,
        escrowAfter: 3,
        description: 'Booked "Public Speaking"',
        createdAt: isoOffsetHours(baseMs, -6)
      },
      {
        id: 'ledger-maya-book-elena',
        memberId: 'member-maya',
        bookingId: 'booking-full-refund-demo',
        type: 'BOOKING',
        amount: -3,
        balanceAfter: 3,
        escrowAfter: 3,
        description: 'Booked "Public Speaking"',
        createdAt: isoOffsetHours(baseMs, -5)
      },
      {
        id: 'ledger-devon-book-arjun',
        memberId: 'member-devon',
        bookingId: 'booking-devon-active-1',
        type: 'BOOKING',
        amount: -2,
        balanceAfter: 8,
        escrowAfter: 2,
        description: 'Booked "Python Fundamentals"',
        createdAt: isoOffsetHours(baseMs, -4)
      },
      {
        id: 'ledger-liam-book-maya',
        memberId: 'member-liam',
        bookingId: 'booking-figma-full-offer',
        type: 'BOOKING',
        amount: -2,
        balanceAfter: 6,
        escrowAfter: 2,
        description: 'Booked "Figma UI/UX Design"',
        createdAt: isoOffsetHours(baseMs, -3)
      },
      {
        id: 'ledger-devon-book-liam',
        memberId: 'member-devon',
        bookingId: 'booking-devon-active-2',
        type: 'BOOKING',
        amount: -1,
        balanceAfter: 7,
        escrowAfter: 3,
        description: 'Booked "Git and GitHub"',
        createdAt: isoOffsetHours(baseMs, -2)
      }
    ] satisfies LedgerEntry[]).reverse(),
    ratings: [
      {
        id: 'rating-seed-resume',
        bookingId: 'booking-completed-rated',
        offerId: 'offer-resume-building',
        mentorId: 'member-elena',
        learnerId: 'member-liam',
        score: 5,
        comment: 'Sharp feedback turned generic project descriptions into measurable impact bullets.',
        createdAt: isoOffsetHours(baseMs, -26)
      }
    ]
  };

  assertWorkspaceInvariants(state);
  return state;
}
