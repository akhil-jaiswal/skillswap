import { ArrowDownLeft, ArrowUpRight, Coins, Lock, ShieldCheck, Wallet } from 'lucide-react';
import type { LedgerEntryType, Member, WorkspaceState } from '../types/skillswap.ts';
import { formatTimestamp } from './formatters.ts';

interface CreditWalletProps {
  workspace: WorkspaceState;
  activeMember: Member;
}

const ENTRY_LABELS: Record<LedgerEntryType, { label: string; badgeClass: string }> = {
  SEED_GRANT: {
    label: 'Seed Grant',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200'
  },
  BOOKING_ESCROW: {
    label: 'Escrow Lock',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200'
  },
  BOOKING_RELEASE: {
    label: 'Escrow Settled',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200'
  },
  BOOKING_REFUND: {
    label: 'Booking Refund',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200'
  },
  MENTOR_EARNING: {
    label: 'Mentor Earning',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200'
  }
};

export function CreditWallet({ workspace, activeMember }: CreditWalletProps) {
  const memberEntries = workspace.ledgerEntries.filter(
    (entry) => entry.memberId === activeMember.id
  );

  const totalEarned = memberEntries
    .filter((entry) => entry.type === 'MENTOR_EARNING')
    .reduce((sum, entry) => sum + entry.amount, 0);

  const totalNetSpent = memberEntries
    .filter((entry) => entry.type === 'BOOKING_ESCROW' || entry.type === 'BOOKING_REFUND')
    .reduce((sum, entry) => sum + entry.amount, 0);

  return (
    <section aria-labelledby="wallet-heading" className="space-y-6">
      <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-6 shadow-[var(--ss-shadow-card)] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ss-credit-gold)] bg-[var(--ss-bg-amber-soft)] px-3 py-1 rounded-full">
            <Wallet className="w-3.5 h-3.5" />
            <span>Credit Wallet</span>
          </div>
          <h1 id="wallet-heading" className="text-2xl font-extrabold tracking-tight">
            {activeMember.name} — Time-Credit Ledger
          </h1>
          <p className="text-sm text-[var(--ss-ink-secondary)]">
            Knowledge is the new currency. All balances and escrow settlements are enforced
            atomically by the PostgreSQL domain engine.
          </p>
        </div>

        <div className="rounded-xl bg-[var(--ss-bg-accent-soft)] border border-teal-200 px-4 py-3 text-xs text-[var(--ss-brand-primary)] max-w-xs flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Escrowed credits stay reserved until session completion (released to mentor) or
            cancellation (refunded automatically).
          </span>
        </div>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-5 shadow-[var(--ss-shadow-card)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ss-ink-muted)]">
            <span>Available Credits</span>
            <Coins className="w-4 h-4 text-[var(--ss-brand-primary)]" />
          </div>
          <div className="mt-2 text-3xl font-extrabold tabular-nums text-[var(--ss-brand-primary)]">
            {activeMember.availableCredits}
          </div>
          <p className="mt-1 text-xs text-[var(--ss-ink-secondary)]">Ready to book sessions</p>
        </div>

        <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-5 shadow-[var(--ss-shadow-card)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ss-ink-muted)]">
            <span>In Escrow</span>
            <Lock className="w-4 h-4 text-[var(--ss-credit-gold)]" />
          </div>
          <div className="mt-2 text-3xl font-extrabold tabular-nums text-[var(--ss-credit-gold)]">
            {activeMember.escrowCredits}
          </div>
          <p className="mt-1 text-xs text-[var(--ss-ink-secondary)]">
            Locked in confirmed sessions
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-5 shadow-[var(--ss-shadow-card)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ss-ink-muted)]">
            <span>Earned as Mentor</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-3xl font-extrabold tabular-nums text-emerald-700">
            +{totalEarned}
          </div>
          <p className="mt-1 text-xs text-[var(--ss-ink-secondary)]">Released from completed talks</p>
        </div>

        <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-5 shadow-[var(--ss-shadow-card)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ss-ink-muted)]">
            <span>Net Learner Spend</span>
            <ArrowUpRight className="w-4 h-4 text-slate-600" />
          </div>
          <div className="mt-2 text-3xl font-extrabold tabular-nums">
            {Math.abs(totalNetSpent)}
          </div>
          <p className="mt-1 text-xs text-[var(--ss-ink-secondary)]">
            Credits invested in learning
          </p>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] shadow-[var(--ss-shadow-card)] overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--ss-border-subtle)] flex items-center justify-between">
          <h2 className="text-base font-bold">Immutable Credit Ledger</h2>
          <span className="text-xs font-mono text-[var(--ss-ink-muted)]">
            {memberEntries.length} entries
          </span>
        </div>

        {memberEntries.length === 0 ? (
          <p className="p-6 text-sm text-[var(--ss-ink-secondary)]">No ledger activity yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[var(--ss-bg-muted)] text-xs font-semibold uppercase tracking-wider text-[var(--ss-ink-muted)]">
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Delta</th>
                  <th className="py-3 px-4 text-right">Balance</th>
                  <th className="py-3 px-4 text-right">Escrow</th>
                  <th className="py-3 px-4 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ss-border-subtle)]">
                {memberEntries.map((entry) => {
                  const badge = ENTRY_LABELS[entry.type];
                  return (
                    <tr key={entry.id} className="hover:bg-[var(--ss-bg-canvas)]/70">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full border ${badge.badgeClass}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[var(--ss-ink-primary)]">
                        <div>{entry.description}</div>
                        {entry.bookingId && (
                          <div className="text-xs font-mono text-[var(--ss-ink-muted)]">
                            Ref: {entry.bookingId}
                          </div>
                        )}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-bold tabular-nums whitespace-nowrap ${
                          entry.amount > 0
                            ? 'text-emerald-700'
                            : entry.amount < 0
                              ? 'text-amber-700'
                              : 'text-[var(--ss-ink-muted)]'
                        }`}
                      >
                        {entry.amount > 0 ? `+${entry.amount}` : entry.amount}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums">
                        {entry.balanceAfter}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-[var(--ss-ink-muted)]">
                        {entry.escrowAfter}
                      </td>
                      <td className="py-3 px-4 text-right text-xs text-[var(--ss-ink-muted)] whitespace-nowrap">
                        {formatTimestamp(entry.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
