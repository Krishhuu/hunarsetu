import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Ban,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Coins,
  GraduationCap,
  Layers,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  User,
} from 'lucide-react';
import { CompleteSessionModal } from '../components/CompleteSessionModal';
import { EmptyState } from '../components/EmptyState';
import { api } from '../services/api';

const CATEGORIES = [
  'Programming',
  'Design',
  'Data & AI',
  'Communication',
  'Productivity',
  'Career',
];
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const DURATIONS = [30, 60];

const BOOKING_TABS = [
  { id: 'All', label: 'All Bookings' },
  { id: 'Booked', label: 'Upcoming / Booked' },
  { id: 'Completed', label: 'Completed' },
  { id: 'Cancelled', label: 'Cancelled' },
];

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

function formatDateTime(isoString) {
  return new Date(isoString).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatTimeRange(startIso, endIso) {
  const s = new Date(startIso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  const e = new Date(endIso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return `${s} – ${e}`;
}

export function MentorDesk({ selectedMember, onDataChange }) {
  const [offers, setOffers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [bookingTab, setBookingTab] = useState('All');
  const [completeTarget, setCompleteTarget] = useState(null);

  // Create Offer form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [level, setLevel] = useState(LEVELS[0]);
  const [duration, setDuration] = useState(60);
  const [creditCost, setCreditCost] = useState(3);
  const [slotInput, setSlotInput] = useState('');
  const [slots, setSlots] = useState([]); // array of ISO-8601 UTC strings
  const [slotError, setSlotError] = useState(null);

  const [submittingOffer, setSubmittingOffer] = useState(false);
  const [formError, setFormError] = useState(null);
  const [formSuccess, setFormSuccess] = useState(null);

  const fetchMentorData = useCallback(
    async (signal) => {
      if (!selectedMember?.id) {
        setOffers([]);
        setBookings([]);
        setWallet(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const [offersRes, bookingsRes, walletRes] = await Promise.all([
          api.getOffers({ mentor_id: selectedMember.id }, signal),
          api.getMentorBookings(selectedMember.id, signal),
          api.getWallet(selectedMember.id, signal),
        ]);
        setOffers(offersRes);
        setBookings(bookingsRes);
        setWallet(walletRes);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to load Mentor Desk data.');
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
    fetchMentorData(controller.signal);
    return () => controller.abort();
  }, [fetchMentorData]);

  // Reset form messages when switching members
  useEffect(() => {
    setFormError(null);
    setFormSuccess(null);
    setSlotError(null);
  }, [selectedMember?.id]);

  const handleAddSlot = () => {
    setSlotError(null);
    if (!slotInput) {
      setSlotError('Please choose a date and time for the slot.');
      return;
    }
    const parsed = new Date(slotInput);
    if (Number.isNaN(parsed.getTime())) {
      setSlotError('Invalid date/time format.');
      return;
    }
    if (parsed.getTime() <= Date.now()) {
      setSlotError('Availability slot must be in the future.');
      return;
    }
    const isoUtc = parsed.toISOString();
    if (slots.includes(isoUtc)) {
      setSlotError('That slot has already been added.');
      return;
    }
    setSlots((prev) => [...prev, isoUtc].sort());
    setSlotInput('');
  };

  const handleRemoveSlot = (isoUtc) => {
    setSlots((prev) => prev.filter((s) => s !== isoUtc));
  };

  const handleCreateOffer = async (e) => {
    e.preventDefault();
    if (!selectedMember || submittingOffer) return;

    setFormError(null);
    setFormSuccess(null);

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 3) {
      setFormError('Skill title must be at least 3 characters.');
      return;
    }
    if (slots.length === 0) {
      setFormError('Please add at least one future availability slot.');
      return;
    }

    setSubmittingOffer(true);
    try {
      const created = await api.createOffer({
        mentor_id: selectedMember.id,
        title: trimmedTitle,
        category,
        level,
        duration_minutes: Number(duration),
        credit_cost: Number(creditCost),
        slot_starts: slots,
      });
      setTitle('');
      setSlots([]);
      setSlotInput('');
      setFormSuccess(
        `Published "${created.title}" with ${created.open_slots_count} future ${
          created.open_slots_count === 1 ? 'slot' : 'slots'
        }. It is now live in the Marketplace.`
      );
      await fetchMentorData();
      if (onDataChange) {
        await onDataChange();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to publish skill offer.');
    } finally {
      setSubmittingOffer(false);
    }
  };

  const handleAfterComplete = async () => {
    await fetchMentorData();
    if (onDataChange) {
      await onDataChange();
    }
  };

  if (!selectedMember) {
    return (
      <EmptyState
        title="No Demo Member Selected"
        description="Choose a demo member from the top bar to manage their offers and incoming sessions."
      />
    );
  }

  const upcomingCount = bookings.filter((b) => b.status === 'Booked').length;
  const completedCount = bookings.filter((b) => b.status === 'Completed').length;
  const cancelledCount = bookings.filter((b) => b.status === 'Cancelled').length;
  const totalEarned = wallet?.total_earned ?? 0;

  const earningEntries = (wallet?.ledger || []).filter(
    (entry) => entry.transaction_type === 'earning' || entry.transaction_type === 'mentor_earning'
  );

  const filteredBookings =
    bookingTab === 'All' ? bookings : bookings.filter((b) => b.status === bookingTab);

  const tabCounts = {
    All: bookings.length,
    Booked: upcomingCount,
    Completed: completedCount,
    Cancelled: cancelledCount,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-stone-900 dark:text-zinc-100">Mentor Desk</h1>
            <p className="text-sm text-stone-500 dark:text-zinc-400">
              Teaching dashboard for <strong>{selectedMember.name}</strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fetchMentorData()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 shadow-xs transition hover:bg-stone-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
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
            onClick={() => fetchMentorData()}
            className="self-start rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-medium text-stone-500 dark:text-zinc-400">Skill Offers</p>
          <p className="mt-1 text-2xl font-bold text-stone-900 dark:text-zinc-100">
            {loading ? '—' : offers.length}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-medium text-stone-500 dark:text-zinc-400">Incoming Bookings</p>
          <p className="mt-1 text-2xl font-bold text-stone-900 dark:text-zinc-100">
            {loading ? '—' : bookings.length}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-medium text-stone-500 dark:text-zinc-400">Upcoming Booked</p>
          <p className="mt-1 text-2xl font-bold text-sky-600 dark:text-sky-400">
            {loading ? '—' : upcomingCount}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-medium text-stone-500 dark:text-zinc-400">Completed Sessions</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {loading ? '—' : completedCount}
          </p>
        </div>
        <div className="col-span-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:col-span-1 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">Credits Earned</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {loading ? '—' : `+${totalEarned} cr`}
          </p>
        </div>
      </div>

      {/* Create Skill Offer + My Offers */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Create Offer Form */}
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 xl:col-span-6">
          <div className="flex items-center gap-2">
            <CalendarPlus className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-lg font-semibold text-stone-900 dark:text-zinc-100">
              Create Skill Offer
            </h2>
          </div>
          <p className="mt-1 text-xs text-stone-500 dark:text-zinc-400">
            Publish a new teaching offer with at least one future availability slot.
          </p>

          <form onSubmit={handleCreateOffer} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="offer-title"
                className="mb-1 block text-xs font-medium text-stone-700 dark:text-zinc-300"
              >
                Skill Title
              </label>
              <input
                id="offer-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={150}
                placeholder="e.g. Docker Basics for Web Developers"
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="offer-category"
                  className="mb-1 block text-xs font-medium text-stone-700 dark:text-zinc-300"
                >
                  Category
                </label>
                <select
                  id="offer-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-level"
                  className="mb-1 block text-xs font-medium text-stone-700 dark:text-zinc-300"
                >
                  Skill Level
                </label>
                <select
                  id="offer-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                >
                  {LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="offer-duration"
                  className="mb-1 block text-xs font-medium text-stone-700 dark:text-zinc-300"
                >
                  Duration (minutes)
                </label>
                <select
                  id="offer-duration"
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                >
                  {DURATIONS.map((d) => (
                    <option key={d} value={d}>
                      {d} minutes
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-cost"
                  className="mb-1 block text-xs font-medium text-stone-700 dark:text-zinc-300"
                >
                  Credit Cost (1–5)
                </label>
                <select
                  id="offer-cost"
                  value={creditCost}
                  onChange={(e) => setCreditCost(Number(e.target.value))}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                >
                  {[1, 2, 3, 4, 5].map((c) => (
                    <option key={c} value={c}>
                      {c} {c === 1 ? 'credit' : 'credits'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Availability Slots Builder */}
            <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
              <label
                htmlFor="offer-slot-input"
                className="block text-xs font-semibold text-stone-700 dark:text-zinc-300"
              >
                Availability Slots (Future Dates)
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="offer-slot-input"
                  type="datetime-local"
                  value={slotInput}
                  onChange={(e) => setSlotInput(e.target.value)}
                  className="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
                <button
                  type="button"
                  onClick={handleAddSlot}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-600 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-950"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Slot</span>
                </button>
              </div>

              {slotError && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">{slotError}</p>
              )}

              {slots.length > 0 && (
                <ul className="mt-2 space-y-1.5" aria-label="Added availability slots">
                  {slots.map((isoUtc) => (
                    <li
                      key={isoUtc}
                      className="flex items-center justify-between gap-2 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      <span className="text-stone-800 dark:text-zinc-200">
                        {formatDateTime(isoUtc)} ({duration} min)
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSlot(isoUtc)}
                        aria-label={`Remove slot ${formatDateTime(isoUtc)}`}
                        className="rounded p-1 text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {formSuccess && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{formSuccess}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submittingOffer}
              className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-50"
            >
              {submittingOffer ? 'Publishing Offer...' : 'Publish Skill Offer'}
            </button>
          </form>
        </section>

        {/* My Skill Offers List */}
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 xl:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-stone-900 dark:text-zinc-100">
              My Skill Offers
            </h2>
            <span className="text-xs font-medium text-stone-500 dark:text-zinc-400">
              {offers.length} {offers.length === 1 ? 'offer' : 'offers'}
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {loading ? (
              [1, 2].map((n) => (
                <div
                  key={n}
                  className="h-24 animate-pulse rounded-xl bg-stone-100 dark:bg-zinc-800"
                />
              ))
            ) : offers.length === 0 ? (
              <EmptyState
                title="No skill offers yet"
                description="Use the form to publish your first teaching offer and start earning credits."
              />
            ) : (
              offers.map((offer) => (
                <div
                  key={offer.id}
                  className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-stone-200/70 px-2.5 py-0.5 text-xs font-medium text-stone-700 dark:bg-zinc-800 dark:text-zinc-300">
                      <Layers className="h-3 w-3" />
                      {offer.category}
                    </span>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {offer.open_slots_count} open {offer.open_slots_count === 1 ? 'slot' : 'slots'}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-stone-900 dark:text-zinc-100">
                    {offer.title}
                  </h3>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-stone-600 dark:text-zinc-400">
                    <span>{offer.level}</span>
                    <span>•</span>
                    <span>{offer.duration_minutes} min</span>
                    <span>•</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {offer.credit_cost} cr
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3 w-3 text-amber-500" />
                      {offer.average_rating !== null
                        ? `${offer.average_rating.toFixed(1)} (${offer.rating_count})`
                        : 'No ratings yet'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Incoming Bookings Management */}
      <section className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-stone-900 dark:text-zinc-100">
              Incoming Bookings
            </h2>
            <p className="text-xs text-stone-500 dark:text-zinc-400">
              Sessions booked on your offers, sorted earliest first. Complete eligible sessions after start time to earn credits.
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Incoming booking status filter"
          className="flex flex-wrap gap-2 rounded-2xl border border-stone-200 bg-white p-2 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
        >
          {BOOKING_TABS.map((tab) => {
            const isActive = bookingTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setBookingTab(tab.id)}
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
                  {tabCounts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-28 animate-pulse rounded-2xl border border-stone-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
              />
            ))}
          </div>
        ) : filteredBookings.length === 0 ? (
          <EmptyState
            title={`No ${bookingTab === 'All' ? '' : bookingTab.toLowerCase() + ' '}incoming bookings`}
            description={
              bookingTab === 'All'
                ? 'When learners book your skill offers, their sessions will appear here.'
                : `No incoming bookings have status "${bookingTab}".`
            }
            actionLabel={bookingTab !== 'All' ? 'Show All Bookings' : undefined}
            onAction={bookingTab !== 'All' ? () => setBookingTab('All') : undefined}
          />
        ) : (
          <div className="space-y-3">
            {filteredBookings.map((booking) => {
              const statusCfg = STATUS_BADGES[booking.status] || STATUS_BADGES.Booked;
              const StatusIcon = statusCfg.icon;

              return (
                <article
                  key={booking.id}
                  className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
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

                      <h3 className="text-base font-semibold text-stone-900 dark:text-zinc-100">
                        {booking.offer_title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-stone-600 dark:text-zinc-400">
                        <span className="inline-flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5" />
                          Learner: <strong>{booking.learner_name}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDate(booking.slot_start_at)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" />
                          {formatTimeRange(booking.slot_start_at, booking.slot_end_at)} ({booking.duration_minutes} min)
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                          <Coins className="h-3.5 w-3.5" />
                          {booking.credit_cost} {booking.credit_cost === 1 ? 'credit' : 'credits'}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
                      {booking.status === 'Booked' && booking.is_completable && (
                        <button
                          type="button"
                          onClick={() => setCompleteTarget(booking)}
                          className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                        >
                          Complete Session
                        </button>
                      )}
                      {booking.status === 'Booked' && !booking.is_completable && (
                        <span className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                          Completion available after start time
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Mentor Earnings Ledger Section */}
      <section className="rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Coins className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-semibold text-stone-900 dark:text-zinc-100">
              Mentor Earnings History
            </h2>
          </div>
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Total Earned: +{totalEarned} cr
          </span>
        </div>

        {earningEntries.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No mentor earnings yet"
              description="Complete a booked session after its start time to earn credits."
            />
          </div>
        ) : (
          <div className="divide-y divide-stone-100 dark:divide-zinc-800">
            {earningEntries.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <p className="text-sm font-medium text-stone-900 dark:text-zinc-100">
                    {entry.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500 dark:text-zinc-400">
                    {entry.booking_code && (
                      <span className="rounded bg-stone-100 px-2 py-0.5 font-mono font-semibold text-stone-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {entry.booking_code}
                      </span>
                    )}
                    <span>{formatDateTime(entry.created_at)}</span>
                  </div>
                </div>
                <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  +{entry.amount} cr
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {completeTarget && (
        <CompleteSessionModal
          booking={completeTarget}
          memberId={selectedMember.id}
          onClose={() => setCompleteTarget(null)}
          onCompleted={handleAfterComplete}
        />
      )}
    </div>
  );
}
