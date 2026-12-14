import { Clock, Coins, Layers, Sparkles, Star, User } from 'lucide-react';

export function Marketplace({ offers, loading, error, selectedMember, healthStatus }) {
  return (
    <div className="space-y-6">
      {/* Landing / Overview Banner */}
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

        {/* Concise Summary */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <p className="text-xs font-medium text-stone-500 dark:text-zinc-400">Available Skills</p>
            <p className="mt-1 text-2xl font-bold text-stone-900 dark:text-zinc-100">
              {loading ? '—' : offers.length}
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

      {/* Seeded Offers Preview (Phase 1 DB Connectivity Verification) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-stone-900 dark:text-zinc-100">
              Skill Marketplace
            </h2>
            <p className="text-sm text-stone-500 dark:text-zinc-400">
              Loaded directly from SQLite via FastAPI. Search, filters, and booking actions arrive in Phases 2 &amp; 3.
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            Failed to load offers: {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-44 animate-pulse rounded-2xl border border-stone-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {offers.map((offer) => (
              <article
                key={offer.id}
                className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-xs transition hover:border-emerald-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-emerald-800"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-700 dark:bg-zinc-800 dark:text-zinc-300">
                      <Layers className="h-3 w-3" />
                      {offer.category}
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {offer.level}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold leading-snug text-stone-900 dark:text-zinc-100">
                    {offer.title}
                  </h3>

                  <div className="flex items-center gap-2 text-xs text-stone-600 dark:text-zinc-400">
                    <User className="h-3.5 w-3.5" />
                    <span>Mentor: {offer.mentor_name}</span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3 text-xs dark:border-zinc-800">
                  <div className="flex items-center gap-3 text-stone-600 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {offer.duration_minutes}m
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                      <Coins className="h-3.5 w-3.5" />
                      {offer.credit_cost} cr
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 text-amber-500" />
                      {offer.average_rating ?? 'New'}
                    </span>
                  </div>

                  <span className="font-medium text-stone-700 dark:text-zinc-300">
                    {offer.open_slots_count} open slots
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
