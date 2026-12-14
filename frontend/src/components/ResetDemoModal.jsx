import { useEffect, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, RotateCcw, X } from 'lucide-react';
import { api } from '../services/api';

export function ResetDemoModal({ onClose, onResetSuccess }) {
  const [confirmed, setConfirmed] = useState(false);
  const [token, setToken] = useState('');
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

  const handleReset = async (e) => {
    e.preventDefault();
    if (!confirmed || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await api.resetDemo(token.trim() || undefined);
      setResult(res);
      if (onResetSuccess) {
        await onResetSuccess();
      }
    } catch (err) {
      setError(err.message || 'Failed to reset demo data.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-demo-modal-title"
    >
      <div className="hs-modal-enter max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[var(--line)] bg-[var(--card-bg)] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <RotateCcw className="h-5 w-5 text-red-600 dark:text-red-400" />
            <h2
              id="reset-demo-modal-title"
              className="text-lg font-bold text-[var(--ink)]"
            >
              Reset Demo Data
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close reset demo dialog"
            className="rounded-full p-1.5 text-[var(--muted)] transition hover:bg-[var(--surface)] hover:text-[var(--ink)] disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {result ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/40">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div className="space-y-1 text-sm text-emerald-900 dark:text-emerald-200">
                  <p className="font-semibold">Demo dataset restored</p>
                  <p className="text-xs">{result.message}</p>
                  <p className="text-xs">
                    Members: <strong>{result.members_count}</strong> • Offers:{' '}
                    <strong>{result.offers_count}</strong> • Slots:{' '}
                    <strong>{result.slots_count}</strong>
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
          <form onSubmit={handleReset} className="mt-4 space-y-4">
            <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
              <div className="space-y-1">
                <p className="font-semibold">Destructive Demo Action</p>
                <p>
                  Resetting deletes all current demo bookings, ratings, custom offers, and ledger
                  transactions, restoring the 6 fictional demo members (10 credits each) and 14
                  original offers.
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="demo-reset-token"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]"
              >
                Reset Token (optional in local dev)
              </label>
              <input
                id="demo-reset-token"
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Required only if DEMO_RESET_TOKEN is set"
                className="w-full rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--subtle)] focus:border-[var(--accent)] focus:bg-[var(--background)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20"
              />
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3.5 text-xs text-[var(--foreground)]">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 accent-red-600"
              />
              <span>
                I understand this will delete current demo bookings, ratings, and transactions.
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

            <div className="flex items-center justify-end gap-2">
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
                disabled={!confirmed || submitting}
                className="rounded-full bg-red-600 px-5 py-2 text-xs font-semibold text-white transition hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500/40 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? 'Resetting...' : 'Reset Demo Data'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
