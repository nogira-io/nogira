import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import AuthPageLayout from '../../components/auth/AuthPageLayout';
import { authInput, authButton } from '../../components/auth/AuthStyles';

const passwordWrapper: React.CSSProperties = {
  position: 'relative',
  width: '100%',
};

const passwordInp: React.CSSProperties = {
  ...authInput,
  paddingRight: 40, // Make room for eye icon
};

const eyeButton: React.CSSProperties = {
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

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
    const res = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data?.message || 'Login failed');
      return;
    }
    
    // Store token in localStorage
    const data = await res.json();
    if (data.token) {
      localStorage.setItem('token', data.token);
    }
    
    navigate('/home');
  };

  return (
    <AuthPageLayout
      title="Login"
      error={error}
      as="form"
      onSubmit={onSubmit}
      footerLinks={
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
        }}>
          <Link to="/forgot-password" style={{ color: '#667085', textDecoration: 'none' }}>
            Forgot Password?
          </Link>
          <span>
            No account? <Link to="/register" style={{ color: '#111827', textDecoration: 'none', fontWeight: 500 }}>Register</Link>
          </span>
        </div>
      }
    >
      <input 
        value={email} 
        onChange={e => setEmail(e.target.value)} 
        placeholder="Email" 
        type="email" 
        style={authInput} 
      />
      
      {/* Password input with visibility toggle - WordPress style */}
      <div style={passwordWrapper}>
        <input
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="Password"
          type={showPassword ? 'text' : 'password'}
          style={passwordInp}
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          style={eyeButton}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
        >
          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>

      <button type="submit" style={authButton}>Login</button>
    </AuthPageLayout>
  );
}


