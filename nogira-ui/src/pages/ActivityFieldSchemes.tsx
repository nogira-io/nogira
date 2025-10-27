import { useEffect, useState } from 'react';
const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2 } from 'lucide-react';

type FieldScheme = {
  id: string;
  name: string;
  description?: string;
  fields: Array<{
    id: string;
    field: {
      id: string;
      key: string;
      name: string;
      type: string;
      isSystem: boolean;
    };
    required: boolean;
    hidden: boolean;
  }>;
  _count: {
    screens: number;
  };
  updatedAt: string;
};

export default function ActivityFieldSchemes() {
  const navigate = useNavigate();
  const [schemes, setSchemes] = useState<FieldScheme[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState<FieldScheme | null>(null);

  useEffect(() => {
    fetchSchemes();
  }, []);

  const fetchSchemes = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/field-schemes`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch schemes');
      const data = await response.json();
      setSchemes(data);
    } catch (error) {
      console.error('Failed to fetch schemes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteModal) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/field-schemes/${deleteModal.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error);
      }

      setDeleteModal(null);
      fetchSchemes();
    } catch (error: any) {
      console.error('Failed to delete scheme:', error);
      alert(error.message);
    }
  };

  const renderFields = (fields: FieldScheme['fields']) => {
    const systemFields = fields.filter(f => f.field.isSystem);
    const customFields = fields.filter(f => !f.field.isSystem);

    return (
      <div style={{ fontSize: 13, color: '#344054' }}>
        <div style={{ color: '#10B981', fontWeight: 500, marginBottom: 4 }}>
          System: {systemFields.map(f => f.field.name).join(', ')}
        </div>
        {customFields.length > 0 && (
          <div style={{ color: '#667085' }}>
            Custom: {customFields.map(f => f.field.name).join(', ')}
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div style={containerStyle}>
        <div style={{ fontSize: 14, color: '#667085' }}>Loading...</div>
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      <div style={headerStyle}>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 600, marginBottom: 8 }}>Activity Field Schemes</h2>
          <p style={{ fontSize: 14, color: '#667085' }}>
            Group fields into reusable schemes for different workspace configurations
          </p>
        </div>
        <button onClick={() => navigate('/settings/activity-field-schemes/new')} style={createBtnStyle}>
          <Plus size={16} />
          Create Field Scheme
        </button>
      </div>

      {schemes.length === 0 ? (
        <div style={emptyStyle}>
          <p style={{ fontSize: 14, color: '#667085', marginBottom: 16 }}>
            No field schemes yet. Create one to group fields for your workspaces.
          </p>
          <button onClick={() => navigate('/settings/activity-field-schemes/new')} style={createBtnStyle}>
            <Plus size={16} />
            Create Field Scheme
          </button>
        </div>
      ) : (
        <div style={tableContainerStyle}>
          <table style={tableStyle}>
            <thead>
              <tr style={theadRowStyle}>
                <th style={thStyle}>Name</th>
                <th style={thStyle}>Fields</th>
                <th style={{ ...thStyle, width: 140 }}>Updated</th>
                <th style={{ ...thStyle, width: 100, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {schemes.map((scheme) => (
                <tr key={scheme.id} style={tbodyRowStyle}>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 500, color: '#111827' }}>{scheme.name}</div>
                    {scheme.description && (
                      <div style={{ fontSize: 12, color: '#667085', marginTop: 2 }}>
                        {scheme.description}
                      </div>
                    )}
                  </td>
                  <td style={tdStyle}>
                    {renderFields(scheme.fields)}
                  </td>
                  <td style={tdStyle}>
                    <div style={{ fontSize: 13, color: '#667085' }}>
                      {new Date(scheme.updatedAt).toLocaleDateString()}
                    </div>
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button
                        onClick={() => navigate(`/settings/activity-field-schemes/${scheme.id}`)}
                        style={iconBtnStyle}
                        title="Edit"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        onClick={() => setDeleteModal(scheme)}
                        style={{
                          ...deleteIconBtnStyle,
                          opacity: scheme._count.screens > 0 ? 0.5 : 1,
                        }}
                        title={
                          scheme._count.screens > 0
                            ? 'In use by screens'
                            : 'Delete'
                        }
                        disabled={scheme._count.screens > 0}
                      >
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

      {/* Delete Modal */}
      {deleteModal && (
        <div style={overlayStyle} onClick={() => setDeleteModal(null)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Delete Field Scheme</h3>
            <p style={{ fontSize: 14, color: '#344054', marginBottom: 24 }}>
              Are you sure you want to delete <strong>"{deleteModal.name}"</strong>? This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
              <button onClick={() => setDeleteModal(null)} style={cancelBtnStyle}>
                Cancel
              </button>
              <button onClick={handleDelete} style={deleteBtnStyle}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Styles
const containerStyle: React.CSSProperties = {
  padding: '24px 32px',
};

const headerStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: 24,
};

const createBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '8px 16px',
  background: '#111827',
  color: '#fff',
  border: 'none',
  borderRadius: 6,
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

const emptyStyle: React.CSSProperties = {
  padding: '48px 24px',
  textAlign: 'center',
  background: '#F9FAFB',
  borderRadius: 8,
  border: '1px dashed #EAECF0',
};

const tableContainerStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  overflow: 'hidden',
};

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
};

const theadRowStyle: React.CSSProperties = {
  background: '#F9FAFB',
  borderBottom: '1px solid #EAECF0',
};

const thStyle: React.CSSProperties = {
  padding: '12px 16px',
  textAlign: 'left',
  fontSize: 12,
  fontWeight: 600,
  color: '#667085',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
};

const tbodyRowStyle: React.CSSProperties = {
  borderBottom: '1px solid #EAECF0',
};

const tdStyle: React.CSSProperties = {
  padding: '16px',
  fontSize: 14,
  color: '#344054',
};

const iconBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 6,
  color: '#667085',
  display: 'flex',
  alignItems: 'center',
  borderRadius: 6,
};

const deleteIconBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 6,
  color: '#B42318',
  display: 'flex',
  alignItems: 'center',
  borderRadius: 6,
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
  zIndex: 1000,
};

const modalStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 12,
  padding: 24,
  width: '90%',
  maxWidth: 480,
  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
};

const cancelBtnStyle: React.CSSProperties = {
  padding: '8px 16px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  background: '#fff',
  color: '#344054',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

const deleteBtnStyle: React.CSSProperties = {
  padding: '8px 16px',
  border: 'none',
  borderRadius: 6,
  background: '#B42318',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};
