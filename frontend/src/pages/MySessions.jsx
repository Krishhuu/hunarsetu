import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  RefreshCw,
  Star,
  User,
} from 'lucide-react';
import { CancelBookingModal } from '../components/CancelBookingModal';
import { EmptyState } from '../components/EmptyState';
import { Reveal } from '../components/Reveal';
import { api } from '../services/api';

const STATUS_BADGES = {
  Booked: {
    style: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300',
    icon: Clock,
  },
  Completed: {
    style: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300',
    icon: CheckCircle2,
  },
  Cancelled: {
    style: 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300',
    icon: Ban,
  },
};

const TABS = [
  { id: 'All', label: 'All Sessions' },
  { id: 'Booked', label: 'Upcoming / Booked' },
  { id: 'Completed', label: 'Completed' },
  { id: 'Cancelled', label: 'Cancelled' },
];

function formatSessionDate(isoString) {
  return new Date(isoString).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatSessionTimeRange(startIso, endIso) {
  const start = new Date(startIso).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
  const end = new Date(endIso).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${start} – ${end}`;
}

export function MySessions({ selectedMember, onDataChange }) {
  const [bookings, setBookings] = useState([]);
  const [activeTab, setActiveTab] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  const [ratingDrafts, setRatingDrafts] = useState({});
  const [submittingRatingId, setSubmittingRatingId] = useState(null);
  const [ratingErrors, setRatingErrors] = useState({});

  const fetchBookings = useCallback(
    async (signal) => {
      if (!selectedMember?.id) {
        setBookings([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const data = await api.getBookings(selectedMember.id, signal);
        setBookings(data);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to load sessions');
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [selectedMember?.id]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchBookings(controller.signal);
    return () => controller.abort();
  }, [fetchBookings]);

  const handleAfterMutation = async () => {
    await fetchBookings();
    if (onDataChange) {
      await onDataChange();
    }
  };

  const handleRateSubmit = async (bookingId) => {
    const score = ratingDrafts[bookingId] ?? 5;
    if (submittingRatingId === bookingId) return;

    setSubmittingRatingId(bookingId);
    setRatingErrors((prev) => ({ ...prev, [bookingId]: null }));
    try {
      await api.rateBooking(bookingId, selectedMember.id, score);
      await handleAfterMutation();
    } catch (err) {
      setRatingErrors((prev) => ({
        ...prev,
        [bookingId]: err.message || 'Failed to submit rating.',
      }));
    } finally {
      setSubmittingRatingId(null);
    }
  };

  if (!selectedMember) {
    return (
      <EmptyState
        title="No Demo Member Selected"
        description="Choose a demo member from the top bar to view their booked, completed, and cancelled sessions."
      />
    );
  }

  const counts = {
    All: bookings.length,
    Booked: bookings.filter((b) => b.status === 'Booked').length,
    Completed: bookings.filter((b) => b.status === 'Completed').length,
    Cancelled: bookings.filter((b) => b.status === 'Cancelled').length,
  };

  const filteredBookings =
    activeTab === 'All' ? bookings : bookings.filter((b) => b.status === activeTab);

  return (
    <div className="space-y-7">
      <Reveal>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
              Session Lifecycle
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl">
              My Sessions
            </h1>
            <p className="text-sm text-[var(--muted)]">
              Learner bookings, cancellations, and ratings for{' '}
              <span className="font-medium text-[var(--ink)]">{selectedMember.name}</span>.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchBookings()}
            disabled={loading}
            className="inline-flex items-center gap-2 self-start rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-2)] disabled:opacity-50 sm:self-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </Reveal>

      {/* Filter Tabs */}
      <Reveal delay={40}>
        <div
          role="tablist"
          aria-label="Session status filter"
          className="inline-flex flex-wrap gap-1.5 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-1.5"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-[var(--ink)] text-[var(--background)] shadow-xs'
                    : 'text-[var(--foreground)] hover:bg-[var(--surface-2)]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] ${
                    isActive
                      ? 'bg-[var(--accent)] text-white'
                      : 'bg-[var(--background)] text-[var(--muted)]'
                  }`}
                >
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>
      </Reveal>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchBookings()}
            className="self-start rounded-full bg-red-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-3xl border border-[var(--line)] bg-[var(--surface)]"
            />
          ))}
        </div>
      ) : filteredBookings.length === 0 ? (
        <EmptyState
          title={`No ${activeTab === 'All' ? '' : activeTab.toLowerCase() + ' '}sessions`}
          description={
            activeTab === 'All'
              ? 'Head to the Marketplace to book a peer-taught skill session.'
              : `No sessions currently have status "${activeTab}".`
          }
          actionLabel={activeTab !== 'All' ? 'Show All Sessions' : undefined}
          onAction={activeTab !== 'All' ? () => setActiveTab('All') : undefined}
        />
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => {
            const statusCfg = STATUS_BADGES[booking.status] || STATUS_BADGES.Booked;
            const StatusIcon = statusCfg.icon;
            const draftScore = ratingDrafts[booking.id] ?? 5;

            return (
              <article
                key={booking.id}
                className="hs-card-3d rounded-3xl border border-[var(--line)] bg-[var(--card-bg)] p-6 hover:border-[var(--accent)]/50"
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink)]">
                        {booking.booking_code}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusCfg.style}`}
                      >
                        <StatusIcon className="h-3 w-3" />
                        {booking.status}
                      </span>
                    </div>

                    <h2 className="text-lg font-semibold tracking-tight text-[var(--ink)]">
                      {booking.offer_title}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5" />
                        Mentor: <strong className="text-[var(--ink)]">{booking.mentor_name}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5" />
                        Learner: <strong className="text-[var(--ink)]">{booking.learner_name}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatSessionDate(booking.slot_start_at)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        {formatSessionTimeRange(booking.slot_start_at, booking.slot_end_at)} ({booking.duration_minutes} min)
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink)]">
                        <Coins className="h-3.5 w-3.5 text-[var(--accent)]" />
                        {booking.credit_cost} {booking.credit_cost === 1 ? 'credit' : 'credits'} paid
                      </span>
                    </div>
                  </div>

                  {/* Action Area */}
                  <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
                    {booking.status === 'Booked' && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(booking)}
                        className="rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500/30 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
                      >
                        Cancel Session
                      </button>
                    )}

                    {booking.status === 'Completed' && booking.rating_score !== null && (
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
                        <Star className="h-4 w-4 fill-[var(--accent-from)] text-[var(--accent-from)]" />
                        <span>Rated {booking.rating_score} / 5</span>
                      </div>
                    )}

                    {booking.status === 'Completed' && booking.rating_score === null && (
                      <div className="flex flex-col items-start gap-2 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3.5 lg:items-end">
                        <span className="text-xs font-medium text-[var(--ink)]">
                          Rate this completed session
                        </span>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1" role="group" aria-label="Star rating">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                aria-label={`Rate ${star} stars`}
                                onClick={() =>
                                  setRatingDrafts((prev) => ({ ...prev, [booking.id]: star }))
                                }
                                className="rounded p-0.5 transition hover:scale-110"
                              >
                                <Star
                                  className={`h-5 w-5 ${
                                    star <= draftScore
                                      ? 'fill-[var(--accent-from)] text-[var(--accent-from)]'
                                      : 'text-[var(--subtle)]'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            disabled={submittingRatingId === booking.id}
                            onClick={() => handleRateSubmit(booking.id)}
                            className="rounded-full bg-[var(--ink)] px-3.5 py-1.5 text-xs font-semibold text-[var(--background)] transition hover:bg-[var(--accent)] hover:text-white disabled:opacity-50"
                          >
                            {submittingRatingId === booking.id ? 'Saving...' : 'Submit Rating'}
                          </button>
                        </div>
                        {ratingErrors[booking.id] && (
                          <p className="text-xs text-red-600 dark:text-red-400">
                            {ratingErrors[booking.id]}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {cancelTarget && (
        <CancelBookingModal
          booking={cancelTarget}
          memberId={selectedMember.id}
          onClose={() => setCancelTarget(null)}
          onCancelled={handleAfterMutation}
        />
      )}
    </div>
  );
}
