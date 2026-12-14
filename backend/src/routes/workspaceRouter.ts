import { Router } from 'express';
import { getWorkspaceToken, requireWorkspaceToken } from '../middleware/workspaceToken.js';
import type { WorkspaceService } from '../services/workspaceService.js';
import {
  BookingActorBodySchema,
  BookSessionBodySchema,
  CreateOfferBodySchema,
  CreateSlotBodySchema,
  DeleteSlotQuerySchema,
  IdParamSchema,
  RateBookingBodySchema,
  ToggleOfferStatusBodySchema
} from '../validation/schemas.js';

export function createWorkspaceRouter(workspaceService: WorkspaceService): Router {
  const router = Router();

  router.use(requireWorkspaceToken);

  router.get('/', async (_req, res) => {
    const token = getWorkspaceToken(res);
    const workspace = await workspaceService.getWorkspace(token);
    res.status(200).json(workspace);
  });

  router.post('/reset', async (_req, res) => {
    const token = getWorkspaceToken(res);
    const workspace = await workspaceService.resetWorkspace(token);
    res.status(200).json(workspace);
  });

  router.post('/offers', async (req, res) => {
    const token = getWorkspaceToken(res);
    const body = CreateOfferBodySchema.parse(req.body);
    const result = await workspaceService.createOffer(token, body);
    res.status(201).json(result);
  });

  router.patch('/offers/:offerId/status', async (req, res) => {
    const token = getWorkspaceToken(res);
    const offerId = IdParamSchema.parse(req.params.offerId);
    const body = ToggleOfferStatusBodySchema.parse(req.body);
    const result = await workspaceService.toggleOfferStatus(token, {
      actorMemberId: body.actorMemberId,
      offerId,
      status: body.status
    });
    res.status(200).json(result);
  });

  router.post('/offers/:offerId/slots', async (req, res) => {
    const token = getWorkspaceToken(res);
    const offerId = IdParamSchema.parse(req.params.offerId);
    const body = CreateSlotBodySchema.parse(req.body);
    const result = await workspaceService.createSlot(token, {
      actorMemberId: body.actorMemberId,
      offerId,
      startTime: body.startTime,
      endTime: body.endTime
    });
    res.status(201).json(result);
  });

  router.delete('/slots/:slotId', async (req, res) => {
    const token = getWorkspaceToken(res);
    const slotId = IdParamSchema.parse(req.params.slotId);
    const query = DeleteSlotQuerySchema.parse(req.query);
    const result = await workspaceService.deleteSlot(token, {
      actorMemberId: query.actorMemberId,
      slotId
    });
    res.status(200).json(result);
  });

  router.post('/bookings', async (req, res) => {
    const token = getWorkspaceToken(res);
    const body = BookSessionBodySchema.parse(req.body);
    const result = await workspaceService.bookSession(token, body);
    res.status(201).json(result);
  });

  router.post('/bookings/:bookingId/complete', async (req, res) => {
    const token = getWorkspaceToken(res);
    const bookingId = IdParamSchema.parse(req.params.bookingId);
    const body = BookingActorBodySchema.parse(req.body);
    const result = await workspaceService.completeBooking(token, {
      actorMemberId: body.actorMemberId,
      bookingId
    });
    res.status(200).json(result);
  });

  router.post('/bookings/:bookingId/cancel', async (req, res) => {
    const token = getWorkspaceToken(res);
    const bookingId = IdParamSchema.parse(req.params.bookingId);
    const body = BookingActorBodySchema.parse(req.body);
    const result = await workspaceService.cancelBooking(token, {
      actorMemberId: body.actorMemberId,
      bookingId
    });
    res.status(200).json(result);
  });

  router.post('/bookings/:bookingId/rating', async (req, res) => {
    const token = getWorkspaceToken(res);
    const bookingId = IdParamSchema.parse(req.params.bookingId);
    const body = RateBookingBodySchema.parse(req.body);
    const result = await workspaceService.rateBooking(token, {
      learnerId: body.learnerId,
      bookingId,
      score: body.score,
      comment: body.comment
    });
    res.status(201).json(result);
  });

  return router;
}
