import {
  ArrowUpRight,
  Ban,
  CalendarClock,
  CheckCircle2,
  Clock,
  Coins,
  Lock,
  Star,
  User,
} from 'lucide-react';

const LEVEL_STYLES = {
  Beginner: 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]',
  Intermediate: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300',
  Advanced: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300',
};

export function SkillCard({ offer, selectedMember, onBook }) {
  const isFullyBooked = offer.open_slots_count === 0;
  const isOwnOffer = Boolean(selectedMember && offer.mentor_id === selectedMember.id);
  const canBook = !isFullyBooked && !isOwnOffer && Boolean(selectedMember);

  let statusBadge;
  if (isFullyBooked) {
    statusBadge = (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
        <Ban className="h-3 w-3" />
        Fully Booked
      </span>
    );
  } else if (isOwnOffer) {
    statusBadge = (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
        <Lock className="h-3 w-3" />
        Your Offer
      </span>
    );
  } else {
    statusBadge = (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
        <CheckCircle2 className="h-3 w-3" />
        Available
      </span>
    );
  }

  return (
    <article
      className={`hs-card-3d group flex flex-col justify-between rounded-3xl border border-[var(--line)] bg-[var(--card-bg)] p-6 ${
        isFullyBooked ? 'opacity-85' : 'hover:border-[var(--accent)]/60'
      }`}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-[var(--surface)] px-3 py-1 text-[11px] font-medium text-[var(--foreground)]">
            {offer.category}
          </span>
          <div className="flex items-center gap-1.5">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                LEVEL_STYLES[offer.level] || LEVEL_STYLES.Beginner
              }`}
            >
              {offer.level}
            </span>
            {statusBadge}
          </div>
        </div>

        <div>
          <h3 className="text-lg font-semibold leading-snug tracking-tight text-[var(--ink)]">
            {offer.title}
          </h3>
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
            <User className="h-3.5 w-3.5 shrink-0" />
            <span>Mentored by {offer.mentor_name}</span>
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-4 border-t border-[var(--line)] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-3 text-[var(--muted)]">
            <span className="inline-flex items-center gap-1" title="Session duration">
              <Clock className="h-3.5 w-3.5" />
              {offer.duration_minutes} min
            </span>
            <span
              className="inline-flex items-center gap-1 font-semibold text-[var(--ink)]"
              title="Credit cost"
            >
              <Coins className="h-3.5 w-3.5 text-[var(--accent)]" />
              {offer.credit_cost} {offer.credit_cost === 1 ? 'credit' : 'credits'}
            </span>
            <span className="inline-flex items-center gap-1" title="Average rating">
              <Star className="h-3.5 w-3.5 text-[var(--accent-from)]" />
              {offer.average_rating !== null
                ? `${offer.average_rating.toFixed(1)} (${offer.rating_count})`
                : 'No ratings yet'}
            </span>
          </div>

          <span
            className={`inline-flex items-center gap-1 font-medium ${
              isFullyBooked ? 'text-red-600 dark:text-red-400' : 'text-[var(--ink)]'
            }`}
          >
            <CalendarClock className="h-3.5 w-3.5 text-[var(--muted)]" />
            {offer.open_slots_count} {offer.open_slots_count === 1 ? 'slot' : 'slots'}
          </span>
        </div>

        {isOwnOffer && !isFullyBooked && (
          <p className="rounded-2xl border border-amber-200 bg-amber-50/80 px-3.5 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
            You are the mentor for this skill, so you cannot book your own offer.
          </p>
        )}

        {canBook ? (
          <button
            type="button"
            onClick={() => onBook?.(offer)}
            className="hs-btn-3d flex w-full items-center justify-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2.5 text-xs font-semibold text-[var(--background)] hover:bg-[var(--accent)] hover:text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
          >
            <span>Book Session</span>
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        ) : (
          <button
            type="button"
            disabled
            aria-disabled="true"
            className={`w-full cursor-not-allowed rounded-full border px-4 py-2.5 text-xs font-semibold ${
              isFullyBooked
                ? 'border-red-200 bg-red-50/80 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300'
                : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]'
            }`}
          >
            {isFullyBooked ? 'Fully Booked' : 'Cannot Book Own Offer'}
          </button>
        )}
      </div>
    </article>
  );
}
