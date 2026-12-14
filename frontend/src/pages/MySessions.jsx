import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Ban,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Coins,
  RefreshCw,
  Star,
  User,
} from 'lucide-react';
import { CancelBookingModal } from '../components/CancelBookingModal';
import { EmptyState } from '../components/EmptyState';
import { api } from '../services/api';

const STATUS_BADGES = {
  Booked: {
    style: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
    icon: Clock,
  },
  Completed: {
    style: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    icon: CheckCircle2,
  },
  Cancelled: {
    style: 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300',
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

  // Per-booking rating state: { [bookingId]: score }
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
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <CalendarCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-stone-900 dark:text-zinc-100">My Sessions</h1>
            <p className="text-sm text-stone-500 dark:text-zinc-400">
              Learner sessions for <strong>{selectedMember.name}</strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fetchBookings()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 shadow-xs transition hover:bg-stone-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div
        role="tablist"
        aria-label="Session status filter"
        className="flex flex-wrap gap-2 rounded-2xl border border-stone-200 bg-white p-2 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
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
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-stone-600 hover:bg-stone-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] ${
                  isActive
                    ? 'bg-emerald-700 text-white'
                    : 'bg-stone-100 text-stone-700 dark:bg-zinc-800 dark:text-zinc-300'
                }`}
              >
                {counts[tab.id]}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchBookings()}
            className="self-start rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-stone-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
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
                className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-stone-100 px-2 py-0.5 font-mono text-xs font-bold text-stone-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {booking.booking_code}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusCfg.style}`}
                      >
                        <StatusIcon className="h-3 w-3" />
                        {booking.status}
                      </span>
                    </div>

                    <h2 className="text-lg font-semibold text-stone-900 dark:text-zinc-100">
                      {booking.offer_title}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-stone-600 dark:text-zinc-400">
                      <span className="inline-flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5" />
                        Mentor: <strong>{booking.mentor_name}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5" />
                        Learner: <strong>{booking.learner_name}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatSessionDate(booking.slot_start_at)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        {formatSessionTimeRange(booking.slot_start_at, booking.slot_end_at)} ({booking.duration_minutes} min)
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                        <Coins className="h-3.5 w-3.5" />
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
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500/30 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
                      >
                        Cancel Session
                      </button>
                    )}

                    {booking.status === 'Completed' && booking.rating_score !== null && (
                      <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
                        <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                        <span>Rated {booking.rating_score} / 5</span>
                      </div>
                    )}

                    {booking.status === 'Completed' && booking.rating_score === null && (
                      <div className="flex flex-col items-start gap-2 rounded-xl border border-stone-200 bg-stone-50 p-3 dark:border-zinc-800 dark:bg-zinc-950/60 lg:items-end">
                        <span className="text-xs font-medium text-stone-700 dark:text-zinc-300">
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
                                      ? 'fill-amber-400 text-amber-500'
                                      : 'text-stone-300 dark:text-zinc-600'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            disabled={submittingRatingId === booking.id}
                            onClick={() => handleRateSubmit(booking.id)}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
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
