import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import LogoDisplay from '../../components/LogoDisplay';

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
    <div style={wrap}>
      <form onSubmit={onSubmit} style={card}>
        {/* Logo Display */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
          <LogoDisplay />
        </div>

        <h2 style={{ marginBottom: 12 }}>Login</h2>
        {error && <div style={err}>{error}</div>}
        
        <input 
          value={email} 
          onChange={e => setEmail(e.target.value)} 
          placeholder="Email" 
          type="email" 
          style={inp} 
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

        <button type="submit" style={btn}>Login</button>
        
        {/* Links row: Forgot Password (left) and Register (right) */}
        <div style={{ 
          fontSize: 13, 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          marginTop: 8,
        }}>
          <Link to="/forgot-password" style={{ color: '#667085', textDecoration: 'none' }}>
            Forgot Password?
          </Link>
          <span>
            No account? <Link to="/register" style={{ color: '#111827', textDecoration: 'none', fontWeight: 500 }}>Register</Link>
          </span>
        </div>
      </form>
    </div>
  );
}

const wrap: React.CSSProperties = { display: 'grid', placeItems: 'center', height: '100vh' };
const card: React.CSSProperties = { width: 360, border: '1px solid #EAECF0', borderRadius: 12, padding: 16, display: 'grid', gap: 8 };
const inp: React.CSSProperties = { 
  border: '1px solid #EAECF0', 
  borderRadius: 8, 
  padding: '10px 12px', 
  fontSize: 14, 
  width: '100%',
  boxSizing: 'border-box',
};
const passwordInp: React.CSSProperties = {
  ...inp,
  paddingRight: 40, // Make room for eye icon
};
const passwordWrapper: React.CSSProperties = {
  position: 'relative',
  width: '100%',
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
const btn: React.CSSProperties = { border: '1px solid #EAECF0', borderRadius: 8, padding: '10px 12px', background: '#111827', color: '#fff', fontSize: 14 };
const err: React.CSSProperties = { background: '#FEF3F2', color: '#B42318', padding: '8px 10px', borderRadius: 8, fontSize: 13 };


