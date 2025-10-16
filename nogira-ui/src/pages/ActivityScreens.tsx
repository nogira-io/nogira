import { useEffect, useState } from 'react';
const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, Workflow, SquareChartGantt, X } from 'lucide-react';

type Screen = {
  id: string;
  name: string;
  screenType: 'STANDARD' | 'TRANSITION';
  description?: string;
  fieldScheme: {
    id: string;
    name: string;
  };
  fields: Array<{
    id: string;
    field: {
      id: string;
      name: string;
      isSystem: boolean;
    };
    required: boolean;
    isLocked: boolean;
  }>;
  _count: {
    assignments: number;
  };
  updatedAt: string;
};

export default function ActivityScreens() {
  const navigate = useNavigate();
  const [screens, setScreens] = useState<Screen[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState<Screen | null>(null);

  useEffect(() => {
    fetchScreens();
  }, []);

  const fetchScreens = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/screens`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch screens');
      const data = await response.json();
      setScreens(data);
    } catch (error) {
      console.error('Failed to fetch screens:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteModal) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/screens/${deleteModal.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error);
      }

      setDeleteModal(null);
      fetchScreens();
    } catch (error: any) {
      console.error('Failed to delete screen:', error);
      alert(error.message);
    }
  };

  const getScreenIcon = (type: string) => {
    return type === 'TRANSITION' ? <Workflow size={16} /> : <SquareChartGantt size={16} />;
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
          <h2 style={{ fontSize: 24, fontWeight: 600, marginBottom: 8 }}>Activity Screens</h2>
          <p style={{ fontSize: 14, color: '#667085' }}>
            Define screen layouts with field arrangements for creating and editing activities
          </p>
        </div>
        <button onClick={() => navigate('/settings/activity-screens/new')} style={createBtnStyle}>
          <Plus size={16} />
          Create Screen
        </button>
      </div>

      {screens.length === 0 ? (
        <div style={emptyStyle}>
          <p style={{ fontSize: 14, color: '#667085', marginBottom: 16 }}>
            No screens yet. Create one to define field layouts for your activities.
          </p>
          <button onClick={() => navigate('/settings/activity-screens/new')} style={createBtnStyle}>
            <Plus size={16} />
            Create Screen
          </button>
        </div>
      ) : (
        <div style={tableContainerStyle}>
          <table style={tableStyle}>
            <thead>
              <tr style={theadRowStyle}>
                <th style={{ ...thStyle, width: 60 }}>Type</th>
                <th style={thStyle}>Name</th>
                <th style={thStyle}>Field Scheme</th>
                <th style={thStyle}>Fields</th>
                <th style={{ ...thStyle, width: 120 }}>Updated</th>
                <th style={{ ...thStyle, width: 100, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {screens.map((screen) => (
                <tr key={screen.id} style={tbodyRowStyle}>
                  <td style={{ ...tdStyle, textAlign: 'center' }}>
                    <div style={{ color: '#667085', display: 'flex', justifyContent: 'center' }}>
                      {getScreenIcon(screen.screenType)}
                    </div>
                  </td>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 500, color: '#111827' }}>{screen.name}</div>
                    {screen.description && (
                      <div style={{ fontSize: 12, color: '#667085', marginTop: 2 }}>
                        {screen.description}
                      </div>
                    )}
                  </td>
                  <td style={tdStyle}>
                    <div style={{ color: '#344054' }}>{screen.fieldScheme.name}</div>
                  </td>
                  <td style={tdStyle}>
                    <div style={{ fontSize: 13, color: '#667085' }}>
                      {screen.fields.length} fields
                      {screen.fields.filter(f => f.isLocked).length > 0 && (
                        <span style={{ color: '#10B981', marginLeft: 8 }}>
                          ({screen.fields.filter(f => f.isLocked).length} locked)
                        </span>
                      )}
                    </div>
                  </td>
                  <td style={tdStyle}>
                    <div style={{ fontSize: 13, color: '#667085' }}>
                      {new Date(screen.updatedAt).toLocaleDateString()}
                    </div>
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button
                        onClick={() => navigate(`/settings/activity-screens/${screen.id}`)}
                        style={iconBtnStyle}
                        title="Edit"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        onClick={() => setDeleteModal(screen)}
                        style={{
                          ...deleteIconBtnStyle,
                          opacity: screen._count.assignments > 0 ? 0.5 : 1,
                        }}
                        title={screen._count.assignments > 0 ? 'In use' : 'Delete'}
                        disabled={screen._count.assignments > 0}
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
            <div style={modalHeaderStyle}>
              <h3 style={{ fontSize: 18, fontWeight: 600 }}>Delete Screen</h3>
              <button onClick={() => setDeleteModal(null)} style={closeBtnStyle}>
                <X size={20} />
              </button>
            </div>
            <p style={{ fontSize: 14, color: '#344054', marginBottom: 24 }}>
              Are you sure you want to delete <strong>"{deleteModal.name}"</strong>?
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
const modalHeaderStyle: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 };
const closeBtnStyle: React.CSSProperties = { background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#667085', display: 'flex', alignItems: 'center' };
const cancelBtnStyle: React.CSSProperties = { padding: '8px 16px', border: '1px solid #EAECF0', borderRadius: 6, background: '#fff', color: '#344054', fontSize: 14, fontWeight: 500, cursor: 'pointer' };
const deleteBtnStyle: React.CSSProperties = { padding: '8px 16px', border: 'none', borderRadius: 6, background: '#B42318', color: '#fff', fontSize: 14, fontWeight: 500, cursor: 'pointer' };
