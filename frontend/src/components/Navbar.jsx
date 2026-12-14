import { Coins, Sparkles } from 'lucide-react';
import { DemoMemberSwitcher } from './DemoMemberSwitcher';
import { ThemeToggle } from './ThemeToggle';

export function Navbar({
  members,
  selectedMember,
  onSelectMember,
  loadingMembers,
  theme,
  onToggleTheme,
  healthStatus,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/90 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold tracking-tight text-stone-900 dark:text-zinc-100">
                HunarSetu
              </span>
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                हुनरसेतु
              </span>
            </div>
            <p className="hidden text-xs text-stone-500 dark:text-zinc-400 sm:block">
              हुनर से हुनर तक। • Your Skills. Someone&apos;s Future.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <span
            className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium md:inline-flex ${
              healthStatus === 'ok'
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                healthStatus === 'ok' ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            {healthStatus === 'ok' ? 'API Connected' : 'Connecting...'}
          </span>

          {selectedMember && (
            <div
              className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300"
              title="Current credit balance"
            >
              <Coins className="h-3.5 w-3.5" />
              <span>{selectedMember.balance} Credits</span>
            </div>
          )}

          <DemoMemberSwitcher
            members={members}
            selectedMemberId={selectedMember?.id}
            onSelectMember={onSelectMember}
            loading={loadingMembers}
          />

          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>
    </header>
  );
}
