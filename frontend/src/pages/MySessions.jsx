import { CalendarCheck } from 'lucide-react';

export function MySessions({ selectedMember }) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <CalendarCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-stone-900 dark:text-zinc-100">My Sessions</h1>
            <p className="text-sm text-stone-500 dark:text-zinc-400">
              {selectedMember
                ? `Viewing session context for ${selectedMember.name}`
                : 'Select a demo member'}
            </p>
          </div>
        </div>
        <p className="mt-4 text-sm text-stone-600 dark:text-zinc-400">
          Phase 1 foundation complete. Upcoming, completed, and cancelled sessions with refunds and ratings will be implemented in Phase 4.
        </p>
      </div>
    </div>
  );
}
