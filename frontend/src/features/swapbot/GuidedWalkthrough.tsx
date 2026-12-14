import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Compass, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useMotionPreferences } from '../../components/MotionPrimitives.tsx';
import type { ModuleTab } from '../../types/skillswap.ts';
import { SwapBotAvatar } from './SwapBotAvatar.tsx';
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

  useEffect(() => {
    if (!open) return;
    if (activeTab !== currentStep.tab) {
      onNavigateTab(currentStep.tab);
    }
  }, [activeTab, currentStep.tab, onNavigateTab, open]);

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

  const dockLayout = useMemo(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const width = Math.min(410, vw - 24);
    const estHeight = 235;

    if (!rect || vw < 640) {
      return {
        width,
        x: Math.max(12, Math.round((vw - width) / 2)),
        y: vw < 640 ? Math.max(16, vh - estHeight - 82) : Math.max(16, vh - estHeight - 24),
        pointing: 'up' as const
      };
    }

    const spaceBelow = vh - (rect.top + rect.height);
    const placeBelow = spaceBelow >= estHeight + 20 || rect.top < 240;
    const y = placeBelow
      ? Math.min(vh - estHeight - 16, rect.top + rect.height + 16)
      : Math.max(16, rect.top - estHeight - 16);

    const rawX = rect.left + rect.width / 2 - width / 2;
    const x = Math.max(16, Math.min(vw - width - 16, rawX));

    return {
      width,
      x,
      y,
      pointing: rect.left + rect.width / 2 < x + width / 2 ? ('left' as const) : ('right' as const)
    };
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
          {/* Dimmed Backdrop + Spotlight Highlight Ring */}
          {rect ? (
            <div
              aria-hidden="true"
              className="fixed rounded-2xl pointer-events-none transition-all duration-250 border-2 border-[#55E5DF]"
              style={{
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
                boxShadow:
                  '0 0 0 9999px rgba(4, 9, 20, 0.72), 0 0 32px rgba(85, 229, 223, 0.48)'
              }}
            />
          ) : (
            <div aria-hidden="true" className="fixed inset-0 bg-[#040914]/75 backdrop-blur-xs" />
          )}

          {/* Traveling SwapBot + Contextual Speech Bubble via Spring Transform */}
          <motion.div
            initial={
              reducedMotion
                ? false
                : { x: dockLayout.x, y: dockLayout.y, opacity: 0, scale: 0.96 }
            }
            animate={{ x: dockLayout.x, y: dockLayout.y, opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 250, damping: 24, mass: 0.9 }
            }
            data-testid="walkthrough-tooltip"
            style={{ width: dockLayout.width, top: 0, left: 0 }}
            className="fixed rounded-2xl ss-glass-elevated border border-[var(--ss-border-strong)] p-4 sm:p-5 shadow-[var(--ss-shadow-elevated)] space-y-3"
          >
            <div className="flex items-start gap-3">
              {/* Traveling Animated Robot Guide */}
              <motion.div
                layoutId={reducedMotion ? undefined : 'swapbot-character'}
                className="shrink-0"
                data-testid="walkthrough-robot"
              >
                <SwapBotAvatar
                  expression="GUIDING"
                  size={58}
                  enableTracking={false}
                  pointing={dockLayout.pointing === 'left' ? 'left' : 'right'}
                />
              </motion.div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[var(--ss-accent-cyan)]">
                      <Compass className="w-3 h-3" />
                      <span data-testid="walkthrough-progress">
                        Step {currentStep.stepNumber} of {WALKTHROUGH_STEPS.length}
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-extrabold text-[var(--ss-ink-primary)] leading-snug">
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
              </div>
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
