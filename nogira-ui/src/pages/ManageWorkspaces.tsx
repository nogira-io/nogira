import { useEffect, useState } from 'react';
import { Settings, Trash2, Plus, FolderCode, FolderGit2, FolderRoot, FolderCog, FolderClock } from 'lucide-react';
import CreateWorkspaceModal from '../components/CreateWorkspaceModal';
import EditWorkspaceModal from '../components/EditWorkspaceModal';

// Helper function to get workspace type icon
const getWorkspaceIcon = (type: string) => {
  switch (type) {
    case 'DEVELOPMENT':
      return <FolderCode size={16} color="#3B82F6" />;
    case 'PROGRAM':
      return <FolderGit2 size={16} color="#8B5CF6" />;
    case 'PORTFOLIO':
      return <FolderRoot size={16} color="#10B981" />;
    case 'CUSTOM':
      return <FolderCog size={16} color="#F59E0B" />;
    case 'SERVICE_DESK':
      return <FolderClock size={16} color="#EF4444" />;
    default:
      return <FolderCode size={16} color="#6B7280" />;
  }
};

type Workspace = {
  id: string;
  name: string;
  slug: string;
  type: string;
  path: string;
  createdAt: string;
};

export default function ManageWorkspaces() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editWorkspace, setEditWorkspace] = useState<Workspace | null>(null);
  const [deleteWorkspace, setDeleteWorkspace] = useState<Workspace | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  const fetchWorkspaces = async () => {
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      const response = await fetch(`${base}/api/workspaces`, {
        credentials: 'include',
      });
      const data = await response.json();
      setWorkspaces(data || []);
    } catch (error) {
      console.error('Failed to fetch workspaces:', error);
      setWorkspaces([]);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (workspace: Workspace) => {
    setEditWorkspace(workspace);
  };

  const handleDeleteClick = (workspace: Workspace) => {
    setDeleteWorkspace(workspace);
    setDeleteConfirmText('');
  };

  const handleConfirmDelete = async () => {
    if (!deleteWorkspace || deleteConfirmText !== deleteWorkspace.name) {
      return;
    }

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      const response = await fetch(`${base}/api/workspaces/${deleteWorkspace.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        alert(data?.message || 'Failed to delete workspace');
        return;
      }

      setDeleteWorkspace(null);
      setDeleteConfirmText('');
      fetchWorkspaces();
    } catch (err) {
      console.error('Delete workspace error:', err);
      alert('Network error. Please try again.');
    }
  };

  if (loading) {
    return <div style={{ padding: 20 }}>Loading workspaces...</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600 }}>Manage Workspaces</h2>
        <button style={createBtnStyle} onClick={() => setCreateModalOpen(true)}>
          <Plus size={16} />
          Create Workspace
        </button>
      </div>

      {workspaces.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#667085' }}>
          No workspaces found. Create your first workspace.
        </div>
      ) : (
        <div style={tableContainerStyle}>
          <table style={tableStyle}>
            <thead>
              <tr style={headerRowStyle}>
                <th style={{ ...headerCellStyle, width: 40 }}>Type</th>
                <th style={headerCellStyle}>Name</th>
                <th style={headerCellStyle}>Key</th>
                <th style={headerCellStyle}>Path</th>
                <th style={headerCellStyle}>Created</th>
                <th style={{ ...headerCellStyle, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {workspaces.map((workspace) => (
                <tr key={workspace.id} style={rowStyle}>
                  <td style={{ ...cellStyle, textAlign: 'center' }}>{getWorkspaceIcon(workspace.type)}</td>
                  <td style={cellStyle}>{workspace.name}</td>
                  <td style={cellStyle}>
                    <span style={keyBadgeStyle}>{workspace.slug}</span>
                  </td>
                  <td style={cellStyle}>
                    <code style={{ fontSize: 12, color: '#667085' }}>{workspace.path}</code>
                  </td>
                  <td style={cellStyle}>{new Date(workspace.createdAt).toLocaleDateString()}</td>
                  <td style={{ ...cellStyle, textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button onClick={() => handleEdit(workspace)} style={iconBtnStyle} title="Edit workspace">
                        <Settings size={16} />
                      </button>
                      <button onClick={() => handleDeleteClick(workspace)} style={deleteBtnStyle} title="Delete workspace">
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

      {/* Create Workspace Modal */}
      <CreateWorkspaceModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreated={() => {
          fetchWorkspaces();
          setCreateModalOpen(false);
        }}
      />

      {/* Edit Workspace Modal */}
      <EditWorkspaceModal
        isOpen={!!editWorkspace}
        onClose={() => setEditWorkspace(null)}
        onUpdated={() => {
          fetchWorkspaces();
          setEditWorkspace(null);
        }}
        workspace={editWorkspace}
      />

      {/* Delete Confirmation Modal */}
      {deleteWorkspace && (
        <div style={overlayStyle} onClick={() => setDeleteWorkspace(null)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16, color: '#B42318' }}>Delete Workspace</h3>
            <p style={{ marginBottom: 16, color: '#344054' }}>
              Are you sure you want to delete workspace <strong>"{deleteWorkspace.name}"</strong>?
            </p>
            <p style={{ marginBottom: 16, color: '#667085', fontSize: 14 }}>
              Type the workspace name to confirm:
            </p>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder={deleteWorkspace.name}
              style={inputStyle}
              autoFocus
            />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 20 }}>
              <button onClick={() => setDeleteWorkspace(null)} style={cancelBtnStyle}>
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                style={{
                  ...deleteBtnStyleLarge,
                  opacity: deleteConfirmText === deleteWorkspace.name ? 1 : 0.5,
                  cursor: deleteConfirmText === deleteWorkspace.name ? 'pointer' : 'not-allowed',
                }}
                disabled={deleteConfirmText !== deleteWorkspace.name}
              >
                Delete Workspace
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function formatType(type: string): string {
  const map: Record<string, string> = {
    PORTFOLIO: 'Portfolio',
    PROGRAM: 'Program',
    DEVELOPMENT: 'Development',
    SERVICE_DESK: 'Service Management',
    CUSTOM: 'Custom',
  };
  return map[type] || type;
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

const keyBadgeStyle: React.CSSProperties = {
  padding: '4px 8px',
  background: '#F2F4F7',
  borderRadius: 6,
  fontSize: 12,
  fontWeight: 600,
  color: '#344054',
  fontFamily: 'monospace',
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

const deleteBtnStyleLarge: React.CSSProperties = {
  padding: '10px 20px',
  border: 'none',
  borderRadius: 8,
  background: '#D92D20',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};


