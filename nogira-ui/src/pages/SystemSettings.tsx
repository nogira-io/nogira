import { useEffect, useState } from 'react';
import { Edit, Trash2, Save, Upload, X } from 'lucide-react';
import SMTPConfigModal from '../components/SMTPConfigModal';
import { getCurrentUser } from '../utils/auth';

type InstanceSettings = {
  id: string;
  applicationName?: string;
  passwordTokenTTLHours?: number;
  defaultTimezone?: string;
  smtpEnabled: boolean;
  smtpHost?: string;
  smtpPort?: number;
  smtpUsername?: string;
  smtpSecure?: boolean;
  fromEmail?: string;
  fromName?: string;
  replyToEmail?: string;
  logoData?: string;
  logoMimeType?: string;
  logoFileName?: string;
  selfRegistrationEnabled?: boolean;
  accessRequestExpirationDays?: number;
};

export default function SystemSettings() {
  const [settings, setSettings] = useState<InstanceSettings | null>(null);
  const [applicationName, setApplicationName] = useState('NoGira');
  const [tokenTTL, setTokenTTL] = useState(48);
  const [defaultTimezone, setDefaultTimezone] = useState('UTC');
  const [editingName, setEditingName] = useState(false);
  const [editingTokenTTL, setEditingTokenTTL] = useState(false);
  const [editingTimezone, setEditingTimezone] = useState(false);
  const [smtpModalOpen, setSmtpModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [logo, setLogo] = useState<string | null>(null);
  const [logoMimeType, setLogoMimeType] = useState<string | null>(null);
  const [logoFileName, setLogoFileName] = useState<string | null>(null);
  const [selfRegistrationEnabled, setSelfRegistrationEnabled] = useState(false);
  const [expirationDays, setExpirationDays] = useState(30);
  
  const currentUser = getCurrentUser();
  const isReadOnly = currentUser?.globalRole === 'ADMIN';

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const response = await fetch(`${base}/api/system/settings`, { credentials: 'include' });
      const data = await response.json();
      setSettings(data);
      setApplicationName(data?.applicationName || 'NoGira');
      setTokenTTL(data?.passwordTokenTTLHours || 48);
      setDefaultTimezone(data?.defaultTimezone || 'UTC');
      setLogo(data?.logoData || null);
      setLogoMimeType(data?.logoMimeType || null);
      setLogoFileName(data?.logoFileName || null);
      setSelfRegistrationEnabled(data?.selfRegistrationEnabled ?? false);
      setExpirationDays(data?.accessRequestExpirationDays ?? 30);
    } catch (error) {
      console.error('Failed to fetch settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAppName = async () => {
    // TODO: API call to update application name
    console.log('Save application name:', applicationName);
    setEditingName(false);
  };

  const handleSaveTokenTTL = async () => {
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const response = await fetch(`${base}/api/system/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ passwordTokenTTLHours: tokenTTL }),
      });

      if (!response.ok) {
        alert('Failed to update token duration');
        return;
      }

      setEditingTokenTTL(false);
      fetchSettings();
    } catch (error) {
      console.error('Failed to update token duration:', error);
      alert('Network error. Please try again.');
    }
  };

  const handleSaveTimezone = async () => {
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const response = await fetch(`${base}/api/system/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ defaultTimezone }),
      });

      if (!response.ok) {
        alert('Failed to update default timezone');
        return;
      }

      setEditingTimezone(false);
      fetchSettings();
    } catch (error) {
      console.error('Failed to update default timezone:', error);
      alert('Network error. Please try again.');
    }
  };

  const handleDeleteSMTP = async () => {
    if (!confirm('Are you sure you want to delete SMTP configuration?')) {
      return;
    }

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const response = await fetch(`${base}/api/system/settings/smtp`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) {
        alert('Failed to delete SMTP configuration');
        return;
      }

      fetchSettings();
    } catch (error) {
      console.error('Failed to delete SMTP:', error);
      alert('Network error. Please try again.');
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml'];
    if (!validTypes.includes(file.type)) {
      alert('Invalid file type. Supported formats: PNG, JPG, SVG');
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      alert('File size must be less than 2MB');
      return;
    }

    // Convert to base64
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      
      try {
        const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
        const response = await fetch(`${base}/api/system/settings/logo`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            logoData: base64String,
            mimeType: file.type,
            fileName: file.name,
          }),
        });

        if (!response.ok) {
          const data = await response.json();
          alert(data.message || 'Failed to upload logo');
          return;
        }

        fetchSettings();
        // Reset file input
        e.target.value = '';
      } catch (error) {
        console.error('Failed to upload logo:', error);
        alert('Network error. Please try again.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteLogo = async () => {
    if (!confirm('Are you sure you want to remove the logo?')) {
      return;
    }

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const response = await fetch(`${base}/api/system/settings/logo`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) {
        alert('Failed to remove logo');
        return;
      }

      fetchSettings();
    } catch (error) {
      console.error('Failed to delete logo:', error);
      alert('Network error. Please try again.');
    }
  };

  if (loading) {
    return <div style={{ padding: 20 }}>Loading settings...</div>;
  }

  return (
    <div>
      <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 24 }}>System Settings</h2>

      {/* Application Name */}
      <div style={sectionStyle}>
        <h3 style={sectionTitleStyle}>Application Name</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {editingName ? (
            <>
              <input
                type="text"
                value={applicationName}
                onChange={(e) => setApplicationName(e.target.value)}
                style={inputStyle}
                autoFocus
              />
              <button onClick={handleSaveAppName} style={iconBtnStyle}>
                <Save size={18} color="#10B981" />
              </button>
              <button onClick={() => setEditingName(false)} style={cancelTextStyle}>Cancel</button>
            </>
          ) : (
            <>
              <span style={{ fontSize: 16, fontWeight: 500 }}>{applicationName}</span>
              {!isReadOnly && (
                <button onClick={() => setEditingName(true)} style={iconBtnStyle}>
                  <Edit size={16} />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Token Duration */}
      <div style={sectionStyle}>
        <h3 style={sectionTitleStyle}>Password Token Duration</h3>
        <p style={{ fontSize: 13, color: '#667085', marginBottom: 12 }}>
          Time (in hours) before activation/reset tokens expire
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {editingTokenTTL ? (
            <>
              <input
                type="number"
                value={tokenTTL}
                onChange={(e) => setTokenTTL(parseInt(e.target.value) || 48)}
                style={{ ...inputStyle, width: 100 }}
                min="1"
                max="720"
                autoFocus
              />
              <span style={{ fontSize: 14, color: '#667085' }}>hours</span>
              <button onClick={handleSaveTokenTTL} style={iconBtnStyle}>
                <Save size={18} color="#10B981" />
              </button>
              <button onClick={() => { setEditingTokenTTL(false); setTokenTTL(settings?.passwordTokenTTLHours || 48); }} style={cancelTextStyle}>Cancel</button>
            </>
          ) : (
            <>
              <span style={{ fontSize: 16, fontWeight: 500 }}>{tokenTTL} hours</span>
              {!isReadOnly && (
                <button onClick={() => setEditingTokenTTL(true)} style={iconBtnStyle}>
                  <Edit size={16} />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Default Timezone */}
      <div style={sectionStyle}>
        <h3 style={sectionTitleStyle}>Default Timezone</h3>
        <p style={{ fontSize: 13, color: '#667085', marginBottom: 12 }}>
          Default timezone for new users (users can change their own timezone in account settings)
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {editingTimezone ? (
            <>
              <select
                value={defaultTimezone}
                onChange={(e) => setDefaultTimezone(e.target.value)}
                style={{ ...inputStyle, width: 250 }}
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
              <button onClick={() => { setEditingTimezone(false); setDefaultTimezone(settings?.defaultTimezone || 'UTC'); }} style={cancelTextStyle}>Cancel</button>
            </>
          ) : (
            <>
              <span style={{ fontSize: 16, fontWeight: 500 }}>{defaultTimezone}</span>
              {!isReadOnly && (
                <button onClick={() => setEditingTimezone(true)} style={iconBtnStyle}>
                  <Edit size={16} />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Branding Section */}
      <div style={sectionStyle}>
        <h3 style={sectionTitleStyle}>Branding</h3>
        <p style={{ fontSize: 13, color: '#667085', marginBottom: 16 }}>
          Upload a logo to display on login and registration pages. Supported formats: PNG, JPG, SVG (max 2MB). 
          Recommended size: 200x80px.
        </p>
        
        {logo ? (
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 12 }}>
              <img
                src={logo}
                alt={logoFileName || 'Logo'}
                style={{
                  maxWidth: 200,
                  maxHeight: 80,
                  width: 'auto',
                  height: 'auto',
                  objectFit: 'contain',
                  border: '1px solid #EAECF0',
                  borderRadius: 8,
                  padding: 8,
                  background: '#fff',
                }}
              />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 4 }}>
                  {logoFileName || 'Logo'}
                </div>
                <div style={{ fontSize: 12, color: '#667085' }}>
                  {logoMimeType}
                </div>
              </div>
              {!isReadOnly && (
                <button onClick={handleDeleteLogo} style={deleteBtnStyle} title="Remove logo">
                  <X size={16} />
                </button>
              )}
            </div>
          </div>
        ) : (
          <div style={{ 
            padding: 32, 
            textAlign: 'center', 
            border: '2px dashed #EAECF0', 
            borderRadius: 8, 
            marginBottom: 16,
            background: '#F9FAFB',
          }}>
            <div style={{ fontSize: 14, color: '#667085', marginBottom: 12 }}>
              No logo configured. Upload a logo to display on login pages.
            </div>
          </div>
        )}

        {!isReadOnly && (
          <div style={{ display: 'flex', gap: 12 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/svg+xml"
                onChange={handleLogoUpload}
                style={{ display: 'none' }}
                id="logo-upload"
              />
              <button
                type="button"
                onClick={() => document.getElementById('logo-upload')?.click()}
                style={{
                  ...primaryBtnStyle,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Upload size={16} />
                {logo ? 'Replace Logo' : 'Upload Logo'}
              </button>
            </label>
          </div>
        )}
      </div>

      {/* Registration Settings */}
      <div style={sectionStyle}>
        <h3 style={sectionTitleStyle}>Registration Settings</h3>
        <p style={{ fontSize: 13, color: '#667085', marginBottom: 24 }}>
          Control whether users can self-register or must request access.
        </p>

        <div style={{ marginBottom: 24 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={selfRegistrationEnabled}
              disabled={isReadOnly}
              onChange={async (e) => {
                const newValue = e.target.checked;
                try {
                  const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
                  const response = await fetch(`${base}/api/system/settings/registration`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({ selfRegistrationEnabled: newValue }),
                  });

                  if (!response.ok) {
                    alert('Failed to update registration settings');
                    return;
                  }

                  setSelfRegistrationEnabled(newValue);
                  fetchSettings();
                } catch (error) {
                  console.error('Failed to update registration settings:', error);
                  alert('Network error. Please try again.');
                }
              }}
              style={{ width: 18, height: 18, cursor: 'pointer' }}
            />
            <span style={{ fontSize: 14, fontWeight: 500 }}>Enable Self-Registration</span>
          </label>
          <p style={{ fontSize: 13, color: '#667085', marginTop: 8, marginLeft: 30 }}>
            When enabled, users can create accounts directly. When disabled, users must request access.
          </p>
        </div>

        {!selfRegistrationEnabled && (
          <div style={{ marginTop: 16 }}>
            <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 8 }}>
              Access Request Expiration (days)
            </label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="number"
                min="1"
                max="365"
                value={expirationDays}
                disabled={isReadOnly}
                onChange={(e) => {
                  const value = parseInt(e.target.value);
                  if (!isNaN(value) && value >= 1 && value <= 365) {
                    setExpirationDays(value);
                  }
                }}
                onBlur={async () => {
                  if (isReadOnly) return;
                  try {
                    const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
                    const response = await fetch(`${base}/api/system/settings/registration`, {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      credentials: 'include',
                      body: JSON.stringify({ accessRequestExpirationDays: expirationDays }),
                    });

                    if (!response.ok) {
                      alert('Failed to update expiration days');
                      fetchSettings();
                      return;
                    }

                    fetchSettings();
                  } catch (error) {
                    console.error('Failed to update expiration days:', error);
                    alert('Network error. Please try again.');
                    fetchSettings();
                  }
                }}
                style={{
                  width: 100,
                  padding: '8px 12px',
                  border: '1px solid #d1d5db',
                  borderRadius: 6,
                  fontSize: 14,
                }}
              />
              <span style={{ fontSize: 13, color: '#667085' }}>
                Access requests will expire after {expirationDays} days if not reviewed.
              </span>
            </div>
          </div>
        )}
      </div>

      {/* SMTP Configuration */}
      <div style={sectionStyle}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <h3 style={sectionTitleStyle}>SMTP Configuration</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            {!isReadOnly && (
              <button onClick={() => setSmtpModalOpen(true)} style={iconBtnStyle} title="Edit SMTP">
                <Edit size={16} />
              </button>
            )}
            {settings?.smtpEnabled && !isReadOnly && (
              <button onClick={handleDeleteSMTP} style={deleteBtnStyle} title="Delete SMTP">
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>

        {settings?.smtpEnabled ? (
          <div style={smtpCardStyle}>
            <div style={smtpRowStyle}>
              <span style={labelStyle}>Host:</span>
              <span>{settings.smtpHost || 'Not configured'}</span>
            </div>
            <div style={smtpRowStyle}>
              <span style={labelStyle}>Port:</span>
              <span>{settings.smtpPort || 'Not configured'}</span>
            </div>
            <div style={smtpRowStyle}>
              <span style={labelStyle}>Username:</span>
              <span>{settings.smtpUsername ? `${settings.smtpUsername.slice(0, 3)}***` : 'Not configured'}</span>
            </div>
            <div style={smtpRowStyle}>
              <span style={labelStyle}>From Email:</span>
              <span>{settings.fromEmail || 'Not configured'}</span>
            </div>
            <div style={smtpRowStyle}>
              <span style={labelStyle}>From Name:</span>
              <span>{settings.fromName || 'Not configured'}</span>
            </div>
            <div style={{ ...badgeStyle, background: '#ECFDF5', color: '#027A48' }}>
              ✓ SMTP Enabled
            </div>
          </div>
        ) : (
          <div style={emptyStateStyle}>
            <p>SMTP is not configured. Email notifications are disabled.</p>
            <button onClick={() => setSmtpModalOpen(true)} style={primaryBtnStyle}>
              Configure SMTP
            </button>
          </div>
        )}
      </div>

      {/* SMTP Configuration Modal */}
      <SMTPConfigModal
        isOpen={smtpModalOpen}
        onClose={() => setSmtpModalOpen(false)}
        onSaved={() => {
          fetchSettings();
          setSmtpModalOpen(false);
        }}
        currentConfig={settings?.smtpEnabled ? {
          smtpHost: settings.smtpHost,
          smtpPort: settings.smtpPort,
          smtpUsername: settings.smtpUsername,
          smtpSecure: settings.smtpSecure,
          fromEmail: settings.fromEmail,
          fromName: settings.fromName,
          replyToEmail: settings.replyToEmail,
        } : undefined}
      />
    </div>
  );
}

const sectionStyle: React.CSSProperties = {
  marginBottom: 32,
  padding: 20,
  border: '1px solid #EAECF0',
  borderRadius: 12,
  background: '#fff',
};

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 16,
  fontWeight: 600,
  marginBottom: 16,
  color: '#344054',
};

const inputStyle: React.CSSProperties = {
  padding: '8px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  fontSize: 14,
  outline: 'none',
  flex: 1,
  maxWidth: 300,
};

const smtpCardStyle: React.CSSProperties = {
  background: '#F9FAFB',
  padding: 16,
  borderRadius: 8,
  display: 'grid',
  gap: 12,
};

const smtpRowStyle: React.CSSProperties = {
  display: 'flex',
  gap: 12,
  fontSize: 14,
};

const labelStyle: React.CSSProperties = {
  fontWeight: 600,
  color: '#667085',
  minWidth: 120,
};

const badgeStyle: React.CSSProperties = {
  padding: '6px 12px',
  borderRadius: 6,
  fontSize: 13,
  fontWeight: 500,
  width: 'fit-content',
};

const emptyStateStyle: React.CSSProperties = {
  padding: 32,
  textAlign: 'center',
  color: '#667085',
  background: '#F9FAFB',
  borderRadius: 8,
  display: 'grid',
  gap: 16,
  justifyItems: 'center',
};

const primaryBtnStyle: React.CSSProperties = {
  padding: '10px 20px',
  borderRadius: 8,
  background: '#111827',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  border: 'none',
  cursor: 'pointer',
};

const cancelTextStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#667085',
  cursor: 'pointer',
  fontSize: 14,
};

const deleteBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 6,
  borderRadius: 6,
  background: 'transparent',
  border: 'none',
  cursor: 'pointer',
  color: '#F04438',
};

const iconBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 6,
  borderRadius: 6,
  background: 'transparent',
  border: 'none',
  cursor: 'pointer',
  color: '#667085',
};

