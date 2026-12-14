import { AnimatePresence, motion } from 'framer-motion';
import { Compass, MapPin, Send, Sparkles, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useMotionPreferences } from '../../components/MotionPrimitives.tsx';
import type { NoticeBanner } from '../../hooks/useWorkspace.ts';
import type { Member, ModuleTab, WorkspaceState } from '../../types/skillswap.ts';
import { SwapBotAvatar } from './SwapBotAvatar.tsx';
import {
  SWAPBOT_SUGGESTED_QUESTIONS,
  getLivePageContext,
  resolveSwapBotReply
} from './swapbotKnowledge.ts';
import type { BotExpression, SwapBotMessage } from './swapbotTypes.ts';

interface SwapBotWidgetProps {
  activeTab: ModuleTab;
  activeMember: Member | null;
  workspace: WorkspaceState | null;
  notice: NoticeBanner | null;
  walkthroughOpen: boolean;
  animateIntro: boolean;
  onStartWalkthrough: () => void;
  onNavigateTab: (tab: ModuleTab) => void;
  onOpenDemoGuide: () => void;
}

const INITIAL_WELCOME: SwapBotMessage = {
  id: 'swapbot-welcome',
  sender: 'bot',
  text: 'Hi, I am SwapBot — your guided SkillSwap assistant. Ask me about your live balance, booking blocks, refunds, mentor earnings, or start the 12-step tour.'
};

export function SwapBotWidget({
  activeTab,
  activeMember,
  workspace,
  notice,
  walkthroughOpen,
  animateIntro,
  onStartWalkthrough,
  onNavigateTab,
  onOpenDemoGuide
}: SwapBotWidgetProps) {
  const { reducedMotion } = useMotionPreferences();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<SwapBotMessage[]>([INITIAL_WELCOME]);
  const [temporaryExpression, setTemporaryExpression] = useState<BotExpression | null>(null);
  const [isCurious, setIsCurious] = useState(false);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const lastNoticeIdRef = useRef<number | null>(null);
  const replyTimerRef = useRef<number | null>(null);
  const expressionTimerRef = useRef<number | null>(null);

  const setTimedExpression = useCallback((expr: BotExpression, ms: number) => {
    if (expressionTimerRef.current !== null) {
      window.clearTimeout(expressionTimerRef.current);
    }
    setTemporaryExpression(expr);
    expressionTimerRef.current = window.setTimeout(() => {
      setTemporaryExpression(null);
    }, ms);
  }, []);

  // React to genuine confirmed actions or validation failures cleanly
  useEffect(() => {
    if (!notice || notice.id === lastNoticeIdRef.current) return;
    lastNoticeIdRef.current = notice.id;

    if (notice.tone === 'error') {
      setTimedExpression('CONCERNED', 3200);
      return;
    }

    const msgLower = notice.message.toLowerCase();
    const isActionSuccess =
      msgLower.includes('booked') ||
      msgLower.includes('refunded') ||
      msgLower.includes('completed') ||
      msgLower.includes('rating published') ||
      msgLower.includes('offer published');
    if (isActionSuccess) {
      setTimedExpression('SUCCESS', 2600);
    }
  }, [notice, setTimedExpression]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !walkthroughOpen) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, walkthroughOpen]);

  useEffect(() => {
    if (!open) return;
    threadEndRef.current?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'end'
    });
  }, [messages.length, open, reducedMotion]);

  useEffect(() => {
    return () => {
      if (replyTimerRef.current !== null) window.clearTimeout(replyTimerRef.current);
      if (expressionTimerRef.current !== null) window.clearTimeout(expressionTimerRef.current);
    };
  }, []);

  const expression: BotExpression = temporaryExpression
    ? temporaryExpression
    : walkthroughOpen
      ? 'GUIDING'
      : isCurious
        ? 'CURIOUS'
        : 'IDLE';

  const contextInfo = getLivePageContext(activeTab, activeMember, workspace, notice);

  const toggleOpen = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        setTimedExpression('GREETING', 1500);
      }
      return next;
    });
  };

  const askSwapBot = (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;

    const userMsg: SwapBotMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed
    };

    setMessages((prev) => [...prev, userMsg]);
    setTemporaryExpression('THINKING');

    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
    }

    const delayMs = reducedMotion ? 0 : 120;
    replyTimerRef.current = window.setTimeout(() => {
      const reply = resolveSwapBotReply(trimmed, activeMember, workspace);
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: reply.text,
          action: reply.action,
          suggestions: reply.suggestions
        }
      ]);
      setTimedExpression('GUIDING', 1800);
    }, delayMs);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    askSwapBot(input);
    setInput('');
  };

  const handleClearChat = () => {
    setMessages([INITIAL_WELCOME]);
    setTimedExpression('GREETING', 900);
  };

  const statusTag =
    expression === 'SUCCESS'
      ? 'Done'
      : expression === 'CONCERNED'
        ? 'Check rule'
        : expression === 'THINKING'
          ? 'Checking...'
          : expression === 'CURIOUS'
            ? 'Curious'
            : expression === 'GUIDING'
              ? 'Guiding'
              : 'Ask guide';

  const shouldIntro = animateIntro && !reducedMotion;

  return (
    <div className="fixed bottom-20 right-3 sm:right-5 lg:bottom-5 lg:right-5 z-[var(--ss-z-copilot)] flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.section
            initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.93 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.94 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: 'bottom right' }}
            role="dialog"
            aria-label="SwapBot Guided Product Assistant"
            data-testid="swapbot-panel"
            className="w-[calc(100vw-1.5rem)] sm:w-[390px] max-h-[72vh] rounded-2xl ss-glass-elevated border border-[var(--ss-border-strong)] shadow-[var(--ss-shadow-elevated)] flex flex-col overflow-hidden"
          >
            {/* Header with Morphing SwapBot Character */}
            <div className="px-4 py-3 border-b border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <motion.div layoutId={reducedMotion ? undefined : 'swapbot-character'}>
                  <SwapBotAvatar expression={expression} size={42} enableTracking />
                </motion.div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-[var(--ss-ink-primary)] truncate">
                    SwapBot
                  </div>
                  <div className="text-[11px] text-[var(--ss-accent-cyan)] font-medium truncate">
                    Guided Product Assistant · Local Manual
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onStartWalkthrough();
                  }}
                  aria-label="Start interactive guided tour"
                  title="Start 12-Step Guided Tour"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--ss-bg-accent-soft)] border border-[var(--ss-border-strong)] text-[11px] font-bold text-[var(--ss-accent-cyan)] cursor-pointer"
                >
                  <MapPin className="w-3 h-3" />
                  <span>Tour</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearChat}
                  aria-label="Clear chat history"
                  title="Clear chat"
                  className="p-1.5 rounded-lg hover:bg-[var(--ss-bg-muted)] text-[var(--ss-ink-secondary)] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close SwapBot assistant"
                  title="Minimize"
                  className="p-1.5 rounded-lg hover:bg-[var(--ss-bg-muted)] text-[var(--ss-ink-secondary)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Live Page Context Card */}
            <div className="px-4 py-2.5 bg-[var(--ss-bg-accent-soft)] border-b border-[var(--ss-border-subtle)] text-xs space-y-0.5">
              <div className="flex items-center gap-1.5 font-bold text-[var(--ss-accent-cyan)]">
                <Compass className="w-3.5 h-3.5" />
                <span>{contextInfo.heading}</span>
              </div>
              <p className="text-[var(--ss-ink-secondary)] leading-relaxed">{contextInfo.tip}</p>
            </div>

            {/* Staggered Suggested Prompts */}
            <div className="px-3.5 py-2 border-b border-[var(--ss-border-subtle)] flex flex-wrap gap-1.5 bg-[var(--ss-bg-surface-2)]/60">
              {SWAPBOT_SUGGESTED_QUESTIONS.map((prompt, idx) => (
                <motion.button
                  key={prompt}
                  type="button"
                  initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, delay: reducedMotion ? 0 : idx * 0.03 }}
                  onClick={() => askSwapBot(prompt)}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[var(--ss-bg-muted)] hover:border-[var(--ss-border-strong)] border border-[var(--ss-border-subtle)] text-[var(--ss-ink-primary)] transition cursor-pointer"
                >
                  {prompt}
                </motion.button>
              ))}
            </div>

            {/* Chat History */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs sm:text-sm">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                      msg.sender === 'user'
                        ? 'ss-cta-glow font-semibold'
                        : 'bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] text-[var(--ss-ink-primary)]'
                    }`}
                  >
                    <p>{msg.text}</p>
                    {msg.action && (
                      <button
                        type="button"
                        onClick={() => {
                          if (msg.action?.startWalkthrough) {
                            setOpen(false);
                            onStartWalkthrough();
                          } else if (msg.action?.openDemoGuide) {
                            onOpenDemoGuide();
                          } else if (msg.action?.tab) {
                            onNavigateTab(msg.action.tab);
                          }
                        }}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[var(--ss-accent-cyan)] hover:underline cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>{msg.action.label}</span>
                      </button>
                    )}
                    {msg.suggestions && msg.suggestions.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {msg.suggestions.map((sug) => (
                          <button
                            key={sug}
                            type="button"
                            onClick={() => askSwapBot(sug)}
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--ss-bg-muted)] border border-[var(--ss-border-subtle)] text-[var(--ss-ink-secondary)] hover:text-[var(--ss-ink-primary)] cursor-pointer"
                          >
                            {sug}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {expression === 'THINKING' && (
                <div className="text-[11px] font-mono text-[var(--ss-ink-muted)] pl-1">
                  Checking workspace manual...
                </div>
              )}
              <div ref={threadEndRef} />
            </div>

            {/* Input Form */}
            <form
              onSubmit={handleSubmit}
              className="p-3 border-t border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface-2)] flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask SwapBot (English or Hinglish)..."
                aria-label="Ask SwapBot"
                className="flex-1 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3 py-2 text-xs sm:text-sm text-[var(--ss-ink-primary)] placeholder:text-[var(--ss-ink-muted)]"
              />
              <button
                type="submit"
                aria-label="Send message to SwapBot"
                className="p-2.5 rounded-xl ss-cta-glow cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Resting Living Robot Character (~78px on Desktop) */}
      {!open && !walkthroughOpen && (
        <motion.button
          type="button"
          initial={shouldIntro ? { opacity: 0, y: 26, scale: 0.9 } : false}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, delay: shouldIntro ? 0.72 : 0, ease: [0.22, 1, 0.36, 1] }}
          onClick={toggleOpen}
          aria-expanded={open}
          aria-label="Open SwapBot interactive assistant"
          data-testid="swapbot-launcher"
          data-expression={expression}
          className="group relative flex items-center gap-2 rounded-2xl ss-glass-elevated border border-[var(--ss-border-strong)] px-2 py-1.5 sm:px-3 sm:py-2 shadow-[var(--ss-shadow-elevated)] hover:border-[var(--ss-accent-cyan)] transition cursor-pointer"
        >
          <motion.div layoutId={reducedMotion ? undefined : 'swapbot-character'}>
            <SwapBotAvatar
              expression={expression}
              size={74}
              enableTracking
              onCuriousChange={setIsCurious}
            />
          </motion.div>

          <div className="hidden sm:flex flex-col items-start pr-1">
            <span className="text-xs font-extrabold text-[var(--ss-ink-primary)] leading-tight">
              SwapBot
            </span>
            <span className="text-[10px] font-semibold text-[var(--ss-accent-cyan)] leading-tight">
              {statusTag}
            </span>
          </div>
        </motion.button>
      )}
    </div>
  );
}
