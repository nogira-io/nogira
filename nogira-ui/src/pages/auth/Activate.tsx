import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, CheckCircle, X } from 'lucide-react';

export default function Activate() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState(false);
  const [error, setError] = useState('');
  const [tokenValid, setTokenValid] = useState(false);
  const [hasPassword, setHasPassword] = useState(false); // True if user already has password (self-registered)
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);

  useEffect(() => {
    validateToken();
  }, [token]);

  const validateToken = async () => {
    if (!token) {
      setError('Invalid activation link');
      setLoading(false);
      return;
    }

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const response = await fetch(`${base}/api/auth/validate-token/${token}`, {
        credentials: 'include',
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data?.message || 'Invalid or expired activation link');
        setLoading(false);
        return;
      }

      const data = await response.json();
      setEmail(data.email);
      setHasPassword(data.hasPassword || false);
      setTokenValid(true);
      setLoading(false);
    } catch (err) {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // If user already has password (self-registered), just activate without password
    if (hasPassword) {
      setActivating(true);
      try {
        const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
        const response = await fetch(`${base}/api/auth/activate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ token }), // No password - user already has it
        });

        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          setError(data?.message || 'Failed to activate account');
          setActivating(false);
          return;
        }

        // Success - auto-login
        const data = await response.json();
        if (data.token) {
          localStorage.setItem('token', data.token);
          sessionStorage.setItem('currentUser', JSON.stringify(data.user));
        }
        
        setActivating(false);
        setShowWelcomeModal(true);
        return;
      } catch (err) {
        setError('Network error. Please try again.');
        setActivating(false);
        return;
      }
    }

    // If user doesn't have password (admin-created account), require password
    if (!password || !confirmPassword) {
      setError('Please enter and confirm your password');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setActivating(true);

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const response = await fetch(`${base}/api/auth/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ token, password }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data?.message || 'Failed to activate account');
        setActivating(false);
        return;
      }

      // Success - auto-login
      const data = await response.json();
      if (data.token) {
        localStorage.setItem('token', data.token);
        sessionStorage.setItem('currentUser', JSON.stringify(data.user));
      }
      
      setActivating(false);
      setShowWelcomeModal(true);
    } catch (err) {
      setError('Network error. Please try again.');
      setActivating(false);
    }
  };

  if (loading) {
    return (
      <div style={containerStyle}>
        <div style={cardStyle}>
          <p style={{ textAlign: 'center', color: '#667085' }}>Validating activation link...</p>
        </div>
      </div>
    );
  }

  if (!tokenValid) {
    return (
      <div style={containerStyle}>
        <div style={cardStyle}>
          <h2 style={titleStyle}>Invalid Activation Link</h2>
          <div style={errorBoxStyle}>{error}</div>
          <p style={{ textAlign: 'center', color: '#667085', marginTop: 16 }}>
            Please contact your system administrator for a new activation link.
          </p>
          <button onClick={() => navigate('/login')} style={buttonStyle}>
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <h2 style={titleStyle}>Activate Your Account</h2>
        <p style={{ textAlign: 'center', color: '#667085', marginBottom: 24 }}>
          {hasPassword 
            ? 'Confirm your email to activate your NoGira account'
            : 'Set your password to activate your NoGira account'
          }
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
          {error && <div style={errorBoxStyle}>{error}</div>}

          <div>
            <label style={labelStyle}>Email</label>
            <input
              type="email"
              value={email}
              style={{ ...inputStyle, background: '#F9FAFB', cursor: 'not-allowed' }}
              disabled
              readOnly
            />
          </div>

          {!hasPassword && (
            <>
          <div>
            <label style={labelStyle}>Password *</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                style={inputStyle}
                required
                minLength={8}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={eyeButtonStyle}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            <p style={hintStyle}>At least 8 characters</p>
          </div>

          <div>
            <label style={labelStyle}>Confirm Password *</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm your password"
                style={inputStyle}
                required
                minLength={8}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                style={eyeButtonStyle}
              >
                {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>
          </>
          )}

          <button type="submit" style={buttonStyle} disabled={activating}>
            {activating ? 'Activating...' : hasPassword ? 'Confirm Account' : 'Activate Account'}
          </button>
        </form>
      </div>

      {/* Welcome Modal */}
      {showWelcomeModal && (
        <div style={modalOverlayStyle} onClick={() => setShowWelcomeModal(false)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeaderStyle}>
              <div style={successIconStyle}>
                <CheckCircle size={48} />
              </div>
              <h3 style={modalTitleStyle}>Welcome to NoGira!</h3>
            </div>
            
            <div style={modalContentStyle}>
              <p style={modalTextStyle}>
                Your account has been successfully activated and you're now logged in. 
                Welcome to NoGira!
              </p>
            </div>
            
            <div style={modalActionsStyle}>
              <button 
                onClick={() => navigate('/home')} 
                style={modalButtonStyle}
              >
                Get Started
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const containerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '100vh',
  background: '#F9FAFB',
  padding: 20,
};

const cardStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 12,
  padding: 40,
  width: '100%',
  maxWidth: 440,
  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
};

const titleStyle: React.CSSProperties = {
  fontSize: 24,
  fontWeight: 600,
  marginBottom: 8,
  textAlign: 'center',
  color: '#111827',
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

const eyeButtonStyle: React.CSSProperties = {
  position: 'absolute',
  right: 12,
  top: '50%',
  transform: 'translateY(-50%)',
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  color: '#667085',
  padding: 4,
  display: 'flex',
  alignItems: 'center',
};

const buttonStyle: React.CSSProperties = {
  width: '100%',
  padding: '12px 16px',
  border: 'none',
  borderRadius: 8,
  background: '#111827',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
  marginTop: 8,
};

const errorBoxStyle: React.CSSProperties = {
  background: '#FEF3F2',
  color: '#B42318',
  padding: '12px 16px',
  borderRadius: 8,
  fontSize: 14,
};

const hintStyle: React.CSSProperties = {
  fontSize: 12,
  color: '#667085',
  marginTop: 4,
};

// Modal styles
const modalOverlayStyle: React.CSSProperties = {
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
  padding: 0,
  width: '90%',
  maxWidth: 480,
  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  overflow: 'hidden',
};

const modalHeaderStyle: React.CSSProperties = {
  padding: '32px 32px 16px 32px',
  textAlign: 'center',
  background: '#F9FAFB',
  borderBottom: '1px solid #EAECF0',
};

const successIconStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 80,
  height: 80,
  background: '#10B981',
  borderRadius: '50%',
  margin: '0 auto 16px auto',
  color: '#fff',
};

const modalTitleStyle: React.CSSProperties = {
  fontSize: 24,
  fontWeight: 600,
  margin: 0,
  color: '#111827',
};

const modalContentStyle: React.CSSProperties = {
  padding: '24px 32px',
};

const modalTextStyle: React.CSSProperties = {
  fontSize: 16,
  lineHeight: '24px',
  color: '#374151',
  margin: 0,
  textAlign: 'center',
};

const modalActionsStyle: React.CSSProperties = {
  padding: '0 32px 32px 32px',
  display: 'flex',
  justifyContent: 'center',
};

const modalButtonStyle: React.CSSProperties = {
  padding: '12px 24px',
  border: 'none',
  borderRadius: 8,
  background: '#111827',
  color: '#fff',
  fontSize: 16,
  fontWeight: 500,
  cursor: 'pointer',
  minWidth: 120,
};

