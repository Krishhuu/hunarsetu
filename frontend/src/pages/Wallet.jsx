import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  ReceiptText,
  RefreshCw,
  Wallet as WalletIcon,
} from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { api } from '../services/api';

const TX_BADGE_STYLES = {
  booking: 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300',
  refund: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300',
  earning: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  mentor_earning: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
};

const TX_LABELS = {
  booking: 'Booking',
  refund: 'Refund',
  earning: 'Mentor Earning',
  mentor_earning: 'Mentor Earning',
};

function formatDateTime(isoString) {
  return new Date(isoString).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function Wallet({ selectedMember }) {
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchWallet = useCallback(
    async (signal) => {
      if (!selectedMember?.id) {
        setWallet(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const data = await api.getWallet(selectedMember.id, signal);
        setWallet(data);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to load wallet data');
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
    fetchWallet(controller.signal);
    return () => controller.abort();
  }, [fetchWallet]);

  if (!selectedMember) {
    return (
      <EmptyState
        title="No Demo Member Selected"
        description="Choose a demo member from the top bar to view their credit balance and ledger."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <WalletIcon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-stone-900 dark:text-zinc-100">Credit Wallet</h1>
            <p className="text-sm text-stone-500 dark:text-zinc-400">
              Ledger-backed credit balance for <strong>{selectedMember.name}</strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fetchWallet()}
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
            onClick={() => fetchWallet()}
            className="self-start rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
            Current Balance
          </p>
          <p className="mt-2 flex items-center gap-2 text-3xl font-bold text-emerald-700 dark:text-emerald-400">
            <Coins className="h-6 w-6" />
            <span>{loading || !wallet ? '—' : `${wallet.current_balance} cr`}</span>
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-medium text-stone-500 dark:text-zinc-400">Starting Balance</p>
          <p className="mt-2 text-2xl font-bold text-stone-900 dark:text-zinc-100">
            {loading || !wallet ? '—' : `${wallet.starting_credits} cr`}
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-medium text-stone-500 dark:text-zinc-400">Total Credits Earned</p>
          <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {loading || !wallet ? '—' : `+${wallet.total_earned} cr`}
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-medium text-stone-500 dark:text-zinc-400">Total Credits Spent</p>
          <p className="mt-2 text-2xl font-bold text-red-600 dark:text-red-400">
            {loading || !wallet ? '—' : `-${wallet.total_spent} cr`}
          </p>
        </div>
      </div>

      {/* Transaction Ledger */}
      <section className="rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <ReceiptText className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-semibold text-stone-900 dark:text-zinc-100">
              Transaction History
            </h2>
          </div>
          {wallet && (
            <span className="text-xs text-stone-500 dark:text-zinc-400">
              {wallet.ledger.length} {wallet.ledger.length === 1 ? 'entry' : 'entries'}
            </span>
          )}
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-12 animate-pulse rounded-xl bg-stone-100 dark:bg-zinc-800"
              />
            ))}
          </div>
        ) : !wallet || wallet.ledger.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No transactions yet"
              description="Book a skill session in the Marketplace to see your credit deductions and booking references here."
            />
          </div>
        ) : (
          <div className="divide-y divide-stone-100 dark:divide-zinc-800">
            {wallet.ledger.map((entry) => {
              const isPositive = entry.amount >= 0;
              const typeLabel =
                TX_LABELS[entry.transaction_type] ||
                entry.transaction_type.charAt(0).toUpperCase() + entry.transaction_type.slice(1);
              return (
                <div
                  key={entry.id}
                  className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          TX_BADGE_STYLES[entry.transaction_type] || TX_BADGE_STYLES.booking
                        }`}
                      >
                        {isPositive ? (
                          <ArrowDownLeft className="h-3 w-3" />
                        ) : (
                          <ArrowUpRight className="h-3 w-3" />
                        )}
                        {typeLabel}
                      </span>
                      <span className="text-sm font-medium text-stone-900 dark:text-zinc-100">
                        {entry.description}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500 dark:text-zinc-400">
                      <span>Entry #{entry.id}</span>
                      {entry.booking_code && (
                        <span className="rounded bg-stone-100 px-2 py-0.5 font-mono font-semibold text-stone-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {entry.booking_code}
                        </span>
                      )}
                      <span>{formatDateTime(entry.created_at)}</span>
                    </div>
                  </div>

                  <div
                    className={`text-base font-bold ${
                      isPositive
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {isPositive ? `+${entry.amount}` : entry.amount} cr
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
