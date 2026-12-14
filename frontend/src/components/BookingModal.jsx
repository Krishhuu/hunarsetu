import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Coins,
  User,
  X,
} from 'lucide-react';
import { api } from '../services/api';

function formatSlotRange(startIso, endIso) {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const datePart = start.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const startTime = start.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
  const endTime = end.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart} • ${startTime} – ${endTime}`;
}

export function BookingModal({ offer, selectedMember, onClose, onBookingSuccess }) {
  const availableSlots = (offer?.slots || []).filter((s) => s.is_available);
  const [selectedSlotId, setSelectedSlotId] = useState(
    availableSlots.length > 0 ? availableSlots[0].id : null
  );
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [bookingResult, setBookingResult] = useState(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, submitting]);

  if (!offer || !selectedMember) return null;

  const currentBalance = selectedMember.balance;
  const remainingBalance = currentBalance - offer.credit_cost;
  const hasInsufficientCredits = remainingBalance < 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSlotId || submitting || !confirmed) return;

    setSubmitting(true);
    setError(null);
    try {
      const result = await api.createBooking({
        member_id: selectedMember.id,
        slot_id: selectedSlotId,
        offer_id: offer.id,
      });
      setBookingResult(result);
      if (onBookingSuccess) {
        await onBookingSuccess();
      }
    } catch (err) {
      setError(err.message || 'Booking failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="hs-modal-enter max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[var(--line)] bg-[var(--card-bg)] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
              {bookingResult ? 'Booking Confirmed' : 'Book Skill Session'}
            </p>
            <h2
              id="booking-modal-title"
              className="mt-1 text-lg font-bold text-[var(--ink)]"
            >
              {offer.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close booking modal"
            className="rounded-full p-1.5 text-[var(--muted)] transition hover:bg-[var(--surface)] hover:text-[var(--ink)] disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-xs text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5">
            <User className="h-3.5 w-3.5" />
            Mentor: <strong className="text-[var(--ink)]">{offer.mentor_name}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            {offer.duration_minutes} min
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink)]">
            <Coins className="h-3.5 w-3.5 text-[var(--accent)]" />
            {offer.credit_cost} {offer.credit_cost === 1 ? 'credit' : 'credits'}
          </span>
        </div>

        {bookingResult ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/40">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-emerald-900 dark:text-emerald-200">
                    Session booked successfully!
                  </p>
                  <p className="text-emerald-800 dark:text-emerald-300">
                    Booking ID:{' '}
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono font-bold dark:bg-emerald-900/60">
                      {bookingResult.booking_code}
                    </span>
                  </p>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300">
                    Scheduled: {formatSlotRange(bookingResult.slot_start_at, bookingResult.slot_end_at)}
                  </p>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300">
                    Credits deducted: <strong>{bookingResult.credit_cost}</strong> • Remaining balance:{' '}
                    <strong>{bookingResult.remaining_balance} credits</strong>
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-full bg-[var(--ink)] px-5 py-2.5 text-sm font-semibold text-[var(--background)] transition hover:bg-[var(--accent)] hover:text-white"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                Select an available time slot
              </p>
              {availableSlots.length === 0 ? (
                <p className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                  No open future slots remain for this offer.
                </p>
              ) : (
                <div className="space-y-2">
                  {availableSlots.map((slot) => {
                    const isSelected = selectedSlotId === slot.id;
                    return (
                      <label
                        key={slot.id}
                        className={`flex cursor-pointer items-center justify-between rounded-2xl border px-4 py-2.5 text-sm transition ${
                          isSelected
                            ? 'border-[var(--accent)] bg-[var(--surface)] text-[var(--ink)]'
                            : 'border-[var(--line)] bg-[var(--background)] text-[var(--foreground)] hover:bg-[var(--surface)]/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="radio"
                            name="slot_id"
                            value={slot.id}
                            checked={isSelected}
                            onChange={() => setSelectedSlotId(slot.id)}
                            className="accent-[var(--accent)]"
                          />
                          <CalendarClock className="h-4 w-4 text-[var(--accent)]" />
                          <span>{formatSlotRange(slot.start_at, slot.end_at)}</span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[var(--muted)]">Current balance ({selectedMember.name})</span>
                <span className="font-semibold text-[var(--ink)]">{currentBalance} credits</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between">
                <span className="text-[var(--muted)]">Session cost</span>
                <span className="font-semibold text-[var(--accent)]">-{offer.credit_cost} credits</span>
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-[var(--line)] pt-2.5">
                <span className="font-semibold text-[var(--ink)]">Remaining balance after booking</span>
                <span
                  className={`font-bold ${
                    hasInsufficientCredits
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {remainingBalance} credits
                </span>
              </div>
              {hasInsufficientCredits && (
                <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
                  Warning: Your current balance is lower than the session cost. Submitting will be rejected by the server.
                </p>
              )}
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[var(--line)] bg-[var(--background)] p-3.5 text-xs text-[var(--foreground)]">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 accent-[var(--accent)]"
              />
              <span>
                I confirm booking <strong>{offer.title}</strong> as <strong>{selectedMember.name}</strong> and
                agree to deduct <strong>{offer.credit_cost}</strong> credits immediately.
              </span>
            </label>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--surface-2)] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!selectedSlotId || !confirmed || submitting}
                className="rounded-full bg-[var(--ink)] px-5 py-2 text-xs font-semibold text-[var(--background)] transition hover:bg-[var(--accent)] hover:text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? 'Booking...' : 'Confirm Booking'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
