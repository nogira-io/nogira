import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Kanban } from 'lucide-react';

export default function Board() {
  const { id } = useParams();
  const [workspaceName, setWorkspaceName] = useState<string>('');
  const base = (window as any)._env_?.REACT_APP_API_BASE_URL;

  useEffect(() => {
    if (id) {
      const token = localStorage.getItem('token');
      fetch(`${base}/api/workspaces/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(r => r.json())
        .then(data => setWorkspaceName(data.name || ''))
        .catch(() => setWorkspaceName(''));
    }
  }, [id]);

  return (
    <div style={containerStyle}>
      <div style={contentStyle}>
        <Kanban size={48} style={{ color: '#F59E0B', marginBottom: 16 }} />
        <h2 style={titleStyle}>Coming Soon</h2>
        <p style={descriptionStyle}>
          Kanban boards for {workspaceName || 'this workspace'} are coming soon. 
          Visualize your workflow with customizable columns, card details, and drag-and-drop functionality.
        </p>
      </div>
    </div>
  );
}

const containerStyle: React.CSSProperties = {
  padding: '24px 32px'
};

const contentStyle: React.CSSProperties = {
  maxWidth: 600,
  margin: '0 auto',
  textAlign: 'center',
  padding: 60,
  background: '#FEF3C7',
  border: '1px solid #F59E0B',
  borderRadius: 12
};

const titleStyle: React.CSSProperties = {
  fontSize: 24,
  fontWeight: 600,
  marginBottom: 12,
  color: '#111827'
};

const descriptionStyle: React.CSSProperties = {
  fontSize: 14,
  lineHeight: 1.6,
  color: '#344054'
};


