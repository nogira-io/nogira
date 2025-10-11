import { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, X, PenLine } from 'lucide-react';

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

  // Form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState<'TODO' | 'IN_PROGRESS' | 'DONE'>('TODO');
  const [color, setColor] = useState('gray');
  const [defaultDescription, setDefaultDescription] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchStatuses();
  }, []);

  const fetchStatuses = async () => {
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${base}/api/activity-statuses`, {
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
    setModalOpen(true);
  };

  const handleEdit = (status: ActivityStatus) => {
    setEditingStatus(status);
    setName(status.name);
    setCategory(status.category);
    setColor(status.color || 'gray');
    setDefaultDescription(status.defaultDescription);
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      const token = localStorage.getItem('token');
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const url = editingStatus
        ? `${base}/api/activity-statuses/${editingStatus.id}`
        : `${base}/api/activity-statuses`;
      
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

  const handleDelete = async (status: ActivityStatus) => {
    if (!confirm(`Delete status "${status.name}"?\n\nThis will fail if the status is used in any flow.`)) return;

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${base}/api/activity-statuses/${status.id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers,
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        alert(data?.message || 'Failed to delete status');
        return;
      }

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
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                      <div style={{ fontSize: 13, color: '#667085', maxWidth: 300, flex: 1 }}>
                        {status.defaultDescription || '-'}
                      </div>
                      <button 
                        onClick={() => handleEdit(status)} 
                        style={{ ...iconBtnStyle, padding: 2 }} 
                        title="Edit description"
                      >
                        <PenLine size={14} />
                      </button>
                    </div>
                  </td>
                  <td style={{ ...cellStyle, textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button onClick={() => handleEdit(status)} style={iconBtnStyle} title="Edit status">
                        <Edit size={16} />
                      </button>
                      <button 
                        onClick={() => handleDelete(status)} 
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
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., In Review"
                  style={inputStyle}
                  required
                />
                <div style={{ fontSize: 12, color: '#667085', marginTop: 4 }}>
                  Key will be auto-generated: {name ? name.toUpperCase().replace(/[^A-Z0-9]+/g, '_') : '-'}
                </div>
              </div>

              <div>
                <label style={labelStyle}>Category *</label>
                <select 
                  value={category} 
                  onChange={(e) => {
                    const newCategory = e.target.value as any;
                    setCategory(newCategory);
                    // Auto-set color based on category
                    if (newCategory === 'TODO') setColor('gray');
                    else if (newCategory === 'IN_PROGRESS') setColor('blue');
                    else if (newCategory === 'DONE') setColor('green');
                  }} 
                  style={selectWithColorStyle} 
                  required
                >
                  <option value="TODO">⬜ To Do</option>
                  <option value="IN_PROGRESS">🟦 In Progress</option>
                  <option value="DONE">🟩 Done</option>
                </select>
                <div style={{ fontSize: 12, color: '#667085', marginTop: 4 }}>
                  Color will be auto-selected based on category
                </div>
              </div>

              <div>
                <label style={labelStyle}>Color *</label>
                <div style={{ display: 'flex', gap: 12 }}>
                  {Object.entries(STATUS_COLORS).map(([colorKey, colorDef]) => (
                    <label key={colorKey} style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <input
                        type="radio"
                        name="color"
                        value={colorKey}
                        checked={color === colorKey}
                        onChange={(e) => setColor(e.target.value)}
                        style={{ cursor: 'pointer' }}
                      />
                      <div
                        style={{
                          width: 60,
                          height: 32,
                          borderRadius: 6,
                          background: colorDef.background,
                          color: colorDef.text,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 12,
                          fontWeight: 500,
                          textTransform: 'capitalize',
                        }}
                      >
                        {colorKey}
                      </div>
                    </label>
                  ))}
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

              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
                <button type="button" onClick={() => setModalOpen(false)} style={cancelBtnStyle} disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" style={submitBtnStyle} disabled={submitting}>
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
