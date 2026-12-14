import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiClientError, apiClient } from '../services/apiClient.ts';
import type {
  BookSessionPayload,
  CreateOfferPayload,
  CreateSlotPayload,
  Member,
  OfferStatus,
  PersistedWorkspaceResponse,
  RateBookingPayload,
  WorkspaceState
} from '../types/skillswap.ts';

const WORKSPACE_TOKEN_STORAGE_KEY = 'skillswap_workspace_token';
const ACTIVE_MEMBER_STORAGE_KEY = 'skillswap_active_member_id';

function generateCryptographicWorkspaceToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function getOrCreateWorkspaceToken(): string {
  const existing = window.localStorage.getItem(WORKSPACE_TOKEN_STORAGE_KEY);
  if (existing && /^[a-zA-Z0-9_-]{16,64}$/.test(existing)) {
    return existing;
  }
  const freshToken = generateCryptographicWorkspaceToken();
  window.localStorage.setItem(WORKSPACE_TOKEN_STORAGE_KEY, freshToken);
  return freshToken;
}

export interface NoticeBanner {
  id: number;
  tone: 'success' | 'error';
  message: string;
}

export function useWorkspace() {
  const [workspaceToken] = useState<string>(() => getOrCreateWorkspaceToken());
  const [workspace, setWorkspace] = useState<WorkspaceState | null>(null);
  const [version, setVersion] = useState<number>(0);
  const [activeMemberId, setActiveMemberId] = useState<string>(() => {
    return window.localStorage.getItem(ACTIVE_MEMBER_STORAGE_KEY) ?? 'member-maya';
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [mutating, setMutating] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeBanner | null>(null);

  const pushNotice = useCallback((tone: 'success' | 'error', message: string) => {
    setNotice({ id: Date.now(), tone, message });
  }, []);

  const clearNotice = useCallback(() => {
    setNotice(null);
  }, []);

  const applyWorkspacePayload = useCallback((payload: PersistedWorkspaceResponse) => {
    setWorkspace(payload.state);
    setVersion(payload.version);
    setActiveMemberId((currentId) => {
      const stillExists = payload.state.members.some((m) => m.id === currentId);
      const nextId = stillExists ? currentId : (payload.state.members[0]?.id ?? 'member-maya');
      window.localStorage.setItem(ACTIVE_MEMBER_STORAGE_KEY, nextId);
      return nextId;
    });
  }, []);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await apiClient.getWorkspace(workspaceToken);
      applyWorkspacePayload(data);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to reach SkillSwap API. Ensure backend and PostgreSQL are running.';
      setLoadError(message);
    } finally {
      setLoading(false);
    }
  }, [applyWorkspacePayload, workspaceToken]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const switchMember = useCallback(
    (memberId: string) => {
      if (!workspace?.members.some((m) => m.id === memberId)) {
        return;
      }
      setActiveMemberId(memberId);
      window.localStorage.setItem(ACTIVE_MEMBER_STORAGE_KEY, memberId);
      const selected = workspace.members.find((m) => m.id === memberId);
      if (selected) {
        pushNotice('success', `Switched active persona to ${selected.name} (shared workspace preserved).`);
      }
    },
    [pushNotice, workspace]
  );

  const runMutation = useCallback(
    async <T extends PersistedWorkspaceResponse>(
      action: () => Promise<T>,
      successMessage: string
    ): Promise<boolean> => {
      setMutating(true);
      try {
        const result = await action();
        applyWorkspacePayload(result);
        pushNotice('success', successMessage);
        return true;
      } catch (error) {
        const message =
          error instanceof ApiClientError || error instanceof Error
            ? error.message
            : 'Action failed unexpectedly.';
        pushNotice('error', message);
        return false;
      } finally {
        setMutating(false);
      }
    },
    [applyWorkspacePayload, pushNotice]
  );

  const activeMember: Member | null = useMemo(() => {
    if (!workspace) {
      return null;
    }
    return workspace.members.find((m) => m.id === activeMemberId) ?? workspace.members[0] ?? null;
  }, [activeMemberId, workspace]);

  const bookSession = useCallback(
    (payload: BookSessionPayload) =>
      runMutation(
        () => apiClient.bookSession(workspaceToken, payload),
        'Session confirmed! Credits moved safely into escrow.'
      ),
    [runMutation, workspaceToken]
  );

  const completeBooking = useCallback(
    (bookingId: string) => {
      if (!activeMember) return Promise.resolve(false);
      return runMutation(
        () => apiClient.completeBooking(workspaceToken, bookingId, activeMember.id),
        'Session marked completed and escrowed credits released to mentor.'
      );
    },
    [activeMember, runMutation, workspaceToken]
  );

  const cancelBooking = useCallback(
    (bookingId: string) => {
      if (!activeMember) return Promise.resolve(false);
      return runMutation(
        () => apiClient.cancelBooking(workspaceToken, bookingId, activeMember.id),
        'Session cancelled. Credits refunded to learner and time slot reopened.'
      );
    },
    [activeMember, runMutation, workspaceToken]
  );

  const rateBooking = useCallback(
    (bookingId: string, payload: RateBookingPayload) =>
      runMutation(
        () => apiClient.rateBooking(workspaceToken, bookingId, payload),
        'Thank you! Mentor rating published to SkillSwap.'
      ),
    [runMutation, workspaceToken]
  );

  const createOffer = useCallback(
    (payload: CreateOfferPayload) =>
      runMutation(
        () => apiClient.createOffer(workspaceToken, payload),
        'New skill offer published to the Skill Marketplace.'
      ),
    [runMutation, workspaceToken]
  );

  const toggleOfferStatus = useCallback(
    (offerId: string, status: OfferStatus) => {
      if (!activeMember) return Promise.resolve(false);
      return runMutation(
        () => apiClient.toggleOfferStatus(workspaceToken, offerId, activeMember.id, status),
        `Offer status updated to ${status}.`
      );
    },
    [activeMember, runMutation, workspaceToken]
  );

  const createSlot = useCallback(
    (offerId: string, payload: CreateSlotPayload) =>
      runMutation(
        () => apiClient.createSlot(workspaceToken, offerId, payload),
        'New open teaching time slot added.'
      ),
    [runMutation, workspaceToken]
  );

  const deleteSlot = useCallback(
    (slotId: string) => {
      if (!activeMember) return Promise.resolve(false);
      return runMutation(
        () => apiClient.deleteSlot(workspaceToken, slotId, activeMember.id),
        'Open time slot removed.'
      );
    },
    [activeMember, runMutation, workspaceToken]
  );

  const resetWorkspace = useCallback(
    () =>
      runMutation(
        () => apiClient.resetWorkspace(workspaceToken),
        'Isolated demo workspace reset to clean fictional seed state.'
      ),
    [runMutation, workspaceToken]
  );

  return {
    workspaceToken,
    workspace,
    version,
    activeMember,
    loading,
    mutating,
    loadError,
    notice,
    clearNotice,
    reload: loadWorkspace,
    switchMember,
    bookSession,
    completeBooking,
    cancelBooking,
    rateBooking,
    createOffer,
    toggleOfferStatus,
    createSlot,
    deleteSlot,
    resetWorkspace
  };
}
