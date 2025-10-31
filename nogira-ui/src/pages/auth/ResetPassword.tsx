import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, CheckCircle2, XCircle } from 'lucide-react';
import AuthPageLayout from '../../components/auth/AuthPageLayout';
import { authInput, authButton, authButtonDisabled } from '../../components/auth/AuthStyles';
import PasswordValidator from '../../components/auth/PasswordValidator';

export default function ResetPassword() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    // Validate token on mount
    const validateToken = async () => {
      if (!token) {
        setError('Invalid reset link');
        setLoading(false);
        return;
      }

      try {
        const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4001';
        const res = await fetch(`${base}/api/auth/validate-reset-token/${token}`, {
          credentials: 'include',
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setError(data?.message || 'Invalid or expired reset link');
          setLoading(false);
          return;
        }

        const data = await res.json();
        setEmail(data.email || '');
        setLoading(false);
      } catch (err) {
        setError('Failed to validate reset link');
        setLoading(false);
      }
    };

    validateToken();
  }, [token]);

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
  const isFormValid = isPasswordValid(password) && passwordsMatch;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!token) {
      setError('Invalid reset link');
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

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4001';
      const res = await fetch(`${base}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          token,
          password,
          confirmPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data?.message || 'Failed to reset password');
        return;
      }

      // Auto-login with the returned token
      if (data.token) {
        localStorage.setItem('token', data.token);
        if (data.user) {
          localStorage.setItem('user', JSON.stringify(data.user));
        }
        setSuccess(true);
        // Redirect to home after 2 seconds
        setTimeout(() => {
          navigate('/home', { replace: true });
        }, 2000);
      } else {
        setError('Password reset successful, but failed to auto-login. Please log in manually.');
      }
    } catch (err) {
      setError('Failed to reset password. Please try again.');
    }
  };

  if (loading) {
    return (
      <AuthPageLayout
        title="Validating Reset Link"
        description="Please wait..."
      />
    );
  }

  if (error && !token) {
    return (
      <AuthPageLayout
        title="Invalid Reset Link"
        error={error}
        footerLinks={
          <div style={{ textAlign: 'center' }}>
            <Link to="/forgot-password" style={{ color: '#111827', textDecoration: 'none', fontWeight: 500 }}>
              Request New Reset Link
            </Link>
            {' · '}
            <Link to="/login" style={{ color: '#111827', textDecoration: 'none', fontWeight: 500 }}>Return to Login</Link>
          </div>
        }
      />
    );
  }

  if (success) {
    return (
      <AuthPageLayout
        title="Password Reset Successful"
        successContent={
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>✓</div>
            <p style={{ color: '#667085', marginBottom: 24, fontSize: 14 }}>
              Your password has been reset successfully. You will be redirected to the home page shortly.
            </p>
            <Link to="/home" style={{ color: '#111827', textDecoration: 'none', fontWeight: 500 }}>Go to Home</Link>
          </div>
        }
      />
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

  return (
    <AuthPageLayout
      title="Reset Password"
      description={`Enter a new password for ${email}`}
      error={error}
      as="form"
      onSubmit={onSubmit}
      footerLinks={
        <div style={{ textAlign: 'center' }}>
          Remember your password? <Link to="/login" style={{ color: '#111827', textDecoration: 'none', fontWeight: 500 }}>Login</Link>
        </div>
      }
    >
      <div style={passwordWrapperStyle}>
        <input
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="New Password *"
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

      <PasswordValidator password={password} />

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
        Reset Password
      </button>
    </AuthPageLayout>
  );
}

