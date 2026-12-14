import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';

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
    <div className="flex min-h-screen flex-col">
      <Navbar
        members={members}
        selectedMember={selectedMember}
        onSelectMember={onSelectMember}
        loadingMembers={loadingMembers}
        theme={theme}
        onToggleTheme={onToggleTheme}
        healthStatus={healthStatus}
      />

      <div className="mx-auto flex w-full max-w-7xl flex-1">
        <Sidebar
          activePage={activePage}
          onNavigate={onNavigate}
          demoResetEnabled={demoResetEnabled}
          onOpenResetModal={onOpenResetModal}
        />
        <main className="min-w-0 flex-1 px-4 py-6 pb-24 sm:px-6 lg:pb-8">
          {children}
        </main>
      </div>
    </div>
  );
}
