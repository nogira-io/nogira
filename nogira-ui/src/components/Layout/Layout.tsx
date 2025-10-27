import { Outlet, NavLink, useNavigate, useParams } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { Home, LayoutDashboard, Kanban, Settings as SettingsIcon, ChartBar, ChevronDown, LogOut, User, Star, Filter, Menu, FolderCode, FolderGit2, FolderRoot, FolderDot, FolderClock, ListTodo, Folders } from 'lucide-react';
import Topbar from './Topbar';
import ChatWidget from '../chat/ChatWidget';

type Workspace = { id: string; name: string; slug: string; type: string };

// Helper function to get workspace type icon
const getWorkspaceIcon = (type: string, size = 16) => {
  switch (type) {
    case 'DEVELOPMENT':
      return <FolderCode size={size} />;
    case 'PROGRAM':
      return <FolderGit2 size={size} />;
    case 'PORTFOLIO':
      return <FolderRoot size={size} />;
    case 'CUSTOM':
      return <FolderDot size={size} />;
    case 'SERVICE_DESK':
      return <FolderClock size={size} />;
    default:
      return <FolderCode size={size} />;
  }
};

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
  const params = useParams<{ id?: string }>();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [workspaceDropdownOpen, setWorkspaceDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4001';
    fetch(`${base}/api/workspaces`, { credentials: 'include' })
      .then(r => r.json())
      .then((data) => setWorkspaces(data || []))
      .catch(() => setWorkspaces([]));
  }, []);

  // Update selected workspace when URL params change
  useEffect(() => {
    if (params.id && params.id !== selectedWorkspaceId) {
      setSelectedWorkspaceId(params.id);
    }
  }, [params.id, selectedWorkspaceId]);

  const selected = useMemo(() => workspaces.find(w => w.id === selectedWorkspaceId) || workspaces[0] || null, [workspaces, selectedWorkspaceId]);

  const filteredWorkspaces = useMemo(() => {
    if (!searchQuery) return workspaces;
    const query = searchQuery.toLowerCase();
    return workspaces.filter(w => 
      w.name.toLowerCase().includes(query) || 
      w.slug.toLowerCase().includes(query)
    );
  }, [workspaces, searchQuery]);

  useEffect(() => {
    if (!selected && workspaces.length > 0) {
      setSelectedWorkspaceId(workspaces[0].id);
    }
  }, [selected, workspaces]);

  const handleSelectWorkspace = (workspaceId: string) => {
    setSelectedWorkspaceId(workspaceId);
    setWorkspaceDropdownOpen(false);
    setSearchQuery('');
    // Navigate to activities by default
    navigate(`/workspaces/${workspaceId}/activities`);
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: sidebarCollapsed ? '60px 1fr' : '260px 1fr', height: '100vh', transition: 'grid-template-columns 0.2s' }}>
      <aside style={{ borderRight: '1px solid #EAECF0', overflow: 'auto' }}>
        <div style={{ padding: 12, borderBottom: '1px solid #EAECF0', display: 'flex', alignItems: 'center', gap: 8 }}>
          <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
            <Menu size={20} />
          </button>
          {!sidebarCollapsed && (
            <button 
              onClick={() => navigate('/home/workspaces')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600, padding: 0, fontSize: 14 }}
            >
              NoGira
            </button>
          )}
        </div>

        {!sidebarCollapsed && (
          <>
            <Section title="Home">
              <NavLink to="/home" style={({ isActive }) => linkStyle(isActive)}><Home size={16} /> Home</NavLink>
              <NavLink to="/home/my-work" style={({ isActive }) => linkStyle(isActive)}><User size={16} /> My work</NavLink>
              <NavLink to="/home/workspaces" style={({ isActive }) => linkStyle(isActive)}><Folders size={16} /> Workspaces</NavLink>
              <NavLink to="/home/dashboards" style={({ isActive }) => linkStyle(isActive)}><LayoutDashboard size={16} /> Dashboards</NavLink>
              <NavLink to="/home/favorites" style={({ isActive }) => linkStyle(isActive)}><Star size={16} /> Favorites</NavLink>
              <NavLink to="/home/filters" style={({ isActive }) => linkStyle(isActive)}><Filter size={16} /> Filters</NavLink>
            </Section>

            <Section title="Workspaces">
              <div style={{ padding: '0 8px 8px 8px', position: 'relative' }}>
                <button onClick={() => setWorkspaceDropdownOpen(!workspaceDropdownOpen)} style={selectBtnStyle}>
                  <span>{selected?.name || 'Select workspace'}</span>
                  <ChevronDown size={14} style={{ transform: workspaceDropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }} />
                </button>
                
                {workspaceDropdownOpen && (
                  <div style={workspaceDropdownStyle}>
                    <input
                      type="text"
                      placeholder="Search workspaces..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      style={searchInputStyle}
                      autoFocus
                    />
                    <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                      {filteredWorkspaces.length === 0 ? (
                        <div style={{ padding: 12, fontSize: 13, color: '#667085', textAlign: 'center' }}>
                          No workspaces found
                        </div>
                      ) : (
                        filteredWorkspaces.map((ws) => (
                          <div
                            key={ws.id}
                            onClick={() => handleSelectWorkspace(ws.id)}
                            style={{
                              ...workspaceItemStyle,
                              background: ws.id === selected?.id ? '#F2F4F7' : 'transparent',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              {getWorkspaceIcon(ws.type, 14)}
                              <div>
                                <div style={{ fontWeight: 500 }}>{ws.name}</div>
                                <div style={{ fontSize: 11, color: '#667085', fontFamily: 'monospace' }}>{ws.slug}</div>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
              {selected && (
                <>
                  <NavLink to={`/workspaces/${selected.id}/activities`} style={({ isActive }) => linkStyle(isActive)}><ListTodo size={16} /> Activities</NavLink>
                  <NavLink to={`/workspaces/${selected.id}/board`} style={({ isActive }) => linkStyle(isActive)}><Kanban size={16} /> board xx</NavLink>
                  <NavLink to={`/workspaces/${selected.id}/report`} style={({ isActive }) => linkStyle(isActive)}><ChartBar size={16} /> report</NavLink>
                  <div style={{ height: 1, background: '#EAECF0', margin: '8px 12px' }} />
                  <NavLink to={`/workspaces/${selected.id}/settings`} style={({ isActive }) => linkStyle(isActive)}><SettingsIcon size={16} /> Settings</NavLink>
                </>
              )}
            </Section>
          </>
        )}
        
        {sidebarCollapsed && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '12px 8px' }}>
            <NavLink to="/home" style={iconOnlyStyle}><Home size={20} /></NavLink>
            <NavLink to="/home/my-work" style={iconOnlyStyle}><User size={20} /></NavLink>
            <NavLink to="/home/dashboards" style={iconOnlyStyle}><LayoutDashboard size={20} /></NavLink>
          </div>
        )}
      </aside>
      <div style={{ display: 'grid', gridTemplateRows: '56px 1fr' }}>
        <Topbar sidebarCollapsed={sidebarCollapsed} />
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

const iconOnlyStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 8,
  margin: '0 8px',
  borderRadius: 6,
  color: '#344054',
  textDecoration: 'none',
};

const selectBtnStyle: React.CSSProperties = {
  width: '100%',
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

const workspaceDropdownStyle: React.CSSProperties = {
  position: 'absolute',
  top: 'calc(100% + 4px)',
  left: 0,
  right: 0,
  background: '#fff',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
  zIndex: 100,
  padding: 8,
};

const searchInputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 10px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  fontSize: 13,
  outline: 'none',
  marginBottom: 8,
};

const workspaceItemStyle: React.CSSProperties = {
  padding: '8px 10px',
  borderRadius: 6,
  cursor: 'pointer',
  fontSize: 13,
};


