import { describe, expect, it } from 'vitest';
import {
  assertWorkspaceInvariants,
  bookSession,
  cancelBooking,
  completeBooking,
  createOffer,
  createSlot,
  deleteSlot,
  rateBooking,
  toggleOfferStatus
} from '../domain/engine.js';
import { DomainError } from '../domain/errors.js';
import { createSeedWorkspaceState } from '../domain/seed.js';

const TOKEN = '11111111-2222-4333-8444-555555555555';

describe('SkillSwap Domain Engine', () => {
  it('DOM-01: initializes seeded workspace with balanced credit invariants', () => {
    const state = createSeedWorkspaceState(TOKEN, new Date('2026-12-14T10:00:00.000Z'));

    expect(state.members).toHaveLength(4);
    expect(state.offers.length).toBeGreaterThanOrEqual(5);
    expect(state.slots.length).toBeGreaterThanOrEqual(8);
    expect(state.bookings).toHaveLength(2);
    expect(state.ratings).toHaveLength(1);
    expect(() => assertWorkspaceInvariants(state)).not.toThrow();
  });

  it('DOM-02: books an open slot, escrows credits, and appends ledger entry', () => {
    const seed = createSeedWorkspaceState(TOKEN);
    const devonBefore = seed.members.find((m) => m.id === 'member-devon')!;
    expect(devonBefore.availableCredits).toBe(5);
    expect(devonBefore.escrowCredits).toBe(0);

    const { state: next, booking } = bookSession(seed, {
      learnerId: 'member-devon',
      offerId: 'offer-design-tokens',
      slotId: 'slot-maya-1',
      note: 'Want to review token naming conventions.'
    });

    const devonAfter = next.members.find((m) => m.id === 'member-devon')!;
    const bookedSlot = next.slots.find((s) => s.id === 'slot-maya-1')!;

    expect(booking.status).toBe('CONFIRMED');
    expect(booking.creditsEscrowed).toBe(2);
    expect(devonAfter.availableCredits).toBe(3);
    expect(devonAfter.escrowCredits).toBe(2);
    expect(bookedSlot.status).toBe('BOOKED');
    expect(next.ledgerEntries[0]?.type).toBe('BOOKING_ESCROW');
    expect(next.ledgerEntries[0]?.amount).toBe(-2);
    expect(() => assertWorkspaceInvariants(next)).not.toThrow();
  });

  it('DOM-03: forbids self-booking', () => {
    const seed = createSeedWorkspaceState(TOKEN);

    expect(() =>
      bookSession(seed, {
        learnerId: 'member-maya',
        offerId: 'offer-design-tokens',
        slotId: 'slot-maya-1',
        note: ''
      })
    ).toThrowError(DomainError);

    try {
      bookSession(seed, {
        learnerId: 'member-maya',
        offerId: 'offer-design-tokens',
        slotId: 'slot-maya-1',
        note: ''
      });
    } catch (error) {
      expect(error).toBeInstanceOf(DomainError);
      expect((error as DomainError).code).toBe('SELF_BOOKING_FORBIDDEN');
    }
  });

  it('DOM-04: rejects double-booking an already booked slot', () => {
    const seed = createSeedWorkspaceState(TOKEN);
    const { state: bookedState } = bookSession(seed, {
      learnerId: 'member-devon',
      offerId: 'offer-design-tokens',
      slotId: 'slot-maya-1',
      note: ''
    });

    expect(() =>
      bookSession(bookedState, {
        learnerId: 'member-arjun',
        offerId: 'offer-design-tokens',
        slotId: 'slot-maya-1',
        note: ''
      })
    ).toThrowError(/already been booked/i);
  });

  it('DOM-05: rejects booking when learner lacks sufficient available credits', () => {
    const seed = createSeedWorkspaceState(TOKEN);
    const maya = seed.members.find((m) => m.id === 'member-maya')!;
    maya.availableCredits = 1;
    maya.escrowCredits = 5;

    expect(() =>
      bookSession(seed, {
        learnerId: 'member-maya',
        offerId: 'offer-pitch-coaching',
        slotId: 'slot-elena-2',
        note: ''
      })
    ).toThrowError(/Insufficient credits/i);
  });

  it('DOM-06 & DOM-07: completes booking once, releases escrow to mentor, and prevents duplicate completion', () => {
    const seed = createSeedWorkspaceState(TOKEN);
    const { state: booked, booking } = bookSession(seed, {
      learnerId: 'member-devon',
      offerId: 'offer-design-tokens',
      slotId: 'slot-maya-1',
      note: ''
    });

    const { state: completed, booking: doneBooking } = completeBooking(booked, {
      actorMemberId: 'member-maya',
      bookingId: booking.id
    });

    const devon = completed.members.find((m) => m.id === 'member-devon')!;
    const maya = completed.members.find((m) => m.id === 'member-maya')!;

    expect(doneBooking.status).toBe('COMPLETED');
    expect(devon.availableCredits).toBe(3);
    expect(devon.escrowCredits).toBe(0);
    expect(maya.availableCredits).toBe(6);
    expect(() => assertWorkspaceInvariants(completed)).not.toThrow();

    expect(() =>
      completeBooking(completed, {
        actorMemberId: 'member-maya',
        bookingId: booking.id
      })
    ).toThrowError(/Cannot complete booking/i);
  });

  it('DOM-08: cancels confirmed booking, refunds learner, and reopens the slot', () => {
    const seed = createSeedWorkspaceState(TOKEN);
    const { state: booked, booking } = bookSession(seed, {
      learnerId: 'member-arjun',
      offerId: 'offer-design-tokens',
      slotId: 'slot-maya-1',
      note: 'Need advice on Tailwind tokens'
    });

    const { state: cancelled, booking: cancelledBooking } = cancelBooking(booked, {
      actorMemberId: 'member-arjun',
      bookingId: booking.id
    });

    const arjun = cancelled.members.find((m) => m.id === 'member-arjun')!;
    const reopenedSlot = cancelled.slots.find((s) => s.id === 'slot-maya-1')!;

    expect(cancelledBooking.status).toBe('CANCELLED');
    expect(arjun.availableCredits).toBe(7);
    expect(arjun.escrowCredits).toBe(0);
    expect(reopenedSlot.status).toBe('OPEN');
    expect(cancelled.ledgerEntries[0]?.type).toBe('BOOKING_REFUND');
    expect(() => assertWorkspaceInvariants(cancelled)).not.toThrow();
  });

  it('DOM-09: accepts single rating from learner after completion and rejects duplicates', () => {
    const seed = createSeedWorkspaceState(TOKEN);
    const { state: completed } = completeBooking(seed, {
      actorMemberId: 'member-elena',
      bookingId: 'booking-seed-confirmed'
    });

    const { state: rated, rating } = rateBooking(completed, {
      learnerId: 'member-maya',
      bookingId: 'booking-seed-confirmed',
      score: 5,
      comment: 'Super actionable pitch structure!'
    });

    expect(rating.score).toBe(5);
    expect(rated.ratings).toHaveLength(2);

    expect(() =>
      rateBooking(rated, {
        learnerId: 'member-maya',
        bookingId: 'booking-seed-confirmed',
        score: 4,
        comment: 'Trying again'
      })
    ).toThrowError(/already been rated/i);
  });

  it('DOM-10: supports Mentor Desk offer creation, toggling, slot adding, and open slot deletion', () => {
    const seed = createSeedWorkspaceState(TOKEN);
    const { state: withOffer, offer } = createOffer(seed, {
      mentorId: 'member-devon',
      title: 'Visual Regression Testing Workshop',
      category: 'Quality & Testing',
      level: 'Advanced',
      description: 'Compare Playwright screenshots safely across CI runners.',
      durationMinutes: 45,
      creditCost: 2,
      tags: ['Playwright', 'Visual']
    });

    const { state: pausedState, offer: pausedOffer } = toggleOfferStatus(withOffer, {
      actorMemberId: 'member-devon',
      offerId: offer.id,
      status: 'PAUSED'
    });
    expect(pausedOffer.status).toBe('PAUSED');

    const { state: withSlot, slot } = createSlot(pausedState, {
      actorMemberId: 'member-devon',
      offerId: offer.id,
      startTime: '2026-12-20T15:00:00.000Z',
      endTime: '2026-12-20T15:45:00.000Z'
    });
    expect(withSlot.slots.some((s) => s.id === slot.id)).toBe(true);

    const afterDelete = deleteSlot(withSlot, {
      actorMemberId: 'member-devon',
      slotId: slot.id
    });
    expect(afterDelete.slots.some((s) => s.id === slot.id)).toBe(false);

    // Booked seed slot cannot be deleted
    expect(() =>
      deleteSlot(afterDelete, {
        actorMemberId: 'member-elena',
        slotId: 'slot-elena-confirmed'
      })
    ).toThrowError(/Cannot delete a booked/i);
  });
});
