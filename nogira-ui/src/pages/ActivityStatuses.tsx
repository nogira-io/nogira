import { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, X } from 'lucide-react';

type ActivityStatus = {
  id: string;
  key: string;
  name: string;
  category: 'TODO' | 'IN_PROGRESS' | 'DONE';
  color?: string;
  defaultDescription: string;
  createdAt: string;
  _count?: {
    nodes: number;
  };
};

const STATUS_COLORS = {
  gray: {
    background: '#F5F5F5',
    text: '#666666',
  },
  blue: {
    background: '#DAE8FC',
    text: '#6C8EBF',
  },
  green: {
    background: '#D5E8D4',
    text: '#82B366',
  },
};

export default function ActivityStatuses() {
  const [statuses, setStatuses] = useState<ActivityStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStatus, setEditingStatus] = useState<ActivityStatus | null>(null);
  const [deleteModal, setDeleteModal] = useState<{
    status: ActivityStatus;
    flows: Array<{ id: string; name: string; version: number }>;
  } | null>(null);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');

  // Form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState<'TODO' | 'IN_PROGRESS' | 'DONE'>('TODO');
  const [color, setColor] = useState('gray');
  const [defaultDescription, setDefaultDescription] = useState('');
  const [error, setError] = useState('');
  const [duplicateError, setDuplicateError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [editStatusFlows, setEditStatusFlows] = useState<Array<{ id: string; name: string; version: number }>>([]);

  useEffect(() => {
    fetchStatuses();
  }, []);

  const fetchStatuses = async () => {
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${base}/api/workspace-settings/activity-statuses`, {
        credentials: 'include',
        headers,
      });
      
      if (!response.ok) throw new Error('Failed to fetch statuses');
      const data = await response.json();
      setStatuses(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch statuses:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingStatus(null);
    setName('');
    setCategory('TODO');
    setColor('gray');
    setDefaultDescription('');
    setError('');
    setDuplicateError('');
    setModalOpen(true);
  };

  const handleEdit = async (status: ActivityStatus) => {
    setEditingStatus(status);
    setName(status.name);
    setCategory(status.category);
    setColor(status.color || 'gray');
    setDefaultDescription(status.defaultDescription);
    setError('');
    setDuplicateError('');
    
    // Fetch usage for edit modal
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${base}/api/workspace-settings/activity-statuses/${status.id}/usage`, {
        credentials: 'include',
        headers,
      });

      if (response.ok) {
        const { flows } = await response.json();
        setEditStatusFlows(flows || []);
      } else {
        setEditStatusFlows([]);
      }
    } catch (error) {
      console.error('Error fetching status usage:', error);
      setEditStatusFlows([]);
    }
    
    setModalOpen(true);
  };

  // Check for duplicate status name (KEY-based)
  const checkDuplicate = (statusName: string) => {
    if (!statusName.trim()) {
      setDuplicateError('');
      return false;
    }

    const generatedKey = statusName.toUpperCase().replace(/[^A-Z0-9]+/g, '_');
    const duplicate = statuses.find(s => 
      s.key === generatedKey && (!editingStatus || s.id !== editingStatus.id)
    );

    if (duplicate) {
      setDuplicateError(`A status with this name already exists: "${duplicate.name}"`);
      return true;
    }

    setDuplicateError('');
    return false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const token = localStorage.getItem('token');
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const url = editingStatus
        ? `${base}/api/workspace-settings/activity-statuses/${editingStatus.id}`
        : `${base}/api/workspace-settings/activity-statuses`;
      
      const method = editingStatus ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers,
        credentials: 'include',
        body: JSON.stringify({ name, category, color, defaultDescription }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data?.message || 'Failed to save status');
        setSubmitting(false);
        return;
      }

      setModalOpen(false);
      fetchStatuses();
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClick = async (status: ActivityStatus) => {
    // Check if status is used in flows
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${base}/api/workspace-settings/activity-statuses/${status.id}/usage`, {
        credentials: 'include',
        headers,
      });

      if (!response.ok) {
        alert('Failed to check status usage');
        return;
      }

      const { flows } = await response.json();
      setDeleteModal({ status, flows: flows || [] });
      setDeleteConfirmName('');
    } catch (error) {
      console.error('Error checking status usage:', error);
      alert('Network error. Please try again.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal) return;

    if (deleteConfirmName !== deleteModal.status.name) {
      return; // Name doesn't match, button should be disabled
    }

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${base}/api/workspace-settings/activity-statuses/${deleteModal.status.id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers,
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        alert(data?.message || 'Failed to delete status');
        return;
      }

      setDeleteModal(null);
      setDeleteConfirmName('');
      fetchStatuses();
    } catch (error) {
      console.error('Delete error:', error);
      alert('Network error. Please try again.');
    }
  };

  const getColorStyle = (colorKey: string) => {
    const colorDef = STATUS_COLORS[colorKey as keyof typeof STATUS_COLORS] || STATUS_COLORS.gray;
    return {
      background: colorDef.background,
      color: colorDef.text,
    };
  };

  if (loading) {
    return <div style={{ padding: 20 }}>Loading activity statuses...</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600 }}>Activity Statuses</h2>
        <button onClick={handleCreate} style={createBtnStyle}>
          <Plus size={16} />
          <span>Create Status</span>
        </button>
      </div>

      <p style={{ fontSize: 14, color: '#667085', marginBottom: 20 }}>
        Activity statuses define the available states for activities in workflows.
        Create and manage custom statuses with categories and colors.
      </p>

      {statuses.length === 0 ? (
        <div style={emptyStateStyle}>
          <p style={{ fontSize: 16, fontWeight: 500, marginBottom: 8 }}>No statuses yet</p>
          <p style={{ fontSize: 14, color: '#667085', marginBottom: 16 }}>
            Create your first activity status to use in workflows.
          </p>
          <button onClick={handleCreate} style={createBtnStyle}>
            <Plus size={16} />
            <span>Create Status</span>
          </button>
        </div>
      ) : (
        <div style={tableContainerStyle}>
          <table style={tableStyle}>
            <thead>
              <tr style={headerRowStyle}>
                <th style={headerCellStyle}>Status</th>
                <th style={headerCellStyle}>Key</th>
                <th style={headerCellStyle}>Category</th>
                <th style={headerCellStyle}>Description</th>
                <th style={{ ...headerCellStyle, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {statuses.map((status) => (
                <tr key={status.id} style={rowStyle}>
                  <td style={cellStyle}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div
                        style={{
                          ...statusBadgeStyle,
                          ...getColorStyle(status.color || 'gray'),
                        }}
                      >
                        {status.name}
                      </div>
                    </div>
                  </td>
                  <td style={cellStyle}>
                    <code style={{ fontSize: 12, color: '#667085' }}>{status.key}</code>
                  </td>
                  <td style={cellStyle}>
                    <span style={categoryBadgeStyle}>{status.category}</span>
                  </td>
                  <td style={cellStyle}>
                    <div style={{ fontSize: 13, color: '#667085', maxWidth: 300 }}>
                      {status.defaultDescription || '-'}
                    </div>
                  </td>
                  <td style={{ ...cellStyle, textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button onClick={() => handleEdit(status)} style={iconBtnStyle} title="Edit status">
                        <Edit size={16} />
                      </button>
                      <button 
                        onClick={() => handleDeleteClick(status)} 
                        style={deleteBtnStyle} 
                        title="Delete status"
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
      {deleteModal && (
        <div style={overlayStyle} onClick={() => setDeleteModal(null)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <div style={headerStyle}>
              <h3 style={{ fontSize: 18, fontWeight: 600, color: '#B42318' }}>
                Delete Activity Status
              </h3>
              <button onClick={() => setDeleteModal(null)} style={closeBtnStyle}>
                <X size={20} />
              </button>
            </div>

            {deleteModal.flows.length > 0 ? (
              <div>
                <p style={{ fontSize: 14, color: '#344054', marginBottom: 16 }}>
                  Cannot delete status <strong>"{deleteModal.status.name}"</strong> because it is used in the following activity flows:
                </p>
                <div style={{ 
                  maxHeight: 200, 
                  overflowY: 'auto', 
                  border: '1px solid #EAECF0', 
                  borderRadius: 6, 
                  padding: 12,
                  background: '#F9FAFB',
                  marginBottom: 16,
                }}>
                  {deleteModal.flows.map((flow) => (
                    <div key={flow.id} style={{ marginBottom: 8 }}>
                      <a
                        href={`/settings/activity-flows/${flow.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          color: '#3B82F6',
                          textDecoration: 'none',
                          fontSize: 13,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        • {flow.name} v{flow.version}
                        <span style={{ fontSize: 11, color: '#667085' }}>↗</span>
                      </a>
                    </div>
                  ))}
                </div>
                <p style={{ fontSize: 13, color: '#667085', marginBottom: 20 }}>
                  Please remove this status from the flows above before deleting it.
                </p>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button onClick={() => setDeleteModal(null)} style={cancelBtnStyle}>
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <p style={{ fontSize: 14, color: '#344054', marginBottom: 16 }}>
                  Are you sure you want to delete <strong>"{deleteModal.status.name}"</strong>?
                </p>
                <p style={{ fontSize: 13, color: '#667085', marginBottom: 16 }}>
                  This action cannot be undone. Type the status name to confirm:
                </p>
                <input
                  type="text"
                  value={deleteConfirmName}
                  onChange={(e) => setDeleteConfirmName(e.target.value)}
                  placeholder={deleteModal.status.name}
                  style={inputStyle}
                  autoFocus
                />
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 20 }}>
                  <button onClick={() => setDeleteModal(null)} style={cancelBtnStyle}>
                    Cancel
                  </button>
                  <button 
                    onClick={handleDeleteConfirm}
                    style={{
                      ...deleteBtnStyleLarge,
                      opacity: deleteConfirmName === deleteModal.status.name ? 1 : 0.5,
                      cursor: deleteConfirmName === deleteModal.status.name ? 'pointer' : 'not-allowed',
                    }}
                    disabled={deleteConfirmName !== deleteModal.status.name}
                  >
                    Delete Status
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div style={overlayStyle} onClick={() => setModalOpen(false)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <div style={headerStyle}>
              <h3 style={{ fontSize: 18, fontWeight: 600 }}>
                {editingStatus ? 'Edit Status' : 'Create Status'}
              </h3>
              <button onClick={() => setModalOpen(false)} style={closeBtnStyle}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
              {error && <div style={errorStyle}>{error}</div>}

              <div>
                <label style={labelStyle}>Status Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    checkDuplicate(e.target.value);
                  }}
                  placeholder="e.g., In Review"
                  style={{
                    ...inputStyle,
                    borderColor: duplicateError ? '#FDA29B' : '#EAECF0',
                  }}
                  required
                />
                <div style={{ fontSize: 12, color: '#667085', marginTop: 4 }}>
                  Key will be auto-generated: {name ? name.toUpperCase().replace(/[^A-Z0-9]+/g, '_') : '-'}
                </div>
                {duplicateError && (
                  <div style={{ fontSize: 12, color: '#B42318', marginTop: 4 }}>
                    {duplicateError}
                  </div>
                )}
              </div>

              <div>
                <label style={labelStyle}>Status Category *</label>
                <div style={{ display: 'flex', gap: 12 }}>
                  {[
                    { value: 'TODO', label: 'To Do', colorKey: 'gray' },
                    { value: 'IN_PROGRESS', label: 'In Progress', colorKey: 'blue' },
                    { value: 'DONE', label: 'Done', colorKey: 'green' },
                  ].map((cat) => {
                    const colorDef = STATUS_COLORS[cat.colorKey as keyof typeof STATUS_COLORS];
                    return (
                      <label key={cat.value} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <input
                          type="radio"
                          name="category"
                          value={cat.value}
                          checked={category === cat.value}
                          onChange={(e) => {
                            const newCategory = e.target.value as 'TODO' | 'IN_PROGRESS' | 'DONE';
                            setCategory(newCategory);
                            // Auto-set color based on category
                            if (newCategory === 'TODO') setColor('gray');
                            else if (newCategory === 'IN_PROGRESS') setColor('blue');
                            else if (newCategory === 'DONE') setColor('green');
                          }}
                          style={{ cursor: 'pointer' }}
                        />
                        <div
                          style={{
                            width: 90,
                            height: 36,
                            borderRadius: 6,
                            background: colorDef.background,
                            color: colorDef.text,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 13,
                            fontWeight: 500,
                            border: category === cat.value ? `2px solid ${colorDef.text}` : '2px solid transparent',
                          }}
                        >
                          {cat.label}
                        </div>
                      </label>
                    );
                  })}
                </div>
                <div style={{ fontSize: 12, color: '#667085', marginTop: 6 }}>
                  Color is auto-assigned: To Do (gray), In Progress (blue), Done (green)
                </div>
              </div>

              <div>
                <label style={labelStyle}>Default Description</label>
                <textarea
                  value={defaultDescription}
                  onChange={(e) => setDefaultDescription(e.target.value)}
                  placeholder="Describe when this status should be used..."
                  style={textareaStyle}
                  rows={3}
                  maxLength={1000}
                />
                <div style={{ fontSize: 12, color: '#667085', marginTop: 4, textAlign: 'right' }}>
                  {defaultDescription.length}/1000 characters
                </div>
              </div>

              {/* Usage Info (only in edit mode) */}
              {editingStatus && (
                <div style={{
                  padding: 12,
                  background: '#F9FAFB',
                  border: '1px solid #EAECF0',
                  borderRadius: 8,
                }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#344054', marginBottom: 8 }}>
                    Usage in Activity Flows
                  </div>
                  {editStatusFlows.length > 0 ? (
                    <div>
                      <div style={{ fontSize: 12, color: '#667085', marginBottom: 8 }}>
                        This status is used in {editStatusFlows.length} flow{editStatusFlows.length !== 1 ? 's' : ''}:
                      </div>
                      <div style={{ maxHeight: 120, overflowY: 'auto' }}>
                        {editStatusFlows.map((flow) => (
                          <div key={flow.id} style={{ marginBottom: 6 }}>
                            <a
                              href={`/settings/activity-flows/${flow.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                color: '#3B82F6',
                                textDecoration: 'none',
                                fontSize: 12,
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                              }}
                            >
                              • {flow.name} v{flow.version}
                              <span style={{ fontSize: 10, color: '#667085' }}>↗</span>
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: 12, color: '#667085' }}>
                      This status is not in use by any activity flows.
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
                <button type="button" onClick={() => setModalOpen(false)} style={cancelBtnStyle} disabled={submitting}>
                  Cancel
                </button>
                <button 
                  type="submit" 
                  style={{
                    ...submitBtnStyle,
                    opacity: (submitting || duplicateError) ? 0.5 : 1,
                    cursor: (submitting || duplicateError) ? 'not-allowed' : 'pointer',
                  }} 
                  disabled={submitting || !!duplicateError}
                >
                  {submitting ? 'Saving...' : editingStatus ? 'Update Status' : 'Create Status'}
                </button>
              </div>
            </form>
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

const statusBadgeStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '4px 12px',
  borderRadius: 6,
  fontSize: 13,
  fontWeight: 500,
};

const categoryBadgeStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '2px 8px',
  borderRadius: 12,
  background: '#F2F4F7',
  color: '#344054',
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

const selectStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  fontSize: 14,
  outline: 'none',
  cursor: 'pointer',
};

const selectWithColorStyle: React.CSSProperties = {
  ...selectStyle,
  fontSize: 14,
};

const textareaStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  fontSize: 14,
  outline: 'none',
  fontFamily: 'inherit',
  resize: 'vertical',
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
