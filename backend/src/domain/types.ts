export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type OfferStatus = 'ACTIVE' | 'PAUSED';

export type SlotStatus = 'OPEN' | 'BOOKED';

export type BookingStatus = 'BOOKED' | 'COMPLETED' | 'CANCELLED';

export type LedgerEntryType = 'BOOKING' | 'REFUND' | 'EARNING';

export type OfferDurationMinutes = 30 | 60;

export interface Member {
  id: string;
  name: string;
  headline: string;
  bio: string;
  avatarColor: string;
  skillsOffered: string[];
  skillsWanted: string[];
  availableCredits: number;
  escrowCredits: number;
}

export interface Offer {
  id: string;
  mentorId: string;
  mentorName: string;
  title: string;
  category: string;
  level: SkillLevel;
  description: string;
  durationMinutes: OfferDurationMinutes;
  creditCost: number;
  tags: string[];
  status: OfferStatus;
  createdAt: string;
}

export interface TimeSlot {
  id: string;
  offerId: string;
  mentorId: string;
  startTime: string;
  endTime: string;
  status: SlotStatus;
}

export interface Booking {
  id: string;
  offerId: string;
  slotId: string;
  mentorId: string;
  learnerId: string;
  skillTitle: string;
  creditCost: number;
  startTime: string;
  endTime: string;
  status: BookingStatus;
  note: string;
  createdAt: string;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelledByMemberId: string | null;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  bookingId: string;
  type: LedgerEntryType;
  amount: number;
  balanceAfter: number;
  escrowAfter: number;
  description: string;
  createdAt: string;
}

export interface Rating {
  id: string;
  bookingId: string;
  offerId: string;
  mentorId: string;
  learnerId: string;
  score: number;
  comment: string;
  createdAt: string;
}

export interface WorkspaceState {
  schemaVersion: number;
  workspaceToken: string;
  initialCreditsPerMember: number;
  cancellationReserve: number;
  createdAt: string;
  updatedAt: string;
  members: Member[];
  offers: Offer[];
  slots: TimeSlot[];
  bookings: Booking[];
  ledgerEntries: LedgerEntry[];
  ratings: Rating[];
}

export interface CreateOfferInput {
  mentorId: string;
  title: string;
  category: string;
  level: SkillLevel;
  description: string;
  durationMinutes: OfferDurationMinutes;
  creditCost: number;
  tags: string[];
  initialSlots: { startTime: string }[];
}

export interface ToggleOfferStatusInput {
  actorMemberId: string;
  offerId: string;
  status: OfferStatus;
}

export interface CreateSlotInput {
  actorMemberId: string;
  offerId: string;
  startTime: string;
  endTime?: string;
}

export interface DeleteSlotInput {
  actorMemberId: string;
  slotId: string;
}

export interface BookSessionInput {
  learnerId: string;
  offerId: string;
  slotId: string;
  note: string;
}

export interface CompleteBookingInput {
  actorMemberId: string;
  bookingId: string;
}

export interface CancelBookingInput {
  actorMemberId: string;
  bookingId: string;
}

export interface RateBookingInput {
  learnerId: string;
  bookingId: string;
  score: number;
  comment: string;
}
