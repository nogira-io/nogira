import { useEffect, useState } from 'react';
const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import * as LucideIcons from 'lucide-react';

type ScreenScheme = {
  id: string;
  name: string;
  activityTypeScheme: { id: string; name: string };
  fieldScheme: { id: string; name: string };
  assignments: Array<{
    id: string;
    activityType: { id: string; key: string; name: string; icon: string; color: string };
    screen: { id: string; name: string; screenType: string };
  }>;
  updatedAt: string;
  _count?: {
    Workspace: number;
  };
};

export default function ScreenSchemes() {
  const navigate = useNavigate();
  const [schemes, setSchemes] = useState<ScreenScheme[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState<ScreenScheme | null>(null);

  useEffect(() => {
    fetchSchemes();
  }, []);

  const fetchSchemes = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/screen-schemes`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      const data = await response.json();
      setSchemes(data);
    } catch (error) {
      console.error('Failed to fetch schemes');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteModal) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/screen-schemes/${deleteModal.id}`, {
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
      alert(error.message);
    }
  };

  const renderIcon = (iconName: string, size = 10, color?: string) => {
    if (!iconName) return null;
    const IconComponent = (LucideIcons as any)[iconName];
    return IconComponent ? <IconComponent size={size} style={{ color: color || '#667085' }} /> : null;
  };

  if (loading) {
    return <div style={containerStyle}><div style={{ color: '#667085' }}>Loading...</div></div>;
  }

  return (
    <div style={containerStyle}>
      <div style={headerStyle}>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 600, marginBottom: 8 }}>Activity Screen Schemes</h2>
          <p style={{ fontSize: 14, color: '#667085' }}>
            Map activity types to screens for different workspace configurations
          </p>
        </div>
        <button onClick={() => navigate('/settings/activity-screen-schemes/new')} style={createBtnStyle}>
          <Plus size={16} />
          Create Screen Scheme
        </button>
      </div>

      {schemes.length === 0 ? (
        <div style={emptyStyle}>
          <button onClick={() => navigate('/settings/activity-screen-schemes/new')} style={createBtnStyle}>
            <Plus size={16} />
            Create Screen Scheme
          </button>
        </div>
      ) : (
        <div style={tableContainerStyle}>
          <table style={tableStyle}>
            <thead>
              <tr style={theadRowStyle}>
                <th style={thStyle}>Name</th>
                <th style={thStyle}>Linked Schemes</th>
                <th style={thStyle}>Mappings</th>
                <th style={thStyle}>Workspaces</th>
                <th style={{ ...thStyle, width: 100, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {schemes.map((scheme) => (
                <tr key={scheme.id} style={tbodyRowStyle}>
                  <td style={tdStyle}><div style={{ fontWeight: 500 }}>{scheme.name}</div></td>
                  <td style={tdStyle}>
                    <div style={{ fontSize: 13, color: '#344054' }}>
                      <div style={{ marginBottom: 2 }}>
                        <span style={{ fontWeight: 500, color: '#667085' }}>Type</span>
                        <span style={{ color: '#667085', margin: '0 8px' }}>→</span>
                        <span>{scheme.activityTypeScheme.name}</span>
                      </div>
                      <div>
                        <span style={{ fontWeight: 500, color: '#667085' }}>Field</span>
                        <span style={{ color: '#667085', margin: '0 8px' }}>→</span>
                        <span>{scheme.fieldScheme.name}</span>
                      </div>
                    </div>
                  </td>
                  <td style={tdStyle}>
                    {scheme.assignments.map(a => (
                      <div key={a.id} style={{ fontSize: 12, marginBottom: 2 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          {renderIcon(a.activityType.icon, 14, a.activityType.color)}
                          {a.activityType.name} → {a.screen.name}
                        </span>
                      </div>
                    ))}
                  </td>
                  <td style={tdStyle}>
                    <div style={{ fontSize: 14, color: '#344054', fontWeight: 500 }}>
                      {scheme._count?.Workspace || 0}
                    </div>
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button onClick={() => navigate(`/settings/activity-screen-schemes/${scheme.id}`)} style={iconBtnStyle}>
                        <Pencil size={16} />
                      </button>
                      <button onClick={() => setDeleteModal(scheme)} style={deleteIconBtnStyle}>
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

      {deleteModal && (
        <div style={overlayStyle} onClick={() => setDeleteModal(null)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Delete Screen Scheme</h3>
            <p style={{ fontSize: 14, marginBottom: 24 }}>
              Delete <strong>"{deleteModal.name}"</strong>?
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
              <button onClick={() => setDeleteModal(null)} style={cancelBtnStyle}>Cancel</button>
              <button onClick={handleDelete} style={deleteBtnStyle}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const containerStyle: React.CSSProperties = { padding: '24px 32px' };
const headerStyle: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 };
const createBtnStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', background: '#111827', color: '#fff', border: 'none', borderRadius: 6, fontSize: 14, fontWeight: 500, cursor: 'pointer' };
const emptyStyle: React.CSSProperties = { padding: '48px 24px', textAlign: 'center', background: '#F9FAFB', borderRadius: 8, border: '1px dashed #EAECF0' };
const tableContainerStyle: React.CSSProperties = { background: '#fff', border: '1px solid #EAECF0', borderRadius: 8, overflow: 'hidden' };
const tableStyle: React.CSSProperties = { width: '100%', borderCollapse: 'collapse' };
const theadRowStyle: React.CSSProperties = { background: '#F9FAFB', borderBottom: '1px solid #EAECF0' };
const thStyle: React.CSSProperties = { padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#667085', textTransform: 'uppercase', letterSpacing: '0.5px' };
const tbodyRowStyle: React.CSSProperties = { borderBottom: '1px solid #EAECF0' };
const tdStyle: React.CSSProperties = { padding: '16px', fontSize: 14, color: '#344054' };
const iconBtnStyle: React.CSSProperties = { background: 'none', border: 'none', cursor: 'pointer', padding: 6, color: '#667085', display: 'flex', alignItems: 'center', borderRadius: 6 };
const deleteIconBtnStyle: React.CSSProperties = { background: 'none', border: 'none', cursor: 'pointer', padding: 6, color: '#B42318', display: 'flex', alignItems: 'center', borderRadius: 6 };
const overlayStyle: React.CSSProperties = { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0, 0, 0, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 };
const modalStyle: React.CSSProperties = { background: '#fff', borderRadius: 12, padding: 24, width: '90%', maxWidth: 480, boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' };
const cancelBtnStyle: React.CSSProperties = { padding: '8px 16px', border: '1px solid #EAECF0', borderRadius: 6, background: '#fff', color: '#344054', fontSize: 14, fontWeight: 500, cursor: 'pointer' };
const deleteBtnStyle: React.CSSProperties = { padding: '8px 16px', border: 'none', borderRadius: 6, background: '#B42318', color: '#fff', fontSize: 14, fontWeight: 500, cursor: 'pointer' };

