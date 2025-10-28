import { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ChevronLeft, ChevronRight, ListTodo } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import ActivityDetailModal from '../components/ActivityDetailModal';

type Activity = {
  id: string;
  key: string;
  summary: string;
  activityType: {
    key: string;
    name: string;
    icon?: string;
    color?: string;
  };
  currentStatus: {
    key: string;
    name: string;
    color?: string;
    category: string;
  };
  reporter: {
    id: string;
    email: string;
    fullName?: string;
  };
  assignee?: {
    id: string;
    email: string;
    fullName?: string;
  } | null;
  updatedAt: string;
};

export default function ActivityList() {
  const { id: workspaceId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [limit] = useState(20);
  const [hasScheme, setHasScheme] = useState(true);
  const [highlightedActivityId, setHighlightedActivityId] = useState<string | null>(null);
  const [highlightHandled, setHighlightHandled] = useState(false);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);

  useEffect(() => {
    if (workspaceId) {
      fetchActivities();
    }
  }, [workspaceId, offset]);

  // Handle highlight parameter - only run once on mount if highlight param exists
  useEffect(() => {
    const highlightId = searchParams.get('highlight');
    
    if (highlightId && !highlightHandled) {
      setHighlightedActivityId(highlightId);
      setHighlightHandled(true);
      
      // Clear URL parameter after a short delay
      setTimeout(() => {
        setSearchParams({});
      }, 500);
    }
  }, [searchParams, highlightHandled, setSearchParams]);

  // Separate effect to handle the fade-out timer
  useEffect(() => {
    if (highlightedActivityId) {
      const timeout = setTimeout(() => {
        setHighlightedActivityId(null);
      }, 10000);
      
      return () => clearTimeout(timeout);
    }
  }, [highlightedActivityId]);

  const fetchActivities = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      
      // Check if workspace has screen scheme configured
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const schemesRes = await fetch(`${base}/api/workspaces/${workspaceId}/schemes`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (schemesRes.ok) {
        const schemesData = await schemesRes.json();
        setHasScheme(!!schemesData.screenScheme);
      }

      // Fetch activities
      const response = await fetch(`${base}/api/workspaces/${workspaceId}/activities?limit=${limit}&offset=${offset}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Failed to fetch activities');
      
      const data = await response.json();
      setActivities(data.activities || []);
      setTotal(data.total || 0);
    } catch (error) {
      console.error('Failed to fetch activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderIcon = (iconName: string | null | undefined, color?: string | null) => {
    if (!iconName) return null;
    const IconComponent = (LucideIcons as any)[iconName];
    if (!IconComponent) return <span>{iconName}</span>;
    return <IconComponent size={16} style={{ color: color || 'currentColor' }} />;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString();
  };

  const handlePrevPage = () => {
    if (offset > 0) {
      setOffset(Math.max(0, offset - limit));
    }
  };

  const handleNextPage = () => {
    if (offset + limit < total) {
      setOffset(offset + limit);
    }
  };

  if (loading) {
    return (
      <div style={containerStyle}>
        <div style={{ textAlign: 'center', padding: 40, color: '#667085' }}>
          Loading activities...
        </div>
      </div>
    );
  }

  if (!hasScheme) {
    return (
      <div style={containerStyle}>
        <div style={emptyStateStyle}>
          <AlertCircle size={48} style={{ color: '#F59E0B', marginBottom: 16 }} />
          <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8, color: '#111827' }}>
            Configure Activity Settings First
          </h3>
          <p style={{ color: '#667085', marginBottom: 16, fontSize: 14 }}>
            This workspace needs a Screen Scheme configured before activities can be created.
          </p>
          <button
            onClick={() => navigate(`/workspaces/${workspaceId}/settings`)}
            style={configureBtnStyle}
          >
            Go to Settings
          </button>
        </div>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div style={containerStyle}>
        <div style={emptyStateStyle}>
          <ListTodo size={48} style={{ color: '#D0D5DD', marginBottom: 16 }} />
          <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8, color: '#111827' }}>
            No activities yet
          </h3>
          <p style={{ color: '#667085', fontSize: 14 }}>
            Create your first activity using the "+ Create" button in the top bar.
          </p>
        </div>
      </div>
    );
  }

  const startIndex = offset + 1;
  const endIndex = Math.min(offset + limit, total);

  return (
    <div style={containerStyle}>
      {/* Header with pagination */}
      <div style={headerStyle}>
        <h2 style={{ fontSize: 20, fontWeight: 600, margin: 0 }}>
          Activities
        </h2>
        <div style={paginationStyle}>
          <span style={{ fontSize: 13, color: '#667085' }}>
            Showing {startIndex} - {endIndex} of {total}
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={handlePrevPage}
              disabled={offset === 0}
              style={{
                ...paginationBtnStyle,
                opacity: offset === 0 ? 0.5 : 1,
                cursor: offset === 0 ? 'not-allowed' : 'pointer',
              }}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={handleNextPage}
              disabled={offset + limit >= total}
              style={{
                ...paginationBtnStyle,
                opacity: offset + limit >= total ? 0.5 : 1,
                cursor: offset + limit >= total ? 'not-allowed' : 'pointer',
              }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div style={tableContainerStyle}>
        <table style={tableStyle}>
          <thead>
            <tr style={tableHeaderRowStyle}>
              <th style={tableHeaderStyle}>Type</th>
              <th style={tableHeaderStyle}>Key</th>
              <th style={tableHeaderStyle}>Summary</th>
              <th style={tableHeaderStyle}>Reporter</th>
              <th style={tableHeaderStyle}>Assignee</th>
              <th style={tableHeaderStyle}>Status</th>
              <th style={tableHeaderStyle}>Updated</th>
            </tr>
          </thead>
          <tbody>
            {activities.map((activity) => {
              const isHighlighted = highlightedActivityId === activity.id;
              
              return (
                <tr 
                  key={activity.id}
                  onClick={() => setSelectedActivityId(activity.id)}
                  style={{
                    ...tableRowStyle,
                    ...(isHighlighted ? {
                      background: '#FEF3C7',
                      transition: 'background 0.3s ease-out'
                    } : {}),
                    cursor: 'pointer'
                  }}
                  ref={(el) => {
                    if (el && isHighlighted) {
                      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                  }}
                >
                <td style={tableCellStyle}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {renderIcon(activity.activityType.icon, activity.activityType.color)}
                    <span style={{ fontSize: 13, fontWeight: 500 }}>
                      {activity.activityType.name}
                    </span>
                  </div>
                </td>
                <td style={tableCellStyle}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>
                    {activity.key}
                  </span>
                </td>
                <td style={tableCellStyle}>
                  <span style={{ fontSize: 13, color: '#344054' }}>
                    {activity.summary}
                  </span>
                </td>
                <td style={tableCellStyle}>
                  <div style={userBadgeStyle}>
                    <div style={avatarStyle}>
                      {(activity.reporter.fullName || activity.reporter.email).charAt(0).toUpperCase()}
                    </div>
                    <span style={{ fontSize: 12 }}>
                      {activity.reporter.fullName || activity.reporter.email}
                    </span>
                  </div>
                </td>
                <td style={tableCellStyle}>
                  {activity.assignee ? (
                    <div style={userBadgeStyle}>
                      <div style={avatarStyle}>
                        {(activity.assignee.fullName || activity.assignee.email).charAt(0).toUpperCase()}
                      </div>
                      <span style={{ fontSize: 12 }}>
                        {activity.assignee.fullName || activity.assignee.email}
                      </span>
                    </div>
                  ) : (
                    <span style={{ fontSize: 12, color: '#667085' }}>Unassigned</span>
                  )}
                </td>
                <td style={tableCellStyle}>
                  <div
                    style={{
                      ...statusBadgeStyle,
                      background: activity.currentStatus.color 
                        ? `${activity.currentStatus.color}20` 
                        : '#F3F4F6',
                      color: activity.currentStatus.color || '#667085',
                      border: `1px solid ${activity.currentStatus.color || '#E5E7EB'}`,
                    }}
                  >
                    {activity.currentStatus.name}
                  </div>
                </td>
                <td style={tableCellStyle}>
                  <span style={{ fontSize: 12, color: '#667085' }}>
                    {formatDate(activity.updatedAt)}
                  </span>
                  </td>
                </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {/* Activity Detail Modal */}
      {selectedActivityId && (
        <ActivityDetailModal
          activityId={selectedActivityId}
          onClose={() => setSelectedActivityId(null)}
          onExpand={(key: string) => navigate(`/browse/${key}`)}
        />
      )}
    </div>
  );
}

const containerStyle: React.CSSProperties = { padding: '24px 32px' };
const headerStyle: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 };
const paginationStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 16 };
const paginationBtnStyle: React.CSSProperties = { padding: '6px 8px', background: '#fff', border: '1px solid #EAECF0', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center' };
const emptyStateStyle: React.CSSProperties = { textAlign: 'center', padding: 60, display: 'flex', flexDirection: 'column', alignItems: 'center' };
const configureBtnStyle: React.CSSProperties = { padding: '10px 20px', background: '#111827', color: '#fff', border: 'none', borderRadius: 6, fontSize: 14, fontWeight: 500, cursor: 'pointer' };
const tableContainerStyle: React.CSSProperties = { background: '#fff', border: '1px solid #EAECF0', borderRadius: 8, overflow: 'hidden' };
const tableStyle: React.CSSProperties = { width: '100%', borderCollapse: 'collapse' };
const tableHeaderRowStyle: React.CSSProperties = { background: '#F9FAFB', borderBottom: '1px solid #EAECF0' };
const tableHeaderStyle: React.CSSProperties = { padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#667085', textTransform: 'uppercase' };
const tableRowStyle: React.CSSProperties = { borderBottom: '1px solid #EAECF0', cursor: 'pointer' };
const tableCellStyle: React.CSSProperties = { padding: '12px 16px' };
const userBadgeStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 8 };
const avatarStyle: React.CSSProperties = { width: 24, height: 24, borderRadius: '50%', background: '#667085', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 600 };
const statusBadgeStyle: React.CSSProperties = { display: 'inline-block', padding: '4px 10px', borderRadius: 12, fontSize: 12, fontWeight: 500 };

