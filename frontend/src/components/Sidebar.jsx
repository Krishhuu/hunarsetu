import { CalendarCheck, GraduationCap, Store, Wallet } from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'marketplace', label: 'Marketplace', icon: Store },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
  { id: 'sessions', label: 'My Sessions', icon: CalendarCheck },
  { id: 'mentor-desk', label: 'Mentor Desk', icon: GraduationCap },
];

export function Sidebar({ activePage, onNavigate }) {
  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-stone-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/50 lg:flex">
        <nav aria-label="Primary navigation" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-emerald-500/30 ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-stone-700 hover:bg-stone-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-xs dark:border-zinc-800 dark:bg-zinc-900">
          <p className="font-semibold text-stone-800 dark:text-zinc-200">Hackathon Roll No.</p>
          <p className="mt-0.5 font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400">
            2601040001
          </p>
          <p className="mt-1 text-stone-500 dark:text-zinc-400">
            Demo mode active — switch members anytime from the top bar.
          </p>
        </div>
      </aside>

      {/* Mobile / Tablet Compact Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-stone-200 bg-white/95 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95 lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-medium transition ${
                isActive
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-stone-600 dark:text-zinc-400'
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
