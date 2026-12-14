import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  Filter,
  RotateCcw,
  Search,
} from 'lucide-react';
import { BookingModal } from '../components/BookingModal';
import { EmptyState } from '../components/EmptyState';
import { LiquidRevealHero } from '../components/LiquidRevealHero';
import { Reveal } from '../components/Reveal';
import { SkillCard } from '../components/SkillCard';
import { api } from '../services/api';

const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

export function Marketplace({
  categories,
  totalOffersCount,
  selectedMember,
  healthStatus,
  initialError,
  onBookingSuccess,
  onNavigate,
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [level, setLevel] = useState('');
  const [sort, setSort] = useState('default');

  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(initialError || null);
  const [activeOffer, setActiveOffer] = useState(null);

  const hasActiveFilters = Boolean(search.trim() || category || level || sort !== 'default');

  const fetchOffers = useCallback(
    async (signal) => {
      setLoading(true);
      setError(null);
      try {
        const data = await api.getOffers({ search, category, level, sort }, signal);
        setOffers(data);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to load skill offers from backend');
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [search, category, level, sort]
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchOffers(controller.signal);
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [fetchOffers]);

  const handleClearFilters = () => {
    setSearch('');
    setCategory('');
    setLevel('');
    setSort('default');
  };

  const handleAfterBooking = async () => {
    await fetchOffers();
    if (onBookingSuccess) {
      await onBookingSuccess();
    }
  };

  return (
    <div className="space-y-8">
      {/* Interactive Liquid Cursor Hero */}
      <Reveal>
        <LiquidRevealHero
          selectedMember={selectedMember}
          totalOffersCount={totalOffersCount || offers.length}
          healthStatus={healthStatus}
          onNavigate={onNavigate}
        />
      </Reveal>

      {/* Search, Filters & Grid */}
      <Reveal delay={60}>
        <section id="discover-skills" className="space-y-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-[var(--ink)] sm:text-2xl">
                Discover Skills
              </h2>
              <p className="text-sm text-[var(--muted)]">
                Search by skill or mentor, combine category and level filters, or sort results.
              </p>
            </div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]" aria-live="polite">
              {loading
                ? 'Loading offers...'
                : `${offers.length} matching ${offers.length === 1 ? 'offer' : 'offers'}`}
            </div>
          </div>

          {/* Filter Bar */}
          <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-12">
              <div className="xl:col-span-4">
                <label
                  htmlFor="marketplace-search"
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
                >
                  Search skill or mentor
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
                  <input
                    id="marketplace-search"
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="e.g. FastAPI, Figma, Aarav..."
                    className="w-full rounded-full border border-[var(--line)] bg-[var(--background)] py-2.5 pl-10 pr-4 text-sm text-[var(--ink)] placeholder:text-[var(--subtle)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
                  />
                </div>
              </div>

              <div className="xl:col-span-3">
                <label
                  htmlFor="marketplace-category"
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
                >
                  Category
                </label>
                <div className="relative">
                  <Filter className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
                  <select
                    id="marketplace-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-full border border-[var(--line)] bg-[var(--background)] py-2.5 pl-10 pr-4 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
                  >
                    <option value="">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="xl:col-span-2">
                <label
                  htmlFor="marketplace-level"
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
                >
                  Skill Level
                </label>
                <select
                  id="marketplace-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  className="w-full rounded-full border border-[var(--line)] bg-[var(--background)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
                >
                  <option value="">All Levels</option>
                  {LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div className="xl:col-span-3">
                <label
                  htmlFor="marketplace-sort"
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
                >
                  Sort By
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <ArrowUpDown className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
                    <select
                      id="marketplace-sort"
                      value={sort}
                      onChange={(e) => setSort(e.target.value)}
                      className="w-full rounded-full border border-[var(--line)] bg-[var(--background)] py-2.5 pl-10 pr-4 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
                    >
                      <option value="default">Default Order</option>
                      <option value="cost_asc">Credit Cost: Low to High</option>
                      <option value="rating_desc">Rating: High to Low</option>
                    </select>
                  </div>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      title="Clear all filters"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--background)] px-3.5 py-2.5 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-2)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Error State */}
          {error && (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>Failed to load offers: {error}</span>
              </div>
              <button
                type="button"
                onClick={() => fetchOffers()}
                className="self-start rounded-full bg-red-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 sm:self-auto"
              >
                Retry
              </button>
            </div>
          )}

          {/* Grid */}
          {loading ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-56 animate-pulse rounded-3xl border border-[var(--line)] bg-[var(--surface)]"
                />
              ))}
            </div>
          ) : offers.length === 0 && !error ? (
            <EmptyState
              title="No matching skills found"
              description="Try adjusting your search keywords, category, or skill level filters to discover more sessions."
              actionLabel={hasActiveFilters ? 'Clear Filters' : undefined}
              onAction={hasActiveFilters ? handleClearFilters : undefined}
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {offers.map((offer) => (
                <SkillCard
                  key={offer.id}
                  offer={offer}
                  selectedMember={selectedMember}
                  onBook={setActiveOffer}
                />
              ))}
            </div>
          )}
        </section>
      </Reveal>

      {activeOffer && (
        <BookingModal
          offer={activeOffer}
          selectedMember={selectedMember}
          onClose={() => setActiveOffer(null)}
          onBookingSuccess={handleAfterBooking}
        />
      )}
    </div>
  );
}
