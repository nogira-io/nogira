import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Settings as SettingsIcon, Users, Briefcase, Gauge, Package, User, LogOut, Folders, FolderPlus, FolderCog } from 'lucide-react';
import { useParams } from 'react-router-dom';
import CreateWorkspaceModal from '../CreateWorkspaceModal';
import CreateActivityModal from '../CreateActivityModal';
import { logout, getCurrentUser } from '../../utils/auth';

export default function Topbar({ sidebarCollapsed }: { sidebarCollapsed: boolean }) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [createWorkspaceModalOpen, setCreateWorkspaceModalOpen] = useState(false);
  const [createActivityModalOpen, setCreateActivityModalOpen] = useState(false);
  const navigate = useNavigate();
  const { id: workspaceId } = useParams<{ id?: string }>();
  
  // Get current user to check admin status
  const currentUser = getCurrentUser();
  const isSystemAdmin = currentUser?.globalRole === 'SYSTEM_ADMIN';
  const isAdmin = currentUser?.globalRole === 'ADMIN';
  const isAdminOrSystemAdmin = isSystemAdmin || isAdmin;

  const handleMenuClick = (path: string) => {
    setSettingsOpen(false);
    navigate(path);
  };

  const handleProfileClick = (path: string) => {
    setProfileOpen(false);
    navigate(path);
  };

  const handleLogout = () => {
    logout();
  };

  return (
    <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', padding: '0 16px', borderBottom: '1px solid #EAECF0' }}>
      {/* Right side: Create + Search + Settings + Avatar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button style={createBtnStyle} onClick={() => setCreateActivityModalOpen(true)}>
          <Plus size={16} />
          <span>Create</span>
        </button>

        <div style={searchWrapStyle}>
          <Search size={16} style={{ color: '#667085' }} />
          <input type="text" placeholder="Search..." style={searchInputStyle} />
        </div>

        <div style={{ position: 'relative' }}>
          <button onClick={() => setSettingsOpen(!settingsOpen)} style={iconBtnStyle}>
            <SettingsIcon size={20} />
          </button>
          {settingsOpen && (
            <div style={dropdownStyle} onMouseLeave={() => setSettingsOpen(false)}>
              <div style={menuItem} onClick={() => { setSettingsOpen(false); setCreateWorkspaceModalOpen(true); }}>
                <FolderPlus size={16} /> Create workspace
              </div>
              <div style={menuItem} onClick={() => handleMenuClick('/settings/workspaces')}>
                <Folders size={16} /> Manage workspaces
              </div>
              <div style={menuItem} onClick={() => handleMenuClick('/settings/activity-types')}>
                <FolderCog size={16} /> Workspace Settings
              </div>
              
              {/* Admin-only items below separator */}
              {isAdminOrSystemAdmin && (
                <>
                  <div style={{ ...menuDivider }} />
                  <div style={menuItem} onClick={() => handleMenuClick('/settings/system')}>
                    <Gauge size={16} /> System settings
                  </div>
                  <div style={menuItem} onClick={() => handleMenuClick('/settings/users')}>
                    <Users size={16} /> Manage users
                  </div>
                  <div style={menuItem} onClick={() => handleMenuClick('/settings/apps')}>
                    <Package size={16} /> Manage apps
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Profile dropdown */}
        <div style={{ position: 'relative' }}>
          <img
            src={`https://api.dicebear.com/9.x/identicon/svg?seed=nogira`}
            alt="avatar"
            width={32}
            height={32}
            style={{ borderRadius: '50%', cursor: 'pointer' }}
            onClick={() => setProfileOpen(!profileOpen)}
          />
          {profileOpen && (
            <div style={dropdownStyle}>
              <div style={menuItem} onClick={() => handleProfileClick('/home/my-work')}>
                <Briefcase size={16} /> My Work
              </div>
              <div style={menuItem} onClick={() => handleProfileClick('/account')}>
                <User size={16} /> Manage Account
              </div>
              <div style={menuDivider} />
              <div style={menuItem} onClick={handleLogout}>
                <LogOut size={16} /> Log out
              </div>
            </div>
          )}
        </div>
      </div>

      <CreateWorkspaceModal
        isOpen={createWorkspaceModalOpen}
        onClose={() => setCreateWorkspaceModalOpen(false)}
        onCreated={() => {
          setCreateWorkspaceModalOpen(false);
          // Optionally refresh workspace list
          console.log('Workspace created successfully');
        }}
      />

      <CreateActivityModal
        open={createActivityModalOpen}
        onClose={() => setCreateActivityModalOpen(false)}
        onSuccess={(activityId) => {
          setCreateActivityModalOpen(false);
          
          // Redirect to activities page with highlight using full page reload
          if (workspaceId && activityId) {
            window.location.href = `${window.location.origin}/workspaces/${workspaceId}/activities?highlight=${activityId}`;
          } else if (activityId) {
            // If no workspaceId available, get it from localStorage
            const lastActivity = localStorage.getItem('nogira_last_activity');
            if (lastActivity) {
              try {
                const parsed = JSON.parse(lastActivity);
                window.location.href = `${window.location.origin}/workspaces/${parsed.workspaceId}/activities?highlight=${activityId}`;
              } catch (e) {
                console.error('Failed to parse last activity:', e);
              }
            }
          }
        }}
        defaultWorkspaceId={workspaceId}
      />
    </header>
  );
}

const searchWrapStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '6px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  background: '#fff',
  width: 280,
};

const searchInputStyle: React.CSSProperties = {
  border: 'none',
  outline: 'none',
  fontSize: 14,
  width: '100%',
  background: 'transparent',
};

const createBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '8px 16px',
  borderRadius: 8,
  background: '#111827',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  border: 'none',
  cursor: 'pointer',
};

const iconBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 8,
  borderRadius: 8,
  background: 'transparent',
  border: 'none',
  cursor: 'pointer',
  color: '#667085',
};

const dropdownStyle: React.CSSProperties = {
  position: 'absolute',
  right: 0,
  top: 44,
  background: '#fff',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  padding: 8,
  minWidth: 220,
  boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
  zIndex: 1000,
};

const menuItem: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  padding: '8px 12px',
  fontSize: 14,
  color: '#344054',
  cursor: 'pointer',
  borderRadius: 6,
  transition: 'background 0.15s',
};

const menuDivider: React.CSSProperties = {
  height: 1,
  background: '#EAECF0',
  margin: '4px 0',
};


