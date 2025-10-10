import { Menu, User, LogOut } from 'lucide-react';

export default function Topbar() {
  return (
    <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 12px', borderBottom: '1px solid #EAECF0' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Menu size={18} />
        <span style={{ fontWeight: 500 }}>Workspace</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <img src={`https://api.dicebear.com/9.x/identicon/svg?seed=nogira`} alt="avatar" width={28} height={28} style={{ borderRadius: '50%' }} />
        <div style={{ position: 'relative' }}>
          <button style={btnStyle}>Account</button>
          {/* Static placeholder menu */}
          <div style={{ position: 'absolute', right: 12, top: 44, background: '#fff', border: '1px solid #EAECF0', borderRadius: 8, padding: 8, display: 'none' }}>
            <div style={menuItem}><User size={14} /> My Account</div>
            <div style={menuItem}><LogOut size={14} /> Logout</div>
          </div>
        </div>
      </div>
    </header>
  );
}

const btnStyle: React.CSSProperties = {
  border: '1px solid #EAECF0',
  borderRadius: 6,
  background: '#fff',
  padding: '6px 10px',
  fontSize: 13,
  color: '#344054',
  cursor: 'pointer',
};

const menuItem: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '6px 8px',
  fontSize: 13,
  color: '#344054',
  cursor: 'pointer'
};


