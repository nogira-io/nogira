import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import AuthPageLayout from '../../components/auth/AuthPageLayout';
import { authInput, authButton } from '../../components/auth/AuthStyles';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4001';
    const res = await fetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password })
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
        value={email} 
        onChange={e => setEmail(e.target.value)} 
        placeholder="Email" 
        type="email" 
        style={authInput} 
        required
      />
      <input 
        value={password} 
        onChange={e => setPassword(e.target.value)} 
        placeholder="Password" 
        type="password" 
        style={authInput} 
        required
      />

      <button type="submit" style={authButton}>Create account</button>
    </AuthPageLayout>
  );
}


