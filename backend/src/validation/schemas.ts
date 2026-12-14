import { z } from 'zod';

export const WorkspaceTokenSchema = z
  .string()
  .trim()
  .min(16, 'Workspace token must be at least 16 characters')
  .max(64, 'Workspace token must be at most 64 characters')
  .regex(/^[a-zA-Z0-9_-]+$/, 'Workspace token contains invalid characters');

export const IdParamSchema = z
  .string()
  .trim()
  .min(1, 'Identifier parameter is required')
  .max(80, 'Identifier parameter is too long')
  .regex(/^[a-zA-Z0-9_-]+$/, 'Identifier contains invalid characters');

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
  mentorName: z.string().min(1),
  title: z.string().min(1),
  category: z.string().min(1),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  description: z.string().min(1),
  durationMinutes: z.union([z.literal(30), z.literal(60)]),
  creditCost: z.number().int().min(1).max(5),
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
  skillTitle: z.string().min(1),
  creditCost: z.number().int().min(1).max(5),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
  status: z.enum(['BOOKED', 'COMPLETED', 'CANCELLED']),
  note: z.string(),
  createdAt: z.string().min(1),
  completedAt: z.string().nullable(),
  cancelledAt: z.string().nullable(),
  cancelledByMemberId: z.string().nullable()
});

export const LedgerEntrySchema = z.object({
  id: z.string().min(1),
  memberId: z.string().min(1),
  bookingId: z.string().min(1),
  type: z.enum(['BOOKING', 'REFUND', 'EARNING']),
  amount: z.number().int(),
  balanceAfter: z.number().int().min(0),
  escrowAfter: z.number().int().min(0),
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
  initialCreditsPerMember: z.number().int().min(1),
  cancellationReserve: z.number().int().min(0),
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
  mentorId: IdParamSchema,
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
  category: z.string().trim().min(2, 'Category is required').max(50),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(600),
  durationMinutes: z.union([z.literal(30), z.literal(60)]),
  creditCost: z.number().int().min(1).max(5),
  tags: z.array(z.string().trim().min(1).max(30)).max(8).default([]),
  initialSlots: z
    .array(
      z.object({
        startTime: z.string().datetime({ offset: true })
      })
    )
    .min(1, 'At least one future time slot is required when publishing an offer')
});

export const ToggleOfferStatusBodySchema = z.object({
  actorMemberId: IdParamSchema,
  status: z.enum(['ACTIVE', 'PAUSED'])
});

export const CreateSlotBodySchema = z
  .object({
    actorMemberId: IdParamSchema,
    startTime: z.string().datetime({ offset: true }),
    endTime: z.string().datetime({ offset: true }).optional()
  })
  .refine(
    (data) => !data.endTime || Date.parse(data.endTime) > Date.parse(data.startTime),
    {
      message: 'endTime must be strictly after startTime',
      path: ['endTime']
    }
  );

export const DeleteSlotQuerySchema = z.object({
  actorMemberId: IdParamSchema
});

export const BookSessionBodySchema = z.object({
  learnerId: IdParamSchema,
  offerId: IdParamSchema,
  slotId: IdParamSchema,
  note: z.string().trim().max(400).default('')
});

export const BookingActorBodySchema = z.object({
  actorMemberId: IdParamSchema
});

export const RateBookingBodySchema = z.object({
  learnerId: IdParamSchema,
  score: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).default('')
});
