import { useState, useEffect } from 'react';
import { ActivityTypeScheme, ActivityType } from '../types/wizard.types';
import * as LucideIcons from 'lucide-react';

interface ActivityTypesStepProps {
  workspaceId: string;
  wizardState: any;
  onNext: () => void;
  onPrevious: () => void;
  onComplete: () => void;
  onCancel: () => void;
  updateData: (data: any) => void;
}

export default function ActivityTypesStep({
  workspaceId,
  wizardState,
  onNext,
  onPrevious,
  updateData
}: ActivityTypesStepProps) {
  const [loading, setLoading] = useState(true);
  const [schemes, setSchemes] = useState<ActivityTypeScheme[]>([]);
  const [selectedSchemeId, setSelectedSchemeId] = useState<string>(wizardState.data.activityTypeSchemeId || '');
  const [selectedScheme, setSelectedScheme] = useState<ActivityTypeScheme | null>(null);

  const base = (window as any)._env_?.REACT_APP_API_BASE_URL;

  useEffect(() => {
    fetchSchemes();
  }, []);

  useEffect(() => {
    if (selectedSchemeId) {
      const scheme = schemes.find(s => s.id === selectedSchemeId);
      setSelectedScheme(scheme || null);
    } else {
      setSelectedScheme(null);
    }
  }, [selectedSchemeId, schemes]);

  const fetchSchemes = async () => {
    try {
      setLoading(true);
      // Use the existing screen-schemes endpoint which includes activity type schemes
      const response = await fetch(`${base}/api/workspaces/${workspaceId}/screen-schemes`);
      if (response.ok) {
        const data = await response.json();
        // Extract unique activity type schemes from screen schemes
        const uniqueSchemes = data.reduce((acc: any[], scheme: any) => {
          if (scheme.activityTypeScheme && !acc.find(s => s.id === scheme.activityTypeScheme.id)) {
            acc.push({
              id: scheme.activityTypeScheme.id,
              name: scheme.activityTypeScheme.name,
              description: scheme.description,
              levels: [] // We'll need to fetch this separately or use existing data
            });
          }
          return acc;
        }, []);
        setSchemes(uniqueSchemes);
      } else {
        console.error('Failed to fetch screen schemes:', response.status);
      }
    } catch (error) {
      console.error('Failed to fetch activity type schemes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (selectedSchemeId) {
      updateData({ activityTypeSchemeId: selectedSchemeId });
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
        <p>Loading activity type schemes...</p>
      </div>
    );
  }

  return (
    <div>
      <h3 style={titleStyle}>Activity Type Scheme</h3>
      
      <div style={fieldStyle}>
        <label style={labelStyle}>Select your Activity Type scheme</label>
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
          <div style={hierarchyStyle}>
            <div style={hierarchyTitleStyle}>Hierarchy:</div>
            
            {selectedScheme.levels
              .sort((a, b) => b.level - a.level) // Show higher levels first
              .map(level => (
                <div key={level.id} style={levelStyle}>
                  <div style={levelLabelStyle}>Level {level.level}:</div>
                  <div style={typesContainerStyle}>
                    {level.assignments.map(assignment => (
                      <div key={assignment.id} style={typeTagStyle}>
                        {renderIcon(assignment.activityType.icon, assignment.activityType.color)}
                        <span>{assignment.activityType.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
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

const hierarchyStyle: React.CSSProperties = {
  background: '#F9FAFB',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  padding: 16
};

const hierarchyTitleStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 500,
  color: '#111827',
  marginBottom: 12
};

const levelStyle: React.CSSProperties = {
  marginBottom: 12
};

const levelLabelStyle: React.CSSProperties = {
  fontSize: 12,
  color: '#667085',
  marginBottom: 4
};

const typesContainerStyle: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 8
};

const typeTagStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '4px 8px',
  background: '#fff',
  border: '1px solid #EAECF0',
  borderRadius: 4,
  fontSize: 12,
  color: '#344054'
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
