import { useState } from 'react';
import { X } from 'lucide-react';

interface SMTPConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
  currentConfig?: {
    smtpHost?: string;
    smtpPort?: number;
    smtpUsername?: string;
    smtpSecure?: boolean;
    fromEmail?: string;
    fromName?: string;
    replyToEmail?: string;
  };
}

export default function SMTPConfigModal({ isOpen, onClose, onSaved, currentConfig }: SMTPConfigModalProps) {
  const [smtpHost, setSmtpHost] = useState(currentConfig?.smtpHost || '');
  const [smtpPort, setSmtpPort] = useState(currentConfig?.smtpPort?.toString() || '587');
  const [smtpUsername, setSmtpUsername] = useState(currentConfig?.smtpUsername || '');
  const [smtpPassword, setSmtpPassword] = useState('');
  const [smtpSecure, setSmtpSecure] = useState(currentConfig?.smtpSecure || false);
  const [fromEmail, setFromEmail] = useState(currentConfig?.fromEmail || '');
  const [fromName, setFromName] = useState(currentConfig?.fromName || '');
  const [replyToEmail, setReplyToEmail] = useState(currentConfig?.replyToEmail || '');
  const [testEmail, setTestEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [tested, setTested] = useState(false);
  const [testSuccess, setTestSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleTest = async () => {
    setError('');
    setTesting(true);
    setTested(false);

    if (!smtpHost || !smtpPort || !smtpUsername || !smtpPassword) {
      setError('All fields required for testing (including password)');
      setTesting(false);
      return;
    }

    if (!testEmail || !testEmail.includes('@')) {
      setError('Please enter a valid test email address');
      setTesting(false);
      return;
    }

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const response = await fetch(`${base}/api/system/settings/smtp/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          smtpHost,
          smtpPort: parseInt(smtpPort),
          smtpUsername,
          smtpPassword,
          smtpSecure,
          testEmail,
          fromEmail,
          fromName,
        }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        setError(data?.message || 'SMTP connection test failed');
        setTestSuccess(false);
        setTested(true);
        setTesting(false);
        return;
      }

      setTestSuccess(true);
      setTested(true);
      setTesting(false);
    } catch (err) {
      setError('Network error during test');
      setTestSuccess(false);
      setTested(true);
      setTesting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!tested || !testSuccess) {
      setError('Please test the connection before saving');
      return;
    }

    if (!smtpHost || !smtpPort || !smtpUsername || !fromEmail) {
      setError('Host, Port, Username, and From Email are required');
      return;
    }

    setLoading(true);

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const response = await fetch(`${base}/api/system/settings/smtp`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          smtpHost,
          smtpPort: parseInt(smtpPort),
          smtpUsername,
          smtpPassword: smtpPassword || undefined,
          smtpSecure,
          fromEmail,
          fromName,
          replyToEmail,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data?.message || 'Failed to save SMTP configuration');
        setLoading(false);
        return;
      }

      // Success
      setLoading(false);
      onSaved?.();
      onClose();
    } catch (err) {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
        <div style={headerStyle}>
          <h3 style={{ fontSize: 18, fontWeight: 600 }}>SMTP Configuration</h3>
          <button onClick={onClose} style={closeBtnStyle}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
          {error && <div style={errorStyle}>{error}</div>}

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
            <div>
              <label style={labelStyle}>SMTP Host *</label>
              <input
                type="text"
                value={smtpHost}
                onChange={(e) => setSmtpHost(e.target.value)}
                placeholder="smtp.example.com"
                style={inputStyle}
                required
              />
            </div>
            <div>
              <label style={labelStyle}>Port *</label>
              <input
                type="number"
                value={smtpPort}
                onChange={(e) => setSmtpPort(e.target.value)}
                placeholder="587"
                style={inputStyle}
                required
              />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Username *</label>
            <input
              type="text"
              value={smtpUsername}
              onChange={(e) => setSmtpUsername(e.target.value)}
              placeholder="smtp-username"
              style={inputStyle}
              required
            />
          </div>

          <div style={{ 
            paddingTop: 8, 
            paddingBottom: 8,
            borderTop: '1px solid #EAECF0',
            borderBottom: '1px solid #EAECF0',
            marginTop: 8,
            marginBottom: 8
          }}>
            <label style={labelStyle}>Test Email Address *</label>
            <input
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="test@example.com"
              style={inputStyle}
              required
            />
            <p style={{ fontSize: 12, color: '#667085', marginTop: 4, marginBottom: 0 }}>
              A test email will be sent to this address to verify SMTP configuration
            </p>
          </div>

          <div>
            <label style={labelStyle}>Password {currentConfig ? '' : '*'}</label>
            <input
              type="password"
              value={smtpPassword}
              onChange={(e) => setSmtpPassword(e.target.value)}
              placeholder={currentConfig ? 'Leave empty to keep current' : 'Enter password'}
              style={inputStyle}
              required={!currentConfig}
            />
          </div>

          <div style={checkboxRowStyle}>
            <input
              type="checkbox"
              checked={smtpSecure}
              onChange={(e) => setSmtpSecure(e.target.checked)}
              id="smtpSecure"
            />
            <label htmlFor="smtpSecure" style={{ fontSize: 14, cursor: 'pointer' }}>
              Use TLS/SSL
            </label>
          </div>

          <div>
            <label style={labelStyle}>From Email *</label>
            <input
              type="email"
              value={fromEmail}
              onChange={(e) => setFromEmail(e.target.value)}
              placeholder="noreply@example.com"
              style={inputStyle}
              required
            />
          </div>

          <div>
            <label style={labelStyle}>From Name</label>
            <input
              type="text"
              value={fromName}
              onChange={(e) => setFromName(e.target.value)}
              placeholder="NoGira"
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Reply-To Email</label>
            <input
              type="email"
              value={replyToEmail}
              onChange={(e) => setReplyToEmail(e.target.value)}
              placeholder="support@example.com"
              style={inputStyle}
            />
          </div>

          {tested && (
            <div style={{
              ...badgeStyle,
              background: testSuccess ? '#ECFDF5' : '#FEF3F2',
              color: testSuccess ? '#027A48' : '#B42318',
            }}>
              {testSuccess ? '✓ Connection test successful' : '✗ Connection test failed'}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between', marginTop: 8 }}>
            <button type="button" onClick={handleTest} style={testBtnStyle} disabled={testing}>
              {testing ? 'Testing...' : 'Test Connection'}
            </button>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={onClose} style={cancelBtnStyle} disabled={loading}>
                Cancel
              </button>
              <button 
                type="submit" 
                style={{
                  ...submitBtnStyle,
                  opacity: (tested && testSuccess) ? 1 : 0.5,
                  cursor: (tested && testSuccess) ? 'pointer' : 'not-allowed',
                }} 
                disabled={loading || !tested || !testSuccess}
              >
                {loading ? 'Saving...' : 'Save Configuration'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

const overlayStyle: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  background: 'rgba(0, 0, 0, 0.5)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 2000,
};

const modalStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 12,
  padding: 24,
  width: '90%',
  maxWidth: 600,
  maxHeight: '90vh',
  overflowY: 'auto',
  boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)',
};

const headerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: 20,
};

const closeBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 4,
  color: '#667085',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 14,
  fontWeight: 500,
  marginBottom: 6,
  color: '#344054',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  fontSize: 14,
  outline: 'none',
};

const checkboxRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
};

const cancelBtnStyle: React.CSSProperties = {
  padding: '10px 20px',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  background: '#fff',
  color: '#344054',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

const submitBtnStyle: React.CSSProperties = {
  padding: '10px 20px',
  border: 'none',
  borderRadius: 8,
  background: '#111827',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

const testBtnStyle: React.CSSProperties = {
  padding: '10px 20px',
  border: 'none',
  borderRadius: 8,
  background: '#09A94D',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

const badgeStyle: React.CSSProperties = {
  padding: '10px 12px',
  borderRadius: 8,
  fontSize: 13,
  fontWeight: 500,
  textAlign: 'center',
};

const errorStyle: React.CSSProperties = {
  background: '#FEF3F2',
  color: '#B42318',
  padding: '10px 12px',
  borderRadius: 8,
  fontSize: 13,
};

