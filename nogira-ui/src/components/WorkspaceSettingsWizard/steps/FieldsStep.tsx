import { useState, useEffect } from 'react';
import { FieldScheme, Field } from '../types/wizard.types';

interface FieldsStepProps {
  workspaceId: string;
  wizardState: any;
  onNext: () => void;
  onPrevious: () => void;
  onComplete: () => void;
  onCancel: () => void;
  updateData: (data: any) => void;
}

export default function FieldsStep({
  workspaceId,
  wizardState,
  onNext,
  onPrevious,
  updateData
}: FieldsStepProps) {
  const [loading, setLoading] = useState(true);
  const [schemes, setSchemes] = useState<FieldScheme[]>([]);
  const [selectedSchemeId, setSelectedSchemeId] = useState<string>(wizardState.data.fieldSchemeId || '');
  const [selectedScheme, setSelectedScheme] = useState<FieldScheme | null>(null);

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
      // Use the existing screen-schemes endpoint which includes field schemes
      const response = await fetch(`${base}/api/workspaces/${workspaceId}/screen-schemes`);
      if (response.ok) {
        const data = await response.json();
        // Extract unique field schemes from screen schemes
        const uniqueSchemes = data.reduce((acc: any[], scheme: any) => {
          if (scheme.fieldScheme && !acc.find(s => s.id === scheme.fieldScheme.id)) {
            acc.push({
              id: scheme.fieldScheme.id,
              name: scheme.fieldScheme.name,
              description: scheme.description,
              fields: [] // We'll need to fetch this separately
            });
          }
          return acc;
        }, []);
        setSchemes(uniqueSchemes);
      } else {
        console.error('Failed to fetch screen schemes:', response.status);
      }
    } catch (error) {
      console.error('Failed to fetch field schemes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (selectedSchemeId) {
      updateData({ fieldSchemeId: selectedSchemeId });
      onNext();
    }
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
        <p>Loading field schemes...</p>
      </div>
    );
  }

  const fieldColumns = selectedScheme ? distributeFields(selectedScheme.fields) : [[], [], []];

  return (
    <div>
      <h3 style={titleStyle}>Activity Field Scheme</h3>
      
      <div style={fieldStyle}>
        <label style={labelStyle}>Select your activity field scheme</label>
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
          <div style={fieldsContainerStyle}>
            <div style={fieldsTitleStyle}>Fields:</div>
            <div style={columnsContainerStyle}>
              {fieldColumns.map((column, columnIndex) => (
                <div key={columnIndex} style={columnStyle}>
                  {column.map(field => (
                    <div key={field.id} style={fieldItemStyle}>
                      <span style={fieldNameStyle}>• {field.name}</span>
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

const fieldsContainerStyle: React.CSSProperties = {
  background: '#F9FAFB',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  padding: 16
};

const fieldsTitleStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 500,
  color: '#111827',
  marginBottom: 12
};

const columnsContainerStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr 1fr',
  gap: 16
};

const columnStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4
};

const fieldItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  fontSize: 12,
  color: '#344054'
};

const fieldNameStyle: React.CSSProperties = {
  flex: 1
};

const systemTagStyle: React.CSSProperties = {
  fontSize: 10,
  color: '#10B981',
  background: '#F0FDF4',
  padding: '2px 6px',
  borderRadius: 3,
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
