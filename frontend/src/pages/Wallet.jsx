import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  ReceiptText,
  RefreshCw,
} from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { Reveal } from '../components/Reveal';
import { api } from '../services/api';

const TX_BADGE_STYLES = {
  booking: 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300',
  refund: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300',
  earning: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300',
  mentor_earning: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300',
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
    <div className="space-y-8">
      {/* Header */}
      <Reveal>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
              Time-Credit Ledger
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl">
              Credit Wallet
            </h1>
            <p className="text-sm text-[var(--muted)]">
              Ledger-reconciled balance and transaction history for{' '}
              <span className="font-medium text-[var(--ink)]">{selectedMember.name}</span>.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchWallet()}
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
            onClick={() => fetchWallet()}
            className="self-start rounded-full bg-red-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      {/* Financial Overview */}
      <Reveal delay={50}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Deep Ink Hero Balance */}
          <div className="hs-surface-elevated rounded-3xl border border-[var(--line)] bg-[var(--hero-ink-bg)] p-6 text-[var(--hero-ink-fg)] sm:p-7 lg:col-span-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] opacity-65">
              Current Balance
            </p>
            <div className="mt-3 flex items-baseline gap-2.5">
              <Coins className="h-6 w-6 text-[var(--accent-from)]" />
              <span className="text-4xl font-bold tracking-tight sm:text-5xl">
                {loading || !wallet ? '—' : wallet.current_balance}
              </span>
              <span className="text-sm font-medium opacity-75">cr</span>
            </div>
            <p className="mt-2 text-xs opacity-65">
              Computed as starting credits plus all signed ledger entries.
            </p>
          </div>

          {/* Warm Surface Metrics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
            <div className="flex flex-col justify-between rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                Starting Balance
              </p>
              <p className="mt-4 text-3xl font-bold tracking-tight text-[var(--ink)]">
                {loading || !wallet ? '—' : `${wallet.starting_credits} cr`}
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                Total Earned
              </p>
              <p className="mt-4 text-3xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                {loading || !wallet ? '—' : `+${wallet.total_earned} cr`}
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                Total Spent
              </p>
              <p className="mt-4 text-3xl font-bold tracking-tight text-[var(--accent)]">
                {loading || !wallet ? '—' : `-${wallet.total_spent} cr`}
              </p>
            </div>
          </div>
        </div>
      </Reveal>

      {/* Transaction History */}
      <Reveal delay={100}>
        <section className="hs-surface-elevated overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--card-bg)]">
          <div className="flex items-center justify-between border-b border-[var(--line)] bg-[var(--surface)] px-6 py-4">
            <div className="flex items-center gap-2.5">
              <ReceiptText className="h-4 w-4 text-[var(--accent)]" />
              <h2 className="text-base font-semibold text-[var(--ink)]">Transaction History</h2>
            </div>
            {wallet && (
              <span className="text-xs font-medium text-[var(--muted)]">
                {wallet.ledger.length} {wallet.ledger.length === 1 ? 'entry' : 'entries'}
              </span>
            )}
          </div>

          {loading ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-14 animate-pulse rounded-2xl bg-[var(--surface)]"
                />
              ))}
            </div>
          ) : !wallet || wallet.ledger.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No transactions yet"
                description="Book a skill session in the Marketplace to see your credit deductions, refunds, and mentor earnings here."
              />
            </div>
          ) : (
            <div className="divide-y divide-[var(--line)]">
              {wallet.ledger.map((entry) => {
                const isPositive = entry.amount >= 0;
                const typeLabel =
                  TX_LABELS[entry.transaction_type] ||
                  entry.transaction_type.charAt(0).toUpperCase() + entry.transaction_type.slice(1);
                return (
                  <div
                    key={entry.id}
                    className="flex flex-col gap-2 px-6 py-4 transition-colors hover:bg-[var(--surface)]/60 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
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
                        <span className="text-sm font-medium text-[var(--ink)]">
                          {entry.description}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--muted)]">
                        <span>Entry #{entry.id}</span>
                        {entry.booking_code && (
                          <span className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink)]">
                            {entry.booking_code}
                          </span>
                        )}
                        <span>{formatDateTime(entry.created_at)}</span>
                      </div>
                    </div>

                    <div
                      className={`text-base font-bold tracking-tight ${
                        isPositive
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-[var(--accent)]'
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
      </Reveal>
    </div>
  );
}
