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
  const [workspace, setWorkspace] = useState<any>(null);
  const [schemes, setSchemes] = useState<WorkspaceSchemes | null>(null);
  const [screenSchemeDetails, setScreenSchemeDetails] = useState<any>(null);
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
        
        // Fetch screen scheme details with fields
        if (data.screenScheme?.id) {
          console.log('Fetching screen scheme details...');
          const screenSchemeRes = await fetch(`${base}/api/workspace-settings/screen-schemes/${data.screenScheme.id}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (screenSchemeRes.ok) {
            const screenSchemeData = await screenSchemeRes.json();
            console.log('Screen scheme details:', screenSchemeData);
            setScreenSchemeDetails(screenSchemeData);
          }
        }
      } else {
        console.error('Failed to fetch schemes:', await schemesRes.text());
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      console.log('Setting loading to false');
      setLoading(false);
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
          initialConfiguration={schemes ? {
            activityTypeSchemeId: schemes.screenScheme?.activityTypeSchemeId || schemes.activityTypeScheme?.id,
            activityFlowSchemaId: schemes.activityFlowSchema?.id,
            fieldSchemeId: schemes.screenScheme?.fieldSchemeId || schemes.fieldScheme?.id,
            screenSchemeId: schemes.screenScheme?.id
          } : undefined}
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


        {/* 1. Activity Type Scheme */}
        {schemes?.screenScheme && (
          <div style={readOnlyFieldStyle}>
            <label style={labelStyle}>1. Activity Type Scheme</label>
            <div style={readOnlyValueStyle}>
              {schemes?.screenScheme?.activityTypeScheme?.name || schemes?.activityTypeScheme?.name || 'Not configured'}
            </div>
            <div style={helpTextStyle}>
              Shows the hierarchy of activity types organized by levels
            </div>
            
            {(schemes?.activityTypeScheme || schemes?.screenScheme?.activityTypeScheme) && (
              <div style={detailsBoxStyle}>
                <div style={{ fontWeight: 500, marginBottom: 12, fontSize: 13 }}>Hierarchy:</div>
                {(schemes?.screenScheme?.activityTypeScheme?.levels || schemes?.activityTypeScheme?.levels || [])
                  .sort((a: any, b: any) => b.level - a.level) // Sort highest to lowest
                  .map((level: any) => (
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

        {/* 2. Activity Flow Schema */}
        {schemes?.activityFlowSchema && (
          <div style={readOnlyFieldStyle}>
            <label style={labelStyle}>2. Activity Flow Schema</label>
            <div style={readOnlyValueStyle}>
              {schemes?.activityFlowSchema?.name || 'Not configured'}
            </div>
            <div style={helpTextStyle}>
              Workflow configuration for activity types
            </div>
            
            {schemes?.activityFlowSchema?.assignments && (
              <div style={detailsBoxStyle}>
                <div style={{ fontWeight: 500, marginBottom: 12, fontSize: 13 }}>Type → Flow Mappings:</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {(schemes?.activityFlowSchema?.assignments || []).map((assignment: any) => (
                    <div key={assignment.id} style={{ fontSize: 12, color: '#344054', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        {renderIcon(assignment.activityType?.icon, assignment.activityType?.color)}
                        <span style={{ fontWeight: 500 }}>{assignment.activityType?.name}</span>
                      </div>
                      <span style={{ color: '#667085' }}>→</span>
                      <span>{assignment.flow?.name || assignment.activityFlow?.name} v{assignment.flow?.latestPublishedVersionNumber || assignment.activityFlow?.latestPublishedVersionNumber}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. Activity Field Scheme */}
        {schemes?.screenScheme && (
          <div style={readOnlyFieldStyle}>
            <label style={labelStyle}>3. Activity Field Scheme</label>
            <div style={readOnlyValueStyle}>
              {schemes?.screenScheme?.fieldScheme?.name || schemes?.fieldScheme?.name || 'Not configured'}
            </div>
            <div style={helpTextStyle}>
              Fields available for activities in this workspace
            </div>
            
            {(schemes?.fieldScheme || schemes?.screenScheme?.fieldScheme) && (
              <div style={detailsBoxStyle}>
                <div style={{ fontWeight: 500, marginBottom: 12, fontSize: 13 }}>Fields:</div>
                {(schemes?.screenScheme?.fieldScheme?.fields || schemes?.fieldScheme?.fields || []) && (() => {
                  const fields = (schemes?.screenScheme?.fieldScheme?.fields || schemes?.fieldScheme?.fields || []).map((sf: any) => sf.field || sf);
                  // Distribute fields across 3 columns
                  const columns: any[][] = [[], [], []];
                  fields.forEach((field: any, index: number) => {
                    columns[index % 3].push(field);
                  });
                  return (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
                      {columns.map((column, columnIndex) => (
                        <div key={columnIndex} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {column.map((field: any) => (
                            <div key={field.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#344054' }}>
                              <span>• {field.name}</span>
                              {field.isSystem && (
                                <span style={{ fontSize: 10, color: '#10B981', background: '#F0FDF4', padding: '2px 6px', borderRadius: 3 }}>
                                  SYSTEM
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {/* 4. Activity Screen Scheme */}
        {schemes?.screenScheme && (
          <div style={readOnlyFieldStyle}>
            <label style={labelStyle}>4. Activity Screen Scheme</label>
            <div style={readOnlyValueStyle}>
              {schemes?.screenScheme?.name || 'Not configured'}
            </div>
            <div style={helpTextStyle}>
              Defines which screen (form) is used for each activity type
            </div>
            
            {screenSchemeDetails?.assignments && (
              <div style={detailsBoxStyle}>
                <div style={{ fontWeight: 500, marginBottom: 12, fontSize: 13 }}>Type → Screen Mappings:</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {(screenSchemeDetails?.assignments || []).map((assignment: any) => {
                    // Extract fields from nested structure (fields[].field)
                    const screenFields = assignment.screen?.fields?.map((item: any) => item.field || item) || [];
                    // Distribute fields across 3 columns
                    const columns: any[][] = [[], [], []];
                    screenFields.forEach((field: any, index: number) => {
                      columns[index % 3].push(field);
                    });
                    return (
                      <div key={assignment.id} style={{ padding: 12, background: '#fff', border: '1px solid #EAECF0', borderRadius: 6 }}>
                        <div style={{ fontSize: 12, color: '#344054', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            {renderIcon(assignment.activityType?.icon, assignment.activityType?.color)}
                            <span style={{ fontWeight: 500 }}>{assignment.activityType?.name}</span>
                          </div>
                          <span style={{ color: '#667085' }}>→</span>
                          <span style={{ fontWeight: 500 }}>{assignment.screen?.name}</span>
                        </div>
                        
                        {/* Fields preview in 3 columns */}
                        {screenFields.length > 0 && (
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 8 }}>
                            {columns.map((column, columnIndex) => (
                              <div key={columnIndex} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                {column.map((field: any) => (
                                  <div key={field.id} style={{ fontSize: 11, color: '#667085' }}>
                                    • {field.name}
                                    {field.isSystem && (
                                      <span style={{ fontSize: 9, color: '#10B981', background: '#F0FDF4', padding: '1px 4px', borderRadius: 2, marginLeft: 4 }}>
                                        SYS
                                      </span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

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

