import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ArrowUpDown, Filter, RotateCcw, Search, Sparkles } from 'lucide-react';
import { BookingModal } from '../components/BookingModal';
import { EmptyState } from '../components/EmptyState';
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
    <div className="space-y-6">
      {/* Brand & Roll Number Overview Banner */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>हुनर से हुनर तक। • Peer Skill Exchange</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900 dark:text-zinc-100 sm:text-3xl">
              HunarSetu <span className="font-normal text-stone-500 dark:text-zinc-400">• हुनरसेतु</span>
            </h1>
            <p className="text-base font-medium text-emerald-700 dark:text-emerald-400">
              Your Skills. Someone&apos;s Future.
            </p>
            <p className="max-w-2xl text-sm text-stone-600 dark:text-zinc-400">
              Exchange knowledge with fellow students using time credits instead of money. Teach what you know,
              earn credits when sessions complete, and spend credits to learn new skills.
            </p>
          </div>

          <div className="shrink-0 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 dark:border-emerald-900/60 dark:bg-emerald-950/40">
            <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300">Roll Number</p>
            <p className="font-mono text-lg font-bold text-emerald-900 dark:text-emerald-200">
              2601040001
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <p className="text-xs font-medium text-stone-500 dark:text-zinc-400">Available Skills</p>
            <p className="mt-1 text-2xl font-bold text-stone-900 dark:text-zinc-100">
              {totalOffersCount || (loading ? '—' : offers.length)}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <p className="text-xs font-medium text-stone-500 dark:text-zinc-400">
              {selectedMember ? `${selectedMember.name}'s Balance` : 'Demo Wallet Balance'}
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {selectedMember ? `${selectedMember.balance} Credits` : '—'}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <p className="text-xs font-medium text-stone-500 dark:text-zinc-400">Backend Status</p>
            <p className="mt-1 text-2xl font-bold text-stone-900 dark:text-zinc-100">
              {healthStatus === 'ok' ? 'Healthy' : 'Checking...'}
            </p>
          </div>
        </div>
      </section>

      {/* Discover Skills Header + Search / Filter / Sort Controls */}
      <section className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-stone-900 dark:text-zinc-100">
              Discover Skills
            </h2>
            <p className="text-sm text-stone-500 dark:text-zinc-400">
              Browse peer-taught sessions. Search by skill or mentor, filter by category and level, or sort results.
            </p>
          </div>
          <div className="text-sm font-medium text-stone-700 dark:text-zinc-300" aria-live="polite">
            {loading ? 'Loading offers...' : `${offers.length} matching ${offers.length === 1 ? 'offer' : 'offers'}`}
          </div>
        </div>

        {/* Filter Bar */}
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-12">
            {/* Search */}
            <div className="xl:col-span-4">
              <label htmlFor="marketplace-search" className="mb-1 block text-xs font-medium text-stone-600 dark:text-zinc-400">
                Search skill or mentor
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  id="marketplace-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="e.g. FastAPI, Figma, Aarav..."
                  className="w-full rounded-xl border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                />
              </div>
            </div>

            {/* Category */}
            <div className="xl:col-span-3">
              <label htmlFor="marketplace-category" className="mb-1 block text-xs font-medium text-stone-600 dark:text-zinc-400">
                Category
              </label>
              <div className="relative">
                <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <select
                  id="marketplace-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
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

            {/* Level */}
            <div className="xl:col-span-2">
              <label htmlFor="marketplace-level" className="mb-1 block text-xs font-medium text-stone-600 dark:text-zinc-400">
                Skill Level
              </label>
              <select
                id="marketplace-level"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                <option value="">All Levels</option>
                {LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort */}
            <div className="xl:col-span-3">
              <label htmlFor="marketplace-sort" className="mb-1 block text-xs font-medium text-stone-600 dark:text-zinc-400">
                Sort By
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <select
                    id="marketplace-sort"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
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
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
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
            className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>Failed to load offers: {error}</span>
            </div>
            <button
              type="button"
              onClick={() => fetchOffers()}
              className="self-start rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 sm:self-auto"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading / Empty / Results Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-52 animate-pulse rounded-2xl border border-stone-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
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
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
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
