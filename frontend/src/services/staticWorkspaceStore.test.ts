import { describe, expect, it } from 'vitest';
import { createStaticWorkspaceStore } from './staticWorkspaceStore.ts';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    }
  };
}

function invariantTotal(state: {
  members: { availableCredits: number }[];
  bookings: { status: string; creditCost: number }[];
  cancellationReserve: number;
}): number {
  const wallets = state.members.reduce((sum, m) => sum + m.availableCredits, 0);
  const held = state.bookings
    .filter((b) => b.status === 'BOOKED')
    .reduce((sum, b) => sum + b.creditCost, 0);
  return wallets + held + state.cancellationReserve;
}

describe('staticWorkspaceStore (GitHub Pages / offline browser persistence)', () => {
  const TOKEN_A = 'static-test-token-alpha-1234';
  const TOKEN_B = 'static-test-token-bravo-5678';
  const FIXED_NOW = new Date('2026-12-14T10:00:00.000Z');

  it('initializes seeded workspace, persists to localStorage, and reloads cleanly across store instances', async () => {
    const storage = createMemoryStorage();
    const store1 = createStaticWorkspaceStore(storage);

    const initial = await store1.getWorkspace(TOKEN_A, FIXED_NOW);
    expect(initial.version).toBe(1);
    expect(initial.state.members).toHaveLength(6);
    expect(initial.state.offers).toHaveLength(18);
    expect(invariantTotal(initial.state)).toBe(60);

    // Sana books 3-credit Java OOP offer (10 -> 7 credits)
    const booked = await store1.bookSession(
      TOKEN_A,
      {
        learnerId: 'member-sana',
        offerId: 'offer-java-oop',
        slotId: 'slot-java-open-1',
        note: 'Practice interfaces'
      },
      FIXED_NOW
    );
    expect(booked.version).toBe(2);
    expect(booked.state.members.find((m) => m.id === 'member-sana')?.availableCredits).toBe(7);
    expect(invariantTotal(booked.state)).toBe(60);

    // Simulated browser refresh using a brand new store instance over same storage
    const store2 = createStaticWorkspaceStore(storage);
    const reloaded = await store2.getWorkspace(TOKEN_A, FIXED_NOW);
    expect(reloaded.version).toBe(2);
    expect(reloaded.state.members.find((m) => m.id === 'member-sana')?.availableCredits).toBe(7);
    expect(reloaded.state.bookings.some((b) => b.id === booked.item.id)).toBe(true);
  });

  it('enforces all five booking blocks and preserves persisted state on rejections', async () => {
    const storage = createMemoryStorage();
    const store = createStaticWorkspaceStore(storage);
    await store.getWorkspace(TOKEN_A, FIXED_NOW);

    // 1. Insufficient credits (Maya has 3 cr, DSA costs 5 cr)
    await expect(
      store.bookSession(
        TOKEN_A,
        {
          learnerId: 'member-maya',
          offerId: 'offer-dsa',
          slotId: 'slot-dsa-open-1',
          note: ''
        },
        FIXED_NOW
      )
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_CREDITS' });

    // 2. Self-booking (Arjun owns Python Fundamentals)
    await expect(
      store.bookSession(
        TOKEN_A,
        {
          learnerId: 'member-arjun',
          offerId: 'offer-python-fundamentals',
          slotId: 'slot-python-open-1',
          note: ''
        },
        FIXED_NOW
      )
    ).rejects.toMatchObject({ code: 'SELF_BOOKING_FORBIDDEN' });

    // 3. Occupied slot
    await expect(
      store.bookSession(
        TOKEN_A,
        {
          learnerId: 'member-sana',
          offerId: 'offer-figma-design',
          slotId: 'slot-figma-fully-booked',
          note: ''
        },
        FIXED_NOW
      )
    ).rejects.toMatchObject({ code: 'SLOT_NOT_OPEN' });

    // 4. Max 3 active bookings (Devon starts with 2 BOOKED)
    await store.bookSession(
      TOKEN_A,
      {
        learnerId: 'member-devon',
        offerId: 'offer-spoken-english',
        slotId: 'slot-english-open-1',
        note: ''
      },
      FIXED_NOW
    );
    await expect(
      store.bookSession(
        TOKEN_A,
        {
          learnerId: 'member-devon',
          offerId: 'offer-guitar-basics',
          slotId: 'slot-guitar-open-1',
          note: ''
        },
        FIXED_NOW
      )
    ).rejects.toMatchObject({ code: 'MAX_ACTIVE_BOOKINGS_REACHED' });

    // 5. Overlapping learner booking (+4h..+5h Python then Java)
    await store.bookSession(
      TOKEN_A,
      {
        learnerId: 'member-sana',
        offerId: 'offer-python-fundamentals',
        slotId: 'slot-python-open-1',
        note: ''
      },
      FIXED_NOW
    );
    await expect(
      store.bookSession(
        TOKEN_A,
        {
          learnerId: 'member-sana',
          offerId: 'offer-java-oop',
          slotId: 'slot-java-open-1',
          note: ''
        },
        FIXED_NOW
      )
    ).rejects.toMatchObject({ code: 'TIME_SLOT_OVERLAP' });

    const finalState = await store.getWorkspace(TOKEN_A, FIXED_NOW);
    expect(invariantTotal(finalState.state)).toBe(60);
  });

  it('handles full refund, late refund with cancellation reserve, completion after start, rating, offer creation, and isolated reset', async () => {
    const storage = createMemoryStorage();
    const store = createStaticWorkspaceStore(storage);
    await store.getWorkspace(TOKEN_A, FIXED_NOW);
    await store.getWorkspace(TOKEN_B, FIXED_NOW);

    // Full refund (+5h away, cost 3 -> refund 3)
    const fullCancelled = await store.cancelBooking(
      TOKEN_A,
      'booking-full-refund-demo',
      'member-maya',
      FIXED_NOW
    );
    expect(fullCancelled.item.status).toBe('CANCELLED');
    expect(fullCancelled.item.refundAmount).toBe(3);
    expect(fullCancelled.state.members.find((m) => m.id === 'member-maya')?.availableCredits).toBe(6);

    // Partial late refund (+50m away, cost 3 -> refund 1, reserve +2)
    const partialCancelled = await store.cancelBooking(
      TOKEN_A,
      'booking-partial-refund-demo',
      'member-arjun',
      FIXED_NOW
    );
    expect(partialCancelled.item.status).toBe('CANCELLED');
    expect(partialCancelled.item.refundAmount).toBe(1);
    expect(partialCancelled.state.cancellationReserve).toBe(2);

    // Mentor completion: rejected before start, succeeds after start
    await expect(
      store.completeBooking(TOKEN_A, 'booking-devon-active-1', 'member-arjun', FIXED_NOW)
    ).rejects.toMatchObject({ code: 'SESSION_NOT_STARTED' });

    const completed = await store.completeBooking(
      TOKEN_A,
      'booking-started-recently',
      'member-devon',
      FIXED_NOW
    );
    expect(completed.item.status).toBe('COMPLETED');
    expect(completed.state.members.find((m) => m.id === 'member-devon')?.availableCredits).toBe(9);

    // Rating completed unrated session once, second attempt rejected
    const rated = await store.rateBooking(
      TOKEN_A,
      'booking-completed-unrated',
      { learnerId: 'member-maya', score: 5, comment: 'Excellent SQL locks explanation.' },
      FIXED_NOW
    );
    expect(rated.item.score).toBe(5);
    await expect(
      store.rateBooking(
        TOKEN_A,
        'booking-completed-unrated',
        { learnerId: 'member-maya', score: 4, comment: 'Duplicate' },
        FIXED_NOW
      )
    ).rejects.toMatchObject({ code: 'RATING_ALREADY_EXISTS' });

    // Offer creation requires at least one slot
    await expect(
      store.createOffer(
        TOKEN_A,
        {
          mentorId: 'member-sana',
          title: 'Invalid No-Slot Offer',
          category: 'Design',
          level: 'Beginner',
          description: 'No slots attached',
          durationMinutes: 30,
          creditCost: 2,
          tags: ['Design'],
          initialSlots: []
        },
        FIXED_NOW
      )
    ).rejects.toMatchObject({ code: 'OFFER_REQUIRES_SLOT' });

    const createdOffer = await store.createOffer(
      TOKEN_A,
      {
        mentorId: 'member-sana',
        title: 'Motion Storytelling',
        category: 'Design',
        level: 'Intermediate',
        description: 'Frame pacing and transitions',
        durationMinutes: 30,
        creditCost: 2,
        tags: ['Motion'],
        initialSlots: [{ startTime: new Date(FIXED_NOW.getTime() + 10 * 3600 * 1000).toISOString() }]
      },
      FIXED_NOW
    );
    expect(createdOffer.state.offers).toHaveLength(19);
    expect(invariantTotal(createdOffer.state)).toBe(60);

    // Resetting TOKEN_A leaves TOKEN_B untouched
    await store.bookSession(
      TOKEN_B,
      {
        learnerId: 'member-sana',
        offerId: 'offer-guitar-basics',
        slotId: 'slot-guitar-open-1',
        note: ''
      },
      FIXED_NOW
    );
    const resetA = await store.resetWorkspace(TOKEN_A, FIXED_NOW);
    expect(resetA.state.offers).toHaveLength(18);
    expect(resetA.state.cancellationReserve).toBe(0);
    const afterResetB = await store.getWorkspace(TOKEN_B, FIXED_NOW);
    expect(afterResetB.state.members.find((m) => m.id === 'member-sana')?.availableCredits).toBe(9);
  });
});
