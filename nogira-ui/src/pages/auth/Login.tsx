import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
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
        <h2 style={{ marginBottom: 12 }}>Login</h2>
        {error && <div style={err}>{error}</div>}
        <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" type="email" style={inp} />
        <input value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" type="password" style={inp} />
        <button type="submit" style={btn}>Login</button>
        <div style={{ fontSize: 13 }}>No account? <Link to="/register">Register</Link></div>
      </form>
    </div>
  );
}

const wrap: React.CSSProperties = { display: 'grid', placeItems: 'center', height: '100vh' };
const card: React.CSSProperties = { width: 360, border: '1px solid #EAECF0', borderRadius: 12, padding: 16, display: 'grid', gap: 8 };
const inp: React.CSSProperties = { border: '1px solid #EAECF0', borderRadius: 8, padding: '10px 12px', fontSize: 14 };
const btn: React.CSSProperties = { border: '1px solid #EAECF0', borderRadius: 8, padding: '10px 12px', background: '#111827', color: '#fff', fontSize: 14 };
const err: React.CSSProperties = { background: '#FEF3F2', color: '#B42318', padding: '8px 10px', borderRadius: 8, fontSize: 13 };


