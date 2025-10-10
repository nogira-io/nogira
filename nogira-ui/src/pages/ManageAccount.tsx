import { useEffect, useState } from 'react';
import { Edit, Save } from 'lucide-react';

type UserProfile = {
  id: string;
  email: string;
  fullName?: string;
  timezone?: string;
  globalRole: string;
  emailVerified: boolean;
  directoryType: string; // INTERNAL or LDAP
};

export default function ManageAccount() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [timezone, setTimezone] = useState('UTC');
  const [editingName, setEditingName] = useState(false);
  const [editingEmail, setEditingEmail] = useState(false);
  const [editingTimezone, setEditingTimezone] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      const token = localStorage.getItem('token');
      
      const response = await fetch(`${base}/api/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to fetch profile');
      }

      const data = await response.json();
      setProfile(data);
      setEmail(data.email);
      setFullName(data.fullName || '');
      setTimezone(data.timezone || 'UTC');
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveName = async () => {
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      const token = localStorage.getItem('token');
      
      const response = await fetch(`${base}/api/auth/me`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ fullName }),
      });

      if (!response.ok) {
        alert('Failed to update name');
        return;
      }

      setEditingName(false);
      fetchProfile();
    } catch (error) {
      console.error('Failed to update name:', error);
      alert('Network error. Please try again.');
    }
  };

  const handleSaveEmail = async () => {
    // TODO: Email update requires directory check
    console.log('Save email:', email);
    setEditingEmail(false);
  };

  const handleSaveTimezone = async () => {
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      const token = localStorage.getItem('token');
      
      const response = await fetch(`${base}/api/auth/me`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ timezone }),
      });

      if (!response.ok) {
        alert('Failed to update timezone');
        return;
      }

      setEditingTimezone(false);
      fetchProfile();
    } catch (error) {
      console.error('Failed to update timezone:', error);
      alert('Network error. Please try again.');
    }
  };

  if (loading) {
    return <div style={{ padding: 20 }}>Loading profile...</div>;
  }

  if (!profile) {
    return <div style={{ padding: 20 }}>Failed to load profile</div>;
  }

  const isLocalDirectory = profile.directoryType === 'INTERNAL';

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 24 }}>Manage Account</h2>

      {/* Full Name */}
      <div style={sectionStyle}>
        <h3 style={sectionTitleStyle}>Full Name</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {editingName ? (
            <>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                style={inputStyle}
                autoFocus
              />
              <button onClick={handleSaveName} style={iconBtnStyle}>
                <Save size={18} color="#10B981" />
              </button>
              <button onClick={() => setEditingName(false)} style={cancelTextStyle}>Cancel</button>
            </>
          ) : (
            <>
              <span style={{ fontSize: 16, fontWeight: 500 }}>{fullName || 'Not set'}</span>
              <button onClick={() => setEditingName(true)} style={iconBtnStyle}>
                <Edit size={16} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Email */}
      <div style={sectionStyle}>
        <h3 style={sectionTitleStyle}>Email</h3>
        {isLocalDirectory ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {editingEmail ? (
              <>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={inputStyle}
                  autoFocus
                />
                <button onClick={handleSaveEmail} style={iconBtnStyle}>
                  <Save size={18} color="#10B981" />
                </button>
                <button onClick={() => setEditingEmail(false)} style={cancelTextStyle}>Cancel</button>
              </>
            ) : (
              <>
                <span style={{ fontSize: 16, fontWeight: 500 }}>{email}</span>
                <button onClick={() => setEditingEmail(true)} style={iconBtnStyle}>
                  <Edit size={16} />
                </button>
              </>
            )}
          </div>
        ) : (
          <div>
            <span style={{ fontSize: 16, fontWeight: 500 }}>{email}</span>
            <p style={{ fontSize: 13, color: '#667085', marginTop: 4 }}>
              Email cannot be changed (managed by external directory)
            </p>
          </div>
        )}
      </div>

      {/* Timezone */}
      <div style={sectionStyle}>
        <h3 style={sectionTitleStyle}>Local Timezone</h3>
        <p style={{ fontSize: 13, color: '#667085', marginBottom: 12 }}>
          Used for displaying dates and times in your local timezone
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {editingTimezone ? (
            <>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                style={inputStyle}
                autoFocus
              >
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="America/Chicago">America/Chicago (CST)</option>
                <option value="America/Denver">America/Denver (MST)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
                <option value="Europe/Paris">Europe/Paris (CET)</option>
                <option value="Asia/Tokyo">Asia/Tokyo (JST)</option>
                <option value="Asia/Shanghai">Asia/Shanghai (CST)</option>
                <option value="Australia/Sydney">Australia/Sydney (AEST)</option>
              </select>
              <button onClick={handleSaveTimezone} style={iconBtnStyle}>
                <Save size={18} color="#10B981" />
              </button>
              <button onClick={() => { setEditingTimezone(false); setTimezone(profile.timezone || 'UTC'); }} style={cancelTextStyle}>Cancel</button>
            </>
          ) : (
            <>
              <span style={{ fontSize: 16, fontWeight: 500 }}>{timezone}</span>
              <button onClick={() => setEditingTimezone(true)} style={iconBtnStyle}>
                <Edit size={16} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Account Info (Read-only) */}
      <div style={sectionStyle}>
        <h3 style={sectionTitleStyle}>Account Information</h3>
        <div style={{ display: 'grid', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#667085', fontSize: 14 }}>Role:</span>
            <span style={{ fontWeight: 500, fontSize: 14 }}>{profile.globalRole === 'SYSTEM_ADMIN' ? 'System Administrator' : 'User'}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#667085', fontSize: 14 }}>Status:</span>
            <span style={{ fontWeight: 500, fontSize: 14 }}>{profile.emailVerified ? 'Active' : 'Pending'}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#667085', fontSize: 14 }}>Directory:</span>
            <span style={{ fontWeight: 500, fontSize: 14 }}>{profile.directoryType === 'INTERNAL' ? 'Local' : 'External (LDAP)'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const sectionStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #EAECF0',
  borderRadius: 12,
  padding: 20,
  marginBottom: 16,
};

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 16,
  fontWeight: 600,
  marginBottom: 12,
  color: '#101828',
};

const inputStyle: React.CSSProperties = {
  padding: '8px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  fontSize: 14,
  outline: 'none',
  minWidth: 200,
};

const iconBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 4,
  color: '#667085',
  display: 'flex',
  alignItems: 'center',
};

const cancelTextStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  fontSize: 14,
  color: '#667085',
  textDecoration: 'underline',
};

