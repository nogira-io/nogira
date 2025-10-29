import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthPageLayout from '../../components/auth/AuthPageLayout';
import { authInput, authButton } from '../../components/auth/AuthStyles';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Email is required');
      return;
    }

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4001';
      const res = await fetch(`${base}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data?.message || 'Failed to send reset email');
        return;
      }

      setSuccess(true);
    } catch (err) {
      setError('Failed to send reset email. Please try again later.');
    }
  };

  if (success) {
    return (
      <AuthPageLayout
        title="Check Your Email"
        successContent={
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>✓</div>
            <p style={{ color: '#667085', marginBottom: 24, fontSize: 14 }}>
              We've sent password reset instructions to {email}. Please check your inbox and follow the link to reset your password.
            </p>
            <Link to="/login" style={{ color: '#111827', textDecoration: 'none', fontWeight: 500 }}>Return to Login</Link>
          </div>
        }
      />
    );
  }

  return (
    <AuthPageLayout
      title="Forgot Password"
      description="Enter your email address and we'll send you instructions to reset your password."
      error={error}
      as="form"
      onSubmit={onSubmit}
      footerLinks={
        <div style={{ textAlign: 'center' }}>
          Remember your password? <Link to="/login" style={{ color: '#111827', textDecoration: 'none', fontWeight: 500 }}>Login</Link>
        </div>
      }
    >
      <input 
        value={email} 
        onChange={e => setEmail(e.target.value)} 
        placeholder="Email *" 
        type="email" 
        style={authInput} 
        required
      />

      <button type="submit" style={authButton}>
        Send Reset Instructions
      </button>
    </AuthPageLayout>
  );
}

