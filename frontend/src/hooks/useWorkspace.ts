import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiClientError, apiClient } from '../services/apiClient.ts';
import type {
  BookSessionPayload,
  Booking,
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

export type BookingMutationResult =
  | { ok: true; booking: Booking; updatedAvailableCredits: number }
  | { ok: false; error: string };

export interface TransactionVisualEvent {
  id: number;
  kind: 'BOOKING' | 'CANCEL' | 'COMPLETE';
  amount: number;
  nonRefundable: number;
  isFullRefund: boolean;
  skillTitle: string;
  memberName: string;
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
  const [lastTransactionEvent, setLastTransactionEvent] =
    useState<TransactionVisualEvent | null>(null);

  const latestAppliedVersionRef = useRef<number>(0);
  const activeRequestSeqRef = useRef<number>(0);
  const txTimerRef = useRef<number | null>(null);

  const emitTransactionEvent = useCallback((event: Omit<TransactionVisualEvent, 'id'>) => {
    if (txTimerRef.current !== null) {
      window.clearTimeout(txTimerRef.current);
    }
    setLastTransactionEvent({ ...event, id: Date.now() });
    txTimerRef.current = window.setTimeout(() => {
      setLastTransactionEvent(null);
    }, 1100);
  }, []);

  useEffect(() => {
    return () => {
      if (txTimerRef.current !== null) {
        window.clearTimeout(txTimerRef.current);
      }
    };
  }, []);

  const pushNotice = useCallback((tone: 'success' | 'error', message: string) => {
    setNotice({ id: Date.now(), tone, message });
  }, []);

  const clearNotice = useCallback(() => {
    setNotice(null);
  }, []);

  const applyWorkspacePayload = useCallback(
    (payload: PersistedWorkspaceResponse, forceReplace = false) => {
      if (!forceReplace && payload.version < latestAppliedVersionRef.current) {
        return;
      }
      latestAppliedVersionRef.current = payload.version;
      setWorkspace(payload.state);
      setVersion(payload.version);
      setActiveMemberId((currentId) => {
        const stillExists = payload.state.members.some((m) => m.id === currentId);
        const nextId = stillExists ? currentId : (payload.state.members[0]?.id ?? 'member-maya');
        window.localStorage.setItem(ACTIVE_MEMBER_STORAGE_KEY, nextId);
        return nextId;
      });
    },
    []
  );

  const loadWorkspace = useCallback(async () => {
    const reqSeq = ++activeRequestSeqRef.current;
    setLoading(true);
    setLoadError(null);
    try {
      const data = await apiClient.getWorkspace(workspaceToken);
      if (reqSeq !== activeRequestSeqRef.current && data.version < latestAppliedVersionRef.current) {
        return;
      }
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
        pushNotice('success', `Switched demo member to ${selected.name} (shared workspace intact).`);
      }
    },
    [pushNotice, workspace]
  );

  const runMutation = useCallback(
    async <T extends PersistedWorkspaceResponse>(
      action: () => Promise<T>,
      successMessage: string | ((res: T) => string),
      forceReplace = false
    ): Promise<T | null> => {
      activeRequestSeqRef.current += 1;
      setMutating(true);
      try {
        const result = await action();
        applyWorkspacePayload(result, forceReplace);
        const msg = typeof successMessage === 'function' ? successMessage(result) : successMessage;
        pushNotice('success', msg);
        return result;
      } catch (error) {
        const message =
          error instanceof ApiClientError || error instanceof Error
            ? error.message
            : 'Action failed unexpectedly.';
        pushNotice('error', message);
        return null;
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
    async (payload: BookSessionPayload): Promise<BookingMutationResult> => {
      activeRequestSeqRef.current += 1;
      setMutating(true);
      try {
        const result = await apiClient.bookSession(workspaceToken, payload);
        applyWorkspacePayload(result);
        const updatedMember = result.state.members.find((m) => m.id === payload.learnerId);
        const updatedAvailableCredits = updatedMember?.availableCredits ?? 0;
        pushNotice(
          'success',
          `Session booked (${result.item.id})! ${result.item.creditCost} credits held in escrow.`
        );
        emitTransactionEvent({
          kind: 'BOOKING',
          amount: result.item.creditCost,
          nonRefundable: 0,
          isFullRefund: true,
          skillTitle: result.item.skillTitle,
          memberName: updatedMember?.name ?? 'Learner'
        });
        return {
          ok: true,
          booking: result.item,
          updatedAvailableCredits
        };
      } catch (error) {
        const message =
          error instanceof ApiClientError || error instanceof Error
            ? error.message
            : 'Booking request failed.';
        pushNotice('error', message);
        return { ok: false, error: message };
      } finally {
        setMutating(false);
      }
    },
    [applyWorkspacePayload, emitTransactionEvent, pushNotice, workspaceToken]
  );

  const completeBooking = useCallback(
    async (bookingId: string): Promise<boolean> => {
      if (!activeMember) return false;
      const res = await runMutation(
        () => apiClient.completeBooking(workspaceToken, bookingId, activeMember.id),
        (r) =>
          `Session completed! +${r.item.creditCost} credits transferred to ${activeMember.name}.`
      );
      if (res) {
        emitTransactionEvent({
          kind: 'COMPLETE',
          amount: res.item.creditCost,
          nonRefundable: 0,
          isFullRefund: true,
          skillTitle: res.item.skillTitle,
          memberName: activeMember.name
        });
      }
      return res !== null;
    },
    [activeMember, emitTransactionEvent, runMutation, workspaceToken]
  );

  const cancelBooking = useCallback(
    async (bookingId: string): Promise<boolean> => {
      if (!activeMember) return false;
      const res = await runMutation(
        () => apiClient.cancelBooking(workspaceToken, bookingId, activeMember.id),
        (r) => {
          const item = r.item as Booking & { refundAmount?: number };
          const refund = item.refundAmount ?? item.creditCost;
          return `Session cancelled. Refunded ${refund} ${refund === 1 ? 'credit' : 'credits'} and reopened slot.`;
        }
      );
      if (res) {
        const item = res.item as Booking & { refundAmount?: number };
        const refund = item.refundAmount ?? item.creditCost;
        const nonRefundable = Math.max(0, item.creditCost - refund);
        emitTransactionEvent({
          kind: 'CANCEL',
          amount: refund,
          nonRefundable,
          isFullRefund: nonRefundable === 0,
          skillTitle: item.skillTitle,
          memberName: activeMember.name
        });
      }
      return res !== null;
    },
    [activeMember, emitTransactionEvent, runMutation, workspaceToken]
  );

  const rateBooking = useCallback(
    async (bookingId: string, payload: RateBookingPayload): Promise<boolean> => {
      const res = await runMutation(
        () => apiClient.rateBooking(workspaceToken, bookingId, payload),
        'Thank you! Mentor rating published and offer average recalculated.'
      );
      return res !== null;
    },
    [runMutation, workspaceToken]
  );

  const createOffer = useCallback(
    async (payload: CreateOfferPayload): Promise<boolean> => {
      const res = await runMutation(
        () => apiClient.createOffer(workspaceToken, payload),
        'New skill offer published to the Skill Marketplace.'
      );
      return res !== null;
    },
    [runMutation, workspaceToken]
  );

  const toggleOfferStatus = useCallback(
    async (offerId: string, status: OfferStatus): Promise<boolean> => {
      if (!activeMember) return false;
      const res = await runMutation(
        () => apiClient.toggleOfferStatus(workspaceToken, offerId, activeMember.id, status),
        `Offer status updated to ${status}.`
      );
      return res !== null;
    },
    [activeMember, runMutation, workspaceToken]
  );

  const createSlot = useCallback(
    async (offerId: string, payload: CreateSlotPayload): Promise<boolean> => {
      const res = await runMutation(
        () => apiClient.createSlot(workspaceToken, offerId, payload),
        'New open teaching time slot added.'
      );
      return res !== null;
    },
    [runMutation, workspaceToken]
  );

  const deleteSlot = useCallback(
    async (slotId: string): Promise<boolean> => {
      if (!activeMember) return false;
      const res = await runMutation(
        () => apiClient.deleteSlot(workspaceToken, slotId, activeMember.id),
        'Open time slot removed.'
      );
      return res !== null;
    },
    [activeMember, runMutation, workspaceToken]
  );

  const resetWorkspace = useCallback(async (): Promise<boolean> => {
    const res = await runMutation(
      () => apiClient.resetWorkspace(workspaceToken),
      'Demo workspace reset to initial fictional seed state.',
      true
    );
    return res !== null;
  }, [runMutation, workspaceToken]);

  return {
    workspaceToken,
    workspace,
    version,
    activeMember,
    loading,
    mutating,
    loadError,
    notice,
    lastTransactionEvent,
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
