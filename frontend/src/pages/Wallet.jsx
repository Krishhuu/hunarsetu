import { Wallet as WalletIcon } from 'lucide-react';

export function Wallet({ selectedMember }) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <WalletIcon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-stone-900 dark:text-zinc-100">Credit Wallet</h1>
            <p className="text-sm text-stone-500 dark:text-zinc-400">
              {selectedMember
                ? `Active member: ${selectedMember.name} — Current balance: ${selectedMember.balance} credits`
                : 'Select a demo member to inspect wallet balance'}
            </p>
          </div>
        </div>
        <p className="mt-4 text-sm text-stone-600 dark:text-zinc-400">
          Phase 1 foundation complete. Ledger history and credit transactions will be connected in Phase 3.
        </p>
      </div>
    </div>
  );
}
