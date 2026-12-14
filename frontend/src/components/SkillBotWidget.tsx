import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Compass, Send, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Member, ModuleTab, WorkspaceState } from '../types/skillswap.ts';

interface SkillBotWidgetProps {
  activeTab: ModuleTab;
  activeMember: Member | null;
  workspace: WorkspaceState | null;
  onNavigateTab: (tab: ModuleTab) => void;
  onOpenDemoGuide: () => void;
}

interface BotMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  action?: { label: string; tab?: ModuleTab; openGuide?: boolean };
}

const QUICK_PROMPTS = [
  'Start demo guide',
  'How do bookings work?',
  'Explain the 2-hour refund rule',
  'How do I earn credits?',
  'How do I create an offer?',
  'How do I test the platform?'
];

function getContextSummary(
  activeTab: ModuleTab,
  activeMember: Member | null
): { title: string; tip: string } {
  const name = activeMember?.name ?? 'Demo Member';
  const credits = activeMember?.availableCredits ?? 10;

  switch (activeTab) {
    case 'marketplace':
      return {
        title: 'Marketplace Context',
        tip: `Acting as ${name} (${credits} cr). Check SkillMatch picks or filter by category/level/rating. Your own offers show "Your Offer" to block self-booking.`
      };
    case 'wallet':
      return {
        title: 'Credit Wallet Context',
        tip: `${name}'s balance (${credits} cr) = 10 + sum(ledger). Use CreditGuard to verify 0 accounting discrepancy, or Export CSV for an injection-safe spreadsheet.`
      };
    case 'sessions':
      return {
        title: 'My Sessions Context',
        tip: `Toggle List or 7-day Smart Calendar. Cancelling >= 2h before start gives 100% refund; inside 2h gives floor(cost / 2). Rate completed mentors 1–5 stars.`
      };
    case 'mentor':
      return {
        title: 'Mentor Desk Context',
        tip: `Create 30 or 60m offers (1–5 credits) with at least one future slot. Complete started bookings here to earn credits and climb the Demo Leaderboard.`
      };
    case 'booking':
      return {
        title: 'Session Booking Context',
        tip: `Bookings lock credits into escrow atomically in PostgreSQL. Active learners are capped at 3 concurrent bookings with zero schedule overlaps.`
      };
    default:
      return {
        title: 'Dashboard Context',
        tip: `Welcome ${name} (${credits} cr). Start in Marketplace to book a session, switch members anytime in the sidebar/header, or run the Judge Demo Guide.`
      };
  }
}

function resolveAssistantReply(
  query: string,
  activeMember: Member | null,
  workspace: WorkspaceState | null
): { text: string; action?: { label: string; tab?: ModuleTab; openGuide?: boolean } } {
  const q = query.toLowerCase();
  const memberName = activeMember?.name ?? 'Sana Kapoor';
  const avail = activeMember?.availableCredits ?? 10;

  if (q.includes('demo guide') || q.includes('start demo')) {
    return {
      text:
        'Demo Walkthrough: (1) Switch to Sana Kapoor (10 cr) in Marketplace and book a 3-credit offer → balance becomes 7 cr. (2) Refresh browser to confirm PostgreSQL persistence. (3) Switch to Devon Brooks → Mentor Desk → complete "booking-started-recently" for +2 cr. (4) Switch to Elena Vance → My Sessions → rate 5 stars.',
      action: { label: 'Open Full Demo Guide', openGuide: true }
    };
  }

  if (q.includes('refund') || q.includes('2-hour') || q.includes('cancel')) {
    return {
      text:
        'Two-Hour Refund Policy: Learners can cancel BOOKED sessions. If server time is at least 2 hours before start (exact boundary included), 100% of credits are refunded. Under 2 hours, refund = Math.floor(cost / 2) and non-refundable credits move into the Cancellation Reserve (even a 0-credit refund creates a REFUND ledger row).',
      action: { label: 'View My Sessions', tab: 'sessions' }
    };
  }

  if (q.includes('book') || q.includes('escrow') || q.includes('overlap') || q.includes('cap')) {
    return {
      text:
        `How Bookings Work: Select an offer and open future slot. Credits move from Available (${avail} cr for ${memberName}) into Held Escrow. PostgreSQL row locking blocks 5 invalid cases: insufficient credits, occupied/past slots, >3 active learner bookings, overlapping learner/mentor times, and self-booking.`,
      action: { label: 'Explore Marketplace', tab: 'marketplace' }
    };
  }

  if (q.includes('earn') || q.includes('complete') || q.includes('leaderboard')) {
    const readyBooking = workspace?.bookings.find((b) => b.id === 'booking-started-recently');
    return {
      text:
        `Earning Credits: Switch to a mentor in Mentor Desk and click Complete after the session start time. Held credits transfer to the mentor via an EARNING ledger entry and update the Mentor Leaderboard. Tip: Switch to Devon Brooks right now to complete "${readyBooking?.skillTitle ?? 'Excel and Data Analytics'}".`,
      action: { label: 'Open Mentor Desk', tab: 'mentor' }
    };
  }

  if (q.includes('create') || q.includes('offer') || q.includes('slot')) {
    return {
      text:
        'Creating an Offer: In Mentor Desk, enter a title, category, level, duration (30 or 60 min), credit cost (1–5), description, and at least one future time slot. Past, duplicate, or overlapping mentor slots are rejected automatically.',
      action: { label: 'Go to Mentor Desk', tab: 'mentor' }
    };
  }

  if (q.includes('rate') || q.includes('rating') || q.includes('review')) {
    return {
      text:
        'Session Ratings: Only the learner of a COMPLETED booking can submit a 1–5 star rating (once per booking). Offer averages in Marketplace recalculate dynamically from real rating records.',
      action: { label: 'Open My Sessions', tab: 'sessions' }
    };
  }

  if (q.includes('recommend') || q.includes('skillmatch')) {
    return {
      text:
        'SkillMatch Recommendations: Uses booking history, skillsWanted, wallet balance, ratings, and conflict-free future slots to surface up to 3 matches—or clearly labelled Discovery Picks for members with no booking history.',
      action: { label: 'See Recommendations', tab: 'marketplace' }
    };
  }

  if (q.includes('csv') || q.includes('wallet') || q.includes('creditguard') || q.includes('ledger')) {
    return {
      text:
        'Credit Wallet & CreditGuard: Every member starts with 10 credits (balance = 10 + sum of ledger amounts). CreditGuard visualizes Wallets + Held + Reserve = Issued (60). Click Export CSV to download a formula-injection-safe ledger file.',
      action: { label: 'Open Credit Wallet', tab: 'wallet' }
    };
  }

  if (q.includes('calendar')) {
    return {
      text:
        'Smart Calendar: Inside My Sessions, switch from List to Calendar to view your 7-day Learning & Teaching schedule with Prev/Today/Next week navigation. Cancelled bookings are excluded from upcoming commitments.',
      action: { label: 'Open My Sessions', tab: 'sessions' }
    };
  }

  if (q.includes('test') || q.includes('platform') || q.includes('reset')) {
    return {
      text:
        'Testing the Platform: Every browser gets an isolated PostgreSQL workspace (stored in localStorage). Switch among all 6 demo members freely without losing shared state, test all 5 booking blocks, or click Reset Demo in the header anytime to restore fresh relative timestamps.',
      action: { label: 'Open Judge Demo Guide', openGuide: true }
    };
  }

  return {
    text:
      `SkillSwap Copilot (Rule-Based Guide): You are viewing as ${memberName} with ${avail} available credits. Ask me about bookings, the 2-hour refund rule, earning credits, creating offers, SkillMatch recommendations, Smart Calendar, CSV export, or the demo guide.`
  };
}

export function SkillBotWidget({
  activeTab,
  activeMember,
  workspace,
  onNavigateTab,
  onOpenDemoGuide
}: SkillBotWidgetProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const [messages, setMessages] = useState<BotMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Hi! I am SkillSwap Copilot, your guided product assistant. Pick a quick prompt or ask how bookings, credits, refunds, or Mentor Desk work.'
    }
  ]);

  useEffect(() => {
    if (!open) return;
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [open, messages.length]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const contextInfo = getContextSummary(activeTab, activeMember);

  const askCopilot = (question: string) => {
    const trimmed = question.trim();
    if (!trimmed) return;
    const reply = resolveAssistantReply(trimmed, activeMember, workspace);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: trimmed },
      {
        id: `a-${Date.now() + 1}`,
        sender: 'assistant',
        text: reply.text,
        action: reply.action
      }
    ]);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    askCopilot(input);
    setInput('');
  };

  return (
    <div className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-[var(--ss-z-copilot)] flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            role="dialog"
            aria-label="SkillSwap Copilot Guided Assistant"
            data-testid="copilot-panel"
            className="w-[calc(100vw-2rem)] sm:w-[390px] max-h-[72vh] rounded-2xl ss-glass-elevated border border-[var(--ss-border-strong)] shadow-[var(--ss-shadow-elevated)] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-[var(--ss-border-subtle)] bg-[var(--ss-bg-muted)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl ss-cta-glow flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-[var(--ss-ink-primary)] truncate">
                    SkillSwap Copilot
                  </div>
                  <div className="text-[11px] text-[var(--ss-accent-cyan)] font-medium truncate">
                    Guided Product Manual · Live Context
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close SkillSwap Copilot"
                className="p-1.5 rounded-lg hover:bg-[var(--ss-bg-surface)] cursor-pointer text-[var(--ss-ink-secondary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live Page Context Card */}
            <div className="px-4 py-2.5 bg-[var(--ss-bg-accent-soft)] border-b border-[var(--ss-border-subtle)] text-xs space-y-0.5">
              <div className="flex items-center gap-1.5 font-bold text-[var(--ss-accent-cyan)]">
                <Compass className="w-3.5 h-3.5" />
                <span>{contextInfo.title}</span>
              </div>
              <p className="text-[var(--ss-ink-secondary)] leading-relaxed">{contextInfo.tip}</p>
            </div>

            {/* Quick Prompt Chips */}
            <div className="px-4 py-2.5 border-b border-[var(--ss-border-subtle)] flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => askCopilot(prompt)}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[var(--ss-bg-muted)] hover:bg-[var(--ss-bg-lime-soft)] border border-[var(--ss-border-subtle)] text-[var(--ss-ink-primary)] transition cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Message Thread */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs sm:text-sm">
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
                        ? 'bg-[var(--ss-brand-primary)] text-[#051824] font-semibold'
                        : 'bg-[var(--ss-bg-muted)] border border-[var(--ss-border-subtle)] text-[var(--ss-ink-primary)]'
                    }`}
                  >
                    <p>{msg.text}</p>
                    {msg.action && (
                      <button
                        type="button"
                        onClick={() => {
                          if (msg.action?.openGuide) {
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
                  </div>
                </div>
              ))}
              <div ref={threadEndRef} />
            </div>

            {/* Question Input */}
            <form
              onSubmit={handleSubmit}
              className="p-3 border-t border-[var(--ss-border-subtle)] bg-[var(--ss-bg-surface)] flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about bookings, refunds, credits..."
                aria-label="Ask SkillSwap Copilot"
                className="flex-1 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3 py-2 text-xs sm:text-sm text-[var(--ss-ink-primary)] placeholder:text-[var(--ss-ink-muted)]"
              />
              <button
                type="submit"
                aria-label="Send question"
                className="p-2.5 rounded-xl ss-cta-glow cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Launcher Pill */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Toggle SkillSwap Copilot assistant"
        data-testid="copilot-launcher"
        className="ss-cta-glow inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs sm:text-sm font-extrabold tracking-tight transition duration-150 cursor-pointer border border-white/25"
      >
        <Bot className="w-4 h-4 shrink-0" />
        <span>SkillSwap Copilot</span>
        <span className="w-2 h-2 rounded-full bg-[#051824] opacity-75" />
      </button>
    </div>
  );
}
