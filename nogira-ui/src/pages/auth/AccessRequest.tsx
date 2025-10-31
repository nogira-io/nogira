import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import AuthPageLayout from '../../components/auth/AuthPageLayout';
import { authInput, authButton } from '../../components/auth/AuthStyles';

export default function AccessRequest() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Check registration status - if enabled, redirect to register
    const checkRegistration = async () => {
      try {
        const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4001';
        const res = await fetch(`${base}/api/system/settings/registration`, {
          credentials: 'include',
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.selfRegistrationEnabled) {
            navigate('/register');
          }
        }
      } catch (err) {
        // Ignore errors, just show the access request form
      }
    };
    checkRegistration();
  }, [navigate]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4001';
      const res = await fetch(`${base}/api/access-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: email.trim(), fullName: fullName.trim() || null, reason: reason.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data?.message || 'Failed to submit access request');
        setLoading(false);
        return;
      }

      setSuccess(true);
    } catch (err) {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  if (success) {
    return (
      <AuthPageLayout
        title="Request Submitted"
        successContent={
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>✓</div>
            <p style={{ color: '#667085', marginBottom: 24, fontSize: 14 }}>
              Your access request has been submitted successfully. We'll review it and notify you via email once it's been processed.
            </p>
            <Link to="/login" style={{ color: '#111827', textDecoration: 'none', fontWeight: 500 }}>Return to Login</Link>
          </div>
        }
      />
    );
  }

  return (
    <AuthPageLayout
      title="Request Access"
      description="Self-registration is currently disabled. Please fill out the form below to request access to NoGira."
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
        placeholder="Full Name (optional)"
        type="text"
        style={authInput}
      />
      <input
        value={email}
        onChange={e => setEmail(e.target.value)}
        placeholder="Email *"
        type="email"
        style={authInput}
        required
      />
      <textarea
        value={reason}
        onChange={e => setReason(e.target.value)}
        placeholder="Reason for access *"
        style={{ ...authInput, minHeight: 100, resize: 'vertical' }}
        required
        minLength={10}
      />

      <button type="submit" style={authButton} disabled={loading}>
        {loading ? 'Submitting...' : 'Submit Request'}
      </button>
    </AuthPageLayout>
  );
}

