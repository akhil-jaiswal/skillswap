import { randomUUID } from 'node:crypto';
import { DomainError } from './errors.js';
import type {
  BookSessionInput,
  Booking,
  CancelBookingInput,
  CompleteBookingInput,
  CreateOfferInput,
  CreateSlotInput,
  DeleteSlotInput,
  LedgerEntry,
  Member,
  Offer,
  RateBookingInput,
  Rating,
  TimeSlot,
  ToggleOfferStatusInput,
  WorkspaceState
} from './types.js';

function cloneState(state: WorkspaceState): WorkspaceState {
  return structuredClone(state);
}

function findMemberOrThrow(state: WorkspaceState, memberId: string): Member {
  const member = state.members.find((item) => item.id === memberId);
  if (!member) {
    throw new DomainError('MEMBER_NOT_FOUND', `Member "${memberId}" does not exist in this workspace.`, 404);
  }
  return member;
}

function findOfferOrThrow(state: WorkspaceState, offerId: string): Offer {
  const offer = state.offers.find((item) => item.id === offerId);
  if (!offer) {
    throw new DomainError('OFFER_NOT_FOUND', `Skill offer "${offerId}" was not found.`, 404);
  }
  return offer;
}

function findSlotOrThrow(state: WorkspaceState, slotId: string): TimeSlot {
  const slot = state.slots.find((item) => item.id === slotId);
  if (!slot) {
    throw new DomainError('SLOT_NOT_FOUND', `Time slot "${slotId}" was not found.`, 404);
  }
  return slot;
}

function findBookingOrThrow(state: WorkspaceState, bookingId: string): Booking {
  const booking = state.bookings.find((item) => item.id === bookingId);
  if (!booking) {
    throw new DomainError('BOOKING_NOT_FOUND', `Booking "${bookingId}" was not found.`, 404);
  }
  return booking;
}

function assertValidTimeRange(startTime: string, endTime: string): void {
  const startMs = Date.parse(startTime);
  const endMs = Date.parse(endTime);
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    throw new DomainError(
      'INVALID_TIME_RANGE',
      'Time slot endTime must be a valid ISO timestamp strictly after startTime.',
      400
    );
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${randomUUID().slice(0, 8)}`;
}

/**
 * Verifies core accounting & state-machine invariants across the workspace snapshot.
 */
export function assertWorkspaceInvariants(state: WorkspaceState): void {
  let totalCredits = 0;
  let totalMemberEscrow = 0;

  for (const member of state.members) {
    if (member.availableCredits < 0 || member.escrowCredits < 0) {
      throw new DomainError(
        'INVARIANT_VIOLATION',
        `Member "${member.id}" has negative credits.`,
        500
      );
    }
    totalCredits += member.availableCredits + member.escrowCredits;
    totalMemberEscrow += member.escrowCredits;
  }

  if (totalCredits !== state.seededTotalCredits) {
    throw new DomainError(
      'INVARIANT_VIOLATION',
      `Credit conservation violated: expected ${state.seededTotalCredits}, got ${totalCredits}.`,
      500
    );
  }

  const confirmedEscrow = state.bookings
    .filter((booking) => booking.status === 'CONFIRMED')
    .reduce((sum, booking) => sum + booking.creditsEscrowed, 0);

  if (totalMemberEscrow !== confirmedEscrow) {
    throw new DomainError(
      'INVARIANT_VIOLATION',
      `Escrow mismatch: member escrow ${totalMemberEscrow} != confirmed bookings escrow ${confirmedEscrow}.`,
      500
    );
  }
}

export function createOffer(
  currentState: WorkspaceState,
  input: CreateOfferInput,
  now: Date = new Date()
): { state: WorkspaceState; offer: Offer } {
  const state = cloneState(currentState);
  findMemberOrThrow(state, input.mentorId);

  const offer: Offer = {
    id: makeId('offer'),
    mentorId: input.mentorId,
    title: input.title.trim(),
    category: input.category.trim(),
    level: input.level,
    description: input.description.trim(),
    durationMinutes: input.durationMinutes,
    creditCost: input.creditCost,
    tags: input.tags.map((tag) => tag.trim()).filter(Boolean),
    status: 'ACTIVE',
    createdAt: now.toISOString()
  };

  state.offers.unshift(offer);
  state.updatedAt = now.toISOString();
  assertWorkspaceInvariants(state);

  return { state, offer };
}

export function toggleOfferStatus(
  currentState: WorkspaceState,
  input: ToggleOfferStatusInput,
  now: Date = new Date()
): { state: WorkspaceState; offer: Offer } {
  const state = cloneState(currentState);
  findMemberOrThrow(state, input.actorMemberId);
  const offer = findOfferOrThrow(state, input.offerId);

  if (offer.mentorId !== input.actorMemberId) {
    throw new DomainError(
      'UNAUTHORIZED_ACTOR',
      'Only the mentor who owns this offer can change its status.',
      403
    );
  }

  offer.status = input.status;
  state.updatedAt = now.toISOString();
  assertWorkspaceInvariants(state);

  return { state, offer };
}

export function createSlot(
  currentState: WorkspaceState,
  input: CreateSlotInput,
  now: Date = new Date()
): { state: WorkspaceState; slot: TimeSlot } {
  const state = cloneState(currentState);
  findMemberOrThrow(state, input.actorMemberId);
  const offer = findOfferOrThrow(state, input.offerId);

  if (offer.mentorId !== input.actorMemberId) {
    throw new DomainError(
      'UNAUTHORIZED_ACTOR',
      'Only the mentor who owns this offer can add time slots.',
      403
    );
  }

  assertValidTimeRange(input.startTime, input.endTime);

  const slot: TimeSlot = {
    id: makeId('slot'),
    offerId: offer.id,
    mentorId: offer.mentorId,
    startTime: new Date(input.startTime).toISOString(),
    endTime: new Date(input.endTime).toISOString(),
    status: 'OPEN'
  };

  state.slots.push(slot);
  state.slots.sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));
  state.updatedAt = now.toISOString();
  assertWorkspaceInvariants(state);

  return { state, slot };
}

export function deleteSlot(
  currentState: WorkspaceState,
  input: DeleteSlotInput,
  now: Date = new Date()
): WorkspaceState {
  const state = cloneState(currentState);
  findMemberOrThrow(state, input.actorMemberId);
  const slot = findSlotOrThrow(state, input.slotId);

  if (slot.mentorId !== input.actorMemberId) {
    throw new DomainError(
      'UNAUTHORIZED_ACTOR',
      'Only the mentor who owns this slot can delete it.',
      403
    );
  }

  if (slot.status !== 'OPEN') {
    throw new DomainError(
      'SLOT_NOT_OPEN',
      'Cannot delete a booked time slot. Cancel the booking first.',
      409
    );
  }

  state.slots = state.slots.filter((item) => item.id !== slot.id);
  state.updatedAt = now.toISOString();
  assertWorkspaceInvariants(state);

  return state;
}

export function bookSession(
  currentState: WorkspaceState,
  input: BookSessionInput,
  now: Date = new Date()
): { state: WorkspaceState; booking: Booking } {
  const state = cloneState(currentState);
  const learner = findMemberOrThrow(state, input.learnerId);
  const offer = findOfferOrThrow(state, input.offerId);
  const slot = findSlotOrThrow(state, input.slotId);

  if (offer.status !== 'ACTIVE') {
    throw new DomainError('OFFER_PAUSED', 'This skill offer is currently paused by the mentor.', 409);
  }

  if (slot.offerId !== offer.id) {
    throw new DomainError(
      'SLOT_BELONGS_TO_OTHER_OFFER',
      'Selected time slot does not belong to the chosen skill offer.',
      400
    );
  }

  if (slot.status !== 'OPEN') {
    throw new DomainError('SLOT_NOT_OPEN', 'Selected time slot has already been booked.', 409);
  }

  if (offer.mentorId === learner.id) {
    throw new DomainError(
      'SELF_BOOKING_FORBIDDEN',
      'Members cannot book their own skill offers. Switch members to book as a learner.',
      400
    );
  }

  if (learner.availableCredits < offer.creditCost) {
    throw new DomainError(
      'INSUFFICIENT_CREDITS',
      `Insufficient credits: "${offer.title}" requires ${offer.creditCost} credits, but ${learner.name} has ${learner.availableCredits} available.`,
      409
    );
  }

  const timestamp = now.toISOString();
  learner.availableCredits -= offer.creditCost;
  learner.escrowCredits += offer.creditCost;
  slot.status = 'BOOKED';

  const booking: Booking = {
    id: makeId('booking'),
    offerId: offer.id,
    slotId: slot.id,
    mentorId: offer.mentorId,
    learnerId: learner.id,
    creditsEscrowed: offer.creditCost,
    status: 'CONFIRMED',
    note: input.note.trim(),
    createdAt: timestamp,
    completedAt: null,
    cancelledAt: null,
    cancelledByMemberId: null
  };

  const escrowEntry: LedgerEntry = {
    id: makeId('ledger'),
    memberId: learner.id,
    type: 'BOOKING_ESCROW',
    amount: -offer.creditCost,
    balanceAfter: learner.availableCredits,
    escrowAfter: learner.escrowCredits,
    bookingId: booking.id,
    description: `Escrowed for "${offer.title}"`,
    createdAt: timestamp
  };

  state.bookings.unshift(booking);
  state.ledgerEntries.unshift(escrowEntry);
  state.updatedAt = timestamp;
  assertWorkspaceInvariants(state);

  return { state, booking };
}

export function completeBooking(
  currentState: WorkspaceState,
  input: CompleteBookingInput,
  now: Date = new Date()
): { state: WorkspaceState; booking: Booking } {
  const state = cloneState(currentState);
  findMemberOrThrow(state, input.actorMemberId);
  const booking = findBookingOrThrow(state, input.bookingId);

  if (booking.mentorId !== input.actorMemberId && booking.learnerId !== input.actorMemberId) {
    throw new DomainError(
      'UNAUTHORIZED_ACTOR',
      'Only the mentor or learner in this session can mark it completed.',
      403
    );
  }

  if (booking.status !== 'CONFIRMED') {
    throw new DomainError(
      'INVALID_BOOKING_TRANSITION',
      `Cannot complete booking in status "${booking.status}".`,
      409
    );
  }

  const learner = findMemberOrThrow(state, booking.learnerId);
  const mentor = findMemberOrThrow(state, booking.mentorId);
  const offer = findOfferOrThrow(state, booking.offerId);
  const timestamp = now.toISOString();

  learner.escrowCredits -= booking.creditsEscrowed;
  mentor.availableCredits += booking.creditsEscrowed;
  booking.status = 'COMPLETED';
  booking.completedAt = timestamp;

  const learnerReleaseEntry: LedgerEntry = {
    id: makeId('ledger'),
    memberId: learner.id,
    type: 'BOOKING_RELEASE',
    amount: 0,
    balanceAfter: learner.availableCredits,
    escrowAfter: learner.escrowCredits,
    bookingId: booking.id,
    description: `Escrow settled upon completion of "${offer.title}"`,
    createdAt: timestamp
  };

  const mentorEarningEntry: LedgerEntry = {
    id: makeId('ledger'),
    memberId: mentor.id,
    type: 'MENTOR_EARNING',
    amount: booking.creditsEscrowed,
    balanceAfter: mentor.availableCredits,
    escrowAfter: mentor.escrowCredits,
    bookingId: booking.id,
    description: `Earned teaching "${offer.title}"`,
    createdAt: timestamp
  };

  state.ledgerEntries.unshift(mentorEarningEntry, learnerReleaseEntry);
  state.updatedAt = timestamp;
  assertWorkspaceInvariants(state);

  return { state, booking };
}

export function cancelBooking(
  currentState: WorkspaceState,
  input: CancelBookingInput,
  now: Date = new Date()
): { state: WorkspaceState; booking: Booking } {
  const state = cloneState(currentState);
  findMemberOrThrow(state, input.actorMemberId);
  const booking = findBookingOrThrow(state, input.bookingId);

  if (booking.mentorId !== input.actorMemberId && booking.learnerId !== input.actorMemberId) {
    throw new DomainError(
      'UNAUTHORIZED_ACTOR',
      'Only the mentor or learner in this session can cancel it.',
      403
    );
  }

  if (booking.status !== 'CONFIRMED') {
    throw new DomainError(
      'INVALID_BOOKING_TRANSITION',
      `Cannot cancel booking in status "${booking.status}".`,
      409
    );
  }

  const learner = findMemberOrThrow(state, booking.learnerId);
  const offer = findOfferOrThrow(state, booking.offerId);
  const slot = findSlotOrThrow(state, booking.slotId);
  const timestamp = now.toISOString();

  learner.escrowCredits -= booking.creditsEscrowed;
  learner.availableCredits += booking.creditsEscrowed;
  slot.status = 'OPEN';
  booking.status = 'CANCELLED';
  booking.cancelledAt = timestamp;
  booking.cancelledByMemberId = input.actorMemberId;

  const refundEntry: LedgerEntry = {
    id: makeId('ledger'),
    memberId: learner.id,
    type: 'BOOKING_REFUND',
    amount: booking.creditsEscrowed,
    balanceAfter: learner.availableCredits,
    escrowAfter: learner.escrowCredits,
    bookingId: booking.id,
    description: `Refunded cancelled session "${offer.title}"`,
    createdAt: timestamp
  };

  state.ledgerEntries.unshift(refundEntry);
  state.updatedAt = timestamp;
  assertWorkspaceInvariants(state);

  return { state, booking };
}

export function rateBooking(
  currentState: WorkspaceState,
  input: RateBookingInput,
  now: Date = new Date()
): { state: WorkspaceState; rating: Rating } {
  const state = cloneState(currentState);
  findMemberOrThrow(state, input.learnerId);
  const booking = findBookingOrThrow(state, input.bookingId);

  if (booking.learnerId !== input.learnerId) {
    throw new DomainError(
      'UNAUTHORIZED_ACTOR',
      'Only the learner who attended the session can submit a rating.',
      403
    );
  }

  if (booking.status !== 'COMPLETED') {
    throw new DomainError(
      'INVALID_BOOKING_TRANSITION',
      'Ratings can only be submitted after a session is completed.',
      409
    );
  }

  if (!Number.isInteger(input.score) || input.score < 1 || input.score > 5) {
    throw new DomainError('INVALID_RATING_SCORE', 'Rating score must be an integer from 1 to 5.', 400);
  }

  const alreadyRated = state.ratings.some((rating) => rating.bookingId === booking.id);
  if (alreadyRated) {
    throw new DomainError('RATING_ALREADY_EXISTS', 'This session has already been rated.', 409);
  }

  const timestamp = now.toISOString();
  const rating: Rating = {
    id: makeId('rating'),
    bookingId: booking.id,
    offerId: booking.offerId,
    mentorId: booking.mentorId,
    learnerId: booking.learnerId,
    score: input.score,
    comment: input.comment.trim(),
    createdAt: timestamp
  };

  state.ratings.unshift(rating);
  state.updatedAt = timestamp;
  assertWorkspaceInvariants(state);

  return { state, rating };
}
