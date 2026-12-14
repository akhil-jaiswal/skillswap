import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import type { NoticeBanner } from '../hooks/useWorkspace.ts';

interface StatusBannerProps {
  notice: NoticeBanner | null;
  onDismiss: () => void;
}

export function StatusBanner({ notice, onDismiss }: StatusBannerProps) {
  return (
    <AnimatePresence mode="wait">
      {notice && (
        <motion.div
          key={notice.id}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.14 }}
          role="status"
          aria-live="polite"
          className={`ss-glass mb-5 rounded-xl border px-4 py-3 flex items-center justify-between gap-3 shadow-[var(--ss-shadow-card)] ${
            notice.tone === 'success'
              ? 'bg-[var(--ss-success-bg)] border-[var(--ss-success-border)] text-[var(--ss-ink-primary)]'
              : 'bg-[var(--ss-danger-bg)] border-[var(--ss-danger-border)] text-[var(--ss-danger)]'
          }`}
        >
          <div className="flex items-center gap-2.5 text-sm font-medium">
            {notice.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-[var(--ss-success)] shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-[var(--ss-danger)] shrink-0" />
            )}
            <span>{notice.message}</span>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="p-1 rounded-md hover:bg-black/5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
