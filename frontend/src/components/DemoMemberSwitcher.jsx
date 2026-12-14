import { ChevronDown, UserCheck } from 'lucide-react';

export function DemoMemberSwitcher({ members, selectedMemberId, onSelectMember, loading }) {
  return (
    <div className="relative flex items-center gap-2">
      <label
        htmlFor="demo-member-select"
        className="hidden items-center gap-1.5 text-xs font-medium text-[var(--muted)] md:flex"
      >
        <UserCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
        <span>Member</span>
      </label>
      <div className="relative">
        <select
          id="demo-member-select"
          aria-label="Select demo member"
          value={selectedMemberId ?? ''}
          onChange={(e) => onSelectMember(Number(e.target.value))}
          disabled={loading || members.length === 0}
          className="max-w-[92px] appearance-none truncate rounded-full border border-[var(--line)] bg-[var(--surface)] py-1 pl-2.5 pr-6 text-[11px] font-medium text-[var(--ink)] transition hover:bg-[var(--surface-2)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 disabled:opacity-50 min-[390px]:max-w-[116px] sm:max-w-none sm:py-1.5 sm:pl-3.5 sm:pr-8 sm:text-sm"
        >
          {members.length === 0 ? (
            <option value="">Loading...</option>
          ) : (
            members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name} ({member.balance} cr)
              </option>
            ))
          )}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
      </div>
    </div>
  );
}
