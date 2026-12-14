import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Coins,
  Download,
  Lock,
  RotateCcw,
  ShieldCheck
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AnimatedNumber, useMotionPreferences } from '../components/MotionPrimitives.tsx';
import type { LedgerEntryType, Member, WorkspaceState } from '../types/skillswap.ts';
import { buildMemberLedgerCsv, downloadCsvFile } from './csvExport.ts';
import { formatTimestamp } from './formatters.ts';

interface CreditWalletProps {
  workspace: WorkspaceState;
  activeMember: Member;
}

type LedgerFilter = 'ALL' | LedgerEntryType;

const ENTRY_CONFIG: Record<
  LedgerEntryType,
  { label: string; badgeClass: string; icon: typeof ArrowUpRight; iconBg: string }
> = {
  BOOKING: {
    label: 'Booking',
    badgeClass:
      'bg-[var(--ss-warning-bg)] text-[var(--ss-warning)] border-[var(--ss-warning-border)]',
    icon: ArrowUpRight,
    iconBg: 'bg-[var(--ss-warning-bg)] text-[var(--ss-warning)]'
  },
  REFUND: {
    label: 'Refund',
    badgeClass:
      'bg-[var(--ss-pending-bg)] text-[var(--ss-pending)] border-[var(--ss-pending-border)]',
    icon: RotateCcw,
    iconBg: 'bg-[var(--ss-pending-bg)] text-[var(--ss-pending)]'
  },
  EARNING: {
    label: 'Earning',
    badgeClass:
      'bg-[var(--ss-success-bg)] text-[var(--ss-success)] border-[var(--ss-success-border)]',
    icon: ArrowDownLeft,
    iconBg: 'bg-[var(--ss-success-bg)] text-[var(--ss-success)]'
  }
};

export function CreditWallet({ workspace, activeMember }: CreditWalletProps) {
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>('ALL');
  const [explainIntegrity, setExplainIntegrity] = useState(false);
  const { reducedMotion } = useMotionPreferences();

  const memberEntries = useMemo(
    () => workspace.ledgerEntries.filter((entry) => entry.memberId === activeMember.id),
    [activeMember.id, workspace.ledgerEntries]
  );

  const filteredEntries = useMemo(() => {
    if (ledgerFilter === 'ALL') return memberEntries;
    return memberEntries.filter((entry) => entry.type === ledgerFilter);
  }, [ledgerFilter, memberEntries]);

  const creditsEarned = useMemo(
    () =>
      memberEntries
        .filter((entry) => entry.type === 'EARNING')
        .reduce((sum, entry) => sum + entry.amount, 0),
    [memberEntries]
  );

  const creditsSpent = useMemo(
    () =>
      Math.abs(
        memberEntries
          .filter((entry) => entry.type === 'BOOKING')
          .reduce((sum, entry) => sum + entry.amount, 0)
      ),
    [memberEntries]
  );

  const creditsRefunded = useMemo(
    () =>
      memberEntries
        .filter((entry) => entry.type === 'REFUND')
        .reduce((sum, entry) => sum + entry.amount, 0),
    [memberEntries]
  );

  const workspaceWalletTotal = workspace.members.reduce(
    (sum, member) => sum + member.availableCredits,
    0
  );
  const workspaceHeldTotal = workspace.bookings
    .filter((booking) => booking.status === 'BOOKED')
    .reduce((sum, booking) => sum + booking.creditCost, 0);
  const workspaceIssuedTotal = workspace.members.length * workspace.initialCreditsPerMember;
  const accountingDifference =
    workspaceWalletTotal + workspaceHeldTotal + workspace.cancellationReserve - workspaceIssuedTotal;
  const isReconciled = accountingDifference === 0;

  const walletPct =
    workspaceIssuedTotal > 0 ? (workspaceWalletTotal / workspaceIssuedTotal) * 100 : 0;
  const heldPct = workspaceIssuedTotal > 0 ? (workspaceHeldTotal / workspaceIssuedTotal) * 100 : 0;
  const reservePct =
    workspaceIssuedTotal > 0 ? (workspace.cancellationReserve / workspaceIssuedTotal) * 100 : 0;

  const handleExportCsv = () => {
    const csv = buildMemberLedgerCsv(memberEntries, activeMember.name);
    const slug = activeMember.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadCsvFile(`skillswap-ledger-${slug}.csv`, csv);
  };

  return (
    <section aria-labelledby="wallet-heading" className="space-y-6">
      {/* Compact Page Header */}
      <div>
        <h1
          id="wallet-heading"
          data-testid="wallet-heading"
          className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ss-ink-primary)]"
        >
          Time-Credit Wallet
        </h1>
        <p className="text-sm text-[var(--ss-ink-secondary)]">
          Balances always equal {workspace.initialCreditsPerMember} starting credits plus persisted
          ledger entries.
        </p>
      </div>

      {/* Signature Wallet Card + CreditGuard Side-by-Side on Large Displays */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div
          data-testid="wallet-balance-card"
          className="lg:col-span-5 rounded-2xl text-white p-6 border border-[var(--ss-border-strong)] shadow-[var(--ss-shadow-card)] flex flex-col justify-between gap-5"
          style={{ background: 'var(--ss-wallet-card-bg)' }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#55E5DF]">
                Time-Credit Account
              </div>
              <div className="text-lg font-bold font-display">{activeMember.name}</div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-semibold text-[#55E5DF] whitespace-nowrap shrink-0">
              <Coins className="w-3.5 h-3.5 text-[#F2C66D]" />
              Time Credits
            </span>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4 pt-3 border-t border-white/15">
            <div>
              <div className="text-xs text-[#A8C0D6]">Available Credits</div>
              <div
                data-testid="wallet-available-balance"
                className="text-4xl font-extrabold tabular-nums font-display tracking-tight text-white"
              >
                <AnimatedNumber value={activeMember.availableCredits} />
              </div>
            </div>

            <div className="rounded-xl bg-[#080F1D]/55 border border-[#55E5DF]/25 px-4 py-2 text-right">
              <div className="text-[11px] text-[#A8C0D6] flex items-center justify-end gap-1">
                <Lock className="w-3 h-3 text-[#F2C66D]" />
                <span>Held Credits</span>
              </div>
              <div
                data-testid="wallet-held-balance"
                className="text-xl font-extrabold tabular-nums text-[#F2C66D]"
              >
                <AnimatedNumber value={activeMember.escrowCredits} />
              </div>
            </div>
          </div>

          {/* Compact Credit Breakdown Sub-Row */}
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10 text-xs tabular-nums">
            <div>
              <div className="text-[#A8C0D6]">Earned</div>
              <div data-testid="wallet-metric-earned" className="font-bold text-[#4CE07B]">
                +{creditsEarned}
              </div>
            </div>
            <div>
              <div className="text-[#A8C0D6]">Spent</div>
              <div data-testid="wallet-metric-spent" className="font-bold text-white">
                {creditsSpent}
              </div>
            </div>
            <div>
              <div className="text-[#A8C0D6]">Refunded</div>
              <div data-testid="wallet-metric-refunded" className="font-bold text-[#7DD3FC]">
                {creditsRefunded}
              </div>
            </div>
          </div>
        </div>

        {/* CreditGuard: Animated Segmented Distribution */}
        <div
          data-testid="creditguard-panel"
          className="lg:col-span-7 rounded-2xl ss-glass-elevated p-5 sm:p-6 flex flex-col justify-between gap-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-[var(--ss-bg-accent-soft)] text-[var(--ss-accent-cyan)]">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-[var(--ss-ink-primary)]">
                  CreditGuard · Conservation
                </h2>
                <p className="text-xs text-[var(--ss-ink-secondary)] tabular-nums">
                  Difference: {accountingDifference === 0 ? '0' : accountingDifference} · Issued{' '}
                  {workspaceIssuedTotal} = Wallets {workspaceWalletTotal} + Held{' '}
                  {workspaceHeldTotal} + Reserve {workspace.cancellationReserve}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isReconciled ? (
                <span
                  data-testid="wallet-integrity-status"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ss-success-bg)] border border-[var(--ss-success-border)] text-[var(--ss-success)] px-3 py-1 text-xs font-bold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  All credits accounted for.
                </span>
              ) : (
                <span
                  data-testid="wallet-integrity-status"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ss-danger-bg)] border border-[var(--ss-danger-border)] text-[var(--ss-danger)] px-3 py-1 text-xs font-bold"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Discrepancy ({accountingDifference > 0 ? '+' : ''}
                  {accountingDifference})
                </span>
              )}

              <button
                type="button"
                onClick={() => setExplainIntegrity((prev) => !prev)}
                aria-expanded={explainIntegrity}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] px-2.5 py-1 text-xs font-semibold text-[var(--ss-ink-primary)] cursor-pointer"
              >
                <span>Formula</span>
                {explainIntegrity ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {explainIntegrity && (
            <div className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-3 text-xs text-[var(--ss-ink-secondary)] leading-relaxed">
              Total workspace credits stay conserved across every mutation:{' '}
              <code>Issued (members × 10) = Wallets + Held Escrow + Cancellation Reserve</code>.
              Late cancellations route non-refundable amounts into Reserve cleanly.
            </div>
          )}

          {/* Animated Segmented Distribution Bar */}
          <div className="space-y-2">
            <div
              role="img"
              aria-label={`Credit distribution out of ${workspaceIssuedTotal} issued: ${workspaceWalletTotal} available in wallets, ${workspaceHeldTotal} held in escrow, ${workspace.cancellationReserve} in cancellation reserve`}
              data-testid="creditguard-bar"
              className="w-full h-4 rounded-full bg-[var(--ss-bg-surface-2)] overflow-hidden flex border border-[var(--ss-border-subtle)]"
            >
              <motion.div
                className="h-full bg-[#2DD4BF]"
                initial={false}
                animate={{ width: `${Math.max(0, Math.min(100, walletPct))}%` }}
                transition={{ duration: reducedMotion ? 0 : 0.3, ease: 'easeOut' }}
                title={`Member Wallets: ${workspaceWalletTotal}`}
              />
              <motion.div
                className="h-full bg-[#F2C66D]"
                initial={false}
                animate={{ width: `${Math.max(0, Math.min(100, heldPct))}%` }}
                transition={{ duration: reducedMotion ? 0 : 0.3, ease: 'easeOut' }}
                title={`Held Booking Credits: ${workspaceHeldTotal}`}
              />
              <motion.div
                className="h-full bg-[#818CF8]"
                initial={false}
                animate={{ width: `${Math.max(0, Math.min(100, reservePct))}%` }}
                transition={{ duration: reducedMotion ? 0 : 0.3, ease: 'easeOut' }}
                title={`Cancellation Reserve: ${workspace.cancellationReserve}`}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs tabular-nums">
              <div className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-2.5">
                <div className="text-[var(--ss-ink-muted)]">Issued</div>
                <div className="text-base font-extrabold text-[var(--ss-ink-primary)]">
                  {workspaceIssuedTotal}
                </div>
              </div>
              <div className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-2.5">
                <div className="flex items-center gap-1 text-[var(--ss-ink-muted)]">
                  <span className="w-2 h-2 rounded-full bg-[#2DD4BF]" />
                  <span>Wallets</span>
                </div>
                <div className="text-base font-extrabold text-[var(--ss-accent-cyan)]">
                  {workspaceWalletTotal}
                </div>
              </div>
              <div className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-2.5">
                <div className="flex items-center gap-1 text-[var(--ss-ink-muted)]">
                  <span className="w-2 h-2 rounded-full bg-[#F2C66D]" />
                  <span>Held</span>
                </div>
                <div className="text-base font-extrabold text-[var(--ss-credit-gold-ink)]">
                  {workspaceHeldTotal}
                </div>
              </div>
              <div className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-2.5">
                <div className="flex items-center gap-1 text-[var(--ss-ink-muted)]">
                  <span className="w-2 h-2 rounded-full bg-[#818CF8]" />
                  <span>Reserve</span>
                </div>
                <div className="text-base font-extrabold text-[var(--ss-accent-violet)]">
                  {workspace.cancellationReserve}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Transaction History + CSV Export */}
      <div className="rounded-2xl ss-glass-elevated border border-[var(--ss-border-subtle)] shadow-[var(--ss-shadow-card)] overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--ss-border-subtle)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">Transaction History</h2>
            <p className="text-xs text-[var(--ss-ink-secondary)]">
              {filteredEntries.length} of {memberEntries.length} ledger entries shown
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter ledger entries">
              {(['ALL', 'BOOKING', 'REFUND', 'EARNING'] as LedgerFilter[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setLedgerFilter(type)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                    ledgerFilter === type
                      ? 'ss-cta-glow border-transparent'
                      : 'bg-[var(--ss-bg-canvas)] text-[var(--ss-ink-secondary)] border-[var(--ss-border-subtle)] hover:text-[var(--ss-ink-primary)]'
                  }`}
                >
                  {type === 'ALL' ? 'All' : ENTRY_CONFIG[type].label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[var(--ss-border-strong)] bg-[var(--ss-bg-accent-soft)] hover:bg-[var(--ss-bg-lime-soft)] text-xs font-bold text-[var(--ss-accent-cyan)] transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <p className="p-6 text-sm text-[var(--ss-ink-secondary)]">
            {memberEntries.length === 0
              ? `No booking, refund, or earning transactions yet. Initial balance is ${workspace.initialCreditsPerMember} credits.`
              : 'No transactions match this filter.'}
          </p>
        ) : (
          <div className="divide-y divide-[var(--ss-border-subtle)]">
            {filteredEntries.map((entry) => {
              const cfg = ENTRY_CONFIG[entry.type];
              const Icon = cfg.icon;
              return (
                <div
                  key={entry.id}
                  data-testid={`ledger-row-${entry.id}`}
                  className="px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-[var(--ss-bg-muted)]/40 transition"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className={`p-2 rounded-xl shrink-0 mt-0.5 ${cfg.iconBg}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${cfg.badgeClass}`}
                        >
                          {cfg.label}
                        </span>
                        <span className="text-sm font-semibold text-[var(--ss-ink-primary)]">
                          {entry.description}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-[var(--ss-ink-muted)] truncate">
                        Txn: {entry.id} · Ref: {entry.bookingId} · {formatTimestamp(entry.createdAt)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-11 sm:pl-0">
                    <div className="text-right">
                      <div
                        className={`text-base font-extrabold tabular-nums ${
                          entry.amount > 0
                            ? 'text-[var(--ss-success)]'
                            : entry.amount < 0
                              ? 'text-[var(--ss-warning)]'
                              : 'text-[var(--ss-ink-secondary)]'
                        }`}
                      >
                        {entry.amount > 0 ? `+${entry.amount}` : entry.amount} cr
                      </div>
                      <div className="text-[11px] text-[var(--ss-ink-secondary)] tabular-nums">
                        Bal: {entry.balanceAfter} · Held: {entry.escrowAfter}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
