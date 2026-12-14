export type DomainErrorCode =
  | 'MEMBER_NOT_FOUND'
  | 'OFFER_NOT_FOUND'
  | 'OFFER_PAUSED'
  | 'OFFER_REQUIRES_SLOT'
  | 'INVALID_OFFER_DURATION'
  | 'INVALID_CREDIT_COST'
  | 'SLOT_NOT_FOUND'
  | 'SLOT_NOT_OPEN'
  | 'SLOT_IN_THE_PAST'
  | 'DUPLICATE_SLOT'
  | 'MENTOR_SLOT_OVERLAP'
  | 'SLOT_BELONGS_TO_OTHER_OFFER'
  | 'INVALID_TIME_RANGE'
  | 'BOOKING_NOT_FOUND'
  | 'SELF_BOOKING_FORBIDDEN'
  | 'INSUFFICIENT_CREDITS'
  | 'MAX_ACTIVE_BOOKINGS_REACHED'
  | 'TIME_SLOT_OVERLAP'
  | 'MENTOR_TIME_CONFLICT'
  | 'SESSION_NOT_STARTED'
  | 'UNAUTHORIZED_ACTOR'
  | 'INVALID_BOOKING_TRANSITION'
  | 'RATING_ALREADY_EXISTS'
  | 'INVALID_RATING_SCORE'
  | 'INVARIANT_VIOLATION';

export class DomainError extends Error {
  public readonly code: DomainErrorCode;
  public readonly statusCode: number;

  constructor(code: DomainErrorCode, message: string, statusCode = 400) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
    this.statusCode = statusCode;
  }
}
