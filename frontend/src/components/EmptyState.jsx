import { SearchX } from 'lucide-react';

export function EmptyState({ title, description, actionLabel, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--line)] bg-[var(--surface)]/60 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--background)] text-[var(--muted)]">
        <SearchX className="h-5 w-5" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-[var(--ink)]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[var(--muted)]">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 rounded-full bg-[var(--ink)] px-5 py-2 text-xs font-semibold text-[var(--background)] transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
