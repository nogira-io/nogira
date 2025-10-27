import { useState, useEffect } from 'react';
import { ActivityFlowSchema, ActivityFlow, ActivityType } from '../types/wizard.types';
import * as LucideIcons from 'lucide-react';

interface ActivityFlowsStepProps {
  workspaceId: string;
  wizardState: any;
  onNext: () => void;
  onPrevious: () => void;
  onComplete: () => void;
  onCancel: () => void;
  updateData: (data: any) => void;
}

export default function ActivityFlowsStep({
  workspaceId,
  wizardState,
  onNext,
  onPrevious,
  updateData
}: ActivityFlowsStepProps) {
  const [loading, setLoading] = useState(true);
  const [schemas, setSchemas] = useState<ActivityFlowSchema[]>([]);
  const [selectedSchemaId, setSelectedSchemaId] = useState<string>(wizardState.data.activityFlowSchemaId || '');
  const [selectedSchema, setSelectedSchema] = useState<ActivityFlowSchema | null>(null);

  const base = (window as any)._env_?.REACT_APP_API_BASE_URL;

  useEffect(() => {
    fetchSchemas();
  }, []);

  useEffect(() => {
    if (selectedSchemaId) {
      const schema = schemas.find(s => s.id === selectedSchemaId);
      setSelectedSchema(schema || null);
    } else {
      setSelectedSchema(null);
    }
  }, [selectedSchemaId, schemas]);

  const fetchSchemas = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/activity-flow-schemas`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setSchemas(data);
      } else {
        console.error('Failed to fetch activity flow schemas:', response.status);
      }
    } catch (error) {
      console.error('Failed to fetch activity flow schemas:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (selectedSchemaId) {
      updateData({ activityFlowSchemaId: selectedSchemaId });
      onNext();
    }
  };

  const renderIcon = (iconName: string, color: string) => {
    const IconComponent = (LucideIcons as any)[iconName] || LucideIcons.Circle;
    return <IconComponent size={16} color={color} />;
  };

  if (loading) {
    return (
      <div style={loadingStyle}>
        <div style={spinnerStyle}></div>
        <p>Loading activity flow schemas...</p>
      </div>
    );
  }

  return (
    <div>
      <h3 style={titleStyle}>Activity Flow Scheme</h3>
      
      <div style={fieldStyle}>
        <label style={labelStyle}>Select your Activity Flow scheme</label>
        <select
          value={selectedSchemaId}
          onChange={(e) => setSelectedSchemaId(e.target.value)}
          style={selectStyle}
        >
          <option value="">Choose a scheme...</option>
          {schemas.map(schema => (
            <option key={schema.id} value={schema.id}>
              {schema.name}
            </option>
          ))}
        </select>
      </div>

      {selectedSchema && (
        <div style={fieldStyle}>
          <label style={labelStyle}>List of types under this scheme</label>
          <div style={mappingsStyle}>
            <div style={mappingsTitleStyle}>Type → Flow Mappings:</div>
            <div style={mappingsListStyle}>
              {selectedSchema.assignments?.map((assignment: any) => (
                <div key={assignment.id} style={mappingItemStyle}>
                  <div style={typeContainerStyle}>
                    {renderIcon(assignment.activityType?.icon, assignment.activityType?.color)}
                    <span>{assignment.activityType?.name}</span>
                  </div>
                  <span style={arrowStyle}>→</span>
                  <span style={flowNameStyle}>
                    {assignment.flow?.name || assignment.activityFlow?.name} v{assignment.flow?.latestPublishedVersionNumber || assignment.activityFlow?.latestPublishedVersionNumber}
                  </span>
                </div>
              ))}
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
          disabled={!selectedSchemaId}
          style={{
            ...nextButtonStyle,
            opacity: !selectedSchemaId ? 0.5 : 1,
            cursor: !selectedSchemaId ? 'not-allowed' : 'pointer'
          }}
        >
          Next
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

const mappingsStyle: React.CSSProperties = {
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
  gap: 6
};

const mappingItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  fontSize: 12,
  color: '#344054'
};

const typeContainerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 4
};

const arrowStyle: React.CSSProperties = {
  color: '#667085'
};

const flowNameStyle: React.CSSProperties = {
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
