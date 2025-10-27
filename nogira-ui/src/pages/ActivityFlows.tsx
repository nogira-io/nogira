import { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

type ActivityFlow = {
  id: string;
  name: string;
  description?: string;
  latestPublishedVersionNumber: number;
  latestPublishedVersionId: string | null;
  currentDraftVersionId: string | null;
  hasDraft?: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: {
    versions: number;
    assignments: number;
  };
};

export default function ActivityFlows() {
  const [flows, setFlows] = useState<ActivityFlow[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [flowToDelete, setFlowToDelete] = useState<ActivityFlow | null>(null);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchFlows();
  }, []);

  const fetchFlows = async () => {
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${base}/api/workspace-settings/activity-flows`, {
        credentials: 'include',
        headers,
      });
      
      if (!response.ok) throw new Error('Failed to fetch flows');
      const data = await response.json();
      setFlows(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch flows:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const token = localStorage.getItem('token');
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${base}/api/workspace-settings/activity-flows`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          name: 'New Workflow',
          description: '',
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        alert(data?.message || 'Failed to create flow');
        return;
      }

      const newFlow = await response.json();
      navigate(`/settings/activity-flows/${newFlow.id}`);
    } catch (error) {
      console.error('Create flow error:', error);
      alert('Network error. Please try again.');
    }
  };

  const handleEdit = (flow: ActivityFlow) => {
    navigate(`/settings/activity-flows/${flow.id}`);
  };

  const handleDeleteClick = (flow: ActivityFlow) => {
    setFlowToDelete(flow);
    setDeleteConfirmName('');
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!flowToDelete || deleteConfirmName !== flowToDelete.name) {
      return;
    }

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${base}/api/workspace-settings/activity-flows/${flowToDelete.id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers,
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        alert(data?.message || 'Failed to delete flow');
        return;
      }

      setDeleteModalOpen(false);
      setFlowToDelete(null);
      setDeleteConfirmName('');
      fetchFlows();
    } catch (error) {
      console.error('Delete error:', error);
      alert('Network error. Please try again.');
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return <div style={{ padding: 20 }}>Loading activity flows...</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600 }}>Activity Flows</h2>
        <button onClick={handleCreate} style={createBtnStyle}>
          <Plus size={16} />
          <span>Create Flow</span>
        </button>
      </div>

      <p style={{ fontSize: 14, color: '#667085', marginBottom: 20 }}>
        Activity flows define the workflow states and transitions for different activity types.
        Create visual workflows with statuses and rules.
      </p>

      {flows.length === 0 ? (
        <div style={emptyStateStyle}>
          <p style={{ fontSize: 16, fontWeight: 500, marginBottom: 8 }}>No flows yet</p>
          <p style={{ fontSize: 14, color: '#667085', marginBottom: 16 }}>
            Create your first activity flow to define workflow states and transitions.
          </p>
          <button onClick={handleCreate} style={createBtnStyle}>
            <Plus size={16} />
            <span>Create Flow</span>
          </button>
        </div>
      ) : (
        <div style={tableContainerStyle}>
          <table style={tableStyle}>
            <thead>
              <tr style={headerRowStyle}>
                <th style={headerCellStyle}>Name</th>
                <th style={headerCellStyle}>Description</th>
                <th style={headerCellStyle}>Latest Version</th>
                <th style={headerCellStyle}>Draft Status</th>
                <th style={headerCellStyle}>Created</th>
                <th style={headerCellStyle}>Updated</th>
                <th style={{ ...headerCellStyle, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {flows.map((flow) => (
                <tr key={flow.id} style={rowStyle}>
                  <td style={cellStyle}>
                    <div style={{ fontWeight: 500 }}>{flow.name}</div>
                  </td>
                  <td style={cellStyle}>{flow.description || '-'}</td>
                  <td style={cellStyle}>
                    {flow.latestPublishedVersionNumber === 0 ? (
                      <span style={{ color: '#667085' }}>Not published</span>
                    ) : (
                      <span style={{ color: '#10B981', fontWeight: 500 }}>v{flow.latestPublishedVersionNumber}</span>
                    )}
                  </td>
                  <td style={cellStyle}>
                    {flow.hasDraft ? (
                      <span style={draftBadgeStyle}>Has draft</span>
                    ) : (
                      <span style={publishedBadgeStyle}>Published</span>
                    )}
                  </td>
                  <td style={cellStyle}>
                    <span style={{ fontSize: 13, color: '#667085' }}>{formatDate(flow.createdAt)}</span>
                  </td>
                  <td style={cellStyle}>
                    <span style={{ fontSize: 13, color: '#667085' }}>{formatDate(flow.updatedAt)}</span>
                  </td>
                  <td style={{ ...cellStyle, textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button onClick={() => handleEdit(flow)} style={iconBtnStyle} title="Edit flow">
                        <Edit size={16} />
                      </button>
                      <button 
                        onClick={() => handleDeleteClick(flow)} 
                        style={deleteBtnStyle} 
                        title="Delete flow"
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

      {/* Delete Confirmation Modal */}
      {deleteModalOpen && flowToDelete && (
        <div style={overlayStyle} onClick={() => setDeleteModalOpen(false)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <div style={headerStyle}>
              <h3 style={{ fontSize: 18, fontWeight: 600 }}>Delete Activity Flow</h3>
              <button onClick={() => setDeleteModalOpen(false)} style={closeBtnStyle}>
                <X size={20} />
              </button>
            </div>

            <p style={{ fontSize: 14, color: '#344054', marginBottom: 16 }}>
              Are you sure you want to delete <strong>"{flowToDelete.name}"</strong>?
            </p>

            <p style={{ fontSize: 13, color: '#B42318', background: '#FEF3F2', padding: '8px 12px', borderRadius: 6, marginBottom: 16 }}>
              ⚠️ This action cannot be undone. All nodes and transitions will be permanently deleted.
            </p>

            <div style={{ marginBottom: 16 }}>
              <label style={labelStyle}>
                Type the flow name to confirm: <strong>{flowToDelete.name}</strong>
              </label>
              <input
                type="text"
                value={deleteConfirmName}
                onChange={(e) => setDeleteConfirmName(e.target.value)}
                placeholder="Enter flow name"
                style={inputStyle}
                autoFocus
              />
            </div>

            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={() => setDeleteModalOpen(false)} style={cancelBtnStyle}>
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                style={{
                  ...submitBtnStyle,
                  background: '#B42318',
                  opacity: deleteConfirmName === flowToDelete.name ? 1 : 0.5,
                  cursor: deleteConfirmName === flowToDelete.name ? 'pointer' : 'not-allowed',
                }}
                disabled={deleteConfirmName !== flowToDelete.name}
              >
                Delete Flow
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Styles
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

const emptyStateStyle: React.CSSProperties = {
  border: '1px dashed #EAECF0',
  borderRadius: 12,
  padding: 48,
  textAlign: 'center',
  background: '#FAFBFC',
};

const tableContainerStyle: React.CSSProperties = {
  border: '1px solid #EAECF0',
  borderRadius: 12,
  overflow: 'hidden',
  background: '#fff',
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
  textAlign: 'left',
  fontSize: 12,
  fontWeight: 600,
  color: '#667085',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
};

const rowStyle: React.CSSProperties = {
  borderBottom: '1px solid #EAECF0',
  transition: 'background 0.15s',
};

const cellStyle: React.CSSProperties = {
  padding: '12px 16px',
  fontSize: 14,
  color: '#344054',
};

const draftBadgeStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '2px 8px',
  borderRadius: 12,
  background: '#FEF3F2',
  color: '#B42318',
  fontSize: 12,
  fontWeight: 500,
};

const publishedBadgeStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '2px 8px',
  borderRadius: 12,
  background: '#ECFDF5',
  color: '#027A48',
  fontSize: 12,
  fontWeight: 500,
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

const deleteBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 6,
  color: '#B42318',
  display: 'flex',
  alignItems: 'center',
  borderRadius: 6,
};

// Modal styles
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
