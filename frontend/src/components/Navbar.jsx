import { useState } from 'react';
import {
  CalendarCheck,
  Coins,
  GraduationCap,
  Menu,
  RotateCcw,
  Store,
  Wallet,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { DemoMemberSwitcher } from './DemoMemberSwitcher';
import { ThemeToggle } from './ThemeToggle';

export const NAV_ITEMS = [
  { id: 'marketplace', label: 'Marketplace', icon: Store },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
  { id: 'sessions', label: 'My Sessions', icon: CalendarCheck },
  { id: 'mentor-desk', label: 'Mentor Desk', icon: GraduationCap },
];

export function Navbar({
  activePage,
  onNavigate,
  members,
  selectedMember,
  onSelectMember,
  loadingMembers,
  theme,
  onToggleTheme,
  demoResetEnabled,
  onOpenResetModal,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (pageId) => {
    onNavigate(pageId);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--background)]/92 backdrop-blur-md transition-colors duration-200">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
        {/* Left: Brand + Desktop Top Navigation */}
        <div className="flex shrink-0 items-center gap-4 xl:gap-7">
          <button
            type="button"
            onClick={() => handleNavClick('marketplace')}
            className="flex items-center gap-2 text-left focus:outline-none sm:gap-2.5"
          >
            <BrandMark className="h-7 w-7 shrink-0 sm:h-9 sm:w-9" />
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="whitespace-nowrap text-[15px] font-bold tracking-tight text-[var(--ink)] sm:text-lg">
                  HunarSetu
                </span>
                <span className="hidden text-xs font-medium text-[var(--accent)] xl:inline">
                  हुनरसेतु
                </span>
              </div>
            </div>
          </button>

          {/* Desktop Horizontal Navigation */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30 xl:px-4 xl:text-[13px] ${
                    isActive
                      ? 'bg-[var(--ink)] text-[var(--background)] shadow-xs'
                      : 'text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isActive ? 'text-[var(--accent-from)]' : ''
                    }`}
                  />
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Credits, Member Switcher, Theme Toggle, Mobile Menu */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          {selectedMember && (
            <div
              className="flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] px-2 py-1 text-[11px] font-semibold text-[var(--ink)] sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs"
              title="Current credit balance"
            >
              <Coins className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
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

          {/* Mobile Hamburger Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] p-1.5 text-[var(--ink)] transition hover:bg-[var(--surface-2)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30 lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation Menu */}
      {mobileMenuOpen && (
        <div className="border-t border-[var(--line)] bg-[var(--background)] px-4 py-4 shadow-lg lg:hidden">
          <nav aria-label="Mobile navigation" className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full items-center justify-between rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[var(--ink)] text-[var(--background)]'
                      : 'text-[var(--foreground)] hover:bg-[var(--surface)]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`h-4 w-4 ${isActive ? 'text-[var(--accent-from)]' : 'text-[var(--muted)]'}`}
                    />
                    <span>{item.label}</span>
                  </span>
                  {isActive && <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-from)]" />}
                </button>
              );
            })}
          </nav>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-3 text-xs">
            <span className="font-mono text-[var(--muted)]">Roll No. 2601040001</span>
            {demoResetEnabled && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenResetModal();
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 font-medium text-[var(--foreground)] transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:hover:border-red-900/60 dark:hover:bg-red-950/30 dark:hover:text-red-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Demo Data</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
