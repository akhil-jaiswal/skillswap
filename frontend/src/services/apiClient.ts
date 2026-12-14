import type {
  BookSessionPayload,
  Booking,
  CreateOfferPayload,
  CreateSlotPayload,
  HealthResponse,
  MutationResponse,
  Offer,
  OfferStatus,
  PersistedWorkspaceResponse,
  RateBookingPayload,
  Rating,
  TimeSlot
} from '../types/skillswap.ts';
import { ApiClientError } from './apiError.ts';
import { staticWorkspaceStore } from './staticWorkspaceStore.ts';

export { ApiClientError };

export const DATA_MODE: 'static' | 'server' =
  import.meta.env.VITE_DATA_MODE === 'static' ? 'static' : 'server';

const API_BASE_URL =
  DATA_MODE === 'static'
    ? ''
    : ((import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '');

async function requestJson<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    workspaceToken?: string;
    body?: unknown;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.workspaceToken) {
    headers['x-workspace-token'] = options.workspaceToken;
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined
  });

  const payload = (await response.json().catch(() => null)) as
    | { error?: { code?: string; message?: string } }
    | null;

  if (!response.ok) {
    const code = payload?.error?.code ?? 'HTTP_ERROR';
    const message = payload?.error?.message ?? `Request failed with HTTP ${response.status}.`;
    throw new ApiClientError(code, message, response.status);
  }

  return payload as T;
}

export const apiClient = {
  getHealth(): Promise<HealthResponse> {
    if (DATA_MODE === 'static') {
      return staticWorkspaceStore.getHealth();
    }
    return requestJson<HealthResponse>('/api/health');
  },

  getWorkspace(workspaceToken: string): Promise<PersistedWorkspaceResponse> {
    if (DATA_MODE === 'static') {
      return staticWorkspaceStore.getWorkspace(workspaceToken);
    }
    return requestJson<PersistedWorkspaceResponse>('/api/workspace', { workspaceToken });
  },

  resetWorkspace(workspaceToken: string): Promise<PersistedWorkspaceResponse> {
    if (DATA_MODE === 'static') {
      return staticWorkspaceStore.resetWorkspace(workspaceToken);
    }
    return requestJson<PersistedWorkspaceResponse>('/api/workspace/reset', {
      method: 'POST',
      workspaceToken
    });
  },

  createOffer(
    workspaceToken: string,
    payload: CreateOfferPayload
  ): Promise<MutationResponse<Offer>> {
    if (DATA_MODE === 'static') {
      return staticWorkspaceStore.createOffer(workspaceToken, payload);
    }
    return requestJson<MutationResponse<Offer>>('/api/workspace/offers', {
      method: 'POST',
      workspaceToken,
      body: payload
    });
  },

  toggleOfferStatus(
    workspaceToken: string,
    offerId: string,
    actorMemberId: string,
    status: OfferStatus
  ): Promise<MutationResponse<Offer>> {
    if (DATA_MODE === 'static') {
      return staticWorkspaceStore.toggleOfferStatus(workspaceToken, offerId, actorMemberId, status);
    }
    return requestJson<MutationResponse<Offer>>(`/api/workspace/offers/${offerId}/status`, {
      method: 'PATCH',
      workspaceToken,
      body: { actorMemberId, status }
    });
  },

  createSlot(
    workspaceToken: string,
    offerId: string,
    payload: CreateSlotPayload
  ): Promise<MutationResponse<TimeSlot>> {
    if (DATA_MODE === 'static') {
      return staticWorkspaceStore.createSlot(workspaceToken, offerId, payload);
    }
    return requestJson<MutationResponse<TimeSlot>>(`/api/workspace/offers/${offerId}/slots`, {
      method: 'POST',
      workspaceToken,
      body: payload
    });
  },

  deleteSlot(
    workspaceToken: string,
    slotId: string,
    actorMemberId: string
  ): Promise<PersistedWorkspaceResponse> {
    if (DATA_MODE === 'static') {
      return staticWorkspaceStore.deleteSlot(workspaceToken, slotId, actorMemberId);
    }
    const params = new URLSearchParams({ actorMemberId });
    return requestJson<PersistedWorkspaceResponse>(
      `/api/workspace/slots/${slotId}?${params.toString()}`,
      {
        method: 'DELETE',
        workspaceToken
      }
    );
  },

  bookSession(
    workspaceToken: string,
    payload: BookSessionPayload
  ): Promise<MutationResponse<Booking>> {
    if (DATA_MODE === 'static') {
      return staticWorkspaceStore.bookSession(workspaceToken, payload);
    }
    return requestJson<MutationResponse<Booking>>('/api/workspace/bookings', {
      method: 'POST',
      workspaceToken,
      body: payload
    });
  },

  completeBooking(
    workspaceToken: string,
    bookingId: string,
    actorMemberId: string
  ): Promise<MutationResponse<Booking>> {
    if (DATA_MODE === 'static') {
      return staticWorkspaceStore.completeBooking(workspaceToken, bookingId, actorMemberId);
    }
    return requestJson<MutationResponse<Booking>>(`/api/workspace/bookings/${bookingId}/complete`, {
      method: 'POST',
      workspaceToken,
      body: { actorMemberId }
    });
  },

  cancelBooking(
    workspaceToken: string,
    bookingId: string,
    actorMemberId: string
  ): Promise<MutationResponse<Booking>> {
    if (DATA_MODE === 'static') {
      return staticWorkspaceStore.cancelBooking(workspaceToken, bookingId, actorMemberId);
    }
    return requestJson<MutationResponse<Booking>>(`/api/workspace/bookings/${bookingId}/cancel`, {
      method: 'POST',
      workspaceToken,
      body: { actorMemberId }
    });
  },

  rateBooking(
    workspaceToken: string,
    bookingId: string,
    payload: RateBookingPayload
  ): Promise<MutationResponse<Rating>> {
    if (DATA_MODE === 'static') {
      return staticWorkspaceStore.rateBooking(workspaceToken, bookingId, payload);
    }
    return requestJson<MutationResponse<Rating>>(`/api/workspace/bookings/${bookingId}/rating`, {
      method: 'POST',
      workspaceToken,
      body: payload
    });
  }
};
