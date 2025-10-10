import { Outlet, NavLink, useNavigate, useParams } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { Home, LayoutDashboard, Kanban, Settings as SettingsIcon, ChartBar, ChevronDown, LogOut, User } from 'lucide-react';
import Topbar from './Topbar';
import ChatWidget from '../chat/ChatWidget';

type Workspace = { id: string; name: string; slug: string };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontSize: 12, color: '#667085', padding: '8px 12px' }}>{title}</div>
      <div>{children}</div>
    </div>
  );
}

export default function Layout() {
  const navigate = useNavigate();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);

  useEffect(() => {
    const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4001';
    fetch(`${base}/api/workspaces`, { credentials: 'include' })
      .then(r => r.json())
      .then((data) => setWorkspaces(data || []))
      .catch(() => setWorkspaces([]));
  }, []);

  const selected = useMemo(() => workspaces.find(w => w.id === selectedWorkspaceId) || workspaces[0] || null, [workspaces, selectedWorkspaceId]);

  useEffect(() => {
    if (!selected && workspaces.length > 0) {
      setSelectedWorkspaceId(workspaces[0].id);
    }
  }, [selected, workspaces]);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', height: '100vh' }}>
      <aside style={{ borderRight: '1px solid #EAECF0', overflow: 'auto' }}>
        <div style={{ padding: 12, borderBottom: '1px solid #EAECF0', fontWeight: 600 }}>NoGira</div>

        <Section title="Home">
          <NavLink to="/home" style={({ isActive }) => linkStyle(isActive)}><Home size={16} /> Home</NavLink>
          <NavLink to="/home/my-work" style={({ isActive }) => linkStyle(isActive)}><User size={16} /> My work</NavLink>
          <NavLink to="/home/dashboard" style={({ isActive }) => linkStyle(isActive)}><LayoutDashboard size={16} /> Dashboard</NavLink>
        </Section>

        <Section title="Workspaces">
          <div style={{ padding: '0 8px 8px 8px' }}>
            <button onClick={() => { /* placeholder */ }} style={selectBtnStyle}>
              <span>{selected?.name || 'Select workspace'}</span>
              <ChevronDown size={14} />
            </button>
          </div>
          {selected && (
            <>
              <NavLink to={`/workspaces/${selected.id}/board`} style={({ isActive }) => linkStyle(isActive)}><Kanban size={16} /> board xx</NavLink>
              <NavLink to={`/workspaces/${selected.id}/board`} style={({ isActive }) => linkStyle(isActive)}><Kanban size={16} /> board YY</NavLink>
              <NavLink to={`/workspaces/${selected.id}/report`} style={({ isActive }) => linkStyle(isActive)}><ChartBar size={16} /> report</NavLink>
              <NavLink to={`/workspaces/${selected.id}/settings`} style={({ isActive }) => linkStyle(isActive)}><SettingsIcon size={16} /> settings</NavLink>
            </>
          )}
        </Section>

        <Section title="Repositories">
          <div style={{ padding: '0 12px', color: '#98A2B3', fontSize: 13 }}>Coming soon</div>
        </Section>
        <Section title="Pipelines">
          <div style={{ padding: '0 12px', color: '#98A2B3', fontSize: 13 }}>Coming soon</div>
        </Section>
        <Section title="Export">
          <div style={{ padding: '0 12px', color: '#98A2B3', fontSize: 13 }}>Coming soon</div>
        </Section>
      </aside>
      <div style={{ display: 'grid', gridTemplateRows: '56px 1fr' }}>
        <Topbar />
        <main style={{ padding: 16, overflow: 'auto' }}>
          <Outlet />
        </main>
      </div>
      <ChatWidget />
    </div>
  );
}

function linkStyle(active: boolean): React.CSSProperties {
  return {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '8px 12px',
    margin: '0 8px',
    borderRadius: 6,
    fontSize: 13,
    color: '#344054',
    textDecoration: 'none',
    background: active ? '#F2F4F7' : 'transparent',
    fontWeight: active ? 500 : 400,
  };
}

const selectBtnStyle: React.CSSProperties = {
  width: 'calc(100% - 16px)',
  margin: '0 8px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
  padding: '8px 10px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  background: '#fff',
  color: '#344054',
  fontSize: 13,
  cursor: 'pointer',
};


