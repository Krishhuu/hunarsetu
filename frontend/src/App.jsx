import { useCallback, useEffect, useState } from 'react';
import { AppLayout } from './components/AppLayout';
import { ResetDemoModal } from './components/ResetDemoModal';
import { useTheme } from './hooks/useTheme';
import { Marketplace } from './pages/Marketplace';
import { MentorDesk } from './pages/MentorDesk';
import { MySessions } from './pages/MySessions';
import { Wallet } from './pages/Wallet';
import { api } from './services/api';

const MEMBER_KEY = 'hunarsetu_demo_member_id';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [activePage, setActivePage] = useState('marketplace');
  const [healthStatus, setHealthStatus] = useState('checking');
  const [demoResetEnabled, setDemoResetEnabled] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetVersion, setResetVersion] = useState(0);
  const [members, setMembers] = useState([]);
  const [selectedMemberId, setSelectedMemberId] = useState(() => {
    const saved = localStorage.getItem(MEMBER_KEY);
    return saved ? Number(saved) : null;
  });
  const [categories, setCategories] = useState([]);
  const [totalOffersCount, setTotalOffersCount] = useState(0);
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [initialError, setInitialError] = useState(null);

  const refreshContext = useCallback(async () => {
    try {
      const [healthRes, membersRes, offersRes] = await Promise.all([
        api.getHealth(),
        api.getMembers(),
        api.getOffers(),
      ]);

      setHealthStatus(healthRes.status || 'ok');
      setDemoResetEnabled(Boolean(healthRes.demo_reset_enabled));
      setMembers(membersRes);
      setTotalOffersCount(offersRes.length);

      const uniqueCategories = Array.from(
        new Set(offersRes.map((offer) => offer.category).filter(Boolean))
      ).sort();
      setCategories(uniqueCategories);

      if (membersRes.length > 0) {
        setSelectedMemberId((prev) => {
          const exists = membersRes.some((m) => m.id === prev);
          const nextId = exists ? prev : membersRes[0].id;
          localStorage.setItem(MEMBER_KEY, String(nextId));
          return nextId;
        });
      }
    } catch (err) {
      setHealthStatus('error');
      setInitialError(err.message || 'Unable to connect to backend API');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      setLoadingMembers(true);
      setInitialError(null);
      await refreshContext();
      if (!cancelled) {
        setLoadingMembers(false);
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [refreshContext]);

  const handleSelectMember = (memberId) => {
    setSelectedMemberId(memberId);
    localStorage.setItem(MEMBER_KEY, String(memberId));
  };

  const handleResetSuccess = async () => {
    localStorage.removeItem(MEMBER_KEY);
    await refreshContext();
    setResetVersion((v) => v + 1);
  };

  const selectedMember = members.find((m) => m.id === selectedMemberId) || null;

  return (
    <>
      <AppLayout
        activePage={activePage}
        onNavigate={setActivePage}
        members={members}
        selectedMember={selectedMember}
        onSelectMember={handleSelectMember}
        loadingMembers={loadingMembers}
        theme={theme}
        onToggleTheme={toggleTheme}
        healthStatus={healthStatus}
        demoResetEnabled={demoResetEnabled}
        onOpenResetModal={() => setShowResetModal(true)}
      >
        {activePage === 'marketplace' && (
          <Marketplace
            key={`marketplace-${resetVersion}`}
            categories={categories}
            totalOffersCount={totalOffersCount}
            selectedMember={selectedMember}
            healthStatus={healthStatus}
            initialError={initialError}
            onBookingSuccess={refreshContext}
            onNavigate={setActivePage}
          />
        )}
        {activePage === 'wallet' && (
          <Wallet key={`wallet-${resetVersion}`} selectedMember={selectedMember} />
        )}
        {activePage === 'sessions' && (
          <MySessions
            key={`sessions-${resetVersion}`}
            selectedMember={selectedMember}
            onDataChange={refreshContext}
          />
        )}
        {activePage === 'mentor-desk' && (
          <MentorDesk
            key={`mentor-${resetVersion}`}
            selectedMember={selectedMember}
            onDataChange={refreshContext}
          />
        )}
      </AppLayout>

      {showResetModal && (
        <ResetDemoModal
          onClose={() => setShowResetModal(false)}
          onResetSuccess={handleResetSuccess}
        />
      )}
    </>
  );
}
