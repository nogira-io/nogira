import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { getCurrentUser } from '../utils/auth';

interface EditUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpdated?: () => void;
  user: {
    id: string;
    email: string;
    globalRole: string;
    emailVerified: boolean;
  } | null;
}

export default function EditUserModal({ isOpen, onClose, onUpdated, user }: EditUserModalProps) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'USER' | 'ADMIN' | 'SYSTEM_ADMIN'>('USER');
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const currentUser = getCurrentUser();
  const isAdmin = currentUser?.globalRole === 'ADMIN';
  const isEditingAdminUser = user?.globalRole === 'ADMIN';

  useEffect(() => {
    if (user) {
      setEmail(user.email);
      setRole((user.globalRole as any) || 'USER');
      setIsActive(user.emailVerified);
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!user) return;

    if (!email) {
      setError('Email is required');
      return;
    }

    setLoading(true);

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const response = await fetch(`${base}/api/system/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email,
          globalRole: role,
          emailVerified: isActive,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data?.message || 'Failed to update user');
        setLoading(false);
        return;
      }

      // Success
      setLoading(false);
      onUpdated?.();
      onClose();
    } catch (err) {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  if (!isOpen || !user) return null;

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
        <div style={headerStyle}>
          <h3 style={{ fontSize: 18, fontWeight: 600 }}>Edit User</h3>
          <button onClick={onClose} style={closeBtnStyle}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
          {error && <div style={errorStyle}>{error}</div>}

          <div>
            <label style={labelStyle}>Email *</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@example.com"
              style={inputStyle}
              required
            />
          </div>

          <div>
            <label style={labelStyle}>Role</label>
            <select
              value={role}
              onChange={(e) => {
                const newRole = e.target.value as 'USER' | 'ADMIN' | 'SYSTEM_ADMIN';
                // Prevent ADMIN from selecting SYSTEM_ADMIN when editing ADMIN user
                if (isAdmin && isEditingAdminUser && newRole === 'SYSTEM_ADMIN') {
                  return;
                }
                setRole(newRole);
              }}
              style={inputStyle}
            >
              <option value="USER">User</option>
              <option value="ADMIN">Admin</option>
              {!(isAdmin && isEditingAdminUser) && (
                <option value="SYSTEM_ADMIN">System Admin</option>
              )}
            </select>
          </div>

          <div style={checkboxRowStyle}>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              id="editIsActive"
            />
            <label htmlFor="editIsActive" style={{ fontSize: 14, cursor: 'pointer' }}>
              Active (Email Verified)
            </label>
          </div>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" onClick={onClose} style={cancelBtnStyle} disabled={loading}>
              Cancel
            </button>
            <button type="submit" style={submitBtnStyle} disabled={loading}>
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const overlayStyle: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  background: 'rgba(0, 0, 0, 0.5)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 2000,
};

const modalStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 12,
  padding: 24,
  width: '90%',
  maxWidth: 500,
  boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)',
};

const headerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: 20,
};

const closeBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 4,
  color: '#667085',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 14,
  fontWeight: 500,
  marginBottom: 6,
  color: '#344054',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  fontSize: 14,
  outline: 'none',
  background: '#fff',
};

const checkboxRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
};

const cancelBtnStyle: React.CSSProperties = {
  padding: '10px 20px',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  background: '#fff',
  color: '#344054',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

const submitBtnStyle: React.CSSProperties = {
  padding: '10px 20px',
  border: 'none',
  borderRadius: 8,
  background: '#111827',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

const errorStyle: React.CSSProperties = {
  background: '#FEF3F2',
  color: '#B42318',
  padding: '10px 12px',
  borderRadius: 8,
  fontSize: 13,
};

