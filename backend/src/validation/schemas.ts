import { z } from 'zod';

export const WorkspaceTokenSchema = z
  .string()
  .trim()
  .min(16, 'Workspace token must be at least 16 characters')
  .max(64, 'Workspace token must be at most 64 characters')
  .regex(/^[a-zA-Z0-9_-]+$/, 'Workspace token contains invalid characters');

export const MemberSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  headline: z.string().min(1),
  bio: z.string(),
  avatarColor: z.string().min(1),
  skillsOffered: z.array(z.string()),
  skillsWanted: z.array(z.string()),
  availableCredits: z.number().int().min(0),
  escrowCredits: z.number().int().min(0)
});

export const OfferSchema = z.object({
  id: z.string().min(1),
  mentorId: z.string().min(1),
  title: z.string().min(1),
  category: z.string().min(1),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  description: z.string().min(1),
  durationMinutes: z.number().int().min(15).max(180),
  creditCost: z.number().int().min(1).max(10),
  tags: z.array(z.string()),
  status: z.enum(['ACTIVE', 'PAUSED']),
  createdAt: z.string().min(1)
});

export const TimeSlotSchema = z.object({
  id: z.string().min(1),
  offerId: z.string().min(1),
  mentorId: z.string().min(1),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
  status: z.enum(['OPEN', 'BOOKED'])
});

export const BookingSchema = z.object({
  id: z.string().min(1),
  offerId: z.string().min(1),
  slotId: z.string().min(1),
  mentorId: z.string().min(1),
  learnerId: z.string().min(1),
  creditsEscrowed: z.number().int().min(1),
  status: z.enum(['CONFIRMED', 'COMPLETED', 'CANCELLED']),
  note: z.string(),
  createdAt: z.string().min(1),
  completedAt: z.string().nullable(),
  cancelledAt: z.string().nullable(),
  cancelledByMemberId: z.string().nullable()
});

export const LedgerEntrySchema = z.object({
  id: z.string().min(1),
  memberId: z.string().min(1),
  type: z.enum([
    'SEED_GRANT',
    'BOOKING_ESCROW',
    'BOOKING_RELEASE',
    'BOOKING_REFUND',
    'MENTOR_EARNING'
  ]),
  amount: z.number().int(),
  balanceAfter: z.number().int().min(0),
  escrowAfter: z.number().int().min(0),
  bookingId: z.string().nullable(),
  description: z.string().min(1),
  createdAt: z.string().min(1)
});

export const RatingSchema = z.object({
  id: z.string().min(1),
  bookingId: z.string().min(1),
  offerId: z.string().min(1),
  mentorId: z.string().min(1),
  learnerId: z.string().min(1),
  score: z.number().int().min(1).max(5),
  comment: z.string(),
  createdAt: z.string().min(1)
});

export const WorkspaceStateSchema = z.object({
  schemaVersion: z.number().int().min(1),
  workspaceToken: z.string().min(1),
  seededTotalCredits: z.number().int().min(0),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
  members: z.array(MemberSchema),
  offers: z.array(OfferSchema),
  slots: z.array(TimeSlotSchema),
  bookings: z.array(BookingSchema),
  ledgerEntries: z.array(LedgerEntrySchema),
  ratings: z.array(RatingSchema)
});

export const CreateOfferBodySchema = z.object({
  mentorId: z.string().trim().min(1),
  title: z.string().trim().min(4, 'Title must be at least 4 characters').max(120),
  category: z.string().trim().min(2).max(50),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(600),
  durationMinutes: z.number().int().min(15).max(180),
  creditCost: z.number().int().min(1).max(5),
  tags: z.array(z.string().trim().min(1).max(30)).max(8).default([])
});

export const ToggleOfferStatusBodySchema = z.object({
  actorMemberId: z.string().trim().min(1),
  status: z.enum(['ACTIVE', 'PAUSED'])
});

export const CreateSlotBodySchema = z
  .object({
    actorMemberId: z.string().trim().min(1),
    startTime: z.string().datetime({ offset: true }),
    endTime: z.string().datetime({ offset: true })
  })
  .refine((data) => Date.parse(data.endTime) > Date.parse(data.startTime), {
    message: 'endTime must be strictly after startTime',
    path: ['endTime']
  });

export const DeleteSlotQuerySchema = z.object({
  actorMemberId: z.string().trim().min(1)
});

export const BookSessionBodySchema = z.object({
  learnerId: z.string().trim().min(1),
  offerId: z.string().trim().min(1),
  slotId: z.string().trim().min(1),
  note: z.string().trim().max(400).default('')
});

export const BookingActorBodySchema = z.object({
  actorMemberId: z.string().trim().min(1)
});

export const RateBookingBodySchema = z.object({
  learnerId: z.string().trim().min(1),
  score: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).default('')
});
