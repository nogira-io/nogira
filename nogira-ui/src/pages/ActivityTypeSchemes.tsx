import { useEffect, useState } from 'react';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import * as LucideIcons from 'lucide-react';

type ActivityType = {
  id: string;
  key: string;
  name: string;
  icon?: string;
  color?: string;
};

type ActivityTypeAssignment = {
  id: string;
  type: ActivityType;
  orderIndex: number;
};

type ActivityTypeSchemeLevel = {
  id: string;
  level: number;
  assignments: ActivityTypeAssignment[];
};

type ActivityTypeScheme = {
  id: string;
  name: string;
  description?: string;
  isDefault: boolean;
  createdAt: string;
  levels?: ActivityTypeSchemeLevel[];
  _count?: {
    workspaces: number;
  };
};

export default function ActivityTypeSchemes() {
  const [schemes, setSchemes] = useState<ActivityTypeScheme[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchSchemes();
  }, []);

  const fetchSchemes = async () => {
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const response = await fetch(`${base}/api/workspace-settings/activity-schemes`, { credentials: 'include' });
      const data = await response.json();
      setSchemes(data);
    } catch (error) {
      console.error('Failed to fetch schemes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    navigate('/settings/activity-schemes/new');
  };

  const handleEdit = (scheme: ActivityTypeScheme) => {
    navigate(`/settings/activity-schemes/${scheme.id}`);
  };

  const handleDelete = async (scheme: ActivityTypeScheme) => {
    if (!confirm(`Delete scheme "${scheme.name}"?`)) return;

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const response = await fetch(`${base}/api/workspace-settings/activity-schemes/${scheme.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        alert(data?.message || 'Failed to delete scheme');
        return;
      }

      fetchSchemes();
    } catch (error) {
      console.error('Delete error:', error);
      alert('Network error. Please try again.');
    }
  };

  const renderIcon = (iconName?: string, color?: string) => {
    if (!iconName) return null;
    const IconComponent = (LucideIcons as any)[iconName];
    if (!IconComponent) return null;
    return <IconComponent size={14} style={{ color: color || '#667085' }} />;
  };

  const renderHierarchy = (scheme: ActivityTypeScheme) => {
    if (!scheme.levels || scheme.levels.length === 0) {
      return <span style={{ color: '#98A2B3', fontSize: 13 }}>No types</span>;
    }

    // Reverse levels to show highest level first (top), lowest level last (bottom)
    const reversedLevels = [...scheme.levels].reverse();

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {reversedLevels.map((level) => {
          if (level.assignments.length === 0) return null;
          
          return (
            <div key={level.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
              <span style={{ fontWeight: 600, color: '#667085', minWidth: 24 }}>L{level.level}:</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                {level.assignments.map((assignment, idx) => (
                  <div key={assignment.id} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    {renderIcon(assignment.type.icon, assignment.type.color)}
                    <span style={{ color: '#344054' }}>{assignment.type.name}</span>
                    {idx < level.assignments.length - 1 && <span style={{ color: '#D0D5DD' }}>,</span>}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  if (loading) {
    return <div style={{ padding: 20 }}>Loading activity type schemes...</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600 }}>Activity Type Schemes</h2>
        <button onClick={handleCreate} style={createBtnStyle}>
          <Plus size={16} />
          <span>Create Scheme</span>
        </button>
      </div>

      <p style={{ fontSize: 14, color: '#667085', marginBottom: 20 }}>
        Activity type schemes define which issue types are available in a workspace and their hierarchy.
      </p>

      {schemes.length === 0 ? (
        <div style={emptyStateStyle}>
          <p style={{ fontSize: 16, fontWeight: 500, marginBottom: 8 }}>No schemes yet</p>
          <p style={{ fontSize: 14, color: '#667085', marginBottom: 16 }}>
            Create your first activity type scheme to organize issue types for your workspaces.
          </p>
          <button onClick={handleCreate} style={createBtnStyle}>
            <Plus size={16} />
            <span>Create Scheme</span>
          </button>
        </div>
      ) : (
        <div style={tableContainerStyle}>
          <table style={tableStyle}>
            <thead>
              <tr style={headerRowStyle}>
                <th style={headerCellStyle}>Name</th>
                <th style={headerCellStyle}>Description</th>
                <th style={headerCellStyle}>Activity Types</th>
                <th style={headerCellStyle}>Workspaces</th>
                <th style={{ ...headerCellStyle, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {schemes.map((scheme) => (
                <tr key={scheme.id} style={rowStyle}>
                  <td style={cellStyle}>
                    <div style={{ fontWeight: 500 }}>{scheme.name}</div>
                  </td>
                  <td style={cellStyle}>{scheme.description || '-'}</td>
                  <td style={cellStyle}>
                    {renderHierarchy(scheme)}
                  </td>
                  <td style={cellStyle}>{scheme._count?.workspaces || 0}</td>
                  <td style={{ ...cellStyle, textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button onClick={() => handleEdit(scheme)} style={iconBtnStyle} title="Edit scheme">
                        <Edit size={16} />
                      </button>
                      <button onClick={() => handleDelete(scheme)} style={deleteBtnStyle} title="Delete scheme">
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

const defaultBadgeStyle: React.CSSProperties = {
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

