import { useEffect, useState } from 'react';
import { Edit, Trash2, Plus, ShieldCheck } from 'lucide-react';
import AddUserModal from '../components/AddUserModal';

type User = {
  id: string;
  email: string;
  emailVerified: boolean;
  globalRole: string;
  createdAt: string;
};

export default function ManageUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [addUserModalOpen, setAddUserModalOpen] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [deleteUser, setDeleteUser] = useState<User | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      const response = await fetch(`${base}/api/users`, { credentials: 'include' });
      const data = await response.json();
      setUsers(data || []);
    } catch (error) {
      console.error('Failed to fetch users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (user: User) => {
    setEditUser(user);
  };

  const handleDeleteClick = (user: User) => {
    setDeleteUser(user);
    setDeleteConfirmText('');
  };

  const handleConfirmDelete = async () => {
    if (!deleteUser || deleteConfirmText !== deleteUser.email) {
      return;
    }
    // TODO: Implement delete API call
    console.log('Delete user:', deleteUser);
    setDeleteUser(null);
    setDeleteConfirmText('');
    fetchUsers();
  };

  if (loading) {
    return <div style={{ padding: 20 }}>Loading users...</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 4 }}>Manage Users</h2>
          <p style={{ color: '#667085', fontSize: 14 }}>Directory: <strong>Local</strong></p>
        </div>
        <button style={createBtnStyle} onClick={() => setAddUserModalOpen(true)}>
          <Plus size={16} />
          Add User
        </button>
      </div>

      {users.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#667085' }}>
          No users found.
        </div>
      ) : (
        <div style={tableContainerStyle}>
          <table style={tableStyle}>
            <thead>
              <tr style={headerRowStyle}>
                <th style={headerCellStyle}>Email</th>
                <th style={headerCellStyle}>Role</th>
                <th style={headerCellStyle}>Status</th>
                <th style={headerCellStyle}>Created</th>
                <th style={{ ...headerCellStyle, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} style={rowStyle}>
                  <td style={cellStyle}>{user.email}</td>
                  <td style={cellStyle}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {user.globalRole === 'SYSTEM_ADMIN' && <ShieldCheck size={14} color="#7C3AED" />}
                      <span style={{ fontWeight: user.globalRole === 'SYSTEM_ADMIN' ? 600 : 400 }}>
                        {user.globalRole === 'SYSTEM_ADMIN' ? 'System Admin' : 'User'}
                      </span>
                    </div>
                  </td>
                  <td style={cellStyle}>
                    <span style={{
                      ...badgeStyle,
                      background: user.emailVerified ? '#ECFDF5' : '#FEF3F2',
                      color: user.emailVerified ? '#027A48' : '#B42318',
                    }}>
                      {user.emailVerified ? 'Active' : 'Pending'}
                    </span>
                  </td>
                  <td style={cellStyle}>{new Date(user.createdAt).toLocaleDateString()}</td>
                  <td style={{ ...cellStyle, textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button onClick={() => handleEdit(user)} style={iconBtnStyle} title="Edit user">
                        <Edit size={16} />
                      </button>
                      <button onClick={() => handleDeleteClick(user)} style={deleteBtnStyle} title="Delete user">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add User Modal */}
      <AddUserModal
        isOpen={addUserModalOpen}
        onClose={() => setAddUserModalOpen(false)}
        onCreated={() => {
          fetchUsers();
          setAddUserModalOpen(false);
        }}
      />

      {/* Edit User Modal */}
      {editUser && (
        <div style={overlayStyle} onClick={() => setEditUser(null)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Edit User</h3>
            <p style={{ color: '#667085', marginBottom: 8 }}>Email: <strong>{editUser.email}</strong></p>
            <p style={{ color: '#667085', marginBottom: 8 }}>Role: <strong>{editUser.globalRole === 'SYSTEM_ADMIN' ? 'System Admin' : 'User'}</strong></p>
            <p style={{ color: '#667085', marginBottom: 16 }}>Status: <strong>{editUser.emailVerified ? 'Active' : 'Pending'}</strong></p>
            <p style={{ fontSize: 13, color: '#667085', marginBottom: 16 }}>Full edit functionality coming soon.</p>
            <button onClick={() => setEditUser(null)} style={createBtnStyle}>Close</button>
          </div>
        </div>
      )}

      {/* Delete User Confirmation Modal */}
      {deleteUser && (
        <div style={overlayStyle} onClick={() => setDeleteUser(null)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16, color: '#B42318' }}>Delete User</h3>
            <p style={{ marginBottom: 16, color: '#344054' }}>
              Are you sure you want to delete user <strong>"{deleteUser.email}"</strong>?
            </p>
            <p style={{ marginBottom: 16, color: '#667085', fontSize: 14 }}>
              Type the user's email to confirm:
            </p>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder={deleteUser.email}
              style={inputStyle}
              autoFocus
            />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 20 }}>
              <button onClick={() => setDeleteUser(null)} style={cancelBtnStyle}>
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                style={{
                  ...deleteConfirmBtnStyle,
                  opacity: deleteConfirmText === deleteUser.email ? 1 : 0.5,
                  cursor: deleteConfirmText === deleteUser.email ? 'pointer' : 'not-allowed',
                }}
                disabled={deleteConfirmText !== deleteUser.email}
              >
                Delete User
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const createBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '10px 16px',
  borderRadius: 8,
  background: '#111827',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  border: 'none',
  cursor: 'pointer',
};

const tableContainerStyle: React.CSSProperties = {
  border: '1px solid #EAECF0',
  borderRadius: 12,
  overflow: 'hidden',
  marginTop: 20,
};

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
};

const headerRowStyle: React.CSSProperties = {
  background: '#F9FAFB',
  borderBottom: '1px solid #EAECF0',
};

const headerCellStyle: React.CSSProperties = {
  padding: '12px 16px',
  fontSize: 12,
  fontWeight: 600,
  color: '#667085',
  textAlign: 'left',
};

const rowStyle: React.CSSProperties = {
  borderBottom: '1px solid #EAECF0',
};

const cellStyle: React.CSSProperties = {
  padding: '12px 16px',
  fontSize: 14,
  color: '#344054',
};

const badgeStyle: React.CSSProperties = {
  padding: '4px 10px',
  borderRadius: 6,
  fontSize: 12,
  fontWeight: 500,
  display: 'inline-block',
};

const iconBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 6,
  borderRadius: 6,
  background: 'transparent',
  border: 'none',
  cursor: 'pointer',
  color: '#667085',
};

const deleteBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 6,
  borderRadius: 6,
  background: 'transparent',
  border: 'none',
  cursor: 'pointer',
  color: '#F04438',
};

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

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  fontSize: 14,
  outline: 'none',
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

const deleteConfirmBtnStyle: React.CSSProperties = {
  padding: '10px 20px',
  border: 'none',
  borderRadius: 8,
  background: '#D92D20',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};


