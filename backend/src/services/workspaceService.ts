import type { PersistedWorkspace, WorkspaceStore } from '../db/workspaceRepository.js';
import {
  bookSession,
  cancelBooking,
  completeBooking,
  createOffer,
  createSlot,
  deleteSlot,
  rateBooking,
  toggleOfferStatus
} from '../domain/engine.js';
import type {
  BookSessionInput,
  Booking,
  CancelBookingInput,
  CompleteBookingInput,
  CreateOfferInput,
  CreateSlotInput,
  DeleteSlotInput,
  Offer,
  RateBookingInput,
  Rating,
  TimeSlot,
  ToggleOfferStatusInput,
  WorkspaceState
} from '../domain/types.js';

export interface WorkspaceMutationResponse<TItem> {
  version: number;
  state: WorkspaceState;
  item: TItem;
}

export class WorkspaceService {
  constructor(
    private readonly store: WorkspaceStore,
    private readonly nowProvider: () => Date = () => new Date()
  ) {}

  getWorkspace(workspaceToken: string): Promise<PersistedWorkspace> {
    return this.store.getOrCreateWorkspace(workspaceToken);
  }

  resetWorkspace(workspaceToken: string): Promise<PersistedWorkspace> {
    return this.store.resetWorkspace(workspaceToken);
  }

  async createOffer(
    workspaceToken: string,
    input: CreateOfferInput
  ): Promise<WorkspaceMutationResponse<Offer>> {
    const updated = await this.store.mutateWorkspace(workspaceToken, (state) => {
      const next = createOffer(state, input, this.nowProvider());
      return { state: next.state, result: next.offer };
    });
    return { version: updated.version, state: updated.state, item: updated.result };
  }

  async toggleOfferStatus(
    workspaceToken: string,
    input: ToggleOfferStatusInput
  ): Promise<WorkspaceMutationResponse<Offer>> {
    const updated = await this.store.mutateWorkspace(workspaceToken, (state) => {
      const next = toggleOfferStatus(state, input, this.nowProvider());
      return { state: next.state, result: next.offer };
    });
    return { version: updated.version, state: updated.state, item: updated.result };
  }

  async createSlot(
    workspaceToken: string,
    input: CreateSlotInput
  ): Promise<WorkspaceMutationResponse<TimeSlot>> {
    const updated = await this.store.mutateWorkspace(workspaceToken, (state) => {
      const next = createSlot(state, input, this.nowProvider());
      return { state: next.state, result: next.slot };
    });
    return { version: updated.version, state: updated.state, item: updated.result };
  }

  async deleteSlot(
    workspaceToken: string,
    input: DeleteSlotInput
  ): Promise<PersistedWorkspace> {
    const updated = await this.store.mutateWorkspace(workspaceToken, (state) => ({
      state: deleteSlot(state, input, this.nowProvider()),
      result: null
    }));
    return { version: updated.version, state: updated.state };
  }

  async bookSession(
    workspaceToken: string,
    input: BookSessionInput
  ): Promise<WorkspaceMutationResponse<Booking>> {
    const updated = await this.store.mutateWorkspace(workspaceToken, (state) => {
      const next = bookSession(state, input, this.nowProvider());
      return { state: next.state, result: next.booking };
    });
    return { version: updated.version, state: updated.state, item: updated.result };
  }

  async completeBooking(
    workspaceToken: string,
    input: CompleteBookingInput
  ): Promise<WorkspaceMutationResponse<Booking>> {
    const updated = await this.store.mutateWorkspace(workspaceToken, (state) => {
      const next = completeBooking(state, input, this.nowProvider());
      return { state: next.state, result: next.booking };
    });
    return { version: updated.version, state: updated.state, item: updated.result };
  }

  async cancelBooking(
    workspaceToken: string,
    input: CancelBookingInput
  ): Promise<WorkspaceMutationResponse<Booking & { refundAmount: number }>> {
    const updated = await this.store.mutateWorkspace(workspaceToken, (state) => {
      const next = cancelBooking(state, input, this.nowProvider());
      return {
        state: next.state,
        result: { ...next.booking, refundAmount: next.refundAmount }
      };
    });
    return { version: updated.version, state: updated.state, item: updated.result };
  }

  async rateBooking(
    workspaceToken: string,
    input: RateBookingInput
  ): Promise<WorkspaceMutationResponse<Rating>> {
    const updated = await this.store.mutateWorkspace(workspaceToken, (state) => {
      const next = rateBooking(state, input, this.nowProvider());
      return { state: next.state, result: next.rating };
    });
    return { version: updated.version, state: updated.state, item: updated.result };
  }
}
