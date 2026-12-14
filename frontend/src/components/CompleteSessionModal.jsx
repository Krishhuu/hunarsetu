import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Coins, X } from 'lucide-react';
import { api } from '../services/api';

function formatDateTime(isoString) {
  return new Date(isoString).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function CompleteSessionModal({ booking, memberId, onClose, onCompleted }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, submitting]);

  if (!booking) return null;

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.completeBooking(booking.id, memberId);
      setResult(res);
      if (onCompleted) {
        await onCompleted();
      }
    } catch (err) {
      setError(err.message || 'Failed to complete session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="complete-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-stone-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
              {result ? 'Session Completed' : 'Complete Session'}
            </p>
            <h2
              id="complete-modal-title"
              className="mt-1 text-lg font-bold text-stone-900 dark:text-zinc-100"
            >
              {booking.offer_title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close completion dialog"
            className="rounded-lg p-1.5 text-stone-500 transition hover:bg-stone-100 hover:text-stone-800 disabled:opacity-50 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {result ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/40">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div className="space-y-1 text-sm text-emerald-900 dark:text-emerald-200">
                  <p className="font-semibold">
                    Session {result.booking_code} marked as Completed!
                  </p>
                  <p className="text-xs">
                    Credits earned: <strong>+{result.credits_earned} credits</strong> • Updated wallet balance:{' '}
                    <strong>{result.mentor_balance} credits</strong>
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-600 dark:text-zinc-400">Booking ID</span>
                <span className="font-mono font-bold text-stone-900 dark:text-zinc-100">
                  {booking.booking_code}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-600 dark:text-zinc-400">Learner</span>
                <span className="font-medium text-stone-900 dark:text-zinc-100">
                  {booking.learner_name}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-600 dark:text-zinc-400">Scheduled start</span>
                <span className="font-medium text-stone-900 dark:text-zinc-100">
                  {formatDateTime(booking.slot_start_at)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-stone-200 pt-2 dark:border-zinc-800">
                <span className="font-semibold text-stone-900 dark:text-zinc-100">
                  Mentor credits to receive
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
                  <Coins className="h-4 w-4" />+{booking.credit_cost} credits
                </span>
              </div>
            </div>

            <p className="text-xs text-stone-600 dark:text-zinc-400">
              Confirming completion will credit <strong>+{booking.credit_cost}</strong> credits to your
              mentor wallet and allow the learner to rate this session.
            </p>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={submitting}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-50"
              >
                {submitting ? 'Completing...' : 'Confirm Completion'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
