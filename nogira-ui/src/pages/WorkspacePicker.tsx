import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

type Workspace = { id: string; name: string; slug: string };

export default function WorkspacePicker() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4001';
    fetch(`${base}/api/workspaces`, { credentials: 'include' })
      .then(r => r.json())
      .then((data) => setWorkspaces(data || []))
      .catch(() => setWorkspaces([]));
  }, []);

  return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 12 }}>Workspaces</h2>
      <div style={{ display: 'grid', gap: 8 }}>
        {workspaces.map(w => (
          <button key={w.id} onClick={() => navigate(`/workspaces/${w.id}/board`)} style={item}>
            {w.name}
          </button>
        ))}
      </div>
    </div>
  );
}

const item: React.CSSProperties = {
  textAlign: 'left',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  padding: '10px 12px',
  background: '#fff',
  color: '#344054',
  fontSize: 14
};


