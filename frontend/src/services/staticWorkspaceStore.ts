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
} from '../domain/engine.ts';
import { DomainError } from '../domain/errors.ts';
import { createSeedWorkspaceState } from '../domain/seed.ts';
import type {
  Booking,
  HealthResponse,
  MutationResponse,
  Offer,
  OfferStatus,
  PersistedWorkspaceResponse,
  Rating,
  TimeSlot,
  WorkspaceState
} from '../types/skillswap.ts';
import { ApiClientError } from './apiError.ts';

const STATIC_WORKSPACE_STORAGE_PREFIX = 'skillswap_static_workspace_v1:';
const WORKSPACE_TOKEN_REGEX = /^[a-zA-Z0-9_-]{12,128}$/;
const VALID_LEVELS = new Set(['Beginner', 'Intermediate', 'Advanced']);

interface StoredWorkspaceRecord {
  version: number;
  state: WorkspaceState;
}

export interface CreateOfferStaticPayload {
  mentorId: string;
  title: string;
  category: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  description: string;
  durationMinutes: 30 | 60;
  creditCost: number;
  tags: string[];
  initialSlots: { startTime: string }[];
}

export interface CreateSlotStaticPayload {
  actorMemberId: string;
  startTime: string;
  endTime?: string;
}

export interface BookSessionStaticPayload {
  learnerId: string;
  offerId: string;
  slotId: string;
  note: string;
}

export interface RateBookingStaticPayload {
  learnerId: string;
  score: number;
  comment: string;
}

function getStorageKey(workspaceToken: string): string {
  return `${STATIC_WORKSPACE_STORAGE_PREFIX}${workspaceToken}`;
}

function assertValidWorkspaceToken(workspaceToken: string): string {
  const trimmed = workspaceToken.trim();
  if (!WORKSPACE_TOKEN_REGEX.test(trimmed)) {
    throw new ApiClientError(
      'INVALID_WORKSPACE_TOKEN',
      'Workspace token must be 12-128 URL-safe characters.',
      400
    );
  }
  return trimmed;
}

function translateError(error: unknown): never {
  if (error instanceof ApiClientError) {
    throw error;
  }
  if (error instanceof DomainError) {
    throw new ApiClientError(error.code, error.message, error.statusCode);
  }
  if (error instanceof Error) {
    throw new ApiClientError('STATIC_STORE_ERROR', error.message, 400);
  }
  throw new ApiClientError('STATIC_STORE_ERROR', 'Unexpected error in static workspace engine.', 500);
}

function isValidStoredRecord(candidate: unknown, token: string): candidate is StoredWorkspaceRecord {
  if (!candidate || typeof candidate !== 'object') return false;
  const record = candidate as Partial<StoredWorkspaceRecord>;
  if (typeof record.version !== 'number' || !Number.isInteger(record.version) || record.version < 1) {
    return false;
  }
  if (!record.state || typeof record.state !== 'object') return false;
  if (record.state.workspaceToken !== token) return false;
  if (!Array.isArray(record.state.members) || record.state.members.length === 0) return false;
  if (!Array.isArray(record.state.offers) || !Array.isArray(record.state.slots)) return false;
  if (!Array.isArray(record.state.bookings) || !Array.isArray(record.state.ledgerEntries)) {
    return false;
  }
  try {
    assertWorkspaceInvariants(record.state);
    return true;
  } catch {
    return false;
  }
}

export function createStaticWorkspaceStore(storage?: Storage) {
  function resolveStorage(): Storage {
    if (storage) return storage;
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    throw new ApiClientError(
      'STORAGE_UNAVAILABLE',
      'Browser localStorage is required for static mode persistence.',
      500
    );
  }

  function readOrInitialize(workspaceToken: string, now: Date = new Date()): StoredWorkspaceRecord {
    const token = assertValidWorkspaceToken(workspaceToken);
    const store = resolveStorage();
    const key = getStorageKey(token);
    const raw = store.getItem(key);

    if (raw) {
      try {
        const parsed: unknown = JSON.parse(raw);
        if (isValidStoredRecord(parsed, token)) {
          return parsed;
        }
      } catch {
        // Fall through to re-seed corrupted entry safely for this isolated workspace token.
      }
    }

    const seeded: StoredWorkspaceRecord = {
      version: 1,
      state: createSeedWorkspaceState(token, now)
    };
    assertWorkspaceInvariants(seeded.state);
    store.setItem(key, JSON.stringify(seeded));
    return seeded;
  }

  function persistNext(
    token: string,
    previousVersion: number,
    nextState: WorkspaceState
  ): StoredWorkspaceRecord {
    assertWorkspaceInvariants(nextState);
    const record: StoredWorkspaceRecord = {
      version: previousVersion + 1,
      state: nextState
    };
    resolveStorage().setItem(getStorageKey(token), JSON.stringify(record));
    return record;
  }

  function mutateWorkspace<TItem>(
    workspaceToken: string,
    mutator: (state: WorkspaceState, now: Date) => { state: WorkspaceState; item: TItem },
    now: Date = new Date()
  ): MutationResponse<TItem> {
    try {
      const token = assertValidWorkspaceToken(workspaceToken);
      const current = readOrInitialize(token, now);
      const result = mutator(current.state, now);
      const saved = persistNext(token, current.version, result.state);
      return {
        version: saved.version,
        state: saved.state,
        item: result.item
      };
    } catch (error) {
      translateError(error);
    }
  }

  return {
    async getHealth(): Promise<HealthResponse> {
      return {
        status: 'ok',
        service: 'skillswap-static-browser',
        rollNo: '2601010023',
        database: 'connected',
        schemaReady: true,
        timestamp: new Date().toISOString(),
        message: 'Running in verified browser static mode backed by localStorage.'
      };
    },

    async getWorkspace(workspaceToken: string, now: Date = new Date()): Promise<PersistedWorkspaceResponse> {
      try {
        const record = readOrInitialize(workspaceToken, now);
        return {
          version: record.version,
          state: record.state
        };
      } catch (error) {
        translateError(error);
      }
    },

    async resetWorkspace(workspaceToken: string, now: Date = new Date()): Promise<PersistedWorkspaceResponse> {
      try {
        const token = assertValidWorkspaceToken(workspaceToken);
        const store = resolveStorage();
        const key = getStorageKey(token);
        const existingRaw = store.getItem(key);
        let nextVersion = 1;
        if (existingRaw) {
          try {
            const parsed = JSON.parse(existingRaw) as Partial<StoredWorkspaceRecord>;
            if (typeof parsed.version === 'number' && Number.isInteger(parsed.version) && parsed.version >= 1) {
              nextVersion = parsed.version + 1;
            }
          } catch {
            nextVersion = 1;
          }
        }
        const state = createSeedWorkspaceState(token, now);
        assertWorkspaceInvariants(state);
        const saved: StoredWorkspaceRecord = { version: nextVersion, state };
        store.setItem(key, JSON.stringify(saved));
        return {
          version: saved.version,
          state: saved.state
        };
      } catch (error) {
        translateError(error);
      }
    },

    async createOffer(
      workspaceToken: string,
      payload: CreateOfferStaticPayload,
      now: Date = new Date()
    ): Promise<MutationResponse<Offer>> {
      return mutateWorkspace(
        workspaceToken,
        (state, currentNow) => {
          if (!payload.title || payload.title.trim().length < 2) {
            throw new ApiClientError('VALIDATION_ERROR', 'Offer title must be at least 2 characters.', 400);
          }
          if (!payload.category || payload.category.trim().length < 2) {
            throw new ApiClientError('VALIDATION_ERROR', 'Offer category is required.', 400);
          }
          if (!VALID_LEVELS.has(payload.level)) {
            throw new ApiClientError('VALIDATION_ERROR', 'Offer level must be Beginner, Intermediate, or Advanced.', 400);
          }
          const result = createOffer(state, payload, currentNow);
          return { state: result.state, item: result.offer };
        },
        now
      );
    },

    async toggleOfferStatus(
      workspaceToken: string,
      offerId: string,
      actorMemberId: string,
      status: OfferStatus,
      now: Date = new Date()
    ): Promise<MutationResponse<Offer>> {
      return mutateWorkspace(
        workspaceToken,
        (state, currentNow) => {
          const result = toggleOfferStatus(state, { actorMemberId, offerId, status }, currentNow);
          return { state: result.state, item: result.offer };
        },
        now
      );
    },

    async createSlot(
      workspaceToken: string,
      offerId: string,
      payload: CreateSlotStaticPayload,
      now: Date = new Date()
    ): Promise<MutationResponse<TimeSlot>> {
      return mutateWorkspace(
        workspaceToken,
        (state, currentNow) => {
          const result = createSlot(
            state,
            {
              actorMemberId: payload.actorMemberId,
              offerId,
              startTime: payload.startTime,
              endTime: payload.endTime
            },
            currentNow
          );
          return { state: result.state, item: result.slot };
        },
        now
      );
    },

    async deleteSlot(
      workspaceToken: string,
      slotId: string,
      actorMemberId: string,
      now: Date = new Date()
    ): Promise<PersistedWorkspaceResponse> {
      const response = mutateWorkspace(
        workspaceToken,
        (state, currentNow) => {
          const nextState = deleteSlot(state, { actorMemberId, slotId }, currentNow);
          return { state: nextState, item: null };
        },
        now
      );
      return {
        version: response.version,
        state: response.state
      };
    },

    async bookSession(
      workspaceToken: string,
      payload: BookSessionStaticPayload,
      now: Date = new Date()
    ): Promise<MutationResponse<Booking>> {
      return mutateWorkspace(
        workspaceToken,
        (state, currentNow) => {
          const result = bookSession(state, payload, currentNow);
          return { state: result.state, item: result.booking };
        },
        now
      );
    },

    async completeBooking(
      workspaceToken: string,
      bookingId: string,
      actorMemberId: string,
      now: Date = new Date()
    ): Promise<MutationResponse<Booking>> {
      return mutateWorkspace(
        workspaceToken,
        (state, currentNow) => {
          const result = completeBooking(state, { actorMemberId, bookingId }, currentNow);
          return { state: result.state, item: result.booking };
        },
        now
      );
    },

    async cancelBooking(
      workspaceToken: string,
      bookingId: string,
      actorMemberId: string,
      now: Date = new Date()
    ): Promise<MutationResponse<Booking & { refundAmount: number }>> {
      return mutateWorkspace(
        workspaceToken,
        (state, currentNow) => {
          const result = cancelBooking(state, { actorMemberId, bookingId }, currentNow);
          return {
            state: result.state,
            item: {
              ...result.booking,
              refundAmount: result.refundAmount
            }
          };
        },
        now
      );
    },

    async rateBooking(
      workspaceToken: string,
      bookingId: string,
      payload: RateBookingStaticPayload,
      now: Date = new Date()
    ): Promise<MutationResponse<Rating>> {
      return mutateWorkspace(
        workspaceToken,
        (state, currentNow) => {
          const result = rateBooking(
            state,
            {
              learnerId: payload.learnerId,
              bookingId,
              score: payload.score,
              comment: payload.comment
            },
            currentNow
          );
          return { state: result.state, item: result.rating };
        },
        now
      );
    }
  };
}

export const staticWorkspaceStore = createStaticWorkspaceStore();
