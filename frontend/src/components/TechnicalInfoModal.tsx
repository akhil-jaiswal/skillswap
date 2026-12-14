import { AnimatePresence, motion } from 'framer-motion';
import { Cpu, Database, ShieldCheck, X } from 'lucide-react';
import { useEffect } from 'react';
import { DATA_MODE } from '../services/apiClient.ts';
import type { WorkspaceState } from '../types/skillswap.ts';

interface TechnicalInfoModalProps {
  open: boolean;
  onClose: () => void;
  workspace: WorkspaceState | null;
  workspaceToken: string;
  workspaceVersion: number;
}

export function TechnicalInfoModal({
  open,
  onClose,
  workspace,
  workspaceToken,
  workspaceVersion
}: TechnicalInfoModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const issued = (workspace?.members.length ?? 6) * (workspace?.initialCreditsPerMember ?? 10);
  const walletTotal = workspace?.members.reduce((s, m) => s + m.availableCredits, 0) ?? 0;
  const heldTotal =
    workspace?.bookings
      .filter((b) => b.status === 'BOOKED')
      .reduce((s, b) => s + b.creditCost, 0) ?? 0;
  const reserve = workspace?.cancellationReserve ?? 0;

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[var(--ss-z-modal)] flex items-center justify-center p-4 bg-[#040914]/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tech-info-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="ss-glass-elevated w-full max-w-lg rounded-2xl border border-[var(--ss-border-strong)] shadow-[var(--ss-shadow-elevated)] overflow-hidden"
          >
            <div className="px-5 py-4 bg-[var(--ss-bg-surface-2)] border-b border-[var(--ss-border-subtle)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[var(--ss-accent-cyan)]" />
                <h2 id="tech-info-title" className="text-base font-extrabold text-[var(--ss-ink-primary)]">
                  About &amp; Technical Architecture
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close technical information"
                className="p-1.5 rounded-lg hover:bg-[var(--ss-bg-muted)] text-[var(--ss-ink-secondary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs sm:text-sm text-[var(--ss-ink-secondary)]">
              <div className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-3.5 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-[var(--ss-ink-primary)]">
                  <Database className="w-4 h-4 text-[var(--ss-accent-cyan)]" />
                  <span>
                    {DATA_MODE === 'static'
                      ? 'Browser Static Persistence (localStorage)'
                      : 'Authoritative Persistence (Server Mode)'}
                  </span>
                </div>
                <p className="text-xs leading-relaxed">
                  {DATA_MODE === 'static'
                    ? 'SkillSwap is running offline-first using the verified TypeScript domain engine and browser localStorage. Every workspace maintains its isolated snapshot, double-entry ledger, cancellation reserve, and member switching state locally.'
                    : 'SkillSwap runs against an Express + PostgreSQL transactional engine using row-level locks (SELECT ... FOR UPDATE). Every workspace keeps an isolated snapshot and ledger.'}
                </p>
                <div className="pt-1 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-[var(--ss-ink-muted)]">
                  <span>Workspace: {workspaceToken}</span>
                  <span>Version: v{workspaceVersion || 1}</span>
                  <span>Roll No: 2601010023</span>
                </div>
              </div>

              <div className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] p-3.5 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-[var(--ss-ink-primary)]">
                  <ShieldCheck className="w-4 h-4 text-[var(--ss-success)]" />
                  <span>Double-Entry Credit Conservation</span>
                </div>
                <p className="text-xs font-mono text-[var(--ss-ink-primary)] tabular-nums">
                  Issued ({issued}) = Wallets ({walletTotal}) + Held ({heldTotal}) + Reserve ({reserve})
                </p>
                <p className="text-xs">
                  SwapBot character physics, chat NLU, motion primitives, and the 12-step guided
                  walkthrough run 100% client-side in the browser with zero external AI calls.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
