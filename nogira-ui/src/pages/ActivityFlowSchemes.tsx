import { useEffect, useState } from 'react';
const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Copy, Trash2 } from 'lucide-react';
import * as LucideIcons from 'lucide-react';

type ActivityFlowSchema = {
  id: string;
  name: string;
  activityTypeScheme: {
    id: string;
    name: string;
  };
  assignments: Array<{
    id: string;
    activityType: {
      id: string;
      key: string;
      name: string;
      icon: string;
      color: string;
    };
    flow: {
      id: string;
      name: string;
      version: number;
    };
  }>;
  _count: {
    workspaces: number;
  };
  updatedAt: string;
};

export default function ActivityFlowSchemes() {
  const navigate = useNavigate();
  const [schemas, setSchemas] = useState<ActivityFlowSchema[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState<ActivityFlowSchema | null>(null);

  useEffect(() => {
    fetchSchemas();
  }, []);

  const fetchSchemas = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/activity-flow-schemas`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to fetch flow schemas');

      const data = await response.json();
      setSchemas(data);
    } catch (error) {
      console.error('Failed to fetch flow schemas:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClone = async (schemaId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/activity-flow-schemas/${schemaId}/clone`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('Failed to clone flow schema');

      const cloned = await response.json();
      // Navigate to edit page with cloned schema
      navigate(`/settings/activity-flow-schemes/${cloned.id}`);
    } catch (error) {
      console.error('Failed to clone flow schema:', error);
      alert('Failed to clone flow schema');
    }
  };

  const handleDelete = async () => {
    if (!deleteModal) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/activity-flow-schemas/${deleteModal.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete flow schema');
      }

      setDeleteModal(null);
      fetchSchemas();
    } catch (error: any) {
      console.error('Failed to delete flow schema:', error);
      alert(error.message || 'Failed to delete flow schema');
    }
  };

  const renderIcon = (iconName: string, size: number = 12) => {
    if (!iconName) return null;
    
    // Dynamically get the Lucide icon component
    const IconComponent = (LucideIcons as any)[iconName];
    
    if (IconComponent) {
      return <IconComponent size={size} />;
    }
    
    // Fallback
    return <span style={{ fontSize: 10 }}>{iconName}</span>;
  };

  const renderMappings = (assignments: ActivityFlowSchema['assignments']) => {
    const displayCount = 3;
    const displayed = assignments.slice(0, displayCount);
    const remaining = assignments.length - displayCount;

    return (
      <div style={{ fontSize: 13, color: '#344054' }}>
        {displayed.map((assignment, index) => (
          <div key={assignment.id} style={{ marginBottom: 4 }}>
            <span style={{ 
              display: 'inline-flex', 
              alignItems: 'center', 
              gap: 4,
              padding: '2px 8px',
              background: '#F9FAFB',
              borderRadius: 4,
            }}>
              <span style={{ 
                display: 'inline-flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                width: 16, 
                height: 16, 
                borderRadius: 3, 
                background: assignment.activityType.color || '#6C8EBF',
                color: '#fff',
              }}>
                {renderIcon(assignment.activityType.icon, 10)}
              </span>
              <span style={{ fontWeight: 500 }}>{assignment.activityType.name}</span>
              <span style={{ color: '#667085' }}>→</span>
              <span>{assignment.flow.name} v{assignment.flow.version}</span>
            </span>
          </div>
        ))}
        {remaining > 0 && (
          <div style={{ color: '#667085', fontSize: 12, marginTop: 4 }}>
            +{remaining} more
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
          <h2 style={{ fontSize: 24, fontWeight: 600, marginBottom: 8 }}>Activity Flow Schemes</h2>
          <p style={{ fontSize: 14, color: '#667085' }}>
            Map activity types to workflows for different workspace configurations
          </p>
        </div>
        <button onClick={() => navigate('/settings/activity-flow-schemes/new')} style={createBtnStyle}>
          <Plus size={16} />
          Create Flow Scheme
        </button>
      </div>

      {schemas.length === 0 ? (
        <div style={emptyStyle}>
          <p style={{ fontSize: 14, color: '#667085', marginBottom: 16 }}>
            No flow schemes yet. Create one to map activity types to workflows.
          </p>
          <button onClick={() => navigate('/settings/activity-flow-schemes/new')} style={createBtnStyle}>
            <Plus size={16} />
            Create Flow Scheme
          </button>
        </div>
      ) : (
        <div style={tableContainerStyle}>
          <table style={tableStyle}>
            <thead>
              <tr style={theadRowStyle}>
                <th style={thStyle}>Name</th>
                <th style={thStyle}>Activity Type Scheme</th>
                <th style={thStyle}>Mappings</th>
                <th style={{ ...thStyle, width: 140 }}>Updated</th>
                <th style={{ ...thStyle, width: 120, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {schemas.map((schema) => (
                <tr key={schema.id} style={tbodyRowStyle}>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 500, color: '#111827' }}>{schema.name}</div>
                  </td>
                  <td style={tdStyle}>
                    <div style={{ color: '#344054' }}>{schema.activityTypeScheme.name}</div>
                  </td>
                  <td style={tdStyle}>
                    {renderMappings(schema.assignments)}
                  </td>
                  <td style={tdStyle}>
                    <div style={{ fontSize: 13, color: '#667085' }}>
                      {new Date(schema.updatedAt).toLocaleDateString()}
                    </div>
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button
                        onClick={() => navigate(`/settings/activity-flow-schemes/${schema.id}`)}
                        style={iconBtnStyle}
                        title="Edit"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        onClick={() => handleClone(schema.id)}
                        style={iconBtnStyle}
                        title="Clone"
                      >
                        <Copy size={16} />
                      </button>
                      <button
                        onClick={() => setDeleteModal(schema)}
                        style={{
                          ...iconBtnStyle,
                          opacity: schema._count.workspaces > 0 ? 0.5 : 1,
                          cursor: schema._count.workspaces > 0 ? 'not-allowed' : 'pointer',
                        }}
                        title={schema._count.workspaces > 0 ? 'In use by workspaces' : 'Delete'}
                        disabled={schema._count.workspaces > 0}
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
            <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Delete Flow Scheme</h3>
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
  border: '1px solid #EAECF0',
  borderRadius: 6,
  padding: 8,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  color: '#667085',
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
  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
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
