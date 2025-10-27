import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertCircle, Settings } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import WorkspaceSettingsWizard from '../components/WorkspaceSettingsWizard/WorkspaceSettingsWizard';

type ScreenScheme = {
  id: string;
  name: string;
  description?: string;
  activityTypeSchemeId: string;
  fieldSchemeId: string;
  activityTypeScheme: { id: string; name: string };
  fieldScheme: { id: string; name: string };
};

type FlowSchema = {
  id: string;
  name: string;
  description?: string;
};

type WorkspaceSchemes = {
  screenScheme: any;
  activityTypeScheme: any;
  fieldScheme: any;
  activityFlowSchema: any;
  hasActivities: boolean;
};

export default function WorkspaceSettings() {
  const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
  const { id: workspaceId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [workspace, setWorkspace] = useState<any>(null);
  const [schemes, setSchemes] = useState<WorkspaceSchemes | null>(null);
  const [availableScreenSchemes, setAvailableScreenSchemes] = useState<ScreenScheme[]>([]);
  const [availableFlowSchemas, setAvailableFlowSchemas] = useState<FlowSchema[]>([]);
  const [selectedScreenSchemeId, setSelectedScreenSchemeId] = useState<string>('');
  const [selectedFlowSchemaId, setSelectedFlowSchemaId] = useState<string>('');
  const [showWizard, setShowWizard] = useState(false);

  // Debug: Component mount
  useEffect(() => {
    console.log('=== WorkspaceSettings Component Mounted ===');
    console.log('workspaceId from URL:', workspaceId);
    console.log('Has token:', !!localStorage.getItem('token'));
  }, []);

  // Fetch data when workspaceId is available
  useEffect(() => {
    console.log('=== Fetch useEffect triggered, workspaceId:', workspaceId);
    if (workspaceId) {
      fetchData();
    } else {
      console.error('ERROR: No workspaceId found in URL params!');
      setLoading(false);
    }
  }, [workspaceId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      console.log('Fetching workspace settings for:', workspaceId);
      
      // Fetch workspace info
      console.log('Fetching workspace info...');
      const workspaceRes = await fetch(`${base}/api/workspaces/${workspaceId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log('Workspace response status:', workspaceRes.status);
      if (workspaceRes.ok) {
        const ws = await workspaceRes.json();
        console.log('Workspace data:', ws);
        setWorkspace(ws);
      } else {
        console.error('Failed to fetch workspace:', await workspaceRes.text());
      }

      // Fetch current schemes
      console.log('Fetching schemes...');
      const schemesRes = await fetch(`${base}/api/workspaces/${workspaceId}/schemes`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log('Schemes response status:', schemesRes.status);
      if (schemesRes.ok) {
        const data = await schemesRes.json();
        console.log('Schemes data:', data);
        setSchemes(data);
        setSelectedScreenSchemeId(data.screenScheme?.id || '');
        setSelectedFlowSchemaId(data.activityFlowSchema?.id || '');
      } else {
        console.error('Failed to fetch schemes:', await schemesRes.text());
      }

      // Fetch available screen schemes
      console.log('Fetching available screen schemes...');
      const screenSchemesRes = await fetch(`${base}/api/workspaces/${workspaceId}/screen-schemes`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log('Screen schemes response status:', screenSchemesRes.status);
      if (screenSchemesRes.ok) {
        const data = await screenSchemesRes.json();
        console.log('Screen schemes data:', data);
        setAvailableScreenSchemes(data);
      } else {
        console.error('Failed to fetch screen schemes:', await screenSchemesRes.text());
      }

      // Fetch available flow schemas
      console.log('Fetching flow schemas...');
      const flowSchemasRes = await fetch(`${base}/api/workspace-settings/activity-flow-schemas`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log('Flow schemas response status:', flowSchemasRes.status);
      if (flowSchemasRes.ok) {
        const data = await flowSchemasRes.json();
        console.log('Flow schemas data:', data);
        setAvailableFlowSchemas(data);
      } else {
        console.error('Failed to fetch flow schemas:', await flowSchemasRes.text());
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      console.log('Setting loading to false');
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!selectedScreenSchemeId) {
      alert('Please select a Screen Scheme');
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspaces/${workspaceId}/schemes`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          screenSchemeId: selectedScreenSchemeId,
          activityFlowSchemaId: selectedFlowSchemaId || null,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update schemes');
      }

      // Refresh data
      await fetchData();
      alert('Schemes updated successfully');
    } catch (error: any) {
      console.error('Failed to save schemes:', error);
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  const renderIcon = (iconName: string | null | undefined, color?: string | null) => {
    if (!iconName) return null;
    const IconComponent = (LucideIcons as any)[iconName];
    if (!IconComponent) return <span>{iconName}</span>;
    return <IconComponent size={16} style={{ color: color || 'currentColor' }} />;
  };

  if (loading) {
    return (
      <div style={containerStyle}>
        <div style={{ textAlign: 'center', padding: 40, color: '#667085' }}>
          Loading workspace settings...
        </div>
      </div>
    );
  }

  const isDisabled = schemes?.hasActivities || false;
  
  // Check if workspace is configured (has all required schemes)
  const isConfigured = schemes?.screenScheme && schemes?.activityTypeScheme && schemes?.fieldScheme;

  return (
    <div style={containerStyle}>
      {/* Header */}
      <div style={headerStyle}>
        <button onClick={() => navigate('/settings/workspaces')} style={backBtnStyle}>
          <ArrowLeft size={16} />
          Back to Workspaces
        </button>
        <div style={headerTitleStyle}>
          <h2 style={{ fontSize: 20, fontWeight: 600, margin: 0 }}>
            {workspace?.name} - Settings
          </h2>
          {isConfigured && (
            <button 
              onClick={() => setShowWizard(true)}
              disabled={isDisabled}
              title={isDisabled ? 'Cannot change settings for workspace with existing activities' : 'Configure workspace'}
              style={{
                ...configureButtonStyle,
                ...(isDisabled ? disabledButtonStyle : {})
              }}
            >
              <Settings size={16} />
              Configure
            </button>
          )}
        </div>
      </div>

      {/* Show empty state if not configured */}
      {!isConfigured && !showWizard && (
        <div>
          <div style={emptyStateStyle}>
            <Settings size={48} color="#D0D5DD" />
            <h3 style={emptyStateTitleStyle}>Your workspace needs configuration</h3>
            <p style={emptyStateTextStyle}>
              Configure your workspace to get started. Select the schemes for activity types, screens, fields, and flows.
            </p>
            <button 
              onClick={() => setShowWizard(true)}
              style={configureButtonStyle}
            >
              <Settings size={16} />
              Start Configuration
            </button>
          </div>
          
          {/* Show scheme placeholders */}
          <div style={sectionStyle}>
            <h3 style={sectionTitleStyle}>Configuration Template</h3>
            
            {/* Activity Screen Scheme Placeholder */}
            <div style={fieldStyle}>
              <label style={labelStyle}>Activity Screen Scheme</label>
              <div style={placeholderStyle}>Pending to configure</div>
            </div>

            {/* Activity Type Scheme Placeholder */}
            <div style={fieldStyle}>
              <label style={labelStyle}>Activity Type Scheme</label>
              <div style={placeholderStyle}>Pending to configure</div>
            </div>

            {/* Activity Field Scheme Placeholder */}
            <div style={fieldStyle}>
              <label style={labelStyle}>Activity Field Scheme</label>
              <div style={placeholderStyle}>Pending to configure</div>
            </div>

            {/* Activity Flow Scheme Placeholder */}
            <div style={fieldStyle}>
              <label style={labelStyle}>Activity Flow Scheme</label>
              <div style={placeholderStyle}>Pending to configure</div>
            </div>
          </div>
        </div>
      )}

      {/* Show Wizard Modal */}
      {showWizard && (
        <WorkspaceSettingsWizard 
          workspaceId={workspaceId!}
          onClose={() => {
            setShowWizard(false);
            // Refresh data to show updated configuration
            fetchData();
          }}
        />
      )}

      {/* Activity Settings Section - Only show if configured */}
      {isConfigured && (
        <div style={sectionStyle}>
          <h3 style={sectionTitleStyle}>Activity Settings</h3>
        
        {isDisabled && (
          <div style={warningBoxStyle}>
            <AlertCircle size={16} />
            <span>
              Cannot change schemes for workspace with existing activities. Coming soon.
            </span>
          </div>
        )}

        {/* Screen Scheme Selector */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Activity Screen Scheme *</label>
          <select
            value={selectedScreenSchemeId}
            onChange={(e) => setSelectedScreenSchemeId(e.target.value)}
            style={selectStyle}
            disabled={isDisabled}
          >
            <option value="">Select Screen Scheme</option>
            {availableScreenSchemes.map(scheme => (
              <option key={scheme.id} value={scheme.id}>
                {scheme.name}
              </option>
            ))}
          </select>
          <div style={helpTextStyle}>
            Defines which fields and screens are available for activity types
          </div>
        </div>

        {/* Activity Type Scheme (Read-Only) */}
        {(selectedScreenSchemeId || schemes?.screenScheme) && (
          <div style={readOnlyFieldStyle}>
            <label style={labelStyle}>Activity Type Scheme</label>
            <div style={readOnlyValueStyle}>
              {schemes?.screenScheme?.activityTypeScheme?.name || schemes?.activityTypeScheme?.name || 'Not configured'}
            </div>
            <div style={helpTextStyle}>
              Derived from selected Screen Scheme (read-only)
            </div>
            
            {(schemes?.activityTypeScheme || schemes?.screenScheme?.activityTypeScheme) && (
              <div style={detailsBoxStyle}>
                <div style={{ fontWeight: 500, marginBottom: 8, fontSize: 13 }}>Hierarchy:</div>
                {(schemes?.screenScheme?.activityTypeScheme?.levels || schemes?.activityTypeScheme?.levels || []).map((level: any) => (
                  <div key={level.id} style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 12, fontWeight: 500, color: '#667085', marginBottom: 4 }}>
                      Level {level.level}:
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {level.assignments?.map((assignment: any) => (
                        <div key={assignment.id} style={typeBadgeStyle}>
                          {renderIcon(assignment.type.icon, assignment.type.color)}
                          <span>{assignment.type.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Field Scheme (Read-Only) */}
        {(selectedScreenSchemeId || schemes?.screenScheme) && (
          <div style={readOnlyFieldStyle}>
            <label style={labelStyle}>Activity Field Scheme</label>
            <div style={readOnlyValueStyle}>
              {schemes?.screenScheme?.fieldScheme?.name || schemes?.fieldScheme?.name || 'Not configured'}
            </div>
            <div style={helpTextStyle}>
              Derived from selected Screen Scheme (read-only)
            </div>
            
            {(schemes?.fieldScheme || schemes?.screenScheme?.fieldScheme) && (
              <div style={detailsBoxStyle}>
                <div style={{ fontWeight: 500, marginBottom: 8, fontSize: 13 }}>Fields:</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {(schemes?.screenScheme?.fieldScheme?.fields || schemes?.fieldScheme?.fields || []).slice(0, 10).map((sf: any) => (
                    <div key={sf.id} style={{ fontSize: 12, color: '#344054' }}>
                      • {sf.field.name} 
                      {sf.field.isSystem && (
                        <span style={{ fontSize: 10, color: '#10B981', marginLeft: 6, background: '#F0FDF4', padding: '2px 6px', borderRadius: 3 }}>
                          SYSTEM
                        </span>
                      )}
                    </div>
                  ))}
                  {((schemes?.screenScheme?.fieldScheme?.fields || schemes?.fieldScheme?.fields || []).length > 10) && (
                    <div style={{ fontSize: 12, color: '#667085', marginTop: 4 }}>
                      +{(schemes?.screenScheme?.fieldScheme?.fields || schemes?.fieldScheme?.fields || []).length - 10} more fields
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Activity Flow Scheme Selector */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Activity Flow Scheme</label>
          <select
            value={selectedFlowSchemaId}
            onChange={(e) => setSelectedFlowSchemaId(e.target.value)}
            style={selectStyle}
            disabled={isDisabled}
          >
            <option value="">Select Flow Scheme (optional)</option>
            {availableFlowSchemas.map(scheme => (
              <option key={scheme.id} value={scheme.id}>
                {scheme.name}
              </option>
            ))}
          </select>
          <div style={helpTextStyle}>
            Defines which workflows are used for each activity type
          </div>

          {selectedFlowSchemaId && schemes?.activityFlowSchema && (
            <div style={detailsBoxStyle}>
              <div style={{ fontWeight: 500, marginBottom: 8, fontSize: 13 }}>Type → Flow Mappings:</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {schemes.activityFlowSchema.assignments?.map((assignment: any) => (
                  <div key={assignment.id} style={{ fontSize: 12, color: '#344054', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      {renderIcon(assignment.activityType.icon, assignment.activityType.color)}
                      <span style={{ fontWeight: 500 }}>{assignment.activityType.name}</span>
                    </div>
                    <span style={{ color: '#667085' }}>→</span>
                    <span>{assignment.flow.name} v{assignment.flow.version}</span>
                    {assignment.flow.isDraft && (
                      <span style={{ fontSize: 10, color: '#F59E0B', background: '#FEF3C7', padding: '2px 6px', borderRadius: 3 }}>
                        DRAFT
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Type → Screen Mappings */}
        {(selectedScreenSchemeId || schemes?.screenScheme) && schemes?.screenScheme?.assignments && (
          <div style={readOnlyFieldStyle}>
            <label style={labelStyle}>Type → Screen Mappings</label>
            <div style={detailsBoxStyle}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {(schemes?.screenScheme?.assignments || []).map((assignment: any) => (
                  <div key={assignment.id} style={{ fontSize: 12, color: '#344054', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      {renderIcon(assignment.activityType.icon, assignment.activityType.color)}
                      <span style={{ fontWeight: 500 }}>{assignment.activityType.name}</span>
                    </div>
                    <span style={{ color: '#667085' }}>→</span>
                    <span>{assignment.screen.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Save Button */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 24 }}>
          <button
            onClick={handleSave}
            disabled={saving || isDisabled || !selectedScreenSchemeId}
            style={{
              ...saveBtnStyle,
              opacity: (saving || isDisabled || !selectedScreenSchemeId) ? 0.5 : 1,
              cursor: (saving || isDisabled || !selectedScreenSchemeId) ? 'not-allowed' : 'pointer',
            }}
          >
            {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      </div>
      )}
    </div>
  );
}

const containerStyle: React.CSSProperties = { padding: '24px 32px', maxWidth: 1200 };
const headerStyle: React.CSSProperties = { marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 12 };
const headerTitleStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' };
const configureButtonStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', background: '#000', color: '#fff', border: 'none', borderRadius: 6, fontSize: 14, fontWeight: 500, cursor: 'pointer' };
const disabledButtonStyle: React.CSSProperties = { background: '#F2F4F7', color: '#98A2B3', cursor: 'not-allowed', opacity: 0.6 };
const backBtnStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px', background: 'none', border: '1px solid #EAECF0', borderRadius: 6, fontSize: 14, color: '#344054', cursor: 'pointer', width: 'fit-content' };
const sectionStyle: React.CSSProperties = { background: '#fff', border: '1px solid #EAECF0', borderRadius: 8, padding: 24 };
const sectionTitleStyle: React.CSSProperties = { fontSize: 18, fontWeight: 600, marginBottom: 20, color: '#111827' };
const warningBoxStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 12, padding: 12, background: '#FEF3C7', border: '1px solid #F59E0B', borderRadius: 6, fontSize: 13, color: '#92400E', marginBottom: 20 };
const fieldStyle: React.CSSProperties = { marginBottom: 20 };
const readOnlyFieldStyle: React.CSSProperties = { marginBottom: 20, paddingTop: 20, borderTop: '1px solid #EAECF0' };
const labelStyle: React.CSSProperties = { display: 'block', fontSize: 13, fontWeight: 500, color: '#344054', marginBottom: 6 };
const selectStyle: React.CSSProperties = { width: '100%', padding: '8px 12px', border: '1px solid #EAECF0', borderRadius: 6, fontSize: 14, outline: 'none', background: '#fff' };
const helpTextStyle: React.CSSProperties = { fontSize: 12, color: '#667085', marginTop: 4 };
const readOnlyValueStyle: React.CSSProperties = { padding: '8px 12px', background: '#F9FAFB', border: '1px solid #EAECF0', borderRadius: 6, fontSize: 14, color: '#111827', fontWeight: 500 };
const detailsBoxStyle: React.CSSProperties = { marginTop: 12, padding: 12, background: '#F9FAFB', border: '1px solid #EAECF0', borderRadius: 6 };
const typeBadgeStyle: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 8px', background: '#fff', border: '1px solid #EAECF0', borderRadius: 4, fontSize: 12 };
const saveBtnStyle: React.CSSProperties = { padding: '10px 20px', background: '#111827', color: '#fff', border: 'none', borderRadius: 6, fontSize: 14, fontWeight: 500, cursor: 'pointer' };

const emptyStateStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  padding: 60,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  textAlign: 'center'
};

const emptyStateTitleStyle: React.CSSProperties = {
  fontSize: 18,
  fontWeight: 600,
  color: '#111827',
  margin: '20px 0 8px 0'
};

const emptyStateTextStyle: React.CSSProperties = {
  fontSize: 14,
  color: '#667085',
  marginBottom: 24,
  maxWidth: 400
};

const placeholderStyle: React.CSSProperties = {
  padding: '8px 12px',
  background: '#F9FAFB',
  border: '1px dashed #D0D5DD',
  borderRadius: 6,
  fontSize: 14,
  color: '#98A2B3',
  fontStyle: 'italic'
};

// Add CSS animation for spinner
const style = document.createElement('style');
style.textContent = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;
document.head.appendChild(style);

