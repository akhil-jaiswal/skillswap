import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AppShell } from '../components/AppShell.tsx';
import { CreditTransferEffect } from '../components/CreditTransferEffect.tsx';
import { DemoGuideModal } from '../components/DemoGuideModal.tsx';
import { PageTransition } from '../components/MotionPrimitives.tsx';
import { StatusBanner } from '../components/StatusBanner.tsx';
import { TechnicalInfoModal } from '../components/TechnicalInfoModal.tsx';
import { CreditWallet } from '../features/CreditWallet.tsx';
import { DashboardHome } from '../features/DashboardHome.tsx';
import { MentorDesk } from '../features/MentorDesk.tsx';
import { MySessions } from '../features/MySessions.tsx';
import { SessionBookingHub } from '../features/SessionBookingHub.tsx';
import { SessionBookingModal } from '../features/SessionBookingModal.tsx';
import { SkillMarketplace } from '../features/SkillMarketplace.tsx';
import { GuidedWalkthrough } from '../features/swapbot/GuidedWalkthrough.tsx';
import { SwapBotWidget } from '../features/swapbot/SwapBotWidget.tsx';
import { useRouteTab } from '../hooks/useRouteTab.ts';
import { useTheme } from '../hooks/useTheme.ts';
import { useWorkspace } from '../hooks/useWorkspace.ts';
import type { Offer } from '../types/skillswap.ts';

function WorkspaceSkeleton() {
  return (
    <div className="space-y-5 animate-pulse" aria-label="Loading SkillSwap workspace">
      <div className="h-56 rounded-3xl ss-glass" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl ss-glass" />
        ))}
      </div>
      <div className="h-44 rounded-2xl ss-glass" />
    </div>
  );
}

export function SkillSwapPage() {
  const [activeTab, navigateTab] = useRouteTab();
  const { preference: themePreference, setTheme } = useTheme();
  const [bookingOffer, setBookingOffer] = useState<Offer | null>(null);
  const [demoGuideOpen, setDemoGuideOpen] = useState(false);
  const [techInfoOpen, setTechInfoOpen] = useState(false);
  const [walkthroughOpen, setWalkthroughOpen] = useState(false);
  const [introActive, setIntroActive] = useState(true);

  const {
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

  // First-load coordinated reveal runs once per page session, never replays on updates
  useEffect(() => {
    if (!workspace || !introActive) return;
    const timer = window.setTimeout(() => {
      setIntroActive(false);
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [introActive, workspace]);

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={(nextTab) => {
        if (introActive) setIntroActive(false);
        navigateTab(nextTab);
      }}
      workspace={workspace}
      members={workspace?.members ?? []}
      activeMember={activeMember}
      onSwitchMember={switchMember}
      workspaceToken={workspaceToken}
      onResetWorkspace={resetWorkspace}
      onReloadWorkspace={() => void reload()}
      mutating={mutating}
      themePreference={themePreference}
      onChangeTheme={setTheme}
      animateIntro={introActive}
      onOpenDemoGuide={() => setDemoGuideOpen(true)}
      onOpenTechInfo={() => setTechInfoOpen(true)}
      onStartWalkthrough={() => setWalkthroughOpen(true)}
    >
      <CreditTransferEffect event={lastTransactionEvent} />
      <StatusBanner notice={notice} onDismiss={clearNotice} />

      {loading && !workspace ? (
        <WorkspaceSkeleton />
      ) : loadError && !workspace ? (
        <div className="rounded-2xl ss-glass-elevated border border-[var(--ss-danger-border)] p-8 max-w-xl mx-auto text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--ss-danger-bg)] text-[var(--ss-danger)] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-bold">Unable to connect to SkillSwap API</h1>
            <p className="text-sm text-[var(--ss-ink-secondary)]">{loadError}</p>
          </div>
          <button
            type="button"
            onClick={() => void reload()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl ss-cta-glow text-sm font-bold cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry Connection</span>
          </button>
        </div>
      ) : workspace && activeMember ? (
        <>
          <PageTransition routeKey={activeTab}>
            {activeTab === 'dashboard' && (
              <DashboardHome
                workspace={workspace}
                activeMember={activeMember}
                animateIntro={introActive}
                onNavigateTab={navigateTab}
              />
            )}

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
          </PageTransition>

          <SessionBookingModal
            offer={bookingOffer}
            workspace={workspace}
            activeMember={activeMember}
            mutating={mutating}
            onClose={() => setBookingOffer(null)}
            onConfirmBooking={bookSession}
            onViewMySessions={() => navigateTab('sessions')}
          />
        </>
      ) : null}

      <DemoGuideModal open={demoGuideOpen} onClose={() => setDemoGuideOpen(false)} workspace={workspace} />

      <TechnicalInfoModal
        open={techInfoOpen}
        onClose={() => setTechInfoOpen(false)}
        workspace={workspace}
        workspaceToken={workspaceToken}
        workspaceVersion={version}
      />

      <GuidedWalkthrough
        open={walkthroughOpen}
        activeTab={activeTab}
        onNavigateTab={navigateTab}
        onClose={() => setWalkthroughOpen(false)}
      />

      <SwapBotWidget
        activeTab={activeTab}
        activeMember={activeMember}
        workspace={workspace}
        notice={notice}
        walkthroughOpen={walkthroughOpen}
        animateIntro={introActive}
        onStartWalkthrough={() => setWalkthroughOpen(true)}
        onNavigateTab={navigateTab}
        onOpenDemoGuide={() => setDemoGuideOpen(true)}
      />
    </AppShell>
  );
}
