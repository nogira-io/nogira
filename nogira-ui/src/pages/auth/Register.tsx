import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, CheckCircle2, XCircle } from 'lucide-react';
import AuthPageLayout from '../../components/auth/AuthPageLayout';
import { authInput, authButton, authButtonDisabled } from '../../components/auth/AuthStyles';
import PasswordValidator from '../../components/auth/PasswordValidator';

export default function Register() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Check if self-registration is enabled
    const checkRegistration = async () => {
      try {
        const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4001';
        const res = await fetch(`${base}/api/system/settings/registration`, {
          credentials: 'include',
        });
        if (res.ok) {
          const data = await res.json();
          if (!data?.selfRegistrationEnabled) {
            // Redirect to access request page if registration is disabled
            navigate('/access-request', { replace: true });
          }
        }
      } catch (err) {
        // If we can't check, assume registration is disabled for safety
        navigate('/access-request', { replace: true });
      }
    };
    checkRegistration();
  }, [navigate]);

  // Password validation helper
  const isPasswordValid = (pwd: string): boolean => {
    return (
      pwd.length >= 8 &&
      /[a-z]/.test(pwd) &&
      /[A-Z]/.test(pwd) &&
      /[0-9]/.test(pwd) &&
      /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd)
    );
  };

  // Check if passwords match
  const passwordsMatch = password && confirmPassword && password === confirmPassword;
  const passwordMismatch = confirmPassword && password && password !== confirmPassword;

  // Form validation
  const isFormValid = fullName.trim().length > 0 && 
                      email.trim().length > 0 &&
                      isPasswordValid(password) &&
                      passwordsMatch;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Frontend validation
    if (!fullName.trim()) {
      setError('Full name is required');
      return;
    }

    if (!isPasswordValid(password)) {
      setError('Password does not meet all requirements');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4001';
    const res = await fetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ 
        email: email.trim(), 
        password,
        confirmPassword,
        fullName: fullName.trim()
      })
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data?.message || 'Registration failed');
      return;
    }
    
    // Show success message - user needs to verify email
    setSuccess(true);
  };

  if (success) {
    return (
      <AuthPageLayout
        title="Registration Successful"
        successContent={
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>✓</div>
            <p style={{ color: '#667085', marginBottom: 24, fontSize: 14 }}>
              Thanks for registering! You will receive an email to confirm your account. Please check your inbox and click the confirmation link to activate your account.
            </p>
            <Link to="/login" style={{ color: '#111827', textDecoration: 'none', fontWeight: 500 }}>Return to Login</Link>
          </div>
        }
      />
    );
  }

  return (
    <AuthPageLayout
      title="Register"
      error={error}
      as="form"
      onSubmit={onSubmit}
      footerLinks={
        <div style={{ textAlign: 'center' }}>
          Have an account? <Link to="/login" style={{ color: '#111827', textDecoration: 'none', fontWeight: 500 }}>Login</Link>
        </div>
      }
    >
      <input 
        value={fullName} 
        onChange={e => setFullName(e.target.value)} 
        placeholder="Full Name *" 
        type="text" 
        style={authInput} 
        required
      />
      <input 
        value={email} 
        onChange={e => setEmail(e.target.value)} 
        placeholder="Email *" 
        type="email" 
        style={authInput} 
        required
      />
      
      {/* Password input with visibility toggle */}
      <div style={passwordWrapperStyle}>
        <input
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="Password *"
          type={showPassword ? 'text' : 'password'}
          style={passwordInputStyle}
          required
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          style={eyeButtonStyle}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
        >
          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      
      {/* Password validation checklist */}
      <PasswordValidator password={password} />

      {/* Password confirmation with visual indicator */}
      <div>
        <div style={passwordWrapperStyle}>
          <input
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            placeholder="Confirm Password *"
            type={showConfirmPassword ? 'text' : 'password'}
            style={{
              ...passwordInputStyle,
              borderColor: passwordMismatch ? '#EF4444' : passwordsMatch ? '#10B981' : undefined,
            }}
            required
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            style={eyeButtonStyle}
            aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
          >
            {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {confirmPassword && (
          <div style={matchIndicatorContainerStyle}>
            {passwordsMatch ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={16} style={{ color: '#10B981' }} />
                <span style={{ color: '#10B981', fontSize: 12 }}>Passwords match</span>
              </div>
            ) : passwordMismatch ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <XCircle size={16} style={{ color: '#EF4444' }} />
                <span style={{ color: '#EF4444', fontSize: 12 }}>Passwords do not match</span>
              </div>
            ) : null}
          </div>
        )}
      </div>

      <button type="submit" style={!isFormValid ? authButtonDisabled : authButton} disabled={!isFormValid}>
        Create account
      </button>
    </AuthPageLayout>
  );
}

const passwordWrapperStyle: React.CSSProperties = {
  position: 'relative',
  width: '100%',
};

const passwordInputStyle: React.CSSProperties = {
  ...authInput,
  paddingRight: 40,
  width: '100%',
};

const eyeButtonStyle: React.CSSProperties = {
  position: 'absolute',
  right: 12,
  top: '50%',
  transform: 'translateY(-50%)',
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 4,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: '#667085',
  zIndex: 1,
};

const matchIndicatorContainerStyle: React.CSSProperties = {
  marginTop: 4,
  marginBottom: 8,
};


