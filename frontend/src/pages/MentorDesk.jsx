import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Ban,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Coins,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  User,
} from 'lucide-react';
import { CompleteSessionModal } from '../components/CompleteSessionModal';
import { EmptyState } from '../components/EmptyState';
import { Reveal } from '../components/Reveal';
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

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [level, setLevel] = useState(LEVELS[0]);
  const [duration, setDuration] = useState(60);
  const [creditCost, setCreditCost] = useState(3);
  const [slotInput, setSlotInput] = useState('');
  const [slots, setSlots] = useState([]);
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
    <div className="space-y-8">
      {/* Header */}
      <Reveal>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
              Teaching Studio
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl">
              Mentor Desk
            </h1>
            <p className="text-sm text-[var(--muted)]">
              Publish skill offers, manage incoming sessions, and track earnings for{' '}
              <span className="font-medium text-[var(--ink)]">{selectedMember.name}</span>.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchMentorData()}
            disabled={loading}
            className="inline-flex items-center gap-2 self-start rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-2)] disabled:opacity-50 sm:self-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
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
            onClick={() => fetchMentorData()}
            className="self-start rounded-full bg-red-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary Metrics */}
      <Reveal delay={40}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              Skill Offers
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-[var(--ink)]">
              {loading ? '—' : offers.length}
            </p>
          </div>
          <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              Incoming Bookings
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-[var(--ink)]">
              {loading ? '—' : bookings.length}
            </p>
          </div>
          <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              Upcoming Booked
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-sky-600 dark:text-sky-400">
              {loading ? '—' : upcomingCount}
            </p>
          </div>
          <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              Completed
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
              {loading ? '—' : completedCount}
            </p>
          </div>
          <div className="hs-surface-elevated col-span-2 rounded-3xl border border-[var(--line)] bg-[var(--hero-ink-bg)] p-5 text-[var(--hero-ink-fg)] sm:col-span-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] opacity-65">
              Credits Earned
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-[var(--accent-from)]">
              {loading ? '—' : `+${totalEarned} cr`}
            </p>
          </div>
        </div>
      </Reveal>

      {/* Create Skill Offer + My Offers */}
      <Reveal delay={80}>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <section className="hs-surface-elevated rounded-3xl border border-[var(--line)] bg-[var(--card-bg)] p-6 sm:p-7 xl:col-span-6">
            <div className="flex items-center gap-2.5">
              <CalendarPlus className="h-5 w-5 text-[var(--accent)]" />
              <h2 className="text-lg font-semibold text-[var(--ink)]">Create Skill Offer</h2>
            </div>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Publish a new teaching offer with at least one future availability slot.
            </p>

            <form onSubmit={handleCreateOffer} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="offer-title"
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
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
                  className="w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--subtle)] focus:border-[var(--accent)] focus:bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="offer-category"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
                  >
                    Category
                  </label>
                  <select
                    id="offer-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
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
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
                  >
                    Skill Level
                  </label>
                  <select
                    id="offer-level"
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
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
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
                  >
                    Duration (minutes)
                  </label>
                  <select
                    id="offer-duration"
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    className="w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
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
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
                  >
                    Credit Cost (1–5)
                  </label>
                  <select
                    id="offer-cost"
                    value={creditCost}
                    onChange={(e) => setCreditCost(Number(e.target.value))}
                    className="w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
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
              <div className="space-y-2.5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
                <label
                  htmlFor="offer-slot-input"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
                >
                  Availability Slots (Future Dates)
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id="offer-slot-input"
                    type="datetime-local"
                    value={slotInput}
                    onChange={(e) => setSlotInput(e.target.value)}
                    className="flex-1 rounded-full border border-[var(--line)] bg-[var(--background)] px-4 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
                  />
                  <button
                    type="button"
                    onClick={handleAddSlot}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--background)] px-4 py-2 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-2)]"
                  >
                    <Plus className="h-3.5 w-3.5 text-[var(--accent)]" />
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
                        className="flex items-center justify-between gap-2 rounded-full border border-[var(--line)] bg-[var(--background)] px-3.5 py-1.5 text-xs"
                      >
                        <span className="text-[var(--ink)]">
                          {formatDateTime(isoUtc)} ({duration} min)
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSlot(isoUtc)}
                          aria-label={`Remove slot ${formatDateTime(isoUtc)}`}
                          className="rounded-full p-1 text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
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
                  className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {formSuccess && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{formSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submittingOffer}
                className="hs-btn-3d w-full rounded-full bg-[var(--ink)] px-5 py-3 text-xs font-semibold text-[var(--background)] hover:bg-[var(--accent)] hover:text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40 disabled:opacity-50"
              >
                {submittingOffer ? 'Publishing Offer...' : 'Publish Skill Offer'}
              </button>
            </form>
          </section>

          {/* My Skill Offers List */}
          <section className="hs-surface-elevated rounded-3xl border border-[var(--line)] bg-[var(--card-bg)] p-6 sm:p-7 xl:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[var(--ink)]">My Skill Offers</h2>
              <span className="text-xs font-medium text-[var(--muted)]">
                {offers.length} {offers.length === 1 ? 'offer' : 'offers'}
              </span>
            </div>

            <div className="mt-5 space-y-3">
              {loading ? (
                [1, 2].map((n) => (
                  <div
                    key={n}
                    className="h-24 animate-pulse rounded-2xl bg-[var(--surface)]"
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
                    className="rounded-2xl border border-[var(--line)] bg-[var(--surface)]/70 p-4 transition-colors hover:border-[var(--accent)]/40"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full border border-[var(--line)] bg-[var(--background)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink)]">
                        {offer.category}
                      </span>
                      <span className="text-xs font-semibold text-[var(--accent)]">
                        {offer.open_slots_count} open {offer.open_slots_count === 1 ? 'slot' : 'slots'}
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-sm font-semibold text-[var(--ink)]">
                      {offer.title}
                    </h3>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[var(--muted)]">
                      <span>{offer.level}</span>
                      <span>•</span>
                      <span>{offer.duration_minutes} min</span>
                      <span>•</span>
                      <span className="font-semibold text-[var(--ink)]">{offer.credit_cost} cr</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3 w-3 text-[var(--accent-from)]" />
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
      </Reveal>

      {/* Incoming Bookings Management */}
      <Reveal delay={120}>
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[var(--ink)]">
              Incoming Bookings
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Sessions booked on your offers, sorted earliest first. Complete eligible sessions after start time to earn credits.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Incoming booking status filter"
            className="inline-flex flex-wrap gap-1.5 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-1.5"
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
                  className="h-28 animate-pulse rounded-3xl border border-[var(--line)] bg-[var(--surface)]"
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
                    className="rounded-3xl border border-[var(--line)] bg-[var(--card-bg)] p-6 transition-colors hover:border-[var(--accent)]/40"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="space-y-2.5">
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

                        <h3 className="text-base font-semibold text-[var(--ink)]">
                          {booking.offer_title}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[var(--muted)]">
                          <span className="inline-flex items-center gap-1.5">
                            <User className="h-3.5 w-3.5" />
                            Learner: <strong className="text-[var(--ink)]">{booking.learner_name}</strong>
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5" />
                            {formatDate(booking.slot_start_at)}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" />
                            {formatTimeRange(booking.slot_start_at, booking.slot_end_at)} ({booking.duration_minutes} min)
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink)]">
                            <Coins className="h-3.5 w-3.5 text-[var(--accent)]" />
                            {booking.credit_cost} {booking.credit_cost === 1 ? 'credit' : 'credits'}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
                        {booking.status === 'Booked' && booking.is_completable && (
                          <button
                            type="button"
                            onClick={() => setCompleteTarget(booking)}
                            className="rounded-full bg-[var(--ink)] px-5 py-2 text-xs font-semibold text-[var(--background)] transition hover:bg-[var(--accent)] hover:text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
                          >
                            Complete Session
                          </button>
                        )}
                        {booking.status === 'Booked' && !booking.is_completable && (
                          <span className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--muted)]">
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
      </Reveal>

      {/* Mentor Earnings History */}
      <Reveal delay={160}>
        <section className="overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--card-bg)]">
          <div className="flex items-center justify-between border-b border-[var(--line)] bg-[var(--surface)] px-6 py-4">
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-[var(--accent)]" />
              <h2 className="text-base font-semibold text-[var(--ink)]">
                Mentor Earnings History
              </h2>
            </div>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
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
            <div className="divide-y divide-[var(--line)]">
              {earningEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col gap-2 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-[var(--ink)]">{entry.description}</p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--muted)]">
                      {entry.booking_code && (
                        <span className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink)]">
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
      </Reveal>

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
