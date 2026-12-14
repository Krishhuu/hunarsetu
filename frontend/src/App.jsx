import { useEffect, useState } from 'react';
import { AppLayout } from './components/AppLayout';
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
  const [members, setMembers] = useState([]);
  const [selectedMemberId, setSelectedMemberId] = useState(() => {
    const saved = localStorage.getItem(MEMBER_KEY);
    return saved ? Number(saved) : null;
  });
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialData() {
      setLoading(true);
      setError(null);
      try {
        const [healthRes, membersRes, offersRes] = await Promise.all([
          api.getHealth(),
          api.getMembers(),
          api.getOffers(),
        ]);

        if (cancelled) return;

        setHealthStatus(healthRes.status || 'ok');
        setMembers(membersRes);
        setOffers(offersRes);

        if (membersRes.length > 0) {
          setSelectedMemberId((prev) => {
            const exists = membersRes.some((m) => m.id === prev);
            const nextId = exists ? prev : membersRes[0].id;
            localStorage.setItem(MEMBER_KEY, String(nextId));
            return nextId;
          });
        }
      } catch (err) {
        if (!cancelled) {
          setHealthStatus('error');
          setError(err.message || 'Unable to connect to backend API');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadInitialData();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelectMember = (memberId) => {
    setSelectedMemberId(memberId);
    localStorage.setItem(MEMBER_KEY, String(memberId));
  };

  const selectedMember = members.find((m) => m.id === selectedMemberId) || null;

  return (
    <AppLayout
      activePage={activePage}
      onNavigate={setActivePage}
      members={members}
      selectedMember={selectedMember}
      onSelectMember={handleSelectMember}
      loadingMembers={loading}
      theme={theme}
      onToggleTheme={toggleTheme}
      healthStatus={healthStatus}
    >
      {activePage === 'marketplace' && (
        <Marketplace
          offers={offers}
          loading={loading}
          error={error}
          selectedMember={selectedMember}
          healthStatus={healthStatus}
        />
      )}
      {activePage === 'wallet' && <Wallet selectedMember={selectedMember} />}
      {activePage === 'sessions' && <MySessions selectedMember={selectedMember} />}
      {activePage === 'mentor-desk' && <MentorDesk selectedMember={selectedMember} />}
    </AppLayout>
  );
}
