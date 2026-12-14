import { motion } from 'framer-motion';
import {
  ArrowDownRight,
  Calendar,
  Clock,
  Coins,
  FilterX,
  Search,
  Sparkles,
  Star,
  Wand2
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { CategoryArtwork, HeroExchangeIllustration } from '../components/CategoryArtwork.tsx';
import type { Member, Offer, SkillLevel, WorkspaceState } from '../types/skillswap.ts';
import { formatSlotWindow, getOfferRatingSummary, getOpenFutureSlots } from './formatters.ts';
import { computeSkillMatchRecommendations } from './skillMatch.ts';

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

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const discoveryRef = useRef<HTMLDivElement | null>(null);

  const activeOffers = useMemo(
    () => workspace.offers.filter((offer) => offer.status === 'ACTIVE'),
    [workspace.offers]
  );

  const categories = useMemo(() => {
    const unique = new Set(activeOffers.map((offer) => offer.category));
    return ['All', ...Array.from(unique)];
  }, [activeOffers]);

  const activeBookingsCount = useMemo(
    () =>
      workspace.bookings.filter(
        (booking) => booking.learnerId === activeMember.id && booking.status === 'BOOKED'
      ).length,
    [activeMember.id, workspace.bookings]
  );

  const skillMatch = useMemo(
    () => computeSkillMatchRecommendations(workspace, activeMember),
    [activeMember, workspace]
  );

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedCategory !== 'All' ||
    selectedLevel !== 'All' ||
    sortBy !== 'featured' ||
    onlyOpenSlots;

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedLevel('All');
    setSortBy('featured');
    setOnlyOpenSlots(false);
  };

  const scrollToMarketplace = () => {
    discoveryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 180);
  };

  const filteredAndSortedOffers = useMemo(() => {
    const nowMs = Date.now();
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const filtered = activeOffers.filter((offer) => {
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
    activeOffers,
    onlyOpenSlots,
    searchQuery,
    selectedCategory,
    selectedLevel,
    sortBy,
    workspace.ratings,
    workspace.slots
  ]);

  const nowMs = Date.now();

  return (
    <section aria-labelledby="marketplace-hero-heading" className="space-y-4 sm:space-y-5">
      {/* Compact Editorial Hero (refined vertical height to surface marketplace above the fold) */}
      <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-4 sm:p-5 shadow-[var(--ss-shadow-card)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--ss-brand-primary)] dark:text-[var(--ss-accent-lime)] bg-[var(--ss-bg-lime-soft)] border border-[var(--ss-brand-primary)]/15 px-3 py-0.5 rounded-full">
              <Sparkles className="w-3 h-3" />
              <span>Teach what you know · Learn what you need</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
              <div className="space-y-1">
                <h1
                  id="marketplace-hero-heading"
                  className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ss-ink-primary)]"
                >
                  Knowledge is the new currency.
                </h1>
                <p className="text-sm text-[var(--ss-ink-secondary)] max-w-xl">
                  Exchange your skills, discover new possibilities and learn from peers using time
                  credits. Acting as{' '}
                  <strong className="text-[var(--ss-ink-primary)]">{activeMember.name}</strong>.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={scrollToMarketplace}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--ss-brand-primary)] hover:bg-[var(--ss-brand-primary-hover)] text-white px-4 py-2 text-sm font-semibold transition duration-150 cursor-pointer shadow-xs"
              >
                <span>Explore skills</span>
                <ArrowDownRight className="w-4 h-4 text-[var(--ss-accent-lime)]" />
              </button>

              <button
                type="button"
                onClick={onNavigateToMentorDesk}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--ss-border-strong)] bg-[var(--ss-bg-surface)] hover:bg-[var(--ss-bg-muted)] text-[var(--ss-ink-primary)] px-3.5 py-2 text-sm font-semibold transition duration-150 cursor-pointer"
              >
                <span>Offer a skill</span>
              </button>

              {/* Compact Inline Live Statistics */}
              <div className="grid grid-cols-3 gap-2 flex-1 min-w-[260px]">
                <div className="rounded-xl bg-[var(--ss-bg-canvas)] border border-[var(--ss-border-subtle)] px-3 py-1.5">
                  <div className="text-[11px] font-semibold text-[var(--ss-ink-secondary)]">
                    Available Credits
                  </div>
                  <div
                    data-testid="marketplace-stat-credits"
                    className="text-lg font-extrabold tabular-nums text-[var(--ss-brand-primary)] dark:text-[var(--ss-accent-lime)]"
                  >
                    {activeMember.availableCredits}
                  </div>
                </div>

                <div className="rounded-xl bg-[var(--ss-bg-canvas)] border border-[var(--ss-border-subtle)] px-3 py-1.5">
                  <div className="text-[11px] font-semibold text-[var(--ss-ink-secondary)]">
                    Active Bookings
                  </div>
                  <div
                    data-testid="marketplace-stat-bookings"
                    className="text-lg font-extrabold tabular-nums text-[var(--ss-ink-primary)]"
                  >
                    {activeBookingsCount}{' '}
                    <span className="text-xs font-semibold text-[var(--ss-ink-secondary)]">/ 3</span>
                  </div>
                </div>

                <div className="rounded-xl bg-[var(--ss-bg-canvas)] border border-[var(--ss-border-subtle)] px-3 py-1.5">
                  <div className="text-[11px] font-semibold text-[var(--ss-ink-secondary)]">
                    Skill Offers
                  </div>
                  <div
                    data-testid="marketplace-stat-offers"
                    className="text-lg font-extrabold tabular-nums text-[var(--ss-ink-primary)]"
                  >
                    {activeOffers.length}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 flex items-center justify-center">
            <div className="w-full rounded-xl bg-[var(--ss-bg-canvas)] border border-[var(--ss-border-subtle)] p-3 flex items-center justify-center">
              <HeroExchangeIllustration />
            </div>
          </div>
        </div>
      </div>

      {/* SkillMatch Recommendations */}
      <section
        aria-label="SkillMatch recommendations"
        data-testid="skillmatch-section"
        className="rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-4 sm:p-5 shadow-[var(--ss-shadow-card)] space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-[var(--ss-brand-primary)] dark:text-[var(--ss-accent-lime)]" />
            <h2 className="text-sm sm:text-base font-extrabold text-[var(--ss-ink-primary)]">
              SkillMatch ·{' '}
              {skillMatch.hasBookingHistory
                ? 'Recommended for You'
                : 'Discovery Recommendations'}
            </h2>
          </div>
          <span className="text-xs text-[var(--ss-ink-secondary)]">
            Filtered by wallet ({activeMember.availableCredits} cr), ratings &amp; conflict-free
            slots
          </span>
        </div>

        {skillMatch.reachedBookingCap ? (
          <p className="text-xs text-[var(--ss-ink-secondary)] bg-[var(--ss-bg-canvas)] rounded-xl px-3.5 py-2.5 border border-[var(--ss-border-subtle)]">
            {activeMember.name} currently has 3/3 active bookings. Complete or cancel a session to
            unlock new recommendations.
          </p>
        ) : skillMatch.recommendations.length === 0 ? (
          <p className="text-xs text-[var(--ss-ink-secondary)] bg-[var(--ss-bg-canvas)] rounded-xl px-3.5 py-2.5 border border-[var(--ss-border-subtle)]">
            No conflict-free affordable matches are currently available for {activeMember.name}.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {skillMatch.recommendations.map((rec) => (
              <div
                key={rec.offer.id}
                data-testid={`skillmatch-card-${rec.offer.id}`}
                className="rounded-xl bg-[var(--ss-bg-canvas)] border border-[var(--ss-border-subtle)] p-3.5 flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--ss-bg-lime-soft)] text-[var(--ss-brand-primary)] dark:text-[var(--ss-accent-lime)]">
                      {rec.isDiscovery ? 'Discovery Pick' : 'SkillMatch'}
                    </span>
                    <span className="text-xs font-bold tabular-nums text-[var(--ss-credit-gold-ink)]">
                      {rec.offer.creditCost} cr · {rec.offer.durationMinutes}m
                    </span>
                  </div>
                  <div className="text-sm font-bold text-[var(--ss-ink-primary)] truncate">
                    {rec.offer.title}
                  </div>
                  <div className="text-xs text-[var(--ss-ink-secondary)] truncate">
                    {rec.offer.mentorName} · {rec.reason}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--ss-border-subtle)]">
                  <span className="text-[11px] text-[var(--ss-ink-secondary)] truncate">
                    {formatSlotWindow(rec.recommendedSlot.startTime, rec.recommendedSlot.endTime)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectOfferToBook(rec.offer)}
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-[var(--ss-brand-primary)] hover:bg-[var(--ss-brand-primary-hover)] text-white text-xs font-semibold cursor-pointer"
                  >
                    Book
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Discovery Toolbar */}
      <div
        id="marketplace-discovery"
        ref={discoveryRef}
        className="scroll-mt-24 rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] p-3.5 sm:p-4 shadow-[var(--ss-shadow-card)] space-y-3"
      >
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--ss-ink-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by skill title or mentor name..."
              aria-label="Search skills by title or mentor"
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] text-sm text-[var(--ss-ink-primary)] placeholder:text-[var(--ss-ink-muted)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] text-sm font-medium text-[var(--ss-ink-primary)]"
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
              className="px-3 py-2 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] text-sm font-medium text-[var(--ss-ink-primary)]"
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
              className="px-3 py-2 rounded-xl border border-[var(--ss-border-subtle)] bg-[var(--ss-bg-canvas)] text-sm font-medium text-[var(--ss-ink-primary)]"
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

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--ss-border-subtle)] text-xs">
          <span
            data-testid="marketplace-result-count"
            className="font-semibold text-[var(--ss-ink-secondary)] tabular-nums"
          >
            Showing {filteredAndSortedOffers.length} of {activeOffers.length} offers
          </span>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1.5 font-semibold text-[var(--ss-brand-primary)] dark:text-[var(--ss-accent-lime)] hover:underline cursor-pointer"
            >
              <FilterX className="w-3.5 h-3.5" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Offer Grid */}
      {filteredAndSortedOffers.length === 0 ? (
        <div className="rounded-2xl bg-[var(--ss-bg-surface)] border border-dashed border-[var(--ss-border-strong)] p-10 text-center space-y-3">
          <p className="text-base font-bold text-[var(--ss-ink-primary)]">
            No matching skill offers found.
          </p>
          <p className="text-sm text-[var(--ss-ink-secondary)]">
            Try clearing search filters or check Mentor Desk to publish a new session.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--ss-brand-primary)] text-white px-4 py-2 text-sm font-semibold hover:bg-[var(--ss-brand-primary-hover)] cursor-pointer"
            >
              <FilterX className="w-4 h-4" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {filteredAndSortedOffers.map((offer, index) => {
            const mentor = workspace.members.find((m) => m.id === offer.mentorId);
            const openSlots = getOpenFutureSlots(workspace.slots, offer.id, nowMs);
            const ratingSummary = getOfferRatingSummary(workspace.ratings, offer.id);
            const isOwnOffer = offer.mentorId === activeMember.id;
            const insufficientCredits = activeMember.availableCredits < offer.creditCost;
            const isFullyBooked = openSlots.length === 0;
            const nextOpenSlot = openSlots[0];

            const stateBadge = isOwnOffer
              ? {
                  label: 'Your Offer',
                  cls: 'bg-[var(--ss-bg-lime-soft)] text-[var(--ss-brand-primary)] dark:text-[var(--ss-accent-lime)] border-[var(--ss-brand-primary)]/25'
                }
              : isFullyBooked
                ? {
                    label: 'Fully Booked',
                    cls: 'bg-[var(--ss-fully-booked-bg)] text-[var(--ss-fully-booked)] border-[var(--ss-fully-booked-border)]'
                  }
                : insufficientCredits
                  ? {
                      label: 'Insufficient Credits',
                      cls: 'bg-[var(--ss-warning-bg)] text-[var(--ss-warning)] border-[var(--ss-warning-border)]'
                    }
                  : {
                      label: 'Available',
                      cls: 'bg-[var(--ss-success-bg)] text-[var(--ss-success)] border-[var(--ss-success-border)]'
                    };

            return (
              <motion.article
                key={offer.id}
                data-testid={`offer-card-${offer.id}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, delay: Math.min(index, 6) * 0.02 }}
                className="group rounded-2xl bg-[var(--ss-bg-surface)] border border-[var(--ss-border-subtle)] hover:border-[var(--ss-brand-primary)]/45 p-4 shadow-[var(--ss-shadow-card)] hover:shadow-[var(--ss-shadow-card-hover)] transition duration-150 flex flex-col justify-between gap-3.5"
              >
                <div className="space-y-3">
                  <CategoryArtwork category={offer.category} title={offer.title} />

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${stateBadge.cls}`}
                      >
                        {stateBadge.label}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--ss-bg-muted)] text-[var(--ss-ink-secondary)]">
                        {offer.level}
                      </span>
                    </div>

                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ss-bg-amber-soft)] border border-[var(--ss-credit-gold)]/40 text-[var(--ss-credit-gold-ink)] px-2.5 py-0.5 text-xs font-bold tabular-nums">
                      <Coins className="w-3.5 h-3.5" />
                      {offer.creditCost} cr
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h2 className="text-base sm:text-lg font-bold leading-snug text-[var(--ss-ink-primary)]">
                      {offer.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--ss-ink-secondary)] leading-relaxed line-clamp-2">
                      {offer.description}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 pt-2.5 border-t border-[var(--ss-border-subtle)]">
                  <div className="flex items-center justify-between text-xs text-[var(--ss-ink-secondary)]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-6 h-6 rounded-full text-[10px] font-bold text-white flex items-center justify-center shrink-0"
                        style={{ backgroundColor: mentor?.avatarColor ?? '#163E32' }}
                      >
                        {offer.mentorName
                          .split(' ')
                          .map((p) => p[0])
                          .join('')
                          .slice(0, 2)}
                      </span>
                      <span className="font-semibold text-[var(--ss-ink-primary)] truncate">
                        {offer.mentorName}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 tabular-nums shrink-0">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {offer.durationMinutes}m
                      </span>
                      <span className="inline-flex items-center gap-1 text-[var(--ss-credit-gold-ink)] font-semibold">
                        <Star className="w-3.5 h-3.5 fill-[var(--ss-credit-gold)] text-[var(--ss-credit-gold)]" />
                        {ratingSummary.average !== null
                          ? `${ratingSummary.average} (${ratingSummary.count})`
                          : 'New'}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-[var(--ss-ink-secondary)] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 shrink-0 text-[var(--ss-brand-primary)] dark:text-[var(--ss-accent-lime)]" />
                    {nextOpenSlot ? (
                      <span className="truncate">
                        <strong>{openSlots.length}</strong> open{' '}
                        {openSlots.length === 1 ? 'slot' : 'slots'} ·{' '}
                        {formatSlotWindow(nextOpenSlot.startTime, nextOpenSlot.endTime)}
                      </span>
                    ) : (
                      <span className="font-semibold text-[var(--ss-fully-booked)]">
                        0 available future slots
                      </span>
                    )}
                  </div>

                  {isOwnOffer ? (
                    <div className="space-y-1.5">
                      <p className="text-[11px] text-[var(--ss-ink-secondary)]">
                        You own this offer — self-booking is disabled.
                      </p>
                      <button
                        type="button"
                        onClick={onNavigateToMentorDesk}
                        className="w-full py-2 px-4 rounded-xl border border-[var(--ss-brand-primary)] text-[var(--ss-brand-primary)] dark:text-[var(--ss-accent-lime)] dark:border-[var(--ss-accent-lime)]/50 text-sm font-semibold hover:bg-[var(--ss-bg-accent-soft)] transition cursor-pointer"
                      >
                        Manage in Mentor Desk
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isFullyBooked || insufficientCredits}
                      onClick={() => onSelectOfferToBook(offer)}
                      className="w-full py-2 px-4 rounded-xl bg-[var(--ss-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--ss-brand-primary-hover)] transition cursor-pointer disabled:bg-[var(--ss-bg-muted)] disabled:text-[var(--ss-ink-secondary)] disabled:border disabled:border-[var(--ss-border-subtle)] disabled:cursor-not-allowed"
                    >
                      {isFullyBooked
                        ? 'Fully Booked'
                        : insufficientCredits
                          ? `Need ${offer.creditCost} Credits (${activeMember.availableCredits} avail)`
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
