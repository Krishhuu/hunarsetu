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
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-stone-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
              {bookingResult ? 'Booking Confirmed' : 'Book Skill Session'}
            </p>
            <h2
              id="booking-modal-title"
              className="mt-1 text-lg font-bold text-stone-900 dark:text-zinc-100"
            >
              {offer.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close booking modal"
            className="rounded-lg p-1.5 text-stone-500 transition hover:bg-stone-100 hover:text-stone-800 disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Offer Summary */}
        <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-xs text-stone-700 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300">
          <span className="inline-flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-stone-500" />
            Mentor: <strong>{offer.mentor_name}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-stone-500" />
            {offer.duration_minutes} min
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
            <Coins className="h-3.5 w-3.5" />
            {offer.credit_cost} {offer.credit_cost === 1 ? 'credit' : 'credits'}
          </span>
        </div>

        {bookingResult ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/40">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-emerald-900 dark:text-emerald-200">
                    Session booked successfully!
                  </p>
                  <p className="text-emerald-800 dark:text-emerald-300">
                    Booking ID:{' '}
                    <span className="rounded bg-emerald-100 px-2 py-0.5 font-mono font-bold dark:bg-emerald-900/60">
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
              className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {/* Slot selection */}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-600 dark:text-zinc-400">
                Select an available time slot
              </p>
              {availableSlots.length === 0 ? (
                <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                  No open future slots remain for this offer.
                </p>
              ) : (
                <div className="space-y-2">
                  {availableSlots.map((slot) => {
                    const isSelected = selectedSlotId === slot.id;
                    return (
                      <label
                        key={slot.id}
                        className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm transition ${
                          isSelected
                            ? 'border-emerald-500 bg-emerald-50/70 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-100'
                            : 'border-stone-200 bg-white text-stone-800 hover:border-stone-300 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-zinc-700'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="radio"
                            name="slot_id"
                            value={slot.id}
                            checked={isSelected}
                            onChange={() => setSelectedSlotId(slot.id)}
                            className="accent-emerald-600"
                          />
                          <CalendarClock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                          <span>{formatSlotRange(slot.start_at, slot.end_at)}</span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Balance Preview */}
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="flex items-center justify-between">
                <span className="text-stone-600 dark:text-zinc-400">
                  Current balance ({selectedMember.name})
                </span>
                <span className="font-semibold text-stone-900 dark:text-zinc-100">
                  {currentBalance} credits
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between">
                <span className="text-stone-600 dark:text-zinc-400">Session cost</span>
                <span className="font-semibold text-red-600 dark:text-red-400">
                  -{offer.credit_cost} credits
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-stone-200 pt-2 dark:border-zinc-800">
                <span className="font-semibold text-stone-900 dark:text-zinc-100">
                  Remaining balance after booking
                </span>
                <span
                  className={`font-bold ${
                    hasInsufficientCredits
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-emerald-700 dark:text-emerald-400'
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

            {/* Explicit Confirmation */}
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-stone-200 bg-white p-3 text-xs text-stone-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 accent-emerald-600"
              />
              <span>
                I confirm booking <strong>{offer.title}</strong> as <strong>{selectedMember.name}</strong> and
                agree to deduct <strong>{offer.credit_cost}</strong> credits immediately.
              </span>
            </label>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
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
                className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!selectedSlotId || !confirmed || submitting}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-50"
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
