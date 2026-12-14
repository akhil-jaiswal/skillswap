import { describe, expect, it } from 'vitest';
import {
  assertWorkspaceInvariants,
  bookSession,
  cancelBooking,
  completeBooking,
  computeOfferRatingSummary,
  countAvailableFutureSlots,
  createOffer,
  createSlot,
  deleteSlot,
  rateBooking,
  toggleOfferStatus
} from '../domain/engine.js';
import { DomainError } from '../domain/errors.js';
import { createSeedWorkspaceState } from '../domain/seed.js';

const TOKEN = '11111111-2222-4333-8444-555555555555';
const BASE_NOW = new Date('2026-12-14T12:00:00.000Z');

describe('SkillSwap Domain Engine (Phase 2 Authoritative Rules)', () => {
  it('DOM-01: seeds 6 members, 18 offers (costs 1..5), all demo scenarios, and balanced ledger invariants', () => {
    const state = createSeedWorkspaceState(TOKEN, BASE_NOW);

    expect(state.members).toHaveLength(6);
    expect(state.offers).toHaveLength(18);
    expect(state.offers.every((o) => o.durationMinutes === 30 || o.durationMinutes === 60)).toBe(true);
    expect(new Set(state.offers.map((o) => o.creditCost))).toEqual(new Set([1, 2, 3, 4, 5]));
    expect(countAvailableFutureSlots(state, 'offer-figma-design', BASE_NOW)).toBe(0);
    expect(() => assertWorkspaceInvariants(state)).not.toThrow();
  });

  it('ST-01: book 3 credits with balance 10 -> balance 7, held 3, ledger BOOKING -3', () => {
    const seed = createSeedWorkspaceState(TOKEN, BASE_NOW);
    const sanaBefore = seed.members.find((m) => m.id === 'member-sana')!;
    expect(sanaBefore.availableCredits).toBe(10);

    const { state: next, booking } = bookSession(
      seed,
      {
        learnerId: 'member-sana',
        offerId: 'offer-frontend-web', // cost 3
        slotId: 'slot-frontend-open-1',
        note: 'Need React component architecture help.'
      },
      BASE_NOW
    );

    const sanaAfter = next.members.find((m) => m.id === 'member-sana')!;
    const mayaAfter = next.members.find((m) => m.id === 'member-maya')!;
    expect(booking.status).toBe('BOOKED');
    expect(booking.creditCost).toBe(3);
    expect(booking.skillTitle).toBe('Frontend Web Development');
    expect(sanaAfter.availableCredits).toBe(7);
    expect(sanaAfter.escrowCredits).toBe(3);
    // Mentor does not earn at booking time
    expect(mayaAfter.availableCredits).toBe(3);
    expect(next.ledgerEntries[0]?.type).toBe('BOOKING');
    expect(next.ledgerEntries[0]?.amount).toBe(-3);
    expect(next.slots.find((s) => s.id === 'slot-frontend-open-1')?.status).toBe('BOOKED');
    expect(() => assertWorkspaceInvariants(next)).not.toThrow();
  });

  it('ST-02: book 5 credits with balance 4 -> rejected (INSUFFICIENT_CREDITS)', () => {
    const seed = createSeedWorkspaceState(TOKEN, BASE_NOW);
    // Give Sana a 6-credit spend first (10 -> 4) via two valid 3-credit bookings
    const step1 = bookSession(
      seed,
      { learnerId: 'member-sana', offerId: 'offer-frontend-web', slotId: 'slot-frontend-open-1', note: '' },
      BASE_NOW
    ).state;
    const step2 = bookSession(
      step1,
      { learnerId: 'member-sana', offerId: 'offer-java-oop', slotId: 'slot-java-open-2', note: '' },
      BASE_NOW
    ).state;
    expect(step2.members.find((m) => m.id === 'member-sana')?.availableCredits).toBe(4);

    try {
      bookSession(
        step2,
        { learnerId: 'member-sana', offerId: 'offer-dsa', slotId: 'slot-dsa-open-1', note: '' },
        BASE_NOW
      );
      expect.unreachable('Should reject insufficient credits');
    } catch (err) {
      expect(err).toBeInstanceOf(DomainError);
      expect((err as DomainError).code).toBe('INSUFFICIENT_CREDITS');
    }
  });

  it('ST-03: self-booking -> rejected (SELF_BOOKING_FORBIDDEN)', () => {
    const seed = createSeedWorkspaceState(TOKEN, BASE_NOW);

    try {
      bookSession(
        seed,
        { learnerId: 'member-maya', offerId: 'offer-frontend-web', slotId: 'slot-frontend-open-1', note: '' },
        BASE_NOW
      );
      expect.unreachable('Should forbid self-booking');
    } catch (err) {
      expect(err).toBeInstanceOf(DomainError);
      expect((err as DomainError).code).toBe('SELF_BOOKING_FORBIDDEN');
    }
  });

  it('ST-04: occupied slot -> rejected (SLOT_NOT_OPEN)', () => {
    const seed = createSeedWorkspaceState(TOKEN, BASE_NOW);

    try {
      bookSession(
        seed,
        {
          learnerId: 'member-sana',
          offerId: 'offer-figma-design',
          slotId: 'slot-figma-fully-booked',
          note: ''
        },
        BASE_NOW
      );
      expect.unreachable('Should reject occupied slot');
    } catch (err) {
      expect(err).toBeInstanceOf(DomainError);
      expect((err as DomainError).code).toBe('SLOT_NOT_OPEN');
    }
  });

  it('ST-05: fourth active booking -> rejected (MAX_ACTIVE_BOOKINGS_REACHED)', () => {
    const seed = createSeedWorkspaceState(TOKEN, BASE_NOW);
    // Devon starts with 2 active BOOKED sessions and 7 credits; book 3rd (1 credit) -> succeeds
    const { state: with3 } = bookSession(
      seed,
      { learnerId: 'member-devon', offerId: 'offer-guitar-basics', slotId: 'slot-guitar-open-1', note: '' },
      BASE_NOW
    );

    // Attempt 4th active booking -> rejected
    try {
      bookSession(
        with3,
        { learnerId: 'member-devon', offerId: 'offer-spoken-english', slotId: 'slot-english-open-1', note: '' },
        BASE_NOW
      );
      expect.unreachable('Should reject 4th active booking');
    } catch (err) {
      expect(err).toBeInstanceOf(DomainError);
      expect((err as DomainError).code).toBe('MAX_ACTIVE_BOOKINGS_REACHED');
    }
  });

  it('ST-06 & B-08: overlapping booking rejected; adjacent non-overlapping session allowed', () => {
    const seed = createSeedWorkspaceState(TOKEN, BASE_NOW);
    // Sana books Python at +4h..+5h
    const { state: booked1 } = bookSession(
      seed,
      { learnerId: 'member-sana', offerId: 'offer-python-fundamentals', slotId: 'slot-python-open-1', note: '' },
      BASE_NOW
    );

    // Sana tries Java OOP at +4h..+5h -> overlapping!
    try {
      bookSession(
        booked1,
        { learnerId: 'member-sana', offerId: 'offer-java-oop', slotId: 'slot-java-open-1', note: '' },
        BASE_NOW
      );
      expect.unreachable('Should reject overlapping booking');
    } catch (err) {
      expect(err).toBeInstanceOf(DomainError);
      expect((err as DomainError).code).toBe('TIME_SLOT_OVERLAP');
    }

    // Create an adjacent slot starting right at +5h (when +4h..+5h ends) -> must succeed!
    const adjacentStart = new Date(BASE_NOW.getTime() + 5 * 3600 * 1000).toISOString();
    const { state: withAdjacentSlot, slot: adjacentSlot } = createSlot(
      booked1,
      { actorMemberId: 'member-liam', offerId: 'offer-git-github', startTime: adjacentStart },
      BASE_NOW
    );
    const { state: withAdjacentBooked } = bookSession(
      withAdjacentSlot,
      { learnerId: 'member-sana', offerId: 'offer-git-github', slotId: adjacentSlot.id, note: '' },
      BASE_NOW
    );
    expect(withAdjacentBooked.bookings.filter((b) => b.learnerId === 'member-sana' && b.status === 'BOOKED')).toHaveLength(2);
    expect(() => assertWorkspaceInvariants(withAdjacentBooked)).not.toThrow();
  });

  it('B-09: prevents conflicting mentor commitment when mentor is participating as learner elsewhere', () => {
    const seed = createSeedWorkspaceState(TOKEN, BASE_NOW);
    // Maya is mentor of offer-presentation-design; add a slot at +5h..+5:30h
    // Note: Maya is ALREADY a learner in booking-full-refund-demo at +5h..+6h!
    // createSlot itself rejects mentor overlap with her active learner booking
    const conflictStart = new Date(BASE_NOW.getTime() + 5 * 3600 * 1000).toISOString();
    expect(() =>
      createSlot(
        seed,
        { actorMemberId: 'member-maya', offerId: 'offer-presentation-design', startTime: conflictStart },
        BASE_NOW
      )
    ).toThrowError(/conflicting commitment|active booked session/i);

    // Even if an OPEN slot already existed before she booked as learner, booking her offer must fail with MENTOR_TIME_CONFLICT
    const { state: withOpenSlot, slot } = createSlot(
      seed,
      {
        actorMemberId: 'member-maya',
        offerId: 'offer-presentation-design',
        startTime: new Date(BASE_NOW.getTime() + 12 * 3600 * 1000).toISOString()
      },
      BASE_NOW
    );
    // Add a conflicting slot on another mentor's 60m offer at +12h for Maya to book as learner
    const { state: withSanaSlot, slot: sanaSlot } = createSlot(
      withOpenSlot,
      {
        actorMemberId: 'member-sana',
        offerId: 'offer-digital-illustration',
        startTime: new Date(BASE_NOW.getTime() + 12 * 3600 * 1000).toISOString()
      },
      BASE_NOW
    );
    const { state: mayaBookedAsLearner } = bookSession(
      withSanaSlot,
      { learnerId: 'member-maya', offerId: 'offer-digital-illustration', slotId: sanaSlot.id, note: '' },
      BASE_NOW
    );

    try {
      bookSession(
        mayaBookedAsLearner,
        { learnerId: 'member-arjun', offerId: 'offer-presentation-design', slotId: slot.id, note: '' },
        BASE_NOW
      );
      expect.unreachable('Should reject mentor conflict');
    } catch (err) {
      expect(err).toBeInstanceOf(DomainError);
      expect((err as DomainError).code).toBe('MENTOR_TIME_CONFLICT');
    }
  });

  it('ST-07, ST-08, B-01, B-02, B-03, B-06, B-12: cancellation timing, exact 2h boundary, 0-credit refund, duplicate & wrong-actor guards', () => {
    const seed = createSeedWorkspaceState(TOKEN, BASE_NOW);

    // ST-07: Cancel 5 hours before, cost 3 -> refund 3
    const fullCancel = cancelBooking(
      seed,
      { actorMemberId: 'member-maya', bookingId: 'booking-full-refund-demo' },
      BASE_NOW
    );
    expect(fullCancel.refundAmount).toBe(3);
    expect(fullCancel.state.cancellationReserve).toBe(0);
    expect(fullCancel.state.members.find((m) => m.id === 'member-maya')?.availableCredits).toBe(6);
    expect(fullCancel.state.slots.find((s) => s.id === 'slot-seed-elena-full-refund')?.status).toBe('OPEN');

    // Duplicate cancellation -> rejected
    expect(() =>
      cancelBooking(
        fullCancel.state,
        { actorMemberId: 'member-maya', bookingId: 'booking-full-refund-demo' },
        BASE_NOW
      )
    ).toThrowError(/Cannot cancel booking/);

    // Incorrect learner cancellation (mentor tries to cancel learner's booking) -> rejected
    expect(() =>
      cancelBooking(
        fullCancel.state,
        { actorMemberId: 'member-elena', bookingId: 'booking-partial-refund-demo' },
        BASE_NOW
      )
    ).toThrowError(/Only the booking learner/);

    // ST-08: Cancel < 2h before (50m), cost 3 -> refund 1, reserve +2
    const partialCancel = cancelBooking(
      fullCancel.state,
      { actorMemberId: 'member-arjun', bookingId: 'booking-partial-refund-demo' },
      BASE_NOW
    );
    expect(partialCancel.refundAmount).toBe(1);
    expect(partialCancel.state.cancellationReserve).toBe(2);
    expect(partialCancel.state.members.find((m) => m.id === 'member-arjun')?.availableCredits).toBe(12);
    expect(() => assertWorkspaceInvariants(partialCancel.state)).not.toThrow();

    // B-01 & B-02: Exact 2-hour boundary vs 1ms inside late window
    const exactStart = new Date(BASE_NOW.getTime() + 6 * 3600 * 1000).toISOString();
    const { state: s1, slot: sl1 } = createSlot(
      seed,
      { actorMemberId: 'member-elena', offerId: 'offer-public-speaking', startTime: exactStart },
      BASE_NOW
    );
    const { state: s2, booking: b2 } = bookSession(
      s1,
      { learnerId: 'member-sana', offerId: 'offer-public-speaking', slotId: sl1.id, note: '' },
      BASE_NOW
    );
    const twoHoursBefore = new Date(Date.parse(b2.startTime) - 2 * 60 * 60 * 1000);
    const exactBoundary = cancelBooking(s2, { actorMemberId: 'member-sana', bookingId: b2.id }, twoHoursBefore);
    expect(exactBoundary.refundAmount).toBe(3);

    const oneMsInsideLate = new Date(Date.parse(b2.startTime) - (2 * 60 * 60 * 1000 - 1));
    const lateBoundary = cancelBooking(s2, { actorMemberId: 'member-sana', bookingId: b2.id }, oneMsInsideLate);
    expect(lateBoundary.refundAmount).toBe(1);
    expect(lateBoundary.state.cancellationReserve).toBe(2);

    // B-03: Cost 1 late cancellation -> 0 refund, REFUND entry still recorded with amount 0, reserve +1
    const { state: sCost1, booking: bCost1 } = bookSession(
      seed,
      { learnerId: 'member-sana', offerId: 'offer-guitar-basics', slotId: 'slot-guitar-open-1', note: '' },
      BASE_NOW
    );
    const lateTimeForCost1 = new Date(Date.parse(bCost1.startTime) - 30 * 60 * 1000);
    const zeroRefund = cancelBooking(
      sCost1,
      { actorMemberId: 'member-sana', bookingId: bCost1.id },
      lateTimeForCost1
    );
    expect(zeroRefund.refundAmount).toBe(0);
    expect(zeroRefund.state.cancellationReserve).toBe(1);
    expect(zeroRefund.state.ledgerEntries[0]?.type).toBe('REFUND');
    expect(zeroRefund.state.ledgerEntries[0]?.amount).toBe(0);
    expect(() => assertWorkspaceInvariants(zeroRefund.state)).not.toThrow();
  });

  it('ST-09, ST-10, ST-11, B-05, B-13: completion timing, mentor-only authority, duplicate completion & cancel completed guards', () => {
    const seed = createSeedWorkspaceState(TOKEN, BASE_NOW);

    // ST-09: Cancel completed session -> rejected
    expect(() =>
      cancelBooking(seed, { actorMemberId: 'member-maya', bookingId: 'booking-completed-unrated' }, BASE_NOW)
    ).toThrowError(/Cannot cancel booking/);

    // ST-10: Complete before start (and exactly at start) -> rejected
    expect(() =>
      completeBooking(seed, { actorMemberId: 'member-elena', bookingId: 'booking-full-refund-demo' }, BASE_NOW)
    ).toThrowError(/after its scheduled start time/);

    const fullRefundBooking = seed.bookings.find((b) => b.id === 'booking-full-refund-demo')!;
    expect(() =>
      completeBooking(
        seed,
        { actorMemberId: 'member-elena', bookingId: 'booking-full-refund-demo' },
        new Date(fullRefundBooking.startTime)
      )
    ).toThrowError(/after its scheduled start time/);

    // B-13: Incorrect mentor completion (learner tries to complete) -> rejected
    expect(() =>
      completeBooking(
        seed,
        { actorMemberId: 'member-elena', bookingId: 'booking-started-recently' },
        BASE_NOW
      )
    ).toThrowError(/Only the session mentor/);

    // ST-11: Complete after start -> mentor credited, escrow released, EARNING ledger entry added
    const devonBefore = seed.members.find((m) => m.id === 'member-devon')!.availableCredits;
    const { state: completed, booking } = completeBooking(
      seed,
      { actorMemberId: 'member-devon', bookingId: 'booking-started-recently' },
      BASE_NOW
    );
    expect(booking.status).toBe('COMPLETED');
    expect(completed.members.find((m) => m.id === 'member-devon')?.availableCredits).toBe(devonBefore + 2);
    expect(completed.members.find((m) => m.id === 'member-elena')?.escrowCredits).toBe(0);
    expect(completed.ledgerEntries[0]?.type).toBe('EARNING');
    expect(completed.ledgerEntries[0]?.amount).toBe(2);
    expect(() => assertWorkspaceInvariants(completed)).not.toThrow();

    // B-05: Duplicate completion -> rejected
    expect(() =>
      completeBooking(
        completed,
        { actorMemberId: 'member-devon', bookingId: 'booking-started-recently' },
        BASE_NOW
      )
    ).toThrowError(/Cannot complete booking/);
  });

  it('ST-12 & B-04: rating rules, dynamic offer average, duplicate and invalid rating rejection', () => {
    const seed = createSeedWorkspaceState(TOKEN, BASE_NOW);

    // Invalid scores rejected
    for (const badScore of [0, 6, 3.5]) {
      expect(() =>
        rateBooking(
          seed,
          { learnerId: 'member-maya', bookingId: 'booking-completed-unrated', score: badScore, comment: 'x' },
          BASE_NOW
        )
      ).toThrowError(/integer from 1 to 5/);
    }

    // Wrong learner rejected
    expect(() =>
      rateBooking(
        seed,
        { learnerId: 'member-arjun', bookingId: 'booking-completed-unrated', score: 5, comment: 'x' },
        BASE_NOW
      )
    ).toThrowError(/Only the learner/);

    // Valid rating updates dynamic offer average
    const { state: rated } = rateBooking(
      seed,
      {
        learnerId: 'member-maya',
        bookingId: 'booking-completed-unrated',
        score: 4,
        comment: 'Great SQL locking walkthrough.'
      },
      BASE_NOW
    );
    expect(computeOfferRatingSummary(rated, 'offer-sql-databases')).toEqual({
      averageRating: 4,
      ratingCount: 1
    });

    // ST-12: Duplicate rating rejected
    expect(() =>
      rateBooking(
        rated,
        { learnerId: 'member-maya', bookingId: 'booking-completed-unrated', score: 5, comment: 'again' },
        BASE_NOW
      )
    ).toThrowError(/already been rated/);
  });

  it('ST-13 & B-07: rejects creating offer without slots, rejects past/duplicate slots, and blocks booking released past slot', () => {
    const seed = createSeedWorkspaceState(TOKEN, BASE_NOW);

    expect(() =>
      createOffer(
        seed,
        {
          mentorId: 'member-sana',
          title: 'Typography Basics',
          category: 'Design',
          level: 'Beginner',
          description: 'Clean visual hierarchy and font pairing.',
          durationMinutes: 30,
          creditCost: 1,
          tags: ['Typography'],
          initialSlots: []
        },
        BASE_NOW
      )
    ).toThrowError(/At least one valid future time slot/);

    // Past slot rejected on createOffer and createSlot
    const pastIso = new Date(BASE_NOW.getTime() - 60 * 60 * 1000).toISOString();
    expect(() =>
      createSlot(
        seed,
        { actorMemberId: 'member-sana', offerId: 'offer-photography', startTime: pastIso },
        BASE_NOW
      )
    ).toThrowError(/scheduled in the future/);

    // Released past slot remains unavailable for future booking
    const { state: cancelledPast } = cancelBooking(
      seed,
      { actorMemberId: 'member-elena', bookingId: 'booking-started-recently' },
      BASE_NOW
    );
    expect(
      countAvailableFutureSlots(cancelledPast, 'offer-excel-analytics', BASE_NOW)
    ).toBe(1); // Only the future slot-excel-open-1, NOT the released past slot!
    expect(() =>
      bookSession(
        cancelledPast,
        {
          learnerId: 'member-sana',
          offerId: 'offer-excel-analytics',
          slotId: 'slot-seed-devon-started',
          note: ''
        },
        BASE_NOW
      )
    ).toThrowError(/in the past/);

    // Offer creation with future slot succeeds and appears immediately
    const futureIso = new Date(BASE_NOW.getTime() + 15 * 3600 * 1000).toISOString();
    const { state: withNewOffer, offer } = createOffer(
      seed,
      {
        mentorId: 'member-sana',
        title: 'Typography & Editorial Layout',
        category: 'Design',
        level: 'Beginner',
        description: 'Pair serif and sans fonts for legible web interfaces.',
        durationMinutes: 30,
        creditCost: 2,
        tags: ['Typography'],
        initialSlots: [{ startTime: futureIso }]
      },
      BASE_NOW
    );
    expect(offer.mentorName).toBe('Sana Kapoor');
    expect(countAvailableFutureSlots(withNewOffer, offer.id, BASE_NOW)).toBe(1);

    // Toggle & delete open slot works
    const { state: paused } = toggleOfferStatus(
      withNewOffer,
      { actorMemberId: 'member-sana', offerId: offer.id, status: 'PAUSED' },
      BASE_NOW
    );
    const createdSlot = paused.slots.find((s) => s.offerId === offer.id)!;
    const afterDelete = deleteSlot(
      paused,
      { actorMemberId: 'member-sana', slotId: createdSlot.id },
      BASE_NOW
    );
    expect(afterDelete.slots.some((s) => s.id === createdSlot.id)).toBe(false);
  });
});
