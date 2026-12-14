import { RotateCcw } from 'lucide-react';
import { Navbar } from './Navbar';

export function AppLayout({
  activePage,
  onNavigate,
  members,
  selectedMember,
  onSelectMember,
  loadingMembers,
  theme,
  onToggleTheme,
  healthStatus,
  demoResetEnabled,
  onOpenResetModal,
  children,
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)] text-[var(--foreground)]">
      <Navbar
        activePage={activePage}
        onNavigate={onNavigate}
        members={members}
        selectedMember={selectedMember}
        onSelectMember={onSelectMember}
        loadingMembers={loadingMembers}
        theme={theme}
        onToggleTheme={onToggleTheme}
        healthStatus={healthStatus}
        demoResetEnabled={demoResetEnabled}
        onOpenResetModal={onOpenResetModal}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
        {children}
      </main>

      <footer className="border-t border-[var(--line)] bg-[var(--background)]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 py-6 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[var(--ink)]">HunarSetu</span>
            <span>•</span>
            <span>हुनर से हुनर तक।</span>
            <span>•</span>
            <span className="font-mono">Roll No. 2601040001</span>
          </div>

          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  healthStatus === 'ok' ? 'bg-emerald-500' : 'bg-[var(--accent)]'
                }`}
              />
              {healthStatus === 'ok' ? 'API Connected' : 'Connecting...'}
            </span>

            {demoResetEnabled && (
              <button
                type="button"
                onClick={onOpenResetModal}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 font-medium text-[var(--foreground)] transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:hover:border-red-900/60 dark:hover:bg-red-950/30 dark:hover:text-red-300"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset Demo Data</span>
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
