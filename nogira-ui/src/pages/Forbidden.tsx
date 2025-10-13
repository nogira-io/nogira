import { useNavigate } from 'react-router-dom';

export default function Forbidden() {
  const navigate = useNavigate();

  return (
    <div style={containerStyle}>
      <div style={contentStyle}>
        <div style={numberStyle}>403</div>
        <h1 style={titleStyle}>Oops! You don't have permission to access this page.</h1>
        <p style={subtitleStyle}>That's all we know. ¯\_(ツ)_/¯</p>
        <button onClick={() => navigate('/home')} style={buttonStyle}>
          Go Home
        </button>
      </div>
    </div>
  );
}

const containerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '100vh',
  background: '#FAFBFC',
};

const contentStyle: React.CSSProperties = {
  textAlign: 'center',
  maxWidth: 500,
  padding: 40,
};

const numberStyle: React.CSSProperties = {
  fontSize: 120,
  fontWeight: 700,
  color: '#D1D5DB',
  lineHeight: 1,
  marginBottom: 24,
  letterSpacing: '-0.02em',
};

const titleStyle: React.CSSProperties = {
  fontSize: 24,
  fontWeight: 600,
  color: '#111827',
  marginBottom: 12,
  lineHeight: 1.4,
};

const subtitleStyle: React.CSSProperties = {
  fontSize: 16,
  color: '#667085',
  marginBottom: 32,
  lineHeight: 1.5,
};

const buttonStyle: React.CSSProperties = {
  padding: '12px 24px',
  background: '#111827',
  color: '#fff',
  border: 'none',
  borderRadius: 8,
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

