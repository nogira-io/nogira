import { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ChevronLeft, ChevronRight, ListTodo, GripVertical, Expand, Settings, Download } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import ActivityDetailModal from '../components/ActivityDetailModal';

type Activity = {
  id: string;
  key: string;
  summary: string;
  rank?: string | null;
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

type FieldDefinition = {
  id: string;
  key: string;
  name: string;
  type: string;
  isSystem: boolean;
};

export default function ActivityList() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [limit] = useState(50); // Changed from 20 to 50
  const [hasScheme, setHasScheme] = useState(true);
  const [highlightedActivityId, setHighlightedActivityId] = useState<string | null>(null);
  const [highlightHandled, setHighlightHandled] = useState(false);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [selectedActivities, setSelectedActivities] = useState<Set<string>>(new Set());
  const [draggedActivityId, setDraggedActivityId] = useState<string | null>(null);
  const [availableFields, setAvailableFields] = useState<FieldDefinition[]>([]);
  const [selectedFields, setSelectedFields] = useState<string[]>([]);
  const [columnOrder, setColumnOrder] = useState<string[]>([]);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [expandedActivityId, setExpandedActivityId] = useState<string | null>(null);

  useEffect(() => {
    if (workspaceId) {
      fetchActivities();
      fetchPreferences();
      fetchFieldScheme();
    }
  }, [workspaceId, offset]);

  // Handle highlight parameter
  useEffect(() => {
    const highlightId = searchParams.get('highlight');
    
    if (highlightId && !highlightHandled) {
      setHighlightedActivityId(highlightId);
      setHighlightHandled(true);
      
      setTimeout(() => {
        setSearchParams({});
      }, 500);
    }
  }, [searchParams, highlightHandled, setSearchParams]);

  useEffect(() => {
    if (highlightedActivityId) {
      const timeout = setTimeout(() => {
        setHighlightedActivityId(null);
      }, 10000);
      
      return () => clearTimeout(timeout);
    }
  }, [highlightedActivityId]);

  const fetchActivities = async () => {
    console.log('=== ActivityList fetchActivities called ===');
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      console.log('Fetching schemes...');
      
      const schemesRes = await fetch(`${base}/api/workspaces/${workspaceId}/schemes`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (schemesRes.ok) {
        const schemesData = await schemesRes.json();
        setHasScheme(!!schemesData.screenScheme);
        console.log('Schemes response:', schemesData);
      }

      console.log('Fetching activities...');
      const response = await fetch(`${base}/api/workspaces/${workspaceId}/activities?limit=${limit}&offset=${offset}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Failed to fetch activities');
      
      const data = await response.json();
      console.log('Activities response:', data);
      setActivities(data.activities || []);
      setTotal(data.total || 0);
    } catch (error) {
      console.error('Failed to fetch activities:', error);
    } finally {
      console.log('Setting loading to false');
      setLoading(false);
    }
  };

  const fetchPreferences = async () => {
    try {
      const token = localStorage.getItem('token');
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      
      const response = await fetch(`${base}/api/workspaces/${workspaceId}/preferences`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const prefs = await response.json();
        if (prefs.activities_column_order) {
          setColumnOrder(prefs.activities_column_order);
        }
        if (prefs.activities_field_selection) {
          setSelectedFields(prefs.activities_field_selection);
        }
      }
    } catch (error) {
      console.error('Failed to fetch preferences:', error);
    }
  };

  const fetchFieldScheme = async () => {
    try {
      const token = localStorage.getItem('token');
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      
      const response = await fetch(`${base}/api/workspaces/${workspaceId}/field-scheme`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setAvailableFields(data.fields || []);
        
        // Set default selected fields if none exist
        if (!selectedFields.length && data.fields) {
          const defaultFields = ['Type', 'Key', 'Summary', 'Reporter', 'Assignee', 'Status', 'Updated'];
          const fieldKeys = data.fields.map((f: FieldDefinition) => f.key);
          setSelectedFields(defaultFields.filter(f => fieldKeys.includes(f) || ['Type', 'Key', 'Summary', 'Reporter', 'Assignee', 'Status', 'Updated'].includes(f)));
        }
      }
    } catch (error) {
      console.error('Failed to fetch field scheme:', error);
    }
  };

  const savePreferences = async (preferenceType: string, preferenceValue: any) => {
    try {
      const token = localStorage.getItem('token');
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      
      await fetch(`${base}/api/workspaces/${workspaceId}/preferences`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ preferenceType, preferenceValue }),
      });
    } catch (error) {
      console.error('Failed to save preferences:', error);
    }
  };

  const handleDragStart = (e: React.DragEvent, activityId: string) => {
    setDraggedActivityId(activityId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e: React.DragEvent, targetActivityId: string) => {
    e.preventDefault();
    
    if (!draggedActivityId || draggedActivityId === targetActivityId) {
      setDraggedActivityId(null);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      
      // Find target activity index
      const targetIndex = activities.findIndex(a => a.id === targetActivityId);
      const draggedIndex = activities.findIndex(a => a.id === draggedActivityId);
      
      if (targetIndex === -1 || draggedIndex === -1) {
        setDraggedActivityId(null);
        return;
      }

      // Optimistically update UI immediately
      const newActivities = [...activities];
      const [draggedItem] = newActivities.splice(draggedIndex, 1);
      newActivities.splice(targetIndex, 0, draggedItem);
      
      // Update state immediately for responsive UI
      setActivities(newActivities);
      setDraggedActivityId(null);

      // Send new order to backend - backend will calculate ranks
      await fetch(`${base}/api/activities/reorder-bulk`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          activityIds: newActivities.map(a => a.id),
          workspaceId: workspaceId,
        }),
      });

      // Refresh activities to get updated ranks from server
      await fetchActivities();
    } catch (error) {
      console.error('Failed to reorder activities:', error);
      // Revert on error by refreshing
      await fetchActivities();
      setDraggedActivityId(null);
    }
  };

  const handleExportCSV = async (all: boolean = false) => {
    try {
      const token = localStorage.getItem('token');
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      
      const response = await fetch(`${base}/api/workspaces/${workspaceId}/activities/export?format=csv&all=${all}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `activities-${workspaceId}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (error) {
      console.error('Failed to export CSV:', error);
    }
  };

  const toggleActivitySelection = (activityId: string) => {
    const newSelection = new Set(selectedActivities);
    if (newSelection.has(activityId)) {
      newSelection.delete(activityId);
    } else {
      newSelection.add(activityId);
    }
    setSelectedActivities(newSelection);
  };

  const handleFieldSelectionSave = (fields: string[]) => {
    setSelectedFields(fields);
    savePreferences('activities_field_selection', fields);
    setShowSettingsModal(false);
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

  // Default columns if none selected
  const defaultColumns = ['Type', 'Key', 'Summary', 'Reporter', 'Assignee', 'Status', 'Updated'];
  const displayColumns = selectedFields.length > 0 ? selectedFields : defaultColumns;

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
      {/* Header with actions */}
      <div style={headerStyle}>
        <h2 style={{ fontSize: 20, fontWeight: 600, margin: 0 }}>
          Activities
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* CSV Export */}
          <button
            onClick={() => handleExportCSV(false)}
            style={actionButtonStyle}
            title="Export current page to CSV"
          >
            <Download size={16} />
            <span>Export</span>
          </button>
          <button
            onClick={() => handleExportCSV(true)}
            style={actionButtonStyle}
            title="Export all activities to CSV"
          >
            <Download size={16} />
            <span>Export All</span>
          </button>
          {/* Settings */}
          <button
            onClick={() => setShowSettingsModal(true)}
            style={actionButtonStyle}
            title="Configure columns and fields"
          >
            <Settings size={16} />
          </button>
          {/* Pagination */}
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
      </div>

      {/* Table */}
      <div style={tableContainerStyle}>
        <table style={tableStyle}>
          <thead>
            <tr style={tableHeaderRowStyle}>
              {/* Drag handle column */}
              <th style={{ ...tableHeaderStyle, width: 24, padding: '12px 8px' }}></th>
              {/* Checkbox column for bulk selection */}
              <th style={{ ...tableHeaderStyle, width: 40, padding: '12px 8px' }}>
                <input
                  type="checkbox"
                  checked={selectedActivities.size === activities.length && activities.length > 0}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedActivities(new Set(activities.map(a => a.id)));
                    } else {
                      setSelectedActivities(new Set());
                    }
                  }}
                  style={{ cursor: 'pointer' }}
                />
              </th>
              {/* Dynamic columns */}
              {displayColumns.map((col) => (
                <th key={col} style={tableHeaderStyle}>{col}</th>
              ))}
              {/* Expand column */}
              <th style={{ ...tableHeaderStyle, width: 40, padding: '12px 8px' }}></th>
            </tr>
          </thead>
          <tbody>
            {activities.map((activity, index) => {
              const isHighlighted = highlightedActivityId === activity.id;
              const isSelected = selectedActivities.has(activity.id);
              const isDragging = draggedActivityId === activity.id;
              
              return (
                <tr 
                  key={activity.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, activity.id)}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, activity.id)}
                  style={{
                    ...tableRowStyle,
                    ...(isHighlighted ? {
                      background: '#FEF3C7',
                      transition: 'background 0.3s ease-out'
                    } : {}),
                    ...(isDragging ? {
                      opacity: 0.5,
                    } : {}),
                    ...(isSelected ? {
                      background: '#EFF6FF',
                    } : {}),
                    cursor: 'pointer'
                  }}
                  ref={(el) => {
                    if (el && isHighlighted) {
                      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                  }}
                >
                  {/* Drag handle */}
                  <td 
                    style={{ ...tableCellStyle, width: 24, padding: '12px 8px', cursor: 'grab' }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <GripVertical size={16} style={{ color: '#D0D5DD' }} />
                  </td>
                  {/* Checkbox */}
                  <td 
                    style={{ ...tableCellStyle, width: 40, padding: '12px 8px' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleActivitySelection(activity.id);
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleActivitySelection(activity.id)}
                      style={{ cursor: 'pointer' }}
                    />
                  </td>
                  {/* Dynamic columns */}
                  {displayColumns.map((col) => {
                    let cellContent: React.ReactNode = null;
                    
                    switch (col) {
                      case 'Type':
                        cellContent = (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            {renderIcon(activity.activityType.icon, activity.activityType.color)}
                            <span style={{ fontSize: 13, fontWeight: 500 }}>
                              {activity.activityType.name}
                            </span>
                          </div>
                        );
                        break;
                      case 'Key':
                        cellContent = (
                          <span style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>
                            {activity.key}
                          </span>
                        );
                        break;
                      case 'Summary':
                        cellContent = (
                          <span style={{ fontSize: 13, color: '#344054' }}>
                            {activity.summary}
                          </span>
                        );
                        break;
                      case 'Reporter':
                        cellContent = (
                          <div style={userBadgeStyle}>
                            <div style={avatarStyle}>
                              {(activity.reporter.fullName || activity.reporter.email).charAt(0).toUpperCase()}
                            </div>
                            <span style={{ fontSize: 12 }}>
                              {activity.reporter.fullName || activity.reporter.email}
                            </span>
                          </div>
                        );
                        break;
                      case 'Assignee':
                        cellContent = activity.assignee ? (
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
                        );
                        break;
                      case 'Status':
                        cellContent = (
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
                        );
                        break;
                      case 'Updated':
                        cellContent = (
                          <span style={{ fontSize: 12, color: '#667085' }}>
                            {formatDate(activity.updatedAt)}
                          </span>
                        );
                        break;
                      default:
                        cellContent = <span style={{ fontSize: 12, color: '#667085' }}>-</span>;
                    }
                    
                    return (
                      <td 
                        key={col} 
                        style={tableCellStyle}
                        onClick={() => setSelectedActivityId(activity.id)}
                      >
                        {cellContent}
                      </td>
                    );
                  })}
                  {/* Expand icon */}
                  <td 
                    style={{ ...tableCellStyle, width: 40, padding: '12px 8px' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpandedActivityId(activity.id);
                      setSelectedActivityId(activity.id);
                    }}
                  >
                    <Expand size={16} style={{ color: '#667085', cursor: 'pointer' }} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Activity Detail Modal */}
      {(selectedActivityId || expandedActivityId) && (
        <ActivityDetailModal
          activityId={selectedActivityId || expandedActivityId || ''}
          onClose={() => {
            setSelectedActivityId(null);
            setExpandedActivityId(null);
          }}
          onExpand={(key: string) => navigate(`/browse/${key}`)}
        />
      )}

      {/* Settings Modal */}
      {showSettingsModal && (
        <FieldSettingsModal
          availableFields={availableFields}
          selectedFields={selectedFields}
          onSave={handleFieldSelectionSave}
          onClose={() => setShowSettingsModal(false)}
        />
      )}
    </div>
  );
}

// Field Settings Modal Component
function FieldSettingsModal({ 
  availableFields, 
  selectedFields, 
  onSave, 
  onClose 
}: { 
  availableFields: FieldDefinition[];
  selectedFields: string[];
  onSave: (fields: string[]) => void;
  onClose: () => void;
}) {
  const [localSelectedFields, setLocalSelectedFields] = useState<string[]>(selectedFields);

  const defaultFields = ['Type', 'Key', 'Summary', 'Reporter', 'Assignee', 'Status', 'Updated'];
  const allFields = [...defaultFields, ...availableFields.map(f => f.name)];

  const toggleField = (field: string) => {
    if (localSelectedFields.includes(field)) {
      setLocalSelectedFields(localSelectedFields.filter(f => f !== field));
    } else {
      setLocalSelectedFields([...localSelectedFields, field]);
    }
  };

  return (
    <div style={modalOverlayStyle} onClick={onClose}>
      <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Configure Columns</h3>
        <p style={{ fontSize: 13, color: '#667085', marginBottom: 20 }}>
          Select which columns to display in the activities table
        </p>
        <div style={{ maxHeight: 400, overflowY: 'auto', marginBottom: 20 }}>
          {allFields.map((field) => (
            <label
              key={field}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '8px 0',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={localSelectedFields.includes(field)}
                onChange={() => toggleField(field)}
              />
              <span style={{ fontSize: 14 }}>{field}</span>
            </label>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={secondaryButtonStyle}>
            Cancel
          </button>
          <button onClick={() => onSave(localSelectedFields)} style={primaryButtonStyle}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

const containerStyle: React.CSSProperties = { padding: '24px 32px' };
const headerStyle: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 };
const paginationStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 16 };
const paginationBtnStyle: React.CSSProperties = { padding: '6px 8px', background: '#fff', border: '1px solid #EAECF0', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center' };
const actionButtonStyle: React.CSSProperties = { padding: '8px 12px', background: '#fff', border: '1px solid #EAECF0', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#344054' };
const emptyStateStyle: React.CSSProperties = { textAlign: 'center', padding: 60, display: 'flex', flexDirection: 'column', alignItems: 'center' };
const configureBtnStyle: React.CSSProperties = { padding: '10px 20px', background: '#111827', color: '#fff', border: 'none', borderRadius: 6, fontSize: 14, fontWeight: 500, cursor: 'pointer' };
const tableContainerStyle: React.CSSProperties = { background: '#fff', border: '1px solid #EAECF0', borderRadius: 8, overflowX: 'auto', overflowY: 'visible' };
const tableStyle: React.CSSProperties = { width: '100%', borderCollapse: 'collapse', minWidth: '100%' };
const tableHeaderRowStyle: React.CSSProperties = { background: '#F9FAFB', borderBottom: '1px solid #EAECF0' };
const tableHeaderStyle: React.CSSProperties = { padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#667085', textTransform: 'uppercase' };
const tableRowStyle: React.CSSProperties = { borderBottom: '1px solid #EAECF0', cursor: 'pointer' };
const tableCellStyle: React.CSSProperties = { padding: '12px 16px' };
const userBadgeStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 8 };
const avatarStyle: React.CSSProperties = { width: 24, height: 24, borderRadius: '50%', background: '#667085', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 600 };
const statusBadgeStyle: React.CSSProperties = { display: 'inline-block', padding: '4px 10px', borderRadius: 12, fontSize: 12, fontWeight: 500 };
const modalOverlayStyle: React.CSSProperties = { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0, 0, 0, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 };
const modalStyle: React.CSSProperties = { background: '#fff', borderRadius: 8, padding: 24, minWidth: 400, maxWidth: 600, maxHeight: '80vh', overflow: 'auto', boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)' };
const primaryButtonStyle: React.CSSProperties = { padding: '8px 16px', background: '#111827', color: '#fff', border: 'none', borderRadius: 6, fontSize: 14, fontWeight: 500, cursor: 'pointer' };
const secondaryButtonStyle: React.CSSProperties = { padding: '8px 16px', background: '#fff', color: '#344054', border: '1px solid #EAECF0', borderRadius: 6, fontSize: 14, fontWeight: 500, cursor: 'pointer' };