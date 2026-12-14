import { CalendarPlus, GraduationCap, PauseCircle, PlayCircle, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type {
  CreateOfferPayload,
  CreateSlotPayload,
  Member,
  OfferStatus,
  SkillLevel,
  WorkspaceState
} from '../types/skillswap.ts';
import { formatSlotWindow } from './formatters.ts';

interface MentorDeskProps {
  workspace: WorkspaceState;
  activeMember: Member;
  mutating: boolean;
  onCreateOffer: (payload: CreateOfferPayload) => Promise<boolean>;
  onToggleOfferStatus: (offerId: string, status: OfferStatus) => Promise<boolean>;
  onCreateSlot: (offerId: string, payload: CreateSlotPayload) => Promise<boolean>;
  onDeleteSlot: (slotId: string) => Promise<boolean>;
}

function defaultSlotLocalInput(): string {
  const tomorrow = new Date(Date.now() + 24 * 3600 * 1000);
  tomorrow.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(tomorrow.getDate())}T${pad(tomorrow.getHours())}:00`;
}

export function MentorDesk({
  workspace,
  activeMember,
  mutating,
  onCreateOffer,
  onToggleOfferStatus,
  onCreateSlot,
  onDeleteSlot
}: MentorDeskProps) {
  const myOffers = workspace.offers.filter((offer) => offer.mentorId === activeMember.id);

  // Create Offer form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Engineering');
  const [level, setLevel] = useState<SkillLevel>('Intermediate');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [creditCost, setCreditCost] = useState(1);
  const [tagsText, setTagsText] = useState('Peer Review, Live Coding');
  const [description, setDescription] = useState('');

  // Per-offer new slot datetime state
  const [slotStartByOffer, setSlotStartByOffer] = useState<Record<string, string>>({});

  const handleCreateOffer = async (e: FormEvent) => {
    e.preventDefault();
    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const ok = await onCreateOffer({
      mentorId: activeMember.id,
      title,
      category,
      level,
      description,
      durationMinutes,
      creditCost,
      tags
    });

    if (ok) {
      setTitle('');
      setDescription('');
    }
  };

  const handleAddSlot = async (offerId: string, offerDurationMinutes: number) => {
    const localInput = slotStartByOffer[offerId] || defaultSlotLocalInput();
    const startDate = new Date(localInput);
    if (Number.isNaN(startDate.getTime())) return;
    const endDate = new Date(startDate.getTime() + offerDurationMinutes * 60 * 1000);

    await onCreateSlot(offerId, {
      actorMemberId: activeMember.id,
      startTime: startDate.toISOString(),
      endTime: endDate.toISOString()
    });
  };

  return (
    <section aria-labelledby="mentor-desk-heading" className="space-y-6">
      <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-6 shadow-[var(--ss-shadow-card)] space-y-1.5">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ss-brand-primary)] bg-[var(--ss-bg-accent-soft)] px-3 py-1 rounded-full">
          <GraduationCap className="w-3.5 h-3.5" />
          <span>Mentor Desk</span>
        </div>
        <h1 id="mentor-desk-heading" className="text-2xl font-extrabold tracking-tight">
          Teach as {activeMember.name} & Earn Time Credits
        </h1>
        <p className="text-sm text-[var(--ss-ink-secondary)]">
          Publish peer mentoring offers and open time slots. Any member can teach skills and earn
          time credits from completed sessions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Publish Offer Form */}
        <form
          onSubmit={handleCreateOffer}
          className="lg:col-span-5 rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-6 shadow-[var(--ss-shadow-card)] space-y-4"
        >
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Plus className="w-5 h-5 text-[var(--ss-brand-primary)]" />
            <span>Publish New Skill Offer</span>
          </h2>

          <div className="space-y-1">
            <label htmlFor="offer-title" className="block text-xs font-semibold uppercase">
              Session Title
            </label>
            <input
              id="offer-title"
              type="text"
              required
              minLength={4}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. TypeScript Generics & API Error Modeling"
              className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="offer-category" className="block text-xs font-semibold uppercase">
                Category
              </label>
              <input
                id="offer-category"
                type="text"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="offer-level" className="block text-xs font-semibold uppercase">
                Level
              </label>
              <select
                id="offer-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as SkillLevel)}
                className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3 py-2 text-sm"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="offer-duration" className="block text-xs font-semibold uppercase">
                Duration (min)
              </label>
              <select
                id="offer-duration"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3 py-2 text-sm"
              >
                <option value={30}>30 minutes</option>
                <option value={45}>45 minutes</option>
                <option value={60}>60 minutes</option>
                <option value={90}>90 minutes</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="offer-credits" className="block text-xs font-semibold uppercase">
                Credit Cost (1–5)
              </label>
              <input
                id="offer-credits"
                type="number"
                min={1}
                max={5}
                required
                value={creditCost}
                onChange={(e) => setCreditCost(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="offer-tags" className="block text-xs font-semibold uppercase">
              Tags (comma separated)
            </label>
            <input
              id="offer-tags"
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3.5 py-2 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="offer-description" className="block text-xs font-semibold uppercase">
              What Learners Will Gain
            </label>
            <textarea
              id="offer-description"
              required
              minLength={10}
              maxLength={600}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the session format, prerequisites, and practical takeaway..."
              className="w-full rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3.5 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={mutating}
            className="w-full py-2.5 px-4 rounded-xl bg-[var(--ss-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--ss-brand-primary-hover)] transition cursor-pointer disabled:opacity-50"
          >
            {mutating ? 'Publishing...' : 'Publish Offer'}
          </button>
        </form>

        {/* Active Member Offers & Slot Management */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-lg font-bold">Your Teaching Offers ({myOffers.length})</h2>

          {myOffers.length === 0 ? (
            <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-dashed border-[var(--ss-border-strong)] p-8 text-center text-sm text-[var(--ss-ink-secondary)]">
              {activeMember.name} has not published any offers yet. Use the form on the left to
              publish one.
            </div>
          ) : (
            myOffers.map((offer) => {
              const offerSlots = workspace.slots.filter((slot) => slot.offerId === offer.id);
              const inputValue = slotStartByOffer[offer.id] ?? defaultSlotLocalInput();

              return (
                <article
                  key={offer.id}
                  className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-5 shadow-[var(--ss-shadow-card)] space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                            offer.status === 'ACTIVE'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-slate-100 text-slate-700 border border-slate-300'
                          }`}
                        >
                          {offer.status}
                        </span>
                        <span className="text-xs text-[var(--ss-ink-muted)] tabular-nums">
                          {offer.durationMinutes} min · {offer.creditCost} credits
                        </span>
                      </div>
                      <h3 className="text-base font-bold">{offer.title}</h3>
                    </div>

                    <button
                      type="button"
                      disabled={mutating}
                      onClick={() =>
                        void onToggleOfferStatus(
                          offer.id,
                          offer.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--ss-border-subtle)] text-xs font-semibold hover:bg-[var(--ss-bg-muted)] cursor-pointer disabled:opacity-50"
                    >
                      {offer.status === 'ACTIVE' ? (
                        <>
                          <PauseCircle className="w-3.5 h-3.5" />
                          <span>Pause Offer</span>
                        </>
                      ) : (
                        <>
                          <PlayCircle className="w-3.5 h-3.5" />
                          <span>Activate Offer</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Slots List */}
                  <div className="space-y-2 pt-3 border-t border-[var(--ss-border-subtle)]">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ss-ink-muted)]">
                      Time Slots ({offerSlots.length})
                    </div>

                    {offerSlots.length === 0 ? (
                      <p className="text-xs text-[var(--ss-ink-secondary)]">
                        No slots yet. Add an open slot below so learners can book.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {offerSlots.map((slot) => (
                          <div
                            key={slot.id}
                            className="flex items-center justify-between rounded-xl bg-[var(--ss-bg-muted)] px-3 py-2 text-xs sm:text-sm"
                          >
                            <span>{formatSlotWindow(slot.startTime, slot.endTime)}</span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-semibold px-2 py-0.5 rounded-full text-xs ${
                                  slot.status === 'OPEN'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-blue-50 text-blue-700'
                                }`}
                              >
                                {slot.status}
                              </span>
                              {slot.status === 'OPEN' && (
                                <button
                                  type="button"
                                  disabled={mutating}
                                  onClick={() => void onDeleteSlot(slot.id)}
                                  aria-label="Delete open slot"
                                  className="p-1 text-red-700 hover:bg-red-100 rounded-lg cursor-pointer disabled:opacity-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Add Slot Control */}
                    <div className="flex flex-col sm:flex-row gap-2 pt-2">
                      <input
                        type="datetime-local"
                        aria-label={`New slot start time for ${offer.title}`}
                        value={inputValue}
                        onChange={(e) =>
                          setSlotStartByOffer((prev) => ({
                            ...prev,
                            [offer.id]: e.target.value
                          }))
                        }
                        className="flex-1 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] px-3 py-1.5 text-xs sm:text-sm"
                      />
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void handleAddSlot(offer.id, offer.durationMinutes)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--ss-ink-primary)] text-white text-xs font-semibold hover:bg-slate-800 transition cursor-pointer disabled:opacity-50"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        <span>Add {offer.durationMinutes}m Slot</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
