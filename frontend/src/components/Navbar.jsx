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
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm sm:h-9 sm:w-9">
            <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5 sm:gap-2">
              <span className="truncate text-base font-bold tracking-tight text-stone-900 dark:text-zinc-100 sm:text-lg">
                HunarSetu
              </span>
              <span className="hidden text-xs font-semibold text-emerald-700 dark:text-emerald-400 sm:inline">
                हुनरसेतु
              </span>
            </div>
            <p className="hidden text-xs text-stone-500 dark:text-zinc-400 sm:block">
              हुनर से हुनर तक। • Your Skills. Someone&apos;s Future.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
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
              className="flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-xs font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300 sm:gap-1.5 sm:px-2.5"
              title="Current credit balance"
            >
              <Coins className="h-3.5 w-3.5 shrink-0" />
              <span>{selectedMember.balance}</span>
              <span className="hidden sm:inline">Credits</span>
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
