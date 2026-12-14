import {
  Ban,
  CalendarClock,
  CheckCircle2,
  Clock,
  Coins,
  Layers,
  Lock,
  Star,
  User,
} from 'lucide-react';

const LEVEL_STYLES = {
  Beginner: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  Intermediate: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  Advanced: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
};

export function SkillCard({ offer, selectedMember, onBook }) {
  const isFullyBooked = offer.open_slots_count === 0;
  const isOwnOffer = Boolean(selectedMember && offer.mentor_id === selectedMember.id);
  const canBook = !isFullyBooked && !isOwnOffer && Boolean(selectedMember);

  let statusBadge;
  if (isFullyBooked) {
    statusBadge = (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-950/60 dark:text-red-300">
        <Ban className="h-3 w-3" />
        Fully Booked
      </span>
    );
  } else if (isOwnOffer) {
    statusBadge = (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
        <Lock className="h-3 w-3" />
        Your Offer
      </span>
    );
  } else {
    statusBadge = (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
        <CheckCircle2 className="h-3 w-3" />
        Available
      </span>
    );
  }

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-xs transition hover:border-emerald-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-emerald-800">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-700 dark:bg-zinc-800 dark:text-zinc-300">
            <Layers className="h-3 w-3" />
            {offer.category}
          </span>
          <div className="flex items-center gap-1.5">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                LEVEL_STYLES[offer.level] || LEVEL_STYLES.Beginner
              }`}
            >
              {offer.level}
            </span>
            {statusBadge}
          </div>
        </div>

        <h3 className="text-base font-semibold leading-snug text-stone-900 dark:text-zinc-100">
          {offer.title}
        </h3>

        <div className="flex items-center gap-2 text-xs text-stone-600 dark:text-zinc-400">
          <User className="h-3.5 w-3.5 shrink-0" />
          <span>Mentor: {offer.mentor_name}</span>
        </div>
      </div>

      <div className="mt-4 space-y-3 border-t border-stone-100 pt-3 dark:border-zinc-800">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3 text-stone-600 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1" title="Session duration">
              <Clock className="h-3.5 w-3.5" />
              {offer.duration_minutes} min
            </span>
            <span
              className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400"
              title="Credit cost"
            >
              <Coins className="h-3.5 w-3.5" />
              {offer.credit_cost} {offer.credit_cost === 1 ? 'credit' : 'credits'}
            </span>
            <span className="inline-flex items-center gap-1" title="Average rating">
              <Star className="h-3.5 w-3.5 text-amber-500" />
              {offer.average_rating !== null
                ? `${offer.average_rating.toFixed(1)} (${offer.rating_count})`
                : 'No ratings yet'}
            </span>
          </div>

          <span
            className={`inline-flex items-center gap-1 font-medium ${
              isFullyBooked
                ? 'text-red-600 dark:text-red-400'
                : 'text-stone-700 dark:text-zinc-300'
            }`}
          >
            <CalendarClock className="h-3.5 w-3.5" />
            {offer.open_slots_count} {offer.open_slots_count === 1 ? 'open slot' : 'open slots'}
          </span>
        </div>

        {isOwnOffer && !isFullyBooked && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
            You are the mentor for this skill, so you cannot book your own offer.
          </p>
        )}

        {canBook ? (
          <button
            type="button"
            onClick={() => onBook?.(offer)}
            className="w-full rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            Book Session
          </button>
        ) : (
          <button
            type="button"
            disabled
            aria-disabled="true"
            className={`w-full rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              isFullyBooked
                ? 'cursor-not-allowed border border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300'
                : 'cursor-not-allowed border border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300'
            }`}
          >
            {isFullyBooked ? 'Fully Booked' : 'Cannot Book Own Offer'}
          </button>
        )}
      </div>
    </article>
  );
}
