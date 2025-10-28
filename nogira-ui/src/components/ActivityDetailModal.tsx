import { useEffect, useState, useCallback, useRef } from 'react';
import { X, ExternalLink, GitBranch, Paperclip } from 'lucide-react';
import WorkflowModal from './WorkflowModal';
import ActivityFieldRenderer from './ActivityFieldRenderer';

interface ActivityDetailModalProps {
  activityId: string;
  onClose: () => void;
  onExpand?: (key: string) => void;
}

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

export default function ActivityDetailModal({ activityId, onClose, onExpand }: ActivityDetailModalProps) {
  const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
  const [loading, setLoading] = useState(true);
  const [activity, setActivity] = useState<ActivityDetails | null>(null);
  const [users, setUsers] = useState<Array<{ id: string; email: string; fullName?: string }>>([]);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [showWorkflow, setShowWorkflow] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string>('');
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetchActivityDetails();
  }, [activityId]);

  const fetchActivityDetails = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/activities/${activityId}`, {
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

  const handleFieldEdit = (fieldId: string, currentValue: any) => {
    setEditingField(fieldId);
    setEditValue(currentValue);
  };

  const handleFieldSave = async (fieldId: string, value: any) => {
    if (!activity) return;

    try {
      setSaving(true);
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
        const updatedActivity = await response.json();
        setActivity(updatedActivity);
        setSaveStatus('Saved');
        setTimeout(() => setSaveStatus(''), 2000);
      } else {
        setSaveStatus('Error');
        setTimeout(() => setSaveStatus(''), 2000);
      }
    } catch (error) {
      console.error('Failed to save field:', error);
      setSaveStatus('Error');
      setTimeout(() => setSaveStatus(''), 2000);
    } finally {
      setSaving(false);
      setEditingField(null);
      setEditValue(null);
    }
  };

  const debouncedSave = useCallback((fieldId: string, value: any) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      handleFieldSave(fieldId, value);
    }, 500);
  }, [activity]);

  const handleFieldClick = (fieldId: string, currentValue: any) => {
    setEditingField(fieldId);
    setEditValue(currentValue || '');
  };

  const handleFieldChange = (fieldId: string, value: any) => {
    setEditValue(value);
    debouncedSave(fieldId, value);
  };

  const handleDescriptionChange = (value: string) => {
    if (!activity) return;
    
    // Update local state immediately
    setActivity({
      ...activity,
      description: value
    });

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(async () => {
      try {
        setSaving(true);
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
      } finally {
        setSaving(false);
      }
    }, 500);
  };

  const handleExpand = () => {
    if (activity && onExpand) {
      onExpand(activity.key);
      onClose();
    }
  };

  if (loading || !activity) {
    return (
      <div style={overlayStyle} onClick={onClose}>
        <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
          <div style={loadingStyle}>
            <div style={spinnerStyle}></div>
            <p>Loading activity details...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div style={overlayStyle} onClick={onClose}>
        <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
          {/* Header */}
          <div style={headerStyle}>
            <div style={{ flex: 1 }}>
              <h2 style={titleStyle}>
                {activity.key} - {activity.summary}
              </h2>
            </div>
            <div style={headerActionsStyle}>
              {onExpand && (
                <button 
                  onClick={handleExpand} 
                  style={iconButtonStyle}
                  title="Expand to full view"
                >
                  <ExternalLink size={20} />
                </button>
              )}
              <button onClick={onClose} style={iconButtonStyle} title="Close">
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Content */}
          <div style={contentStyle}>
            {/* Description */}
            <div style={sectionStyle}>
              <label style={labelStyle}>
                Description
                {saveStatus && (
                  <span style={{ fontSize: 12, color: saveStatus === 'Saved' ? '#10B981' : '#EF4444', marginLeft: 8 }}>
                    {saveStatus}
                  </span>
                )}
              </label>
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

            {/* Attachments Placeholder */}
            <div style={sectionStyle}>
              <label style={labelStyle}>Attachments</label>
              <div style={placeholderStyle}>
                <Paperclip size={48} style={{ color: '#D0D5DD', marginBottom: 8 }} />
                <p style={{ fontSize: 13, color: '#667085' }}>No attachments yet</p>
              </div>
            </div>

            {/* Fields */}
            <div style={sectionStyle}>
              <label style={labelStyle}>
                Details
                {saveStatus && (
                  <span style={{ fontSize: 12, color: saveStatus === 'Saved' ? '#10B981' : '#EF4444', marginLeft: 8 }}>
                    {saveStatus}
                  </span>
                )}
              </label>
              <div style={fieldsTableStyle}>
                {activity.fields
                  .filter(field => field.fieldName !== 'Summary' && field.fieldName !== 'Description')
                  .map((field) => (
                  <div key={field.fieldId} style={fieldRowStyle}>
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

            {/* Flow Status */}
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
                    <span style={{ fontSize: 13, color: '#667085' }}>
                      {activity.flow.name} v{activity.flow.currentVersion}
                    </span>
                  </div>
                  <button 
                    onClick={() => setShowWorkflow(true)}
                    style={workflowButtonStyle}
                    title="View full workflow"
                  >
                    <GitBranch size={16} />
                    View Flow
                  </button>
                </div>
              </div>
            )}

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

const overlayStyle: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  background: 'rgba(0, 0, 0, 0.5)',
  zIndex: 1000,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center'
};

const modalStyle: React.CSSProperties = {
  background: 'white',
  borderRadius: 12,
  width: '90%',
  maxWidth: 800,
  maxHeight: '90vh',
  display: 'flex',
  flexDirection: 'column',
  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)'
};

const headerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  padding: 24,
  borderBottom: '1px solid #EAECF0',
  gap: 16
};

const titleStyle: React.CSSProperties = {
  fontSize: 18,
  fontWeight: 600,
  color: '#111827',
  margin: 0
};

const headerActionsStyle: React.CSSProperties = {
  display: 'flex',
  gap: 8
};

const iconButtonStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 4,
  color: '#667085',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center'
};

const contentStyle: React.CSSProperties = {
  padding: 24,
  overflow: 'auto',
  flex: 1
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
  padding: 12,
  background: '#F9FAFB',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  minHeight: 100,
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

const fieldsTableStyle: React.CSSProperties = {
  background: '#F9FAFB',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  overflow: 'hidden'
};

const fieldRowStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 2fr',
  padding: 12,
  borderBottom: '1px solid #EAECF0',
  fontSize: 14
};

const fieldNameStyle: React.CSSProperties = {
  fontWeight: 500,
  color: '#344054'
};

const fieldValueStyle: React.CSSProperties = {
  color: '#344054'
};

const flowSectionStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 16,
  padding: 12,
  background: '#F9FAFB',
  border: '1px solid #EAECF0',
  borderRadius: 6
};

const statusBadgeStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '4px 8px',
  borderRadius: 4,
  fontSize: 12,
  fontWeight: 500,
  color: '#fff'
};

const workflowButtonStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '6px 12px',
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
  padding: 12,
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
  padding: 60,
  gap: 16
};

const spinnerStyle: React.CSSProperties = {
  width: 32,
  height: 32,
  border: '3px solid #E5E7EB',
  borderTop: '3px solid #000',
  borderRadius: '50%',
  animation: 'spin 1s linear infinite'
};

