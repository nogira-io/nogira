export const authWrap: React.CSSProperties = { 
  display: 'grid', 
  placeItems: 'center', 
  height: '100vh' 
};

export const authCard: React.CSSProperties = { 
  width: 360, 
  border: '1px solid #EAECF0', 
  borderRadius: 12, 
  padding: 16, 
  display: 'grid', 
  gap: 8 
};

export const authInput: React.CSSProperties = { 
  border: '1px solid #EAECF0', 
  borderRadius: 8, 
  padding: '10px 12px', 
  fontSize: 14, 
  width: '100%',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
};

export const authButton: React.CSSProperties = { 
  border: '1px solid #EAECF0', 
  borderRadius: 8, 
  padding: '10px 12px', 
  background: '#111827', 
  color: '#fff', 
  fontSize: 14,
  cursor: 'pointer',
  transition: 'opacity 0.2s',
};

export const authButtonDisabled: React.CSSProperties = {
  ...authButton,
  opacity: 0.5,
  cursor: 'not-allowed',
};

export const authError: React.CSSProperties = { 
  background: '#FEF3F2', 
  color: '#B42318', 
  padding: '8px 10px', 
  borderRadius: 8, 
  fontSize: 13 
};

export const logoContainer: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  marginBottom: 24,
};

