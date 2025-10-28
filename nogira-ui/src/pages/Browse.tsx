import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Paperclip, GitBranch } from 'lucide-react';
import WorkflowModal from '../components/WorkflowModal';
import ActivityFieldRenderer from '../components/ActivityFieldRenderer';

interface ActivityDetails {
  id: string;
  key: string;
  summary: string;
  description: string | null;
  activityType: {
    id: string;
    name: string;
    icon?: string;
    color?: string;
  };
  currentStatus: {
    id: string;
    name: string;
    color?: string;
    category: string;
  };
  flow: {
    id: string;
    name: string;
    currentVersion: number;
    nodes?: any[];
    transitions?: any[];
  } | null;
  fields: Array<{
    fieldId: string;
    fieldName: string;
    fieldKey: string;
    value: any;
    isEditable: boolean;
    isSystem: boolean;
    fieldType: string;
    required: boolean;
    options?: Array<{ id: string; label: string; color?: string; }>;
    settings?: any;
    uiHint?: string;
  }>;
  comments: Array<{
    id: string;
    text: string;
    author: { id: string; email: string; fullName?: string };
    createdAt: string;
    updatedAt: string;
  }>;
  reporter: { id: string; email: string; fullName?: string };
  assignee: { id: string; email: string; fullName?: string } | null;
  createdAt: string;
  updatedAt: string;
}

export default function Browse() {
  const { key } = useParams<{ key: string }>();
  const navigate = useNavigate();
  const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
  const [loading, setLoading] = useState(true);
  const [activity, setActivity] = useState<ActivityDetails | null>(null);
  const [activityId, setActivityId] = useState<string | null>(null);
  const [users, setUsers] = useState<Array<{ id: string; email: string; fullName?: string }>>([]);
  const [showWorkflow, setShowWorkflow] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string>('');
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<any>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (key) {
      fetchActivityByKey();
    }
  }, [key]);

  const fetchActivityByKey = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      // First, get activity ID from key by searching workspace activities
      const response = await fetch(`${base}/api/workspaces`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.ok) {
        const workspaces = await response.json();
        
        // Find the activity by iterating through workspaces
        for (const workspace of workspaces) {
          const activitiesRes = await fetch(`${base}/api/workspaces/${workspace.id}/activities?limit=1000`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          
          if (activitiesRes.ok) {
            const data = await activitiesRes.json();
            // Check if data is an array or has activities property
            const activities = Array.isArray(data) ? data : (data.activities || []);
            const foundActivity = activities.find((a: any) => a.key === key);
            
            if (foundActivity) {
              setActivityId(foundActivity.id);
              fetchActivityDetails(foundActivity.id);
              break;
            }
          }
        }
      }
    } catch (error) {
      console.error('Failed to fetch activity:', error);
      setLoading(false);
    }
  };

  const fetchActivityDetails = async (id: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/activities/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setActivity(data);
      } else {
        console.error('Failed to fetch activity details');
      }

      // Fetch users for user picker fields
      const usersRes = await fetch(`${base}/api/system/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setUsers(usersData);
      }
    } catch (error) {
      console.error('Failed to fetch activity details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDescriptionChange = (value: string) => {
    if (!activity) return;
    
    setActivity({
      ...activity,
      description: value
    });

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(async () => {
      try {
        setSaveStatus('Saving...');
        const token = localStorage.getItem('token');
        const response = await fetch(`${base}/api/activities/${activityId}`, {
          method: 'PATCH',
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ description: value })
        });

        if (response.ok) {
          setSaveStatus('Saved');
          setTimeout(() => setSaveStatus(''), 2000);
        }
      } catch (error) {
        console.error('Failed to save description:', error);
        setSaveStatus('Error');
        setTimeout(() => setSaveStatus(''), 2000);
      }
    }, 500);
  };

  const handleFieldClick = (fieldId: string, currentValue: any) => {
    setEditingField(fieldId);
    setEditValue(currentValue || '');
  };

  const handleFieldChange = (fieldId: string, value: any) => {
    if (!activity) return;

    setEditValue(value);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(async () => {
      try {
        setSaveStatus('Saving...');
        const token = localStorage.getItem('token');
        const response = await fetch(`${base}/api/activities/${activityId}`, {
          method: 'PATCH',
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            fieldUpdates: {
              [fieldId]: value
            }
          })
        });

        if (response.ok) {
          setSaveStatus('Saved');
          setTimeout(() => setSaveStatus(''), 2000);
          setEditingField(null);
        }
      } catch (error) {
        console.error('Failed to save field:', error);
        setSaveStatus('Error');
        setTimeout(() => setSaveStatus(''), 2000);
      }
    }, 500);
  };

  if (loading) {
    return (
      <div style={containerStyle}>
        <div style={loadingStyle}>
          <div style={spinnerStyle}></div>
          <p>Loading activity...</p>
        </div>
      </div>
    );
  }

  if (!activity) {
    return (
      <div style={containerStyle}>
        <div style={emptyStyle}>
          <h2>Activity not found</h2>
          <button onClick={() => navigate(-1)} style={backButtonStyle}>
            Go back
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div style={containerStyle}>
        {/* Header */}
        <div style={headerStyle}>
          <button onClick={() => navigate(-1)} style={backButtonStyle}>
            <ChevronLeft size={20} />
            Back
          </button>
          <h1 style={titleStyle}>
            {activity.key} - {activity.summary}
            {saveStatus && (
              <span style={{ fontSize: 14, color: saveStatus === 'Saved' ? '#10B981' : saveStatus === 'Saving...' ? '#667085' : '#EF4444', marginLeft: 12, fontWeight: 400 }}>
                {saveStatus}
              </span>
            )}
          </h1>
        </div>

        {/* Content */}
        <div style={contentStyle}>
          {/* Row: Two Columns */}
          <div style={rowStyle}>
            {/* Column 1 (66%) - Description, Attachments, Comments */}
            <div style={column1Style}>
              {/* Description */}
              <div style={sectionStyle}>
                <label style={labelStyle}>Description</label>
                {isEditingDescription ? (
                  <textarea
                    value={activity.description || ''}
                    onChange={(e) => handleDescriptionChange(e.target.value)}
                    style={{
                      ...descriptionStyle,
                      minHeight: 100,
                      border: '1px solid #EAECF0',
                      background: '#fff',
                      resize: 'vertical'
                    }}
                    placeholder="Enter description..."
                    onBlur={() => setIsEditingDescription(false)}
                  />
                ) : (
                  <div
                    onClick={() => setIsEditingDescription(true)}
                    style={{
                      ...descriptionStyle,
                      minHeight: 100,
                      border: '1px solid #EAECF0',
                      background: activity.description ? '#F9FAFB' : '#fff',
                      cursor: 'pointer',
                      color: activity.description ? '#344054' : '#98A2B3'
                    }}
                  >
                    {activity.description || 'Click to add description...'}
                  </div>
                )}
              </div>

              {/* Attachments */}
              <div style={sectionStyle}>
                <label style={labelStyle}>Attachments</label>
                <div style={placeholderStyle}>
                  <Paperclip size={48} style={{ color: '#D0D5DD', marginBottom: 8 }} />
                  <p style={{ fontSize: 13, color: '#667085' }}>No attachments yet</p>
                </div>
              </div>

              {/* Comments */}
              <div style={sectionStyle}>
                <label style={labelStyle}>Comments</label>
                {activity.comments && activity.comments.length > 0 ? (
                  <div style={commentsListStyle}>
                    {activity.comments.map((comment) => (
                      <div key={comment.id} style={commentItemStyle}>
                        <div style={commentHeaderStyle}>
                          <strong>{comment.author.fullName || comment.author.email}</strong>
                          <span style={{ fontSize: 12, color: '#667085' }}>
                            {new Date(comment.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p style={{ fontSize: 14, color: '#344054', marginTop: 4 }}>
                          {comment.text}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={placeholderStyle}>
                    <p style={{ fontSize: 13, color: '#667085' }}>No comments yet</p>
                  </div>
                )}
              </div>
            </div>

            {/* Column 2 (33%) - Workflow, Details */}
            <div style={column2Style}>
              {/* Workflow - Moved to Top */}
              {activity.flow && (
                <div style={sectionStyle}>
                  <label style={labelStyle}>Workflow</label>
                  <div style={flowSectionStyle}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{
                        ...statusBadgeStyle,
                        background: activity.currentStatus.color || '#E5E7EB'
                      }}>
                        {activity.currentStatus.name}
                      </div>
                    </div>
                    <button 
                      onClick={() => setShowWorkflow(true)}
                      style={workflowButtonStyle}
                    >
                      <GitBranch size={16} style={{ marginRight: 4 }} />
                      View Flow
                    </button>
                  </div>
                </div>
              )}

              {/* Details */}
              <div style={sectionStyle}>
                <label style={labelStyle}>
                  Details
                  {saveStatus && (
                    <span style={{ fontSize: 12, color: saveStatus === 'Saved' ? '#10B981' : '#EF4444', marginLeft: 8 }}>
                      {saveStatus}
                    </span>
                  )}
                </label>
                <div style={fieldsListStyle}>
                  {activity.fields
                    .filter(field => field.fieldName !== 'Summary' && field.fieldName !== 'Description')
                    .map((field) => (
                      <div key={field.fieldId} style={fieldItemStyle}>
                      <div style={fieldNameStyle}>{field.fieldName}</div>
                      <div style={fieldValueStyle}>
                        <ActivityFieldRenderer
                          field={field}
                          editingField={editingField}
                          editValue={editValue}
                          users={users}
                          onChange={(value) => setEditValue(value)}
                          onBlur={() => {
                            if (editValue !== null) {
                              handleFieldChange(field.fieldId, editValue);
                            }
                            setEditingField(null);
                            setEditValue(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              if (editValue !== null) {
                                handleFieldChange(field.fieldId, editValue);
                              }
                              setEditingField(null);
                              setEditValue(null);
                            }
                          }}
                          onStartEdit={(fieldId, currentValue) => {
                            setEditingField(fieldId);
                            setEditValue(currentValue);
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Workflow Modal */}
      {showWorkflow && activity.flow && (
        <WorkflowModal
          flowId={activity.flow.id}
          currentStatus={activity.currentStatus}
          flowNodes={activity.flow.nodes}
          flowTransitions={activity.flow.transitions}
          flowName={activity.flow.name}
          flowVersion={activity.flow.currentVersion}
          flowStatus="PUBLISHED"
          activityKey={activity.key}
          onClose={() => setShowWorkflow(false)}
        />
      )}
    </>
  );
}

const containerStyle: React.CSSProperties = {
  padding: '24px 32px',
  maxWidth: 1400,
  margin: '0 auto'
};

const headerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 16,
  marginBottom: 32
};

const backButtonStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '8px 16px',
  background: '#fff',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  fontSize: 14,
  color: '#344054',
  cursor: 'pointer'
};

const titleStyle: React.CSSProperties = {
  fontSize: 24,
  fontWeight: 600,
  color: '#111827',
  margin: 0
};

const contentStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 24
};

const rowStyle: React.CSSProperties = {
  display: 'flex',
  gap: 24,
  alignItems: 'flex-start'
};

const column1Style: React.CSSProperties = {
  flex: '0 0 66.666%'
};

const column2Style: React.CSSProperties = {
  flex: '0 0 33.333%'
};

const sectionStyle: React.CSSProperties = {
  marginBottom: 24
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 13,
  fontWeight: 500,
  color: '#344054',
  marginBottom: 8
};

const descriptionStyle: React.CSSProperties = {
  padding: 16,
  background: '#F9FAFB',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  minHeight: 150,
  fontSize: 14,
  color: '#344054',
  whiteSpace: 'pre-wrap',
  lineHeight: 1.6
};

const placeholderStyle: React.CSSProperties = {
  padding: 40,
  background: '#F9FAFB',
  border: '1px dashed #D0D5DD',
  borderRadius: 6,
  textAlign: 'center'
};

const fieldsListStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 8
};

const fieldItemStyle: React.CSSProperties = {
  padding: 12,
  background: '#F9FAFB',
  border: '1px solid #EAECF0',
  borderRadius: 6
};

const fieldNameStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 500,
  color: '#667085',
  marginBottom: 4
};

const fieldValueStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 500,
  color: '#111827'
};

const flowSectionStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  padding: 16,
  background: '#F9FAFB',
  border: '1px solid #EAECF0',
  borderRadius: 6
};

const statusBadgeStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '6px 12px',
  borderRadius: 6,
  fontSize: 12,
  fontWeight: 500,
  color: '#fff'
};

const workflowButtonStyle: React.CSSProperties = {
  padding: '8px 16px',
  background: '#000',
  color: '#fff',
  border: 'none',
  borderRadius: 6,
  fontSize: 13,
  cursor: 'pointer'
};

const commentsListStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 12
};

const commentItemStyle: React.CSSProperties = {
  padding: 16,
  background: '#F9FAFB',
  border: '1px solid #EAECF0',
  borderRadius: 6
};

const commentHeaderStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  fontSize: 12
};

const loadingStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 100,
  gap: 16
};

const spinnerStyle: React.CSSProperties = {
  width: 40,
  height: 40,
  border: '4px solid #E5E7EB',
  borderTop: '4px solid #000',
  borderRadius: '50%',
  animation: 'spin 1s linear infinite'
};

const emptyStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 100,
  gap: 16
};

