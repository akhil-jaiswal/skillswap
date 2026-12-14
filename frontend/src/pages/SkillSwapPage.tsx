import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { AppShell } from '../components/AppShell.tsx';
import { StatusBanner } from '../components/StatusBanner.tsx';
import { CreditWallet } from '../features/CreditWallet.tsx';
import { MentorDesk } from '../features/MentorDesk.tsx';
import { MySessions } from '../features/MySessions.tsx';
import { SessionBookingHub } from '../features/SessionBookingHub.tsx';
import { SessionBookingModal } from '../features/SessionBookingModal.tsx';
import { SkillMarketplace } from '../features/SkillMarketplace.tsx';
import { useRouteTab } from '../hooks/useRouteTab.ts';
import { useWorkspace } from '../hooks/useWorkspace.ts';
import type { Offer } from '../types/skillswap.ts';

export function SkillSwapPage() {
  const [activeTab, navigateTab] = useRouteTab();
  const [bookingOffer, setBookingOffer] = useState<Offer | null>(null);

  const {
    workspaceToken,
    workspace,
    version,
    activeMember,
    loading,
    mutating,
    loadError,
    notice,
    clearNotice,
    reload,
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
  } = useWorkspace();

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={navigateTab}
      members={workspace?.members ?? []}
      activeMember={activeMember}
      onSwitchMember={switchMember}
      workspaceToken={workspaceToken}
      workspaceVersion={version}
      onResetWorkspace={() => void resetWorkspace()}
      onReloadWorkspace={() => void reload()}
      mutating={mutating}
    >
      <StatusBanner notice={notice} onDismiss={clearNotice} />

      {loading && !workspace ? (
        <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-12 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[var(--ss-brand-primary)]" />
          <p className="text-sm font-semibold text-[var(--ss-ink-secondary)]">
            Initializing your isolated SkillSwap workspace...
          </p>
        </div>
      ) : loadError && !workspace ? (
        <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-red-200 p-8 max-w-xl mx-auto text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-700 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-bold">Unable to connect to SkillSwap API</h1>
            <p className="text-sm text-[var(--ss-ink-secondary)]">{loadError}</p>
          </div>
          <button
            type="button"
            onClick={() => void reload()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--ss-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--ss-brand-primary-hover)] cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry Connection</span>
          </button>
        </div>
      ) : workspace && activeMember ? (
        <>
          {activeTab === 'marketplace' && (
            <SkillMarketplace
              workspace={workspace}
              activeMember={activeMember}
              onSelectOfferToBook={(offer) => setBookingOffer(offer)}
              onNavigateToMentorDesk={() => navigateTab('mentor')}
            />
          )}

          {activeTab === 'booking' && (
            <SessionBookingHub
              workspace={workspace}
              activeMember={activeMember}
              mutating={mutating}
              onConfirmBooking={bookSession}
              onNavigateToSessions={() => navigateTab('sessions')}
            />
          )}

          {activeTab === 'wallet' && (
            <CreditWallet workspace={workspace} activeMember={activeMember} />
          )}

          {activeTab === 'sessions' && (
            <MySessions
              workspace={workspace}
              activeMember={activeMember}
              mutating={mutating}
              onCompleteBooking={completeBooking}
              onCancelBooking={cancelBooking}
              onRateBooking={rateBooking}
            />
          )}

          {activeTab === 'mentor' && (
            <MentorDesk
              workspace={workspace}
              activeMember={activeMember}
              mutating={mutating}
              onCreateOffer={createOffer}
              onToggleOfferStatus={toggleOfferStatus}
              onCreateSlot={createSlot}
              onDeleteSlot={deleteSlot}
              onCompleteBooking={completeBooking}
            />
          )}

          <SessionBookingModal
            offer={bookingOffer}
            workspace={workspace}
            activeMember={activeMember}
            mutating={mutating}
            onClose={() => setBookingOffer(null)}
            onConfirmBooking={bookSession}
          />
        </>
      ) : null}
    </AppShell>
  );
}
