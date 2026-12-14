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

export const INITIAL_CREDITS_PER_MEMBER = 10;
export const MAX_ACTIVE_LEARNER_BOOKINGS = 3;
export const FULL_REFUND_WINDOW_MS = 2 * 60 * 60 * 1000;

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

function generateShortUuid(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID().slice(0, 8);
  }
  const bytes = new Uint8Array(4);
  globalThis.crypto?.getRandomValues?.(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function makeId(prefix: string): string {
  return `${prefix}-${generateShortUuid()}`;
}

export function intervalsOverlap(
  aStartMs: number,
  aEndMs: number,
  bStartMs: number,
  bEndMs: number
): boolean {
  return aStartMs < bEndMs && aEndMs > bStartMs;
}

export function computeMemberBalanceFromLedger(state: WorkspaceState, memberId: string): number {
  const ledgerSum = state.ledgerEntries
    .filter((entry) => entry.memberId === memberId)
    .reduce((sum, entry) => sum + entry.amount, 0);
  return state.initialCreditsPerMember + ledgerSum;
}

export function computeOfferRatingSummary(
  state: WorkspaceState,
  offerId: string
): { averageRating: number | null; ratingCount: number } {
  const offerRatings = state.ratings.filter((rating) => rating.offerId === offerId);
  if (offerRatings.length === 0) {
    return { averageRating: null, ratingCount: 0 };
  }
  const sum = offerRatings.reduce((total, rating) => total + rating.score, 0);
  return {
    averageRating: Number((sum / offerRatings.length).toFixed(2)),
    ratingCount: offerRatings.length
  };
}

export function countAvailableFutureSlots(
  state: WorkspaceState,
  offerId: string,
  now: Date = new Date()
): number {
  const nowMs = now.getTime();
  return state.slots.filter(
    (slot) =>
      slot.offerId === offerId &&
      slot.status === 'OPEN' &&
      Date.parse(slot.startTime) > nowMs
  ).length;
}

/**
 * Verifies core accounting & ledger reconciliation invariants across the workspace snapshot:
 *   1. For every member: availableCredits === 10 + sum(member ledger amounts) and >= 0
 *   2. For every member: escrowCredits === sum(BOOKED booking creditCost where learnerId === member.id)
 *   3. Sum(member balances) + Held booking credits + Cancellation reserve === members.length * 10
 */
export function assertWorkspaceInvariants(state: WorkspaceState): void {
  if (state.cancellationReserve < 0) {
    throw new DomainError('INVARIANT_VIOLATION', 'Cancellation reserve cannot be negative.', 500);
  }

  let totalMemberBalances = 0;
  let totalMemberEscrow = 0;

  for (const member of state.members) {
    if (!Number.isInteger(member.availableCredits) || member.availableCredits < 0) {
      throw new DomainError(
        'INVARIANT_VIOLATION',
        `Member "${member.id}" has invalid negative or non-integer balance (${member.availableCredits}).`,
        500
      );
    }
    if (!Number.isInteger(member.escrowCredits) || member.escrowCredits < 0) {
      throw new DomainError(
        'INVARIANT_VIOLATION',
        `Member "${member.id}" has invalid escrow balance (${member.escrowCredits}).`,
        500
      );
    }

    const expectedBalance = computeMemberBalanceFromLedger(state, member.id);
    if (member.availableCredits !== expectedBalance) {
      throw new DomainError(
        'INVARIANT_VIOLATION',
        `Ledger reconciliation failed for "${member.id}": stored ${member.availableCredits} != ledger ${expectedBalance}.`,
        500
      );
    }

    const expectedMemberEscrow = state.bookings
      .filter((b) => b.status === 'BOOKED' && b.learnerId === member.id)
      .reduce((sum, b) => sum + b.creditCost, 0);

    if (member.escrowCredits !== expectedMemberEscrow) {
      throw new DomainError(
        'INVARIANT_VIOLATION',
        `Escrow mismatch for "${member.id}": stored ${member.escrowCredits} != booked ${expectedMemberEscrow}.`,
        500
      );
    }

    totalMemberBalances += member.availableCredits;
    totalMemberEscrow += member.escrowCredits;
  }

  const heldBookingCredits = state.bookings
    .filter((booking) => booking.status === 'BOOKED')
    .reduce((sum, booking) => sum + booking.creditCost, 0);

  if (totalMemberEscrow !== heldBookingCredits) {
    throw new DomainError(
      'INVARIANT_VIOLATION',
      `Workspace escrow mismatch: member escrow ${totalMemberEscrow} != held booking credits ${heldBookingCredits}.`,
      500
    );
  }

  const issuedCredits = state.members.length * state.initialCreditsPerMember;
  const accountedCredits = totalMemberBalances + heldBookingCredits + state.cancellationReserve;
  if (accountedCredits !== issuedCredits) {
    throw new DomainError(
      'INVARIANT_VIOLATION',
      `Credit conservation violated: ${accountedCredits} accounted != ${issuedCredits} issued.`,
      500
    );
  }
}

function validateNewSlotForMentor(
  state: WorkspaceState,
  mentorId: string,
  startTimeIso: string,
  durationMinutes: 30 | 60,
  nowMs: number,
  pendingSlots: { startMs: number; endMs: number }[] = []
): { startTime: string; endTime: string; startMs: number; endMs: number } {
  const startMs = Date.parse(startTimeIso);
  if (Number.isNaN(startMs)) {
    throw new DomainError('INVALID_TIME_RANGE', 'Slot startTime must be a valid ISO timestamp.', 400);
  }
  if (startMs <= nowMs) {
    throw new DomainError('SLOT_IN_THE_PAST', 'Time slots must be scheduled in the future.', 400);
  }

  const endMs = startMs + durationMinutes * 60 * 1000;
  const startTime = new Date(startMs).toISOString();
  const endTime = new Date(endMs).toISOString();

  // Check duplicate or overlapping slots against existing mentor slots
  for (const existing of state.slots) {
    if (existing.mentorId !== mentorId) continue;
    const exStart = Date.parse(existing.startTime);
    const exEnd = Date.parse(existing.endTime);

    if (exStart === startMs && exEnd === endMs) {
      throw new DomainError('DUPLICATE_SLOT', 'A time slot at that exact window already exists.', 409);
    }
    if (intervalsOverlap(startMs, endMs, exStart, exEnd)) {
      throw new DomainError(
        'MENTOR_SLOT_OVERLAP',
        'New slot overlaps an existing teaching slot for this mentor.',
        409
      );
    }
  }

  // Check active BOOKED sessions where this mentor participates (as mentor or learner)
  for (const booking of state.bookings) {
    if (booking.status !== 'BOOKED') continue;
    if (booking.mentorId !== mentorId && booking.learnerId !== mentorId) continue;
    const bStart = Date.parse(booking.startTime);
    const bEnd = Date.parse(booking.endTime);
    if (intervalsOverlap(startMs, endMs, bStart, bEnd)) {
      throw new DomainError(
        'MENTOR_TIME_CONFLICT',
        'Mentor already has an active booked session during this window.',
        409
      );
    }
  }

  // Check intra-request batch duplicates / overlaps
  for (const pending of pendingSlots) {
    if (pending.startMs === startMs && pending.endMs === endMs) {
      throw new DomainError('DUPLICATE_SLOT', 'Duplicate initial slot timestamps submitted.', 400);
    }
    if (intervalsOverlap(startMs, endMs, pending.startMs, pending.endMs)) {
      throw new DomainError(
        'MENTOR_SLOT_OVERLAP',
        'Submitted initial slots cannot overlap each other.',
        400
      );
    }
  }

  return { startTime, endTime, startMs, endMs };
}

export function createOffer(
  currentState: WorkspaceState,
  input: CreateOfferInput,
  now: Date = new Date()
): { state: WorkspaceState; offer: Offer } {
  const state = cloneState(currentState);
  const mentor = findMemberOrThrow(state, input.mentorId);

  if (input.durationMinutes !== 30 && input.durationMinutes !== 60) {
    throw new DomainError('INVALID_OFFER_DURATION', 'Offer duration must be 30 or 60 minutes.', 400);
  }
  if (!Number.isInteger(input.creditCost) || input.creditCost < 1 || input.creditCost > 5) {
    throw new DomainError('INVALID_CREDIT_COST', 'Offer creditCost must be an integer between 1 and 5.', 400);
  }
  if (!input.initialSlots || input.initialSlots.length === 0) {
    throw new DomainError(
      'OFFER_REQUIRES_SLOT',
      'At least one valid future time slot is required when publishing an offer.',
      400
    );
  }

  const nowMs = now.getTime();
  const validatedWindows: { startTime: string; endTime: string; startMs: number; endMs: number }[] = [];
  for (const rawSlot of input.initialSlots) {
    const validated = validateNewSlotForMentor(
      state,
      mentor.id,
      rawSlot.startTime,
      input.durationMinutes,
      nowMs,
      validatedWindows
    );
    validatedWindows.push(validated);
  }

  const offerId = makeId('offer');
  const offer: Offer = {
    id: offerId,
    mentorId: mentor.id,
    mentorName: mentor.name,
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

  for (const window of validatedWindows) {
    state.slots.push({
      id: makeId('slot'),
      offerId,
      mentorId: mentor.id,
      startTime: window.startTime,
      endTime: window.endTime,
      status: 'OPEN'
    });
  }

  state.slots.sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));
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

  const validated = validateNewSlotForMentor(
    state,
    offer.mentorId,
    input.startTime,
    offer.durationMinutes,
    now.getTime()
  );

  if (input.endTime !== undefined) {
    const providedEndMs = Date.parse(input.endTime);
    if (Number.isNaN(providedEndMs) || providedEndMs !== validated.endMs) {
      throw new DomainError(
        'INVALID_TIME_RANGE',
        `Slot endTime must match offer duration of ${offer.durationMinutes} minutes.`,
        400
      );
    }
  }

  const slot: TimeSlot = {
    id: makeId('slot'),
    offerId: offer.id,
    mentorId: offer.mentorId,
    startTime: validated.startTime,
    endTime: validated.endTime,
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
      'Cannot delete an occupied time slot. Cancel the booking first.',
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
  const nowMs = now.getTime();

  // Block 5: Learner owns selected offer (self-booking)
  if (offer.mentorId === learner.id) {
    throw new DomainError(
      'SELF_BOOKING_FORBIDDEN',
      'Members cannot book their own skill offers. Switch members to book as a learner.',
      400
    );
  }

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

  // Block 2: Slot is occupied, unavailable, or in the past
  if (slot.status !== 'OPEN') {
    throw new DomainError('SLOT_NOT_OPEN', 'Selected time slot is already occupied.', 409);
  }

  const slotStartMs = Date.parse(slot.startTime);
  const slotEndMs = slotStartMs + offer.durationMinutes * 60 * 1000;
  if (slotStartMs <= nowMs) {
    throw new DomainError('SLOT_IN_THE_PAST', 'Cannot book a time slot that is in the past.', 409);
  }

  // Block 1: Learner has insufficient credits
  if (learner.availableCredits < offer.creditCost) {
    throw new DomainError(
      'INSUFFICIENT_CREDITS',
      `Insufficient credits: "${offer.title}" costs ${offer.creditCost} credits, but ${learner.name} has ${learner.availableCredits} available.`,
      409
    );
  }

  // Block 3: Learner already has 3 active BOOKED sessions
  const activeLearnerBookings = state.bookings.filter(
    (b) => b.learnerId === learner.id && b.status === 'BOOKED'
  );
  if (activeLearnerBookings.length >= MAX_ACTIVE_LEARNER_BOOKINGS) {
    throw new DomainError(
      'MAX_ACTIVE_BOOKINGS_REACHED',
      `${learner.name} already has ${MAX_ACTIVE_LEARNER_BOOKINGS} active bookings. Complete or cancel an existing session first.`,
      409
    );
  }

  // Block 4: Learner overlap OR conflicting mentor commitment (including mentor acting as learner elsewhere)
  for (const existing of state.bookings) {
    if (existing.status !== 'BOOKED') continue;
    const exStart = Date.parse(existing.startTime);
    const exEnd = Date.parse(existing.endTime);

    if (!intervalsOverlap(slotStartMs, slotEndMs, exStart, exEnd)) {
      continue;
    }

    if (existing.learnerId === learner.id || existing.mentorId === learner.id) {
      throw new DomainError(
        'TIME_SLOT_OVERLAP',
        `${learner.name} already has an overlapping booked session ("${existing.skillTitle}").`,
        409
      );
    }

    if (existing.mentorId === offer.mentorId || existing.learnerId === offer.mentorId) {
      throw new DomainError(
        'MENTOR_TIME_CONFLICT',
        `Mentor ${offer.mentorName} has a conflicting commitment during this time slot.`,
        409
      );
    }
  }

  const timestamp = now.toISOString();
  learner.availableCredits -= offer.creditCost;
  learner.escrowCredits += offer.creditCost;
  slot.status = 'BOOKED';
  slot.endTime = new Date(slotEndMs).toISOString();

  const booking: Booking = {
    id: makeId('booking'),
    offerId: offer.id,
    slotId: slot.id,
    mentorId: offer.mentorId,
    learnerId: learner.id,
    skillTitle: offer.title,
    creditCost: offer.creditCost,
    startTime: new Date(slotStartMs).toISOString(),
    endTime: new Date(slotEndMs).toISOString(),
    status: 'BOOKED',
    note: input.note.trim(),
    createdAt: timestamp,
    completedAt: null,
    cancelledAt: null,
    cancelledByMemberId: null
  };

  const bookingEntry: LedgerEntry = {
    id: makeId('ledger'),
    memberId: learner.id,
    bookingId: booking.id,
    type: 'BOOKING',
    amount: -offer.creditCost,
    balanceAfter: learner.availableCredits,
    escrowAfter: learner.escrowCredits,
    description: `Booked "${offer.title}"`,
    createdAt: timestamp
  };

  state.bookings.unshift(booking);
  state.ledgerEntries.unshift(bookingEntry);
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

  if (booking.mentorId !== input.actorMemberId) {
    throw new DomainError(
      'UNAUTHORIZED_ACTOR',
      'Only the session mentor can mark this session completed.',
      403
    );
  }

  if (booking.status !== 'BOOKED') {
    throw new DomainError(
      'INVALID_BOOKING_TRANSITION',
      `Cannot complete booking in status "${booking.status}".`,
      409
    );
  }

  const startMs = Date.parse(booking.startTime);
  if (now.getTime() <= startMs) {
    throw new DomainError(
      'SESSION_NOT_STARTED',
      'A session can only be marked completed after its scheduled start time.',
      409
    );
  }

  const learner = findMemberOrThrow(state, booking.learnerId);
  const mentor = findMemberOrThrow(state, booking.mentorId);
  const timestamp = now.toISOString();

  learner.escrowCredits -= booking.creditCost;
  mentor.availableCredits += booking.creditCost;
  booking.status = 'COMPLETED';
  booking.completedAt = timestamp;

  const earningEntry: LedgerEntry = {
    id: makeId('ledger'),
    memberId: mentor.id,
    bookingId: booking.id,
    type: 'EARNING',
    amount: booking.creditCost,
    balanceAfter: mentor.availableCredits,
    escrowAfter: mentor.escrowCredits,
    description: `Earned teaching "${booking.skillTitle}"`,
    createdAt: timestamp
  };

  state.ledgerEntries.unshift(earningEntry);
  state.updatedAt = timestamp;
  assertWorkspaceInvariants(state);

  return { state, booking };
}

export function cancelBooking(
  currentState: WorkspaceState,
  input: CancelBookingInput,
  now: Date = new Date()
): { state: WorkspaceState; booking: Booking; refundAmount: number } {
  const state = cloneState(currentState);
  findMemberOrThrow(state, input.actorMemberId);
  const booking = findBookingOrThrow(state, input.bookingId);

  if (booking.learnerId !== input.actorMemberId) {
    throw new DomainError(
      'UNAUTHORIZED_ACTOR',
      'Only the booking learner can cancel this session.',
      403
    );
  }

  if (booking.status !== 'BOOKED') {
    throw new DomainError(
      'INVALID_BOOKING_TRANSITION',
      `Cannot cancel booking in status "${booking.status}".`,
      409
    );
  }

  const learner = findMemberOrThrow(state, booking.learnerId);
  const slot = findSlotOrThrow(state, booking.slotId);
  const timestamp = now.toISOString();

  const msUntilStart = Date.parse(booking.startTime) - now.getTime();
  const refundAmount =
    msUntilStart >= FULL_REFUND_WINDOW_MS
      ? booking.creditCost
      : Math.floor(booking.creditCost / 2);
  const reserveRetention = booking.creditCost - refundAmount;

  learner.escrowCredits -= booking.creditCost;
  learner.availableCredits += refundAmount;
  state.cancellationReserve += reserveRetention;
  slot.status = 'OPEN';
  booking.status = 'CANCELLED';
  booking.cancelledAt = timestamp;
  booking.cancelledByMemberId = input.actorMemberId;

  const refundEntry: LedgerEntry = {
    id: makeId('ledger'),
    memberId: learner.id,
    bookingId: booking.id,
    type: 'REFUND',
    amount: refundAmount,
    balanceAfter: learner.availableCredits,
    escrowAfter: learner.escrowCredits,
    description:
      refundAmount === booking.creditCost
        ? `Full refund for cancelled "${booking.skillTitle}"`
        : `Late cancellation refund (${refundAmount}/${booking.creditCost}) for "${booking.skillTitle}"`,
    createdAt: timestamp
  };

  state.ledgerEntries.unshift(refundEntry);
  state.updatedAt = timestamp;
  assertWorkspaceInvariants(state);

  return { state, booking, refundAmount };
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
