import { CalendarCheck, GraduationCap, RotateCcw, Store, Wallet } from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'marketplace', label: 'Marketplace', icon: Store },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
  { id: 'sessions', label: 'My Sessions', icon: CalendarCheck },
  { id: 'mentor-desk', label: 'Mentor Desk', icon: GraduationCap },
];

export function Sidebar({ activePage, onNavigate, demoResetEnabled, onOpenResetModal }) {
  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[var(--line)] bg-[var(--background)] px-4 py-6 lg:flex">
        <div>
          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
            Workspace
          </p>
          <nav aria-label="Primary navigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group flex w-full items-center justify-between rounded-full px-4 py-2.5 text-sm font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30 ${
                    isActive
                      ? 'bg-[var(--ink)] text-[var(--background)] shadow-xs'
                      : 'text-[var(--foreground)] hover:bg-[var(--surface)]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                        isActive ? 'text-[var(--accent-from)]' : 'text-[var(--muted)]'
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>
                  {isActive && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-from)]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3">
          {demoResetEnabled && (
            <button
              type="button"
              onClick={onOpenResetModal}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--foreground)] transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30 dark:hover:border-red-900/60 dark:hover:bg-red-950/30 dark:hover:text-red-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Demo Data</span>
            </button>
          )}

          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-xs">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              Project Identity
            </p>
            <p className="mt-1.5 font-mono text-sm font-semibold text-[var(--ink)]">
              Roll No. 2601040001
            </p>
            <p className="mt-1 leading-relaxed text-[var(--muted)]">
              Demo mode active. Switch members anytime from the header.
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile / Tablet Compact Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[var(--line)] bg-[var(--background)]/95 backdrop-blur-md lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition ${
                isActive ? 'text-[var(--accent)]' : 'text-[var(--muted)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
