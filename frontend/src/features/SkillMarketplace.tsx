import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Coins,
  FilterX,
  Search,
  Star,
  Wand2
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { CategoryArtwork } from '../components/CategoryArtwork.tsx';
import { MagneticButton } from '../components/MagneticButton.tsx';
import { InteractiveCard, StaggerRevealItem, useMotionPreferences } from '../components/MotionPrimitives.tsx';
import type { Member, Offer, SkillLevel, WorkspaceState } from '../types/skillswap.ts';
import { formatSlotWindow, getOfferRatingSummary, getOpenFutureSlots } from './formatters.ts';
import { computeSkillMatchRecommendations } from './skillMatch.ts';

interface SkillMarketplaceProps {
  workspace: WorkspaceState;
  activeMember: Member;
  externalSearch?: string;
  onExternalSearchChange?: (value: string) => void;
  onSelectOfferToBook: (offer: Offer) => void;
  onNavigateToMentorDesk: () => void;
}

type SortOption = 'featured' | 'cost-asc' | 'cost-desc' | 'rating-desc';

export function SkillMarketplace({
  workspace,
  activeMember,
  externalSearch,
  onExternalSearchChange,
  onSelectOfferToBook,
  onNavigateToMentorDesk
}: SkillMarketplaceProps) {
  const [localSearch, setLocalSearch] = useState('');
  const searchQuery = externalSearch !== undefined ? externalSearch : localSearch;
  const setSearchQuery = (val: string) => {
    if (onExternalSearchChange) {
      onExternalSearchChange(val);
    } else {
      setLocalSearch(val);
    }
  };

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedLevel, setSelectedLevel] = useState<'All' | SkillLevel>('All');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [onlyOpenSlots, setOnlyOpenSlots] = useState(false);
  const [showRecommendations, setShowRecommendations] = useState(true);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const { reducedMotion } = useMotionPreferences();

  const activeOffers = useMemo(
    () => workspace.offers.filter((offer) => offer.status === 'ACTIVE'),
    [workspace.offers]
  );

  const categories = useMemo(() => {
    const unique = new Set(activeOffers.map((offer) => offer.category));
    return ['All', ...Array.from(unique)];
  }, [activeOffers]);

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
    <section aria-labelledby="marketplace-heading" className="space-y-5">
      {/* Compact Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h1
            id="marketplace-heading"
            data-testid="marketplace-heading"
            className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--ss-ink-primary)]"
          >
            Skill Marketplace
          </h1>
          <p className="text-sm text-[var(--ss-ink-secondary)]">
            Browse peer sessions priced 1–5 credits and reserve an open slot.
          </p>
        </div>
        <span className="text-xs font-semibold text-[var(--ss-ink-secondary)] tabular-nums">
          <strong data-testid="marketplace-stat-offers" className="text-[var(--ss-ink-primary)]">
            {activeOffers.length}
          </strong>{' '}
          active offers
        </span>
      </div>

      {/* Collapsible SkillMatch Strip */}
      <section
        aria-label="SkillMatch recommendations"
        data-testid="skillmatch-section"
        className="rounded-2xl ss-glass overflow-hidden"
      >
        <button
          type="button"
          onClick={() => setShowRecommendations((prev) => !prev)}
          aria-expanded={showRecommendations}
          className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-[var(--ss-bg-muted)]/40 transition cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Wand2 className="w-4 h-4 text-[var(--ss-accent-cyan)] shrink-0" />
            <span className="text-xs sm:text-sm font-bold text-[var(--ss-ink-primary)] truncate">
              SkillMatch ·{' '}
              {skillMatch.hasBookingHistory
                ? 'Recommended for You'
                : 'Discovery Recommendations'}
            </span>
            {!skillMatch.reachedBookingCap && skillMatch.recommendations.length > 0 && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--ss-bg-accent-soft)] text-[var(--ss-accent-cyan)] tabular-nums shrink-0">
                {skillMatch.recommendations.length}
              </span>
            )}
          </div>
          <span className="text-[var(--ss-ink-secondary)] shrink-0">
            {showRecommendations ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>

        <AnimatePresence initial={false}>
          {showRecommendations && (
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: 0.16 }}
              className="border-t border-[var(--ss-border-subtle)] p-4"
            >
              {skillMatch.reachedBookingCap ? (
                <p className="text-xs text-[var(--ss-ink-secondary)]">
                  {activeMember.name} holds 3/3 active bookings. Cancel or complete one to unlock
                  recommendations.
                </p>
              ) : skillMatch.recommendations.length === 0 ? (
                <p className="text-xs text-[var(--ss-ink-secondary)]">
                  No conflict-free affordable matches are open right now for {activeMember.name}.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {skillMatch.recommendations.map((rec) => (
                    <div
                      key={rec.offer.id}
                      data-testid={`skillmatch-card-${rec.offer.id}`}
                      className="rounded-xl bg-[var(--ss-bg-surface-2)] border border-[var(--ss-border-subtle)] hover:border-[var(--ss-border-strong)] p-3 flex flex-col justify-between gap-2 transition"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-[var(--ss-accent-cyan)]">
                            {rec.isDiscovery ? 'Discovery Pick' : 'Matched'}
                          </span>
                          <span className="font-bold tabular-nums text-[var(--ss-credit-gold-ink)]">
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
                        <span className="text-[11px] text-[var(--ss-ink-muted)] truncate">
                          {formatSlotWindow(rec.recommendedSlot.startTime, rec.recommendedSlot.endTime)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectOfferToBook(rec.offer)}
                          className="shrink-0 px-3 py-1 rounded-lg ss-cta-glow text-xs font-bold cursor-pointer"
                        >
                          Book
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Discovery Toolbar + Category Pills */}
      <div
        id="marketplace-discovery"
        data-testid="marketplace-toolbar"
        className="rounded-2xl ss-glass p-4 space-y-3"
      >
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--ss-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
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
                className="rounded accent-[var(--ss-accent-cyan)]"
              />
              <span>Open slots only</span>
            </label>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Category pills">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? 'ss-cta-glow border-transparent'
                    : 'bg-[var(--ss-bg-muted)] text-[var(--ss-ink-secondary)] border-[var(--ss-border-subtle)] hover:text-[var(--ss-ink-primary)]'
                }`}
              >
                {cat}
              </button>
            );
          })}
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
              className="inline-flex items-center gap-1.5 font-semibold text-[var(--ss-accent-cyan)] hover:underline cursor-pointer"
            >
              <FilterX className="w-3.5 h-3.5" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Offer Grid */}
      {filteredAndSortedOffers.length === 0 ? (
        <div className="rounded-2xl ss-glass border border-dashed border-[var(--ss-border-strong)] p-10 text-center space-y-3">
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
              className="inline-flex items-center gap-1.5 rounded-xl ss-cta-glow px-4 py-2 text-sm font-bold cursor-pointer"
            >
              <FilterX className="w-4 h-4" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      ) : (
        <div
          data-testid="marketplace-offers-grid"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5"
        >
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
                  cls: 'bg-[var(--ss-bg-lime-soft)] text-[var(--ss-accent-cyan)] border-[var(--ss-border-strong)]'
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
              <StaggerRevealItem key={offer.id} index={index} className="h-full">
                <InteractiveCard className="h-full rounded-2xl ss-glass-elevated p-4 hover:border-[var(--ss-border-strong)] hover:shadow-[var(--ss-shadow-card-hover)]">
                  <article
                    data-testid={`offer-card-${offer.id}`}
                    className="flex flex-col justify-between gap-3.5 h-full"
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

                        <span
                          data-testid="offer-cost-badge"
                          className="inline-flex items-center gap-1 rounded-full bg-[var(--ss-bg-amber-soft)] border border-[var(--ss-credit-gold)]/35 text-[var(--ss-credit-gold-ink)] px-2.5 py-0.5 text-xs font-bold tabular-nums"
                        >
                          <Coins className="w-3.5 h-3.5" />
                          {offer.creditCost} cr
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h2 className="text-base font-bold leading-snug text-[var(--ss-ink-primary)]">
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
                            style={{ backgroundColor: mentor?.avatarColor ?? '#2DD4BF' }}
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
                        <Calendar className="w-3.5 h-3.5 shrink-0 text-[var(--ss-accent-cyan)]" />
                        {nextOpenSlot ? (
                          <span className="truncate">
                            <strong className="text-[var(--ss-ink-primary)]">{openSlots.length}</strong>{' '}
                            open {openSlots.length === 1 ? 'slot' : 'slots'} ·{' '}
                            {formatSlotWindow(nextOpenSlot.startTime, nextOpenSlot.endTime)}
                          </span>
                        ) : (
                          <span className="font-semibold text-[var(--ss-fully-booked)]">
                            0 available future slots
                          </span>
                        )}
                      </div>

                      {isOwnOffer ? (
                        <button
                          type="button"
                          onClick={onNavigateToMentorDesk}
                          className="w-full py-2 px-4 rounded-xl border border-[var(--ss-border-strong)] text-[var(--ss-accent-cyan)] text-xs sm:text-sm font-semibold hover:bg-[var(--ss-bg-accent-soft)] transition cursor-pointer"
                          title="You own this offer — self-booking is disabled"
                        >
                          Your Offer · Manage in Mentor Desk
                        </button>
                      ) : (
                        <MagneticButton
                          type="button"
                          data-testid={!isFullyBooked && !insufficientCredits ? 'offer-book-btn' : undefined}
                          disabled={isFullyBooked || insufficientCredits}
                          onClick={() => onSelectOfferToBook(offer)}
                          maxShiftPx={4}
                          className={`w-full py-2.5 px-4 rounded-xl text-sm font-bold transition ${
                            isFullyBooked || insufficientCredits
                              ? 'bg-[var(--ss-bg-muted)] text-[var(--ss-ink-muted)] border border-[var(--ss-border-subtle)] cursor-not-allowed'
                              : 'ss-cta-glow cursor-pointer'
                          }`}
                        >
                          {isFullyBooked
                            ? 'Fully Booked'
                            : insufficientCredits
                              ? `Need ${offer.creditCost} Credits (${activeMember.availableCredits} avail)`
                              : 'Book Session'}
                        </MagneticButton>
                      )}
                    </div>
                  </article>
                </InteractiveCard>
              </StaggerRevealItem>
            );
          })}
        </div>
      )}
    </section>
  );
}
