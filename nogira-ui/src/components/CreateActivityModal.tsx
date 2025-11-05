import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { saveLastActivity, getLastActivity } from '../utils/activity-history';

type ActivityType = {
  id: string;
  key: string;
  name: string;
  icon?: string;
  color?: string;
  description?: string;
};

type ScreenField = {
  id: string;
  fieldId: string;
  orderIndex: number;
  required: boolean;
  isLocked: boolean;
  field: {
    id: string;
    key: string;
    name: string;
    type: string;
    uiHint: string;
    isSystem: boolean;
    settings: any;
    options?: Array<{
      id: string;
      key: string;
      label: string;
      color?: string;
      orderIndex: number;
    }>;
  };
};

type User = {
  id: string;
  email: string;
  fullName?: string;
  globalRole?: string;
};

type CreateActivityModalProps = {
  open: boolean;
  onClose: () => void;
  onSuccess: (activityId?: string) => void;
  defaultWorkspaceId?: string;
};

export default function CreateActivityModal({ open, onClose, onSuccess, defaultWorkspaceId }: CreateActivityModalProps) {
  const base = (window as any)._env_?.REACT_APP_API_BASE_URL
  const [workspaces, setWorkspaces] = useState<any[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState('');
  const [activityTypes, setActivityTypes] = useState<ActivityType[]>([]);
  const [selectedTypeId, setSelectedTypeId] = useState('');
  const [screenFields, setScreenFields] = useState<ScreenField[]>([]);
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [createdActivityId, setCreatedActivityId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      fetchInitialData();
    }
  }, [open]);

  useEffect(() => {
    if (selectedWorkspaceId) {
      fetchActivityTypes();
    } else {
      setActivityTypes([]);
      setSelectedTypeId('');
      setScreenFields([]);
    }
  }, [selectedWorkspaceId]);

  useEffect(() => {
    if (selectedTypeId && selectedWorkspaceId) {
      fetchScreenFields();
    } else {
      setScreenFields([]);
    }
  }, [selectedTypeId, selectedWorkspaceId]);

  // Pre-fill activity type when types are loaded
  useEffect(() => {
    if (activityTypes.length > 0 && selectedWorkspaceId && !selectedTypeId) {
      const prefilledType = determinePrefilledType(selectedWorkspaceId, activityTypes);
      if (prefilledType) {
        setSelectedTypeId(prefilledType);
      }
    }
  }, [activityTypes, selectedWorkspaceId, selectedTypeId]);

  // Helper function to determine pre-filled workspace
  const determinePrefilledWorkspace = (workspacesList: any[]): string => {
    // Priority 1: If user is on activities page, use that workspace
    if (defaultWorkspaceId) {
      return defaultWorkspaceId;
    }

    // Priority 2: Check last created activity
    const lastActivity = getLastActivity();
    if (lastActivity?.workspaceId) {
      // Verify workspace still exists
      const workspaceExists = workspacesList.some(w => w.id === lastActivity.workspaceId);
      if (workspaceExists) {
        return lastActivity.workspaceId;
      }
    }

    // Priority 3: First workspace in alphabetical order
    if (workspacesList.length > 0) {
      const sorted = [...workspacesList].sort((a, b) => 
        a.name.localeCompare(b.name)
      );
      return sorted[0].id;
    }

    return '';
  };

  // Helper function to get lowest-level activity type in scheme
  const getLowestLevelType = async (workspaceId: string): Promise<string | null> => {
    try {
      const token = localStorage.getItem('token');
      
      // Fetch workspace schemes
      const schemesRes = await fetch(`${base}/api/workspaces/${workspaceId}/schemes`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (!schemesRes.ok) return null;
      
      const schemesData = await schemesRes.json();
      if (!schemesData.activityTypeSchemeId) return null;
      
      // Fetch activity type scheme details
      const schemeRes = await fetch(`${base}/api/workspace-settings/activity-schemes/${schemesData.activityTypeSchemeId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (!schemeRes.ok) return null;
      
      const schemeData = await schemeRes.json();
      if (!schemeData.levels || schemeData.levels.length === 0) return null;
      
      // Find deepest level (highest levelNumber)
      const levels = schemeData.levels;
      const deepestLevel = levels.reduce((max: any, current: any) => 
        current.levelNumber > max.levelNumber ? current : max
      );
      
      // Get first activity type at deepest level
      if (deepestLevel.assignments && deepestLevel.assignments.length > 0) {
        return deepestLevel.assignments[0].activityType.id;
      }
      
      return null;
    } catch (error) {
      console.error('Failed to get lowest level type:', error);
      return null;
    }
  };

  // Helper function to determine pre-filled activity type
  const determinePrefilledType = (workspaceId: string, types: ActivityType[]): string => {
    // Priority 1: Check last created activity
    const lastActivity = getLastActivity();
    if (lastActivity?.activityTypeId && lastActivity?.workspaceId === workspaceId) {
      return lastActivity.activityTypeId;
    }

    // Priority 2: Check if lowest-level type is available in fetched types
    const lowestTypeKey = types.length > 0 ? types[0].id : '';
    return lowestTypeKey;
  };

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');

      // Fetch current user
      const userRes = await fetch(`${base}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (userRes.ok) {
        const userData = await userRes.json();
        setCurrentUser(userData);
      }

      // Fetch workspaces
      const workspacesRes = await fetch(`${base}/api/workspaces`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (workspacesRes.ok) {
        const data = await workspacesRes.json();
        setWorkspaces(data);

        // Determine and set pre-filled workspace
        const prefilledWorkspace = determinePrefilledWorkspace(data);
        setSelectedWorkspaceId(prefilledWorkspace);
      }

      // Fetch all users for assignee picker
      const usersRes = await fetch(`${base}/api/system/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (usersRes.ok) {
        const data = await usersRes.json();
        setUsers(data);
      }
    } catch (error) {
      console.error('Failed to fetch initial data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchActivityTypes = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspaces/${selectedWorkspaceId}/activity-type-options`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (response.ok) {
        const data = await response.json();
        setActivityTypes(data);
      } else {
        console.error('Failed to fetch activity types');
        setActivityTypes([]);
      }
    } catch (error) {
      console.error('Failed to fetch activity types:', error);
      setActivityTypes([]);
    }
  };

  const fetchScreenFields = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${base}/api/workspaces/${selectedWorkspaceId}/screens/for-type/${selectedTypeId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      
      if (response.ok) {
        const data = await response.json();
        setScreenFields(data.fields || []);
      } else {
        console.error('Failed to fetch screen fields');
        setScreenFields([]);
      }
    } catch (error) {
      console.error('Failed to fetch screen fields:', error);
      setScreenFields([]);
    }
  };

  const handleSave = async () => {
    if (!selectedWorkspaceId || !selectedTypeId || !summary.trim()) {
      alert('Please fill in all required fields');
      return;
    }

    // Validate required fields
    for (const sf of screenFields) {
      if (sf.required) {
        const fieldKey = sf.field.key;
        
        // Check system fields
        if (fieldKey === 'SUMMARY' && !summary.trim()) {
          alert('Summary is required');
          return;
        }
        
        // Check custom required fields
        if (!sf.field.isSystem) {
          const value = customFieldValues[sf.fieldId];
          if (!value || (typeof value === 'string' && !value.trim())) {
            alert(`${sf.field.name} is required`);
            return;
          }
        }
      }
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      
      // Build custom fields payload
      const customFields = Object.entries(customFieldValues).map(([fieldId, value]) => {
        const field = screenFields.find(sf => sf.fieldId === fieldId)?.field;
        if (!field) return null;

        const payload: any = { fieldId };

        switch (field.type) {
          case 'TEXT':
          case 'URL':
            payload.stringValue = value;
            break;
          case 'TEXTAREA':
          case 'MARKDOWN':
            payload.textValue = value;
            break;
          case 'NUMBER':
            payload.numberValue = parseFloat(value);
            break;
          case 'TOGGLE':
            payload.boolValue = value === true || value === 'true';
            break;
          case 'DATE':
            payload.dateValue = value;
            break;
          case 'DATETIME':
            payload.dateTimeValue = value;
            break;
          case 'SINGLE_SELECT':
            payload.optionId = value;
            break;
          case 'MULTI_SELECT':
            payload.multiOptionIds = Array.isArray(value) ? value : [value];
            break;
          case 'USER_SINGLE':
            payload.userId = value;
            break;
          case 'USER_MULTI':
            payload.multiUserIds = Array.isArray(value) ? value : [value];
            break;
        }

        return payload;
      }).filter(Boolean);

      const response = await fetch(`${base}/api/activities`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          workspaceId: selectedWorkspaceId,
          activityTypeId: selectedTypeId,
          summary,
          description,
          assigneeId: assigneeId || null,
          customFields,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create activity');
      }

      const createdData = await response.json();
      const activityId = createdData.activity?.id;

      // Save last activity to localStorage
      saveLastActivity(selectedWorkspaceId, selectedTypeId);
      
      // Set created activity ID for navigation
      setCreatedActivityId(activityId);

      // Reset form
      setSummary('');
      setDescription('');
      setAssigneeId('');
      setSelectedTypeId('');
      setCustomFieldValues({});
      
      onSuccess(activityId);
      onClose();
    } catch (error: any) {
      console.error('Failed to create activity:', error);
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCustomFieldChange = (fieldId: string, value: any) => {
    setCustomFieldValues(prev => ({
      ...prev,
      [fieldId]: value,
    }));
  };

  const renderIcon = (iconName: string | null | undefined, color?: string | null) => {
    if (!iconName) return null;
    const IconComponent = (LucideIcons as any)[iconName];
    if (!IconComponent) return <span>{iconName}</span>;
    return <IconComponent size={16} style={{ color: color || 'currentColor' }} />;
  };

  const renderField = (sf: ScreenField) => {
    const field = sf.field;
    const value = customFieldValues[sf.fieldId] || '';

    // Skip system fields (handled separately)
    if (field.isSystem) return null;

    switch (field.type) {
      case 'TEXT':
      case 'URL':
        return (
          <div key={sf.fieldId} style={fieldStyle}>
            <label style={labelStyle}>
              {field.name} {sf.required && <span style={{ color: '#B42318' }}>*</span>}
            </label>
            <input
              type="text"
              value={value}
              onChange={(e) => handleCustomFieldChange(sf.fieldId, e.target.value)}
              placeholder={`Enter ${field.name.toLowerCase()}`}
              style={inputStyle}
            />
          </div>
        );

      case 'TEXTAREA':
      case 'MARKDOWN':
        return (
          <div key={sf.fieldId} style={fieldStyle}>
            <label style={labelStyle}>
              {field.name} {sf.required && <span style={{ color: '#B42318' }}>*</span>}
            </label>
            <textarea
              value={value}
              onChange={(e) => handleCustomFieldChange(sf.fieldId, e.target.value)}
              placeholder={`Enter ${field.name.toLowerCase()}`}
              style={textareaStyle}
              rows={4}
            />
          </div>
        );

      case 'NUMBER':
        return (
          <div key={sf.fieldId} style={fieldStyle}>
            <label style={labelStyle}>
              {field.name} {sf.required && <span style={{ color: '#B42318' }}>*</span>}
            </label>
            <input
              type="number"
              value={value}
              onChange={(e) => handleCustomFieldChange(sf.fieldId, e.target.value)}
              placeholder={`Enter ${field.name.toLowerCase()}`}
              style={inputStyle}
              step={field.settings?.allowDecimal ? '0.01' : '1'}
            />
          </div>
        );

      case 'TOGGLE':
        return (
          <div key={sf.fieldId} style={fieldStyle}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={value === true}
                onChange={(e) => handleCustomFieldChange(sf.fieldId, e.target.checked)}
              />
              <span style={{ fontSize: 14, color: '#344054' }}>
                {field.name} {sf.required && <span style={{ color: '#B42318' }}>*</span>}
              </span>
            </label>
          </div>
        );

      case 'DATE':
        return (
          <div key={sf.fieldId} style={fieldStyle}>
            <label style={labelStyle}>
              {field.name} {sf.required && <span style={{ color: '#B42318' }}>*</span>}
            </label>
            <input
              type="date"
              value={value}
              onChange={(e) => handleCustomFieldChange(sf.fieldId, e.target.value)}
              style={inputStyle}
            />
          </div>
        );

      case 'DATETIME':
        return (
          <div key={sf.fieldId} style={fieldStyle}>
            <label style={labelStyle}>
              {field.name} {sf.required && <span style={{ color: '#B42318' }}>*</span>}
            </label>
            <input
              type="datetime-local"
              value={value}
              onChange={(e) => handleCustomFieldChange(sf.fieldId, e.target.value)}
              style={inputStyle}
            />
          </div>
        );

      case 'SINGLE_SELECT':
        return (
          <div key={sf.fieldId} style={fieldStyle}>
            <label style={labelStyle}>
              {field.name} {sf.required && <span style={{ color: '#B42318' }}>*</span>}
            </label>
            <select
              value={value}
              onChange={(e) => handleCustomFieldChange(sf.fieldId, e.target.value)}
              style={selectStyle}
            >
              <option value="">Select {field.name}</option>
              {field.options?.map(option => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        );

      case 'MULTI_SELECT':
        return (
          <div key={sf.fieldId} style={fieldStyle}>
            <label style={labelStyle}>
              {field.name} {sf.required && <span style={{ color: '#B42318' }}>*</span>}
            </label>
            <select
              multiple
              value={value || []}
              onChange={(e) => {
                const selected = Array.from(e.target.selectedOptions, option => option.value);
                handleCustomFieldChange(sf.fieldId, selected);
              }}
              style={{ ...selectStyle, height: 100 }}
            >
              {field.options?.map(option => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
            <div style={{ fontSize: 11, color: '#667085', marginTop: 4 }}>
              Hold Ctrl/Cmd to select multiple
            </div>
          </div>
        );

      case 'USER_SINGLE':
        return (
          <div key={sf.fieldId} style={fieldStyle}>
            <label style={labelStyle}>
              {field.name} {sf.required && <span style={{ color: '#B42318' }}>*</span>}
            </label>
            <select
              value={value}
              onChange={(e) => handleCustomFieldChange(sf.fieldId, e.target.value)}
              style={selectStyle}
            >
              <option value="">Select user</option>
              {users.map(user => {
                const displayName = user.fullName || 'Unknown';
                const isSysAdmin = currentUser?.globalRole === 'SYSTEM_ADMIN';
                const isAdmin = currentUser?.globalRole === 'ADMIN';
                const currentDomain = currentUser?.email?.split('@')[1]?.toLowerCase();
                const userDomain = user.email?.split('@')[1]?.toLowerCase();
                const sameDomain = currentDomain && userDomain && currentDomain === userDomain;
                
                let label = displayName;
                if (isSysAdmin && user.email) {
                  label = `${displayName} (${user.email})`;
                } else if (isAdmin && sameDomain && user.email) {
                  label = `${displayName} (${user.email})`;
                }
                
                return (
                  <option key={user.id} value={user.id}>
                    {label}
                  </option>
                );
              })}
            </select>
          </div>
        );

      case 'USER_MULTI':
        return (
          <div key={sf.fieldId} style={fieldStyle}>
            <label style={labelStyle}>
              {field.name} {sf.required && <span style={{ color: '#B42318' }}>*</span>}
            </label>
            <select
              multiple
              value={value || []}
              onChange={(e) => {
                const selected = Array.from(e.target.selectedOptions, option => option.value);
                handleCustomFieldChange(sf.fieldId, selected);
              }}
              style={{ ...selectStyle, height: 100 }}
            >
              {users.map(user => {
                const displayName = user.fullName || 'Unknown';
                const isSysAdmin = currentUser?.globalRole === 'SYSTEM_ADMIN';
                const isAdmin = currentUser?.globalRole === 'ADMIN';
                const currentDomain = currentUser?.email?.split('@')[1]?.toLowerCase();
                const userDomain = user.email?.split('@')[1]?.toLowerCase();
                const sameDomain = currentDomain && userDomain && currentDomain === userDomain;
                
                let label = displayName;
                if (isSysAdmin && user.email) {
                  label = `${displayName} (${user.email})`;
                } else if (isAdmin && sameDomain && user.email) {
                  label = `${displayName} (${user.email})`;
                }
                
                return (
                  <option key={user.id} value={user.id}>
                    {label}
                  </option>
                );
              })}
            </select>
            <div style={{ fontSize: 11, color: '#667085', marginTop: 4 }}>
              Hold Ctrl/Cmd to select multiple
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  if (!open) return null;

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <h3 style={{ fontSize: 18, fontWeight: 600 }}>Create Activity</h3>
          <button onClick={onClose} style={closeBtnStyle}>
            <X size={20} />
          </button>
        </div>

        <div style={modalBodyStyle}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#667085' }}>
              Loading...
            </div>
          ) : (
            <>
              {/* Workspace Selector */}
              <div style={fieldStyle}>
                <label style={labelStyle}>
                  Workspace <span style={{ color: '#B42318' }}>*</span>
                </label>
                <select
                  value={selectedWorkspaceId}
                  onChange={(e) => setSelectedWorkspaceId(e.target.value)}
                  style={selectStyle}
                >
                  <option value="">Select Workspace</option>
                  {workspaces.map(ws => (
                    <option key={ws.id} value={ws.id}>
                      {ws.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Activity Type Selector */}
              {selectedWorkspaceId && (
                <div style={fieldStyle}>
                  <label style={labelStyle}>
                    Activity Type <span style={{ color: '#B42318' }}>*</span>
                  </label>
                  <select
                    value={selectedTypeId}
                    onChange={(e) => setSelectedTypeId(e.target.value)}
                    style={selectStyle}
                  >
                    <option value="">Select Type</option>
                    {activityTypes.map(type => (
                      <option key={type.id} value={type.id}>
                        {type.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Dynamic Form Fields */}
              {selectedTypeId && screenFields.length > 0 && (
                <>
                  <div style={dividerStyle} />

                  {/* Summary (System Field) */}
                  <div style={fieldStyle}>
                    <label style={labelStyle}>
                      Summary <span style={{ color: '#B42318' }}>*</span>
                    </label>
                    <input
                      type="text"
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      placeholder="Brief description of the activity"
                      style={inputStyle}
                    />
                  </div>

                  {/* Description (System Field) */}
                  <div style={fieldStyle}>
                    <label style={labelStyle}>Description</label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Detailed description (optional)"
                      style={textareaStyle}
                      rows={4}
                    />
                  </div>

                  {/* Reporter (System Field - Read Only) */}
                  <div style={fieldStyle}>
                    <label style={labelStyle}>Reporter</label>
                    <input
                      type="text"
                      value={currentUser?.fullName || 'Unknown'}
                      disabled
                      style={{ ...inputStyle, background: '#F9FAFB', color: '#667085' }}
                    />
                  </div>

                  {/* Assignee (System Field) */}
                  <div style={fieldStyle}>
                    <label style={labelStyle}>Assignee</label>
                    <select
                      value={assigneeId}
                      onChange={(e) => setAssigneeId(e.target.value)}
                      style={selectStyle}
                    >
                      <option value="">Unassigned</option>
                      {users.map(user => {
                        const displayName = user.fullName || 'Unknown';
                        const isSysAdmin = currentUser?.globalRole === 'SYSTEM_ADMIN';
                        const isAdmin = currentUser?.globalRole === 'ADMIN';
                        const currentDomain = currentUser?.email?.split('@')[1]?.toLowerCase();
                        const userDomain = user.email?.split('@')[1]?.toLowerCase();
                        const sameDomain = currentDomain && userDomain && currentDomain === userDomain;
                        
                        let label = displayName;
                        if (isSysAdmin && user.email) {
                          label = `${displayName} (${user.email})`;
                        } else if (isAdmin && sameDomain && user.email) {
                          label = `${displayName} (${user.email})`;
                        }
                        
                        return (
                          <option key={user.id} value={user.id}>
                            {label}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* Custom Fields */}
                  {screenFields
                    .filter(sf => !sf.field.isSystem)
                    .map(sf => renderField(sf))}
                </>
              )}
            </>
          )}
        </div>

        <div style={modalFooterStyle}>
          <button onClick={onClose} style={cancelBtnStyle}>
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !selectedWorkspaceId || !selectedTypeId || !summary.trim()}
            style={{
              ...saveBtnStyle,
              opacity: (saving || !selectedWorkspaceId || !selectedTypeId || !summary.trim()) ? 0.5 : 1,
              cursor: (saving || !selectedWorkspaceId || !selectedTypeId || !summary.trim()) ? 'not-allowed' : 'pointer',
            }}
          >
            {saving ? 'Creating...' : 'Create Activity'}
          </button>
        </div>
      </div>
    </div>
  );
}

const overlayStyle: React.CSSProperties = { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 };
const modalStyle: React.CSSProperties = { background: '#fff', borderRadius: 12, width: '90%', maxWidth: 600, maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' };
const modalHeaderStyle: React.CSSProperties = { padding: '20px 24px', borderBottom: '1px solid #EAECF0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' };
const modalBodyStyle: React.CSSProperties = { padding: '24px', overflowY: 'auto', flex: 1 };
const modalFooterStyle: React.CSSProperties = { padding: '16px 24px', borderTop: '1px solid #EAECF0', display: 'flex', gap: 12, justifyContent: 'flex-end' };
const closeBtnStyle: React.CSSProperties = { background: 'none', border: 'none', cursor: 'pointer', padding: 4, display: 'flex', alignItems: 'center', color: '#667085' };
const fieldStyle: React.CSSProperties = { marginBottom: 16 };
const labelStyle: React.CSSProperties = { display: 'block', fontSize: 13, fontWeight: 500, color: '#344054', marginBottom: 6 };
const inputStyle: React.CSSProperties = { width: '100%', padding: '8px 12px', border: '1px solid #EAECF0', borderRadius: 6, fontSize: 14, outline: 'none' };
const textareaStyle: React.CSSProperties = { width: '100%', padding: '8px 12px', border: '1px solid #EAECF0', borderRadius: 6, fontSize: 14, outline: 'none', fontFamily: 'inherit', resize: 'vertical' };
const selectStyle: React.CSSProperties = { width: '100%', padding: '8px 12px', border: '1px solid #EAECF0', borderRadius: 6, fontSize: 14, outline: 'none', background: '#fff' };
const dividerStyle: React.CSSProperties = { height: 1, background: '#EAECF0', margin: '20px 0' };
const cancelBtnStyle: React.CSSProperties = { padding: '8px 16px', border: '1px solid #EAECF0', borderRadius: 6, background: '#fff', fontSize: 14, cursor: 'pointer' };
const saveBtnStyle: React.CSSProperties = { padding: '8px 16px', border: 'none', borderRadius: 6, background: '#111827', color: '#fff', fontSize: 14, fontWeight: 500, cursor: 'pointer' };

