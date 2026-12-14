import { motion } from 'framer-motion';
import { Calendar, Clock, Coins, Search, Sparkles, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Member, Offer, SkillLevel, WorkspaceState } from '../types/skillswap.ts';
import { formatSlotWindow, getOfferRatingSummary, getOpenFutureSlots } from './formatters.ts';

interface SkillMarketplaceProps {
  workspace: WorkspaceState;
  activeMember: Member;
  onSelectOfferToBook: (offer: Offer) => void;
  onNavigateToMentorDesk: () => void;
}

type SortOption = 'featured' | 'cost-asc' | 'cost-desc' | 'rating-desc';

export function SkillMarketplace({
  workspace,
  activeMember,
  onSelectOfferToBook,
  onNavigateToMentorDesk
}: SkillMarketplaceProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedLevel, setSelectedLevel] = useState<'All' | SkillLevel>('All');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [onlyOpenSlots, setOnlyOpenSlots] = useState(false);

  const categories = useMemo(() => {
    const unique = new Set(workspace.offers.map((offer) => offer.category));
    return ['All', ...Array.from(unique)];
  }, [workspace.offers]);

  const filteredAndSortedOffers = useMemo(() => {
    const nowMs = Date.now();
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const filtered = workspace.offers.filter((offer) => {
      if (offer.status !== 'ACTIVE') return false;
      if (selectedCategory !== 'All' && offer.category !== selectedCategory) return false;
      if (selectedLevel !== 'All' && offer.level !== selectedLevel) return false;

      const openSlots = getOpenFutureSlots(workspace.slots, offer.id, nowMs);
      if (onlyOpenSlots && openSlots.length === 0) return false;

      if (!normalizedQuery) return true;
      const haystack = [
        offer.title,
        offer.mentorName,
        offer.description,
        offer.category,
        offer.tags.join(' ')
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });

    const sorted = [...filtered];
    if (sortBy === 'cost-asc') {
      sorted.sort((a, b) => a.creditCost - b.creditCost || a.title.localeCompare(b.title));
    } else if (sortBy === 'cost-desc') {
      sorted.sort((a, b) => b.creditCost - a.creditCost || a.title.localeCompare(b.title));
    } else if (sortBy === 'rating-desc') {
      sorted.sort((a, b) => {
        const ra = getOfferRatingSummary(workspace.ratings, a.id);
        const rb = getOfferRatingSummary(workspace.ratings, b.id);
        const scoreDiff = (rb.average ?? -1) - (ra.average ?? -1);
        if (scoreDiff !== 0) return scoreDiff;
        return rb.count - ra.count || a.creditCost - b.creditCost;
      });
    }

    return sorted;
  }, [
    onlyOpenSlots,
    searchQuery,
    selectedCategory,
    selectedLevel,
    sortBy,
    workspace.offers,
    workspace.ratings,
    workspace.slots
  ]);

  const nowMs = Date.now();

  return (
    <section aria-labelledby="marketplace-heading" className="space-y-6">
      {/* Hero Summary Strip */}
      <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-5 sm:p-7 shadow-[var(--ss-shadow-card)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ss-brand-primary)] bg-[var(--ss-bg-accent-soft)] px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Skill Marketplace</span>
          </div>
          <h1 id="marketplace-heading" className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Exchange time credits for live peer mentoring
          </h1>
          <p className="text-sm sm:text-base text-[var(--ss-ink-secondary)]">
            Acting as <strong>{activeMember.name}</strong> ({activeMember.headline}). Book a peer
            session with escrowed time credits, or share your expertise from Mentor Desk.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0">
          <div className="rounded-xl bg-[var(--ss-bg-muted)] px-4 py-3 border border-[var(--ss-border-subtle)]">
            <div className="text-xs font-medium text-[var(--ss-ink-muted)]">Available</div>
            <div className="text-xl font-extrabold tabular-nums text-[var(--ss-brand-primary)]">
              {activeMember.availableCredits} credits
            </div>
          </div>
          <div className="rounded-xl bg-[var(--ss-bg-muted)] px-4 py-3 border border-[var(--ss-border-subtle)]">
            <div className="text-xs font-medium text-[var(--ss-ink-muted)]">In Escrow</div>
            <div className="text-xl font-extrabold tabular-nums text-[var(--ss-credit-gold)]">
              {activeMember.escrowCredits} credits
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-xl bg-[var(--ss-bg-muted)] px-4 py-3 border border-[var(--ss-border-subtle)]">
            <div className="text-xs font-medium text-[var(--ss-ink-muted)]">Active Offers</div>
            <div className="text-xl font-extrabold tabular-nums">
              {workspace.offers.filter((o) => o.status === 'ACTIVE').length}
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Sorting */}
      <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--ss-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by skill title, mentor name, or tag..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] text-sm focus:outline-none focus:border-[var(--ss-brand-primary)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] text-sm font-medium"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by skill level"
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value as 'All' | SkillLevel)}
            className="px-3 py-2 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] text-sm font-medium"
          >
            <option value="All">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          <select
            aria-label="Sort offers"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="px-3 py-2 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] text-sm font-medium"
          >
            <option value="featured">Sort: Featured</option>
            <option value="cost-asc">Credit Cost: Low to High</option>
            <option value="cost-desc">Credit Cost: High to Low</option>
            <option value="rating-desc">Rating: Highest Rated</option>
          </select>

          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] text-sm font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={onlyOpenSlots}
              onChange={(e) => setOnlyOpenSlots(e.target.checked)}
              className="rounded accent-[var(--ss-brand-primary)]"
            />
            <span>Open slots only</span>
          </label>
        </div>
      </div>

      {/* Offer Grid */}
      {filteredAndSortedOffers.length === 0 ? (
        <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-dashed border-[var(--ss-border-strong)] p-10 text-center space-y-3">
          <p className="text-base font-semibold">No matching skill offers found.</p>
          <p className="text-sm text-[var(--ss-ink-secondary)]">
            Try clearing filters or publish a new offer from the Mentor Desk.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredAndSortedOffers.map((offer, index) => {
            const mentor = workspace.members.find((m) => m.id === offer.mentorId);
            const openSlots = getOpenFutureSlots(workspace.slots, offer.id, nowMs);
            const ratingSummary = getOfferRatingSummary(workspace.ratings, offer.id);
            const isOwnOffer = offer.mentorId === activeMember.id;
            const insufficientCredits = activeMember.availableCredits < offer.creditCost;
            const nextOpenSlot = openSlots[0];

            return (
              <motion.article
                key={offer.id}
                data-testid={`offer-card-${offer.id}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: Math.min(index, 8) * 0.025 }}
                className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-5 shadow-[var(--ss-shadow-card)] flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--ss-bg-accent-soft)] text-[var(--ss-brand-primary)]">
                      {offer.category} · {offer.level}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ss-bg-amber-soft)] text-[var(--ss-credit-gold)] px-2.5 py-1 text-xs font-bold tabular-nums">
                      <Coins className="w-3.5 h-3.5" />
                      {offer.creditCost} {offer.creditCost === 1 ? 'credit' : 'credits'}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold leading-snug text-[var(--ss-ink-primary)]">
                    {offer.title}
                  </h2>

                  <p className="text-sm text-[var(--ss-ink-secondary)] leading-relaxed">
                    {offer.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {offer.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs px-2 py-0.5 rounded-md bg-[var(--ss-bg-muted)] text-[var(--ss-ink-secondary)]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-[var(--ss-border-subtle)]">
                  <div className="flex items-center justify-between text-xs text-[var(--ss-ink-secondary)]">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-6 h-6 rounded-full text-[10px] font-bold text-white flex items-center justify-center"
                        style={{ backgroundColor: mentor?.avatarColor ?? '#0F5257' }}
                      >
                        {offer.mentorName
                          .split(' ')
                          .map((p) => p[0])
                          .join('')
                          .slice(0, 2)}
                      </span>
                      <span className="font-semibold text-[var(--ss-ink-primary)]">
                        {offer.mentorName}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {offer.durationMinutes}m
                      </span>
                      <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        {ratingSummary.average !== null
                          ? `${ratingSummary.average} (${ratingSummary.count})`
                          : 'No ratings'}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-[var(--ss-ink-muted)] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    {nextOpenSlot ? (
                      <span>
                        {openSlots.length} open future {openSlots.length === 1 ? 'slot' : 'slots'} ·
                        Next: {formatSlotWindow(nextOpenSlot.startTime, nextOpenSlot.endTime)}
                      </span>
                    ) : (
                      <span className="font-semibold text-amber-800">
                        Fully booked · 0 available future slots
                      </span>
                    )}
                  </div>

                  {isOwnOffer ? (
                    <button
                      type="button"
                      onClick={onNavigateToMentorDesk}
                      className="w-full py-2.5 px-4 rounded-xl border border-[var(--ss-brand-primary)] text-[var(--ss-brand-primary)] text-sm font-semibold hover:bg-[var(--ss-bg-accent-soft)] transition cursor-pointer"
                    >
                      Your Offer · Manage Slots in Mentor Desk
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={openSlots.length === 0 || insufficientCredits}
                      onClick={() => onSelectOfferToBook(offer)}
                      className="w-full py-2.5 px-4 rounded-xl bg-[var(--ss-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--ss-brand-primary-hover)] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {openSlots.length === 0
                        ? 'Fully Booked'
                        : insufficientCredits
                          ? `Insufficient Credits (Need ${offer.creditCost})`
                          : 'Book Session'}
                    </button>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </section>
  );
}
