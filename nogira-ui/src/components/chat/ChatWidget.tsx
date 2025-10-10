import { MessageSquare } from 'lucide-react';
import { useState } from 'react';

export default function ChatWidget() {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} style={fabStyle} aria-label="Open chat">
        <MessageSquare />
      </button>
    );
  }

  return (
    <div style={panelStyle}>
      <div style={{ padding: 8, borderBottom: '1px solid #EAECF0', display: 'flex', justifyContent: 'space-between' }}>
        <span style={{ fontWeight: 500 }}>Assistant</span>
        <button onClick={() => setOpen(false)} style={closeBtn}>×</button>
      </div>
      <div style={{ flex: 1, padding: 8, color: '#98A2B3', fontSize: 13 }}>Chat coming soon…</div>
      <div style={{ display: 'flex', gap: 8, padding: 8, borderTop: '1px solid #EAECF0' }}>
        <input placeholder="Type a message" style={inputStyle} />
        <button style={sendBtn}>Send</button>
      </div>
    </div>
  );
}

const fabStyle: React.CSSProperties = {
  position: 'fixed',
  right: 16,
  bottom: 16,
  width: 44,
  height: 44,
  borderRadius: '50%',
  display: 'grid',
  placeItems: 'center',
  background: '#1F2937',
  color: '#fff',
  border: 'none'
};

const panelStyle: React.CSSProperties = {
  position: 'fixed',
  right: 16,
  bottom: 16,
  width: 340,
  height: 420,
  background: '#fff',
  border: '1px solid #EAECF0',
  borderRadius: 12,
  display: 'flex',
  flexDirection: 'column',
  boxShadow: '0 10px 30px rgba(0,0,0,0.08)'
};

const closeBtn: React.CSSProperties = {
  border: 'none',
  background: 'transparent',
  fontSize: 18,
  cursor: 'pointer',
  color: '#344054'
};

const inputStyle: React.CSSProperties = {
  flex: 1,
  border: '1px solid #EAECF0',
  borderRadius: 8,
  padding: '8px 10px',
  fontSize: 13
};

const sendBtn: React.CSSProperties = {
  border: '1px solid #EAECF0',
  borderRadius: 8,
  padding: '8px 12px',
  background: '#111827',
  color: '#fff',
  fontSize: 13
};


