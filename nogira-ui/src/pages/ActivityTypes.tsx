import { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, X, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import * as LucideIcons from 'lucide-react';

// Curated list of ~50 icons for project/service desk use
const CURATED_ICONS = [
  'Circle', 'Square', 'CheckSquare', 'ListTodo', 'FileText', 'Bookmark',
  'Bug', 'Wrench', 'Package', 'Settings', 'Database', 'Server',
  'Flag', 'AlertCircle', 'AlertTriangle', 'XCircle', 'CheckCircle', 'Info',
  'Clock', 'Hourglass', 'TrendingUp', 'Target', 'Zap', 'Activity',
  'User', 'Users', 'UserPlus', 'Shield', 'Lock', 'Unlock',
  'MessageSquare', 'Mail', 'Phone', 'Bell', 'BellRing', 'Inbox',
  'File', 'FileCheck', 'Folder', 'Archive', 'Layers', 'Copy',
  'GitBranch', 'GitMerge', 'Repeat', 'RotateCw', 'RefreshCw', 'ArrowRight',
  'Star', 'Heart', 'Sparkles', 'Award', 'Trophy', 'Bookmark'
];

// Helper to render Lucide icon dynamically
const renderIcon = (iconName?: string, size = 18, color?: string) => {
  if (!iconName) return <span style={{ fontSize: size }}>📋</span>;
  
  const IconComponent = (LucideIcons as any)[iconName];
  if (!IconComponent) return <span style={{ fontSize: size }}>📋</span>;
  
  return <IconComponent size={size} color={color || 'currentColor'} />;
};

type ActivityType = {
  id: string;
  key: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  createdAt: string;
};

export default function ActivityTypes() {
  const [types, setTypes] = useState<ActivityType[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingType, setEditingType] = useState<ActivityType | null>(null);
  const [deleteType, setDeleteType] = useState<ActivityType | null>(null);

  useEffect(() => {
    fetchTypes();
  }, []);

  const fetchTypes = async () => {
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const response = await fetch(`${base}/api/workspace-settings/activity-types`, { credentials: 'include' });
      const data = await response.json();
      setTypes(data);
    } catch (error) {
      console.error('Failed to fetch activity types:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (type: ActivityType) => {
    setEditingType(type);
    setModalOpen(true);
  };

  const handleCreate = () => {
    setEditingType(null);
    setModalOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteType) return;

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const response = await fetch(`${base}/api/workspace-settings/activity-types/${deleteType.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        alert(data?.message || 'Failed to delete activity type');
        return;
      }

      setDeleteType(null);
      fetchTypes();
    } catch (error) {
      console.error('Delete error:', error);
      alert('Network error. Please try again.');
    }
  };

  if (loading) {
    return <div style={{ padding: 20 }}>Loading activity types...</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600 }}>Activity Types</h2>
        <button onClick={handleCreate} style={createBtnStyle}>
          <Plus size={16} />
          <span>Add Activity Type</span>
        </button>
      </div>

      <div style={tableContainerStyle}>
        <table style={tableStyle}>
          <thead>
            <tr style={headerRowStyle}>
              <th style={headerCellStyle}>Icon</th>
              <th style={headerCellStyle}>Name</th>
              <th style={headerCellStyle}>Key</th>
              <th style={headerCellStyle}>Description</th>
              <th style={{ ...headerCellStyle, textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {types.map((type) => (
              <tr key={type.id} style={rowStyle}>
                <td style={{ ...cellStyle, textAlign: 'center' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: 6, background: type.color || '#F3F4F6' }}>
                    {renderIcon(type.icon, 18, '#fff')}
                  </div>
                </td>
                <td style={cellStyle}>{type.name}</td>
                <td style={cellStyle}><code>{type.key}</code></td>
                <td style={cellStyle}>{type.description || '-'}</td>
                <td style={{ ...cellStyle, textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button onClick={() => handleEdit(type)} style={iconBtnStyle} title="Edit">
                      <Edit size={16} />
                    </button>
                    <button onClick={() => setDeleteType(type)} style={deleteBtnStyle} title="Delete">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <ActivityTypeModal
          isOpen={modalOpen}
          onClose={() => { setModalOpen(false); setEditingType(null); }}
          onSaved={() => { setModalOpen(false); setEditingType(null); fetchTypes(); }}
          activityType={editingType}
        />
      )}

      {/* Delete Confirmation */}
      {deleteType && (
        <div style={overlayStyle} onClick={() => setDeleteType(null)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16, color: '#B42318' }}>Delete Activity Type</h3>
            <p style={{ marginBottom: 16, color: '#344054' }}>
              Are you sure you want to delete <strong>"{deleteType.name}"</strong>?
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={() => setDeleteType(null)} style={cancelBtnStyle}>
                Cancel
              </button>
              <button onClick={handleDelete} style={deleteBtnStyleLarge}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Activity Type Modal Component
function ActivityTypeModal({ isOpen, onClose, onSaved, activityType }: {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  activityType: ActivityType | null;
}) {
  const [key, setKey] = useState(activityType?.key || '');
  const [name, setName] = useState(activityType?.name || '');
  const [description, setDescription] = useState(activityType?.description || '');
  const [icon, setIcon] = useState(activityType?.icon || '');
  const [color, setColor] = useState(activityType?.color || '#6B7280');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [iconSearch, setIconSearch] = useState('');
  const [iconPage, setIconPage] = useState(0);

  // Filter and paginate icons
  const filteredIcons = CURATED_ICONS.filter(iconName =>
    iconName.toLowerCase().includes(iconSearch.toLowerCase())
  );
  const ICONS_PER_PAGE = 25; // 5x5 grid
  const totalPages = Math.ceil(filteredIcons.length / ICONS_PER_PAGE);
  const paginatedIcons = filteredIcons.slice(
    iconPage * ICONS_PER_PAGE,
    (iconPage + 1) * ICONS_PER_PAGE
  );

  const handleIconSelect = (iconName: string) => {
    setIcon(iconName);
    setIconPickerOpen(false);
    setIconSearch('');
    setIconPage(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!key || !name) {
      setError('Key and name are required');
      return;
    }

    if (!/^[A-Z0-9_]+$/.test(key)) {
      setError('Key must be uppercase letters, numbers, and underscores only');
      return;
    }

    setLoading(true);

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const url = activityType
        ? `${base}/api/workspace-settings/activity-types/${activityType.id}`
        : `${base}/api/workspace-settings/activity-types`;
      const method = activityType ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ key, name, description, icon, color }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data?.message || 'Failed to save activity type');
        setLoading(false);
        return;
      }

      onSaved();
    } catch (err) {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={{ ...modalStyle, maxWidth: 600 }} onClick={(e) => e.stopPropagation()}>
        <div style={headerStyle}>
          <h3 style={{ fontSize: 18, fontWeight: 600 }}>{activityType ? 'Edit' : 'Add'} Activity Type</h3>
          <button onClick={onClose} style={closeBtnStyle}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {error && <div style={errorStyle}>{error}</div>}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={labelStyle}>Key *</label>
              <input
                type="text"
                value={key}
                onChange={(e) => setKey(e.target.value.toUpperCase())}
                placeholder="STORY"
                style={inputStyle}
                disabled={!!activityType}
                required
              />
              <p style={hintStyle}>Uppercase, numbers, underscores</p>
            </div>

            <div>
              <label style={labelStyle}>Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Story"
                style={inputStyle}
                required
              />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe this activity type..."
              style={{ ...inputStyle, minHeight: 80, fontFamily: 'inherit' }}
            />
          </div>

          {/* Layout B: Left 70% (Icon + Color) | Right 30% (Preview) */}
          <div style={{ display: 'grid', gridTemplateColumns: '70% 30%', gap: 16 }}>
            {/* Left: Icon and Color */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ position: 'relative' }}>
                <label style={labelStyle}>Icon</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setIconPickerOpen(!iconPickerOpen)}
                    style={iconSearchBtnStyle}
                    title="Select icon"
                  >
                    <Search size={16} />
                  </button>
                  <input
                    type="text"
                    value={icon}
                    readOnly
                    placeholder="Select an icon"
                    style={{ ...inputStyle, flex: 1, background: '#F9FAFB', cursor: 'default' }}
                  />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Color</label>
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  style={{ ...inputStyle, height: 40 }}
                />
              </div>
            </div>

            {/* Right: Preview */}
            <div>
              <label style={labelStyle}>Preview</label>
              <div style={previewBoxStyle}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 64, height: 64, borderRadius: 8, background: color }}>
                  {renderIcon(icon, 32, '#fff')}
                </div>
              </div>
            </div>
          </div>

          {/* Icon Picker Modal */}
          {iconPickerOpen && (
            <div style={iconPickerOverlayStyle} onClick={() => setIconPickerOpen(false)}>
              <div style={iconPickerModalStyle} onClick={(e) => e.stopPropagation()}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <h4 style={{ fontSize: 16, fontWeight: 600 }}>Select Icon</h4>
                  <button type="button" onClick={() => setIconPickerOpen(false)} style={closeBtnStyle}>
                    <X size={18} />
                  </button>
                </div>

                {/* Search */}
                <input
                  type="text"
                  value={iconSearch}
                  onChange={(e) => { setIconSearch(e.target.value); setIconPage(0); }}
                  placeholder="Search icons..."
                  style={{ ...inputStyle, marginBottom: 12 }}
                  autoFocus
                />

                {/* 5x5 Grid */}
                <div style={iconGridStyle}>
                  {paginatedIcons.map((iconName) => {
                    const IconComponent = (LucideIcons as any)[iconName];
                    const isSelected = icon === iconName;
                    return (
                      <button
                        key={iconName}
                        type="button"
                        onClick={() => handleIconSelect(iconName)}
                        style={{
                          ...iconCellStyle,
                          border: isSelected ? '2px solid #111827' : '1px solid #EAECF0',
                          background: isSelected ? '#F3F4F6' : '#fff',
                        }}
                        title={iconName}
                      >
                        {IconComponent && <IconComponent size={24} />}
                      </button>
                    );
                  })}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 12 }}>
                    <button
                      type="button"
                      onClick={() => setIconPage(Math.max(0, iconPage - 1))}
                      disabled={iconPage === 0}
                      style={paginationBtnStyle}
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <span style={{ fontSize: 13, color: '#667085' }}>
                      Page {iconPage + 1} of {totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIconPage(Math.min(totalPages - 1, iconPage + 1))}
                      disabled={iconPage >= totalPages - 1}
                      style={paginationBtnStyle}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                )}

                {filteredIcons.length === 0 && (
                  <div style={{ textAlign: 'center', padding: 20, color: '#667085', fontSize: 13 }}>
                    No icons found
                  </div>
                )}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" onClick={onClose} style={cancelBtnStyle} disabled={loading}>
              Cancel
            </button>
            <button type="submit" style={submitBtnStyle} disabled={loading}>
              {loading ? 'Saving...' : activityType ? 'Save Changes' : 'Create Type'}
            </button>
          </div>
        </form>
      </div>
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

const hintStyle: React.CSSProperties = {
  fontSize: 12,
  color: '#667085',
  marginTop: 4,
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

const errorStyle: React.CSSProperties = {
  background: '#FEF3F2',
  color: '#B42318',
  padding: '10px 12px',
  borderRadius: 8,
  fontSize: 13,
};

const iconSearchBtnStyle: React.CSSProperties = {
  padding: '10px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  background: '#fff',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: '#667085',
};

const previewBoxStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 16,
  background: '#F5F5F5',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  minHeight: 120,
};

const iconPickerOverlayStyle: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  background: 'rgba(0, 0, 0, 0.3)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 3000,
};

const iconPickerModalStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 12,
  padding: 20,
  width: '90%',
  maxWidth: 450,
  boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)',
};

const iconGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(5, 1fr)',
  gap: 8,
  maxHeight: 300,
  overflowY: 'auto',
  padding: 4,
};

const iconCellStyle: React.CSSProperties = {
  padding: 12,
  borderRadius: 6,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'all 0.15s',
  background: '#fff',
};

const paginationBtnStyle: React.CSSProperties = {
  padding: '6px 10px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  background: '#fff',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  color: '#667085',
};

