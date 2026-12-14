import { UserCheck } from 'lucide-react';

export function DemoMemberSwitcher({ members, selectedMemberId, onSelectMember, loading }) {
  return (
    <div className="flex items-center gap-2">
      <label
        htmlFor="demo-member-select"
        className="hidden items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-zinc-400 sm:flex"
      >
        <UserCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
        <span>Demo Member</span>
      </label>
      <select
        id="demo-member-select"
        aria-label="Select demo member"
        value={selectedMemberId ?? ''}
        onChange={(e) => onSelectMember(Number(e.target.value))}
        disabled={loading || members.length === 0}
        className="max-w-[130px] truncate rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs font-medium text-stone-900 shadow-xs transition focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 sm:max-w-none sm:px-2.5 sm:text-sm"
      >
        {members.length === 0 ? (
          <option value="">Loading members...</option>
        ) : (
          members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name} ({member.balance} cr)
            </option>
          ))
        )}
      </select>
    </div>
  );
}
