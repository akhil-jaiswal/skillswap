import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Compass, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { ModuleTab } from '../../types/skillswap.ts';
import { useMotionPreferences } from '../../components/MotionPrimitives.tsx';
import { WALKTHROUGH_STEPS } from './walkthroughSteps.ts';

interface GuidedWalkthroughProps {
  open: boolean;
  activeTab: ModuleTab;
  onNavigateTab: (tab: ModuleTab) => void;
  onClose: () => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
  usedFallback: boolean;
}

export function GuidedWalkthrough({
  open,
  activeTab,
  onNavigateTab,
  onClose
}: GuidedWalkthroughProps) {
  const { reducedMotion } = useMotionPreferences();
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<SpotlightRect | null>(null);

  const currentStep = WALKTHROUGH_STEPS[stepIndex] ?? WALKTHROUGH_STEPS[0]!;

  useEffect(() => {
    if (!open) {
      setStepIndex(0);
      setRect(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, open]);

  // Ensure route tab matches active walkthrough step
  useEffect(() => {
    if (!open) return;
    if (activeTab !== currentStep.tab) {
      onNavigateTab(currentStep.tab);
    }
  }, [activeTab, currentStep.tab, onNavigateTab, open]);

  // Measure target element cleanly after tab render + resize/scroll
  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    let attempts = 0;

    const measure = () => {
      if (cancelled) return false;
      const primary = document.querySelector<HTMLElement>(currentStep.targetSelector);
      const fallback =
        !primary && currentStep.fallbackSelector
          ? document.querySelector<HTMLElement>(currentStep.fallbackSelector)
          : null;
      const el = primary ?? fallback;

      if (!el) return false;

      el.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
        behavior: reducedMotion ? 'auto' : 'smooth'
      });

      const box = el.getBoundingClientRect();
      if (box.width === 0 && box.height === 0) return false;

      const pad = 6;
      setRect({
        top: Math.max(8, box.top - pad),
        left: Math.max(8, box.left - pad),
        width: Math.min(window.innerWidth - 16, box.width + pad * 2),
        height: box.height + pad * 2,
        usedFallback: !primary && Boolean(fallback)
      });
      return true;
    };

    setRect(null);
    measure();

    const interval = window.setInterval(() => {
      attempts += 1;
      if (measure() || attempts >= 12) {
        window.clearInterval(interval);
      }
    }, 60);

    const onViewportChange = () => {
      measure();
    };
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [currentStep, open, reducedMotion, stepIndex]);

  const tooltipPosition = useMemo(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const width = Math.min(380, vw - 24);

    if (!rect || vw < 640) {
      return {
        width,
        left: Math.max(12, Math.round((vw - width) / 2)),
        top: undefined as number | undefined,
        bottom: vw < 640 ? 84 : undefined
      };
    }

    const spaceBelow = vh - (rect.top + rect.height);
    const placeBelow = spaceBelow >= 230 || rect.top < 220;
    const top = placeBelow
      ? Math.min(vh - 240, rect.top + rect.height + 14)
      : Math.max(16, rect.top - 220);

    const rawLeft = rect.left + rect.width / 2 - width / 2;
    const left = Math.max(12, Math.min(vw - width - 12, rawLeft));

    return { width, left, top, bottom: undefined as number | undefined };
  }, [rect]);

  const progressPct = ((stepIndex + 1) / WALKTHROUGH_STEPS.length) * 100;

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[var(--ss-z-walkthrough)] pointer-events-auto"
          role="dialog"
          aria-modal="true"
          aria-label="SwapBot Interactive Guided Walkthrough"
          data-testid="walkthrough-overlay"
        >
          {/* Dimmed backdrop + Spotlight cut */}
          {rect ? (
            <div
              aria-hidden="true"
              className="fixed rounded-2xl pointer-events-none transition-all duration-200 border-2 border-[#55E5DF]"
              style={{
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
                boxShadow:
                  '0 0 0 9999px rgba(4, 9, 20, 0.74), 0 0 28px rgba(85, 229, 223, 0.45)'
              }}
            />
          ) : (
            <div aria-hidden="true" className="fixed inset-0 bg-[#040914]/75 backdrop-blur-xs" />
          )}

          {/* Contextual Tooltip Card */}
          <motion.div
            key={currentStep.id}
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            data-testid="walkthrough-tooltip"
            style={{
              width: tooltipPosition.width,
              left: tooltipPosition.left,
              top: tooltipPosition.top,
              bottom: tooltipPosition.bottom ?? (tooltipPosition.top === undefined ? 24 : undefined)
            }}
            className="fixed rounded-2xl ss-glass-elevated border border-[var(--ss-border-strong)] p-5 shadow-[var(--ss-shadow-elevated)] space-y-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ss-accent-cyan)]">
                  <Compass className="w-3.5 h-3.5" />
                  <span data-testid="walkthrough-progress">
                    Step {currentStep.stepNumber} of {WALKTHROUGH_STEPS.length}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-[var(--ss-ink-primary)]">
                  {currentStep.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close guided tour"
                className="p-1.5 rounded-lg hover:bg-[var(--ss-bg-muted)] text-[var(--ss-ink-secondary)] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="w-full h-1.5 rounded-full bg-[var(--ss-bg-muted)] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#2DD4BF] to-[#55E5DF] transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <p className="text-xs sm:text-sm text-[var(--ss-ink-secondary)] leading-relaxed">
              {currentStep.description}
            </p>

            {(rect?.usedFallback || !rect) && currentStep.fallbackNote && (
              <p className="text-[11px] text-[var(--ss-warning)] bg-[var(--ss-warning-bg)] border border-[var(--ss-warning-border)] rounded-xl px-3 py-2">
                {currentStep.fallbackNote}
              </p>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="text-xs font-semibold text-[var(--ss-ink-secondary)] hover:text-[var(--ss-ink-primary)] cursor-pointer"
              >
                Skip
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={stepIndex === 0}
                  onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] text-xs font-semibold text-[var(--ss-ink-primary)] hover:border-[var(--ss-border-strong)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>

                {stepIndex < WALKTHROUGH_STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setStepIndex((i) => Math.min(WALKTHROUGH_STEPS.length - 1, i + 1))
                    }
                    className="ss-cta-glow inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="ss-cta-glow inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    <span>Finish Tour</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
