import { motion } from 'framer-motion';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { AppShell } from '../components/AppShell.tsx';
import { DemoGuideModal } from '../components/DemoGuideModal.tsx';
import { SkillBotWidget } from '../components/SkillBotWidget.tsx';
import { StatusBanner } from '../components/StatusBanner.tsx';
import { CreditWallet } from '../features/CreditWallet.tsx';
import { DashboardHome } from '../features/DashboardHome.tsx';
import { MentorDesk } from '../features/MentorDesk.tsx';
import { MySessions } from '../features/MySessions.tsx';
import { SessionBookingHub } from '../features/SessionBookingHub.tsx';
import { SessionBookingModal } from '../features/SessionBookingModal.tsx';
import { SkillMarketplace } from '../features/SkillMarketplace.tsx';
import { useRouteTab } from '../hooks/useRouteTab.ts';
import { useTheme } from '../hooks/useTheme.ts';
import { useWorkspace } from '../hooks/useWorkspace.ts';
import type { Offer } from '../types/skillswap.ts';

function WorkspaceSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Loading SkillSwap workspace">
      <div className="h-56 rounded-3xl ss-glass border border-[var(--ss-border-subtle)]" />
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-24 rounded-2xl ss-glass border border-[var(--ss-border-subtle)]"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-64 rounded-2xl ss-glass border border-[var(--ss-border-subtle)]"
          />
        ))}
      </div>
    </div>
  );
}

export function SkillSwapPage() {
  const [activeTab, navigateTab] = useRouteTab();
  const { preference: themePreference, setTheme } = useTheme();
  const [bookingOffer, setBookingOffer] = useState<Offer | null>(null);
  const [demoGuideOpen, setDemoGuideOpen] = useState(false);
  const [marketplaceSearch, setMarketplaceSearch] = useState('');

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

  const handleHeaderSearchSubmit = (query: string) => {
    setMarketplaceSearch(query);
    navigateTab('marketplace');
  };

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={navigateTab}
      workspace={workspace}
      members={workspace?.members ?? []}
      activeMember={activeMember}
      onSwitchMember={switchMember}
      workspaceToken={workspaceToken}
      workspaceVersion={version}
      onResetWorkspace={resetWorkspace}
      onReloadWorkspace={() => void reload()}
      mutating={mutating}
      themePreference={themePreference}
      onChangeTheme={setTheme}
      onOpenDemoGuide={() => setDemoGuideOpen(true)}
      headerSearch={marketplaceSearch}
      onHeaderSearchChange={(val) => {
        setMarketplaceSearch(val);
        if (activeTab === 'dashboard' && val.trim().length > 0) {
          navigateTab('marketplace');
        }
      }}
      onHeaderSearchSubmit={handleHeaderSearchSubmit}
    >
      <StatusBanner notice={notice} onDismiss={clearNotice} />

      {loading && !workspace ? (
        <WorkspaceSkeleton />
      ) : loadError && !workspace ? (
        <div className="rounded-2xl ss-glass-elevated border border-[var(--ss-danger-border)] p-8 max-w-xl mx-auto text-center space-y-4 shadow-[var(--ss-shadow-card)]">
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
          <motion.div
            key={activeTab}
            initial={{ opacity: 0.96, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.14 }}
          >
            {activeTab === 'dashboard' && (
              <DashboardHome
                workspace={workspace}
                activeMember={activeMember}
                onNavigateTab={navigateTab}
                onOpenDemoGuide={() => setDemoGuideOpen(true)}
              />
            )}

            {activeTab === 'marketplace' && (
              <SkillMarketplace
                workspace={workspace}
                activeMember={activeMember}
                externalSearch={marketplaceSearch}
                onExternalSearchChange={setMarketplaceSearch}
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
          </motion.div>

          <SessionBookingModal
            offer={bookingOffer}
            workspace={workspace}
            activeMember={activeMember}
            mutating={mutating}
            onClose={() => setBookingOffer(null)}
            onConfirmBooking={bookSession}
            onViewMySessions={() => navigateTab('sessions')}
          />

          <DemoGuideModal
            open={demoGuideOpen}
            onClose={() => setDemoGuideOpen(false)}
            workspace={workspace}
          />

          <SkillBotWidget
            activeTab={activeTab}
            activeMember={activeMember}
            workspace={workspace}
            onNavigateTab={navigateTab}
            onOpenDemoGuide={() => setDemoGuideOpen(true)}
          />
        </>
      ) : null}
    </AppShell>
  );
}
