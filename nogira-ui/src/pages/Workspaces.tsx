import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, FolderCode, FolderGit2, FolderRoot, FolderDot, FolderClock } from 'lucide-react';

// Helper function to get workspace type icon
const getWorkspaceIcon = (type: string) => {
  switch (type) {
    case 'DEVELOPMENT':
      return <FolderCode size={16} />;
    case 'PROGRAM':
      return <FolderGit2 size={16} />;
    case 'PORTFOLIO':
      return <FolderRoot size={16} />;
    case 'CUSTOM':
      return <FolderDot size={16} />;
    case 'SERVICE_DESK':
      return <FolderClock size={16} />;
    default:
      return <FolderCode size={16} />;
  }
};

type Workspace = {
  id: string;
  name: string;
  slug: string;
  type: string;
  path: string;
  description?: string;
  parentId?: string;
  parent?: { id: string; name: string };
  children?: Array<{ id: string; name: string }>;
  administrator?: { id: string; fullName: string };
  createdAt: string;
};

export default function Workspaces() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  const fetchWorkspaces = async () => {
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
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

  const formatType = (type: string): string => {
    const map: Record<string, string> = {
      PORTFOLIO: 'Portfolio',
      PROGRAM: 'Program',
      DEVELOPMENT: 'Development',
      SERVICE_DESK: 'Service Management',
      CUSTOM: 'Custom',
    };
    return map[type] || type;
  };

  if (loading) {
    return <div style={{ padding: 20 }}>Loading workspaces...</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600 }}>Workspaces</h2>
      </div>

      {workspaces.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#667085' }}>
          No workspaces found.
        </div>
      ) : (
        <div style={tableContainerStyle}>
          <table style={tableStyle}>
            <thead>
              <tr style={headerRowStyle}>
                <th style={{ ...headerCellStyle, width: 40 }}>Type</th>
                <th style={headerCellStyle}>Name</th>
                <th style={headerCellStyle}>Key</th>
                <th style={headerCellStyle}>Administrator</th>
                <th style={headerCellStyle}>Description</th>
                <th style={headerCellStyle}>Parent Workspace</th>
                <th style={headerCellStyle}>Child Workspaces</th>
              </tr>
            </thead>
            <tbody>
              {workspaces.map((workspace) => (
                <tr key={workspace.id} style={rowStyle}>
                  <td style={{ ...cellStyle, textAlign: 'center' }}>
                    {getWorkspaceIcon(workspace.type)}
                  </td>
                  <td style={cellStyle}>
                    <Link 
                      to={`/workspaces/${workspace.id}/activities`}
                      style={linkStyle}
                    >
                      {workspace.name}
                      <ExternalLink size={12} style={{ marginLeft: 4, opacity: 0.7 }} />
                    </Link>
                  </td>
                  <td style={cellStyle}>
                    <span style={keyBadgeStyle}>{workspace.slug}</span>
                  </td>
                  <td style={cellStyle}>
                    {workspace.administrator?.fullName || 'N/A'}
                  </td>
                  <td style={cellStyle}>
                    {workspace.description || 'No description'}
                  </td>
                  <td style={cellStyle}>
                    {workspace.parent ? (
                      <Link 
                        to={`/workspaces/${workspace.parent.id}/activities`}
                        style={linkStyle}
                      >
                        {workspace.parent.name}
                        <ExternalLink size={12} style={{ marginLeft: 4, opacity: 0.7 }} />
                      </Link>
                    ) : (
                      'None'
                    )}
                  </td>
                  <td style={cellStyle}>
                    {workspace.children && workspace.children.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {workspace.children.map((child) => (
                          <Link 
                            key={child.id}
                            to={`/workspaces/${child.id}/activities`}
                            style={{ ...linkStyle, fontSize: 12 }}
                          >
                            {child.name}
                            <ExternalLink size={10} style={{ marginLeft: 4, opacity: 0.7 }} />
                          </Link>
                        ))}
                      </div>
                    ) : (
                      'None'
                    )}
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

const linkStyle: React.CSSProperties = {
  color: '#3B82F6',
  textDecoration: 'none',
  fontWeight: 500,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
};

const linkStyleHover: React.CSSProperties = {
  ...linkStyle,
  textDecoration: 'underline',
};

