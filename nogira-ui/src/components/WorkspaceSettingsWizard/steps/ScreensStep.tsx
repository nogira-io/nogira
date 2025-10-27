import { useState, useEffect } from 'react';
import { ScreenScheme, ScreenAssignment, Field } from '../types/wizard.types';
import * as LucideIcons from 'lucide-react';

interface ScreensStepProps {
  workspaceId: string;
  wizardState: any;
  onNext: () => void;
  onPrevious: () => void;
  onComplete: () => void;
  onCancel: () => void;
  updateData: (data: any) => void;
}

export default function ScreensStep({
  workspaceId,
  wizardState,
  onNext,
  onPrevious,
  onComplete,
  onCancel,
  updateData
}: ScreensStepProps) {
  const [loading, setLoading] = useState(true);
  const [schemes, setSchemes] = useState<ScreenScheme[]>([]);
  const [selectedSchemeId, setSelectedSchemeId] = useState<string>(wizardState.data.screenSchemeId || '');
  const [selectedScheme, setSelectedScheme] = useState<ScreenScheme | null>(null);

  const base = (window as any)._env_?.REACT_APP_API_BASE_URL;

  useEffect(() => {
    fetchSchemes();
  }, []);

  useEffect(() => {
    if (selectedSchemeId) {
      fetchSelectedScheme();
    } else {
      setSelectedScheme(null);
    }
  }, [selectedSchemeId]);

  const fetchSelectedScheme = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/screen-schemes/${selectedSchemeId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setSelectedScheme(data);
      }
    } catch (error) {
      console.error('Failed to fetch selected scheme:', error);
    }
  };

  const fetchSchemes = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/screen-schemes`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setSchemes(data);
      } else {
        console.error('Failed to fetch screen schemes:', response.status);
      }
    } catch (error) {
      console.error('Failed to fetch screen schemes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (selectedSchemeId) {
      updateData({ screenSchemeId: selectedSchemeId });
      // Always call onNext - the parent will handle completion logic
      onNext();
    }
  };

  const renderIcon = (iconName: string, color: string) => {
    const IconComponent = (LucideIcons as any)[iconName] || LucideIcons.Circle;
    return <IconComponent size={16} color={color} />;
  };

  // Distribute fields evenly across 3 columns
  const distributeFields = (fields: Field[]) => {
    const columns: Field[][] = [[], [], []];
    fields.forEach((field, index) => {
      columns[index % 3].push(field);
    });
    return columns;
  };

  if (loading) {
    return (
      <div style={loadingStyle}>
        <div style={spinnerStyle}></div>
        <p>Loading screen schemes...</p>
      </div>
    );
  }

  return (
    <div>
      <h3 style={titleStyle}>Activity Screen Scheme</h3>
      
      <div style={fieldStyle}>
        <label style={labelStyle}>Select your activity screen scheme</label>
        <select
          value={selectedSchemeId}
          onChange={(e) => setSelectedSchemeId(e.target.value)}
          style={selectStyle}
        >
          <option value="">Choose a scheme...</option>
          {schemes.map(scheme => (
            <option key={scheme.id} value={scheme.id}>
              {scheme.name}
            </option>
          ))}
        </select>
      </div>

      {selectedScheme && (
        <div style={fieldStyle}>
          <label style={labelStyle}>List of types under this scheme</label>
          <div style={mappingsContainerStyle}>
            <div style={mappingsTitleStyle}>Type → Screen Mappings:</div>
            <div style={mappingsListStyle}>
              {selectedScheme.assignments?.map((assignment: any) => {
                // Extract fields from nested structure (fields[].field)
                const screenFields = assignment.screen?.fields?.map((item: any) => item.field || item) || [];
                const fieldColumns = distributeFields(screenFields);
                return (
                  <div key={assignment.id} style={mappingItemStyle}>
                    <div style={mappingHeaderStyle}>
                      <div style={typeContainerStyle}>
                        {renderIcon(assignment.activityType?.icon, assignment.activityType?.color)}
                        <span style={typeNameStyle}>{assignment.activityType?.name}</span>
                      </div>
                      <span style={arrowStyle}>→</span>
                      <span style={screenNameStyle}>{assignment.screen?.name}</span>
                    </div>
                    
                    {/* Fields preview in 3 columns */}
                    <div style={fieldsPreviewStyle}>
                      <div style={fieldsPreviewTitleStyle}>Fields:</div>
                      <div style={columnsContainerStyle}>
                        {fieldColumns.map((column, columnIndex) => (
                          <div key={columnIndex} style={columnStyle}>
                            {column.map((field: any) => (
                              <div key={field.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#344054' }}>
                                <span>• {field.name}</span>
                                {field.isSystem && (
                                  <span style={systemTagStyle}>SYSTEM</span>
                                )}
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div style={buttonContainerStyle}>
        <button onClick={onPrevious} style={backButtonStyle}>
          Back
        </button>
        <button 
          onClick={handleNext} 
          disabled={!selectedSchemeId}
          style={{
            ...nextButtonStyle,
            opacity: !selectedSchemeId ? 0.5 : 1,
            cursor: !selectedSchemeId ? 'not-allowed' : 'pointer'
          }}
        >
          Finish
        </button>
      </div>
    </div>
  );
}

const loadingStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '40px 0',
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

const titleStyle: React.CSSProperties = {
  fontSize: 18,
  fontWeight: 600,
  color: '#111827',
  marginBottom: 20
};

const fieldStyle: React.CSSProperties = {
  marginBottom: 24
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 13,
  fontWeight: 500,
  color: '#344054',
  marginBottom: 6
};

const selectStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  fontSize: 14,
  outline: 'none',
  background: '#fff'
};

const mappingsContainerStyle: React.CSSProperties = {
  background: '#F9FAFB',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  padding: 16
};

const mappingsTitleStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 500,
  color: '#111827',
  marginBottom: 12
};

const mappingsListStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 16
};

const mappingItemStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  padding: 12
};

const mappingHeaderStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  marginBottom: 8,
  fontSize: 12,
  color: '#344054'
};

const typeContainerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 4
};

const typeNameStyle: React.CSSProperties = {
  fontWeight: 500
};

const arrowStyle: React.CSSProperties = {
  color: '#667085'
};

const screenNameStyle: React.CSSProperties = {
  fontWeight: 500
};

const fieldsPreviewStyle: React.CSSProperties = {
  marginTop: 8,
  paddingTop: 8,
  borderTop: '1px solid #F3F4F6'
};

const fieldsPreviewTitleStyle: React.CSSProperties = {
  fontSize: 11,
  color: '#667085',
  marginBottom: 6
};

const columnsContainerStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr 1fr',
  gap: 8
};

const columnStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 2
};

const fieldItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 4,
  fontSize: 11,
  color: '#6B7280'
};

const fieldNameStyle: React.CSSProperties = {
  flex: 1
};

const systemTagStyle: React.CSSProperties = {
  fontSize: 9,
  color: '#10B981',
  background: '#F0FDF4',
  padding: '1px 4px',
  borderRadius: 2,
  fontWeight: 500
};

const buttonContainerStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  marginTop: 32,
  paddingTop: 24,
  borderTop: '1px solid #EAECF0'
};

const backButtonStyle: React.CSSProperties = {
  padding: '8px 16px',
  background: '#F9FAFB',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  fontSize: 14,
  color: '#344054',
  cursor: 'pointer'
};

const nextButtonStyle: React.CSSProperties = {
  padding: '8px 16px',
  background: '#000',
  border: 'none',
  borderRadius: 6,
  fontSize: 14,
  color: '#fff',
  cursor: 'pointer'
};
