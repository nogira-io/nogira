import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, X, Plus, Save } from 'lucide-react';
import * as LucideIcons from 'lucide-react';

type ScreenAssignment = {
  activityTypeId: string;
  screenId: string;
  screenFields: Array<{
    fieldId: string;
    required: boolean;
    orderIndex: number;
  }>;
};

export default function ScreenSchemeBuilder() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = id && id !== 'new';

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedTypeSchemeId, setSelectedTypeSchemeId] = useState('');
  const [selectedFieldSchemeId, setSelectedFieldSchemeId] = useState('');
  const [typeSchemes, setTypeSchemes] = useState<any[]>([]);
  const [fieldSchemes, setFieldSchemes] = useState<any[]>([]);
  const [activityTypes, setActivityTypes] = useState<any[]>([]);
  const [screens, setScreens] = useState<any[]>([]);
  const [fieldSchemeFields, setFieldSchemeFields] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<ScreenAssignment[]>([]);
  const [selectedTypeId, setSelectedTypeId] = useState<string | null>(null);
  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchTypeSchemes();
    fetchFieldSchemes();
    if (isEditMode) fetchScheme();
  }, [id]);

  useEffect(() => {
    if (selectedTypeSchemeId) fetchTypesForScheme(selectedTypeSchemeId);
  }, [selectedTypeSchemeId]);

  useEffect(() => {
    if (selectedFieldSchemeId) {
      fetchFieldsForScheme(selectedFieldSchemeId);
      fetchScreensForFieldScheme(selectedFieldSchemeId);
    }
  }, [selectedFieldSchemeId]);

  const fetchTypeSchemes = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:4003/api/activity-schemes', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      setTypeSchemes(await response.json());
    } catch (error) {
      console.error('Failed to fetch type schemes');
    }
  };

  const fetchFieldSchemes = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:4003/api/field-schemes', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      setFieldSchemes(await response.json());
    } catch (error) {
      console.error('Failed to fetch field schemes');
    }
  };

  const fetchTypesForScheme = async (schemeId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:4003/api/activity-schemes/${schemeId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      const scheme = await response.json();

      const types: any[] = [];
      if (scheme.levels) {
        for (const level of scheme.levels) {
          if (level.assignments) {
            for (const assignment of level.assignments) {
              const activityType = assignment.type || assignment.activityType;
              if (activityType && !types.find(t => t.id === activityType.id)) {
                types.push(activityType);
              }
            }
          }
        }
      }

      setActivityTypes(types);
      if (types.length > 0 && !selectedTypeId) {
        setSelectedTypeId(types[0].id);
      }
    } catch (error) {
      console.error('Failed to fetch types');
    }
  };

  const fetchFieldsForScheme = async (schemeId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:4003/api/field-schemes/${schemeId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      const scheme = await response.json();
      setFieldSchemeFields(scheme.fields.map((f: any) => f.field));
    } catch (error) {
      console.error('Failed to fetch fields');
    }
  };

  const fetchScreensForFieldScheme = async (schemeId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:4003/api/screens?fieldSchemeId=${schemeId}&screenType=STANDARD`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      setScreens(await response.json());
    } catch (error) {
      console.error('Failed to fetch screens');
    }
  };

  const fetchScheme = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:4003/api/screen-schemes/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      const data = await response.json();

      setName(data.name);
      setDescription(data.description || '');
      setSelectedTypeSchemeId(data.activityTypeSchemeId);
      setSelectedFieldSchemeId(data.fieldSchemeId);

      const existingAssignments = data.assignments.map((a: any) => ({
        activityTypeId: a.activityTypeId,
        screenId: a.screenId,
        screenFields: a.screen.fields.map((f: any) => ({
          fieldId: f.field.id,
          required: f.required,
          orderIndex: f.orderIndex,
        })),
      }));
      setAssignments(existingAssignments);
    } catch (error) {
      console.error('Failed to fetch scheme');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!name.trim() || !selectedTypeSchemeId || !selectedFieldSchemeId) {
      alert('Please fill all required fields');
      return;
    }

    if (assignments.length !== activityTypes.length) {
      alert('All types must be mapped to a screen');
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('token');

      // Save meta
      const metaUrl = isEditMode
        ? `http://localhost:4003/api/screen-schemes/${id}`
        : 'http://localhost:4003/api/screen-schemes';

      const metaResponse = await fetch(metaUrl, {
        method: isEditMode ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          activityTypeSchemeId: selectedTypeSchemeId,
          fieldSchemeId: selectedFieldSchemeId,
        }),
      });

      if (!metaResponse.ok) throw new Error();
      const schemeData = await metaResponse.json();
      const schemeId = schemeData.id;

      // Save screen fields for each type
      for (const assignment of assignments) {
        const screenFieldsResponse = await fetch(`http://localhost:4003/api/screens/${assignment.screenId}/fields`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ fields: assignment.screenFields }),
        });

        if (!screenFieldsResponse.ok) throw new Error();
      }

      // Save assignments
      const assignmentsPayload = assignments.map(a => ({
        activityTypeId: a.activityTypeId,
        screenId: a.screenId,
      }));

      const assignmentsResponse = await fetch(`http://localhost:4003/api/screen-schemes/${schemeId}/assignments`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ assignments: assignmentsPayload }),
      });

      if (!assignmentsResponse.ok) throw new Error();

      navigate('/settings/activity-screen-schemes');
    } catch (error: any) {
      alert(error.message || 'Failed to save scheme');
    } finally {
      setSaving(false);
    }
  };

  const updateScreenForType = async (typeId: string, screenId: string) => {
    const assignment = assignments.find(a => a.activityTypeId === typeId);
    
    if (assignment) {
      setAssignments(assignments.map(a => 
        a.activityTypeId === typeId ? { ...a, screenId } : a
      ));
    } else {
      // Fetch screen fields
      const screen = screens.find(s => s.id === screenId);
      const screenFields = screen?.fields.map((f: any) => ({
        fieldId: f.field.id,
        required: f.required,
        orderIndex: f.orderIndex,
      })) || [];

      setAssignments([...assignments, {
        activityTypeId: typeId,
        screenId,
        screenFields,
      }]);
    }
  };

  const createScreenInline = async (typeId: string, screenName: string) => {
    if (!selectedFieldSchemeId) return;

    try {
      const token = localStorage.getItem('token');
      
      // Create screen
      const response = await fetch('http://localhost:4003/api/screens', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: screenName,
          screenType: 'STANDARD',
          fieldSchemeId: selectedFieldSchemeId,
        }),
      });

      if (!response.ok) throw new Error();
      const newScreen = await response.json();

      // Add ALL fields from Field Scheme to the new screen
      const allFieldsPayload = fieldSchemeFields.map((field: any, index: number) => ({
        fieldId: field.id,
        orderIndex: index,
        required: field.key === 'SUMMARY', // Only Summary required by default
        isLocked: field.isSystem, // System fields locked
      }));

      await fetch(`http://localhost:4003/api/screens/${newScreen.id}/fields`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fields: allFieldsPayload }),
      });

      // Refresh screens list
      await fetchScreensForFieldScheme(selectedFieldSchemeId);

      // Auto-select new screen with all its fields
      const screenFieldsForAssignment = allFieldsPayload.map((f: any) => ({
        fieldId: f.fieldId,
        required: f.required,
        orderIndex: f.orderIndex,
      }));

      setAssignments([...assignments, {
        activityTypeId: typeId,
        screenId: newScreen.id,
        screenFields: screenFieldsForAssignment,
      }]);
    } catch (error) {
      alert('Failed to create screen');
    }
  };

  const addFieldToType = async (typeId: string, fieldId: string) => {
    const assignment = assignments.find(a => a.activityTypeId === typeId);
    if (!assignment) return;
    if (assignment.screenFields.find(f => f.fieldId === fieldId)) return;

    const updatedFields = [
      ...assignment.screenFields,
      {
        fieldId,
        required: false,
        orderIndex: assignment.screenFields.length,
      },
    ];

    // Update local state
    setAssignments(assignments.map(a => 
      a.activityTypeId === typeId ? { ...a, screenFields: updatedFields } : a
    ));

    // Auto-save to backend
    await saveScreenFields(assignment.screenId, updatedFields);
  };

  const removeFieldFromType = async (typeId: string, fieldId: string) => {
    const assignment = assignments.find(a => a.activityTypeId === typeId);
    if (!assignment) return;

    const field = fieldSchemeFields.find(f => f.id === fieldId);
    if (field?.isSystem) {
      alert('System fields cannot be removed');
      return;
    }

    const updatedFields = assignment.screenFields.filter(f => f.fieldId !== fieldId);

    // Update local state
    setAssignments(assignments.map(a =>
      a.activityTypeId === typeId ? { ...a, screenFields: updatedFields } : a
    ));

    // Auto-save to backend
    await saveScreenFields(assignment.screenId, updatedFields);
  };

  const toggleRequiredForType = async (typeId: string, fieldId: string) => {
    const assignment = assignments.find(a => a.activityTypeId === typeId);
    if (!assignment) return;

    const field = fieldSchemeFields.find(f => f.id === fieldId);
    if (field?.key === 'SUMMARY') return; // Summary always required

    const updatedFields = assignment.screenFields.map(f =>
      f.fieldId === fieldId ? { ...f, required: !f.required } : f
    );

    // Update local state
    setAssignments(assignments.map(a =>
      a.activityTypeId === typeId ? { ...a, screenFields: updatedFields } : a
    ));

    // Auto-save to backend
    await saveScreenFields(assignment.screenId, updatedFields);
  };

  const saveScreenFields = async (screenId: string, fields: any[]) => {
    try {
      const token = localStorage.getItem('token');
      const fieldsPayload = fields.map(f => ({
        fieldId: f.fieldId,
        orderIndex: f.orderIndex,
        required: f.required,
        isLocked: fieldSchemeFields.find((fld: any) => fld.id === f.fieldId)?.isSystem || false,
      }));

      const response = await fetch(`http://localhost:4003/api/screens/${screenId}/fields`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fields: fieldsPayload }),
      });

      if (response.ok) {
        console.log('✅ Auto-saved screen fields');
      }
    } catch (error) {
      console.error('Failed to auto-save screen fields:', error);
    }
  };

  const renderIcon = (iconName: string) => {
    if (!iconName) return null;
    const IconComponent = (LucideIcons as any)[iconName];
    return IconComponent ? <IconComponent size={14} /> : null;
  };

  const currentAssignment = selectedTypeId ? assignments.find(a => a.activityTypeId === selectedTypeId) : null;
  const currentScreen = currentAssignment ? screens.find(s => s.id === currentAssignment.screenId) : null;

  if (loading) {
    return <div style={containerStyle}><div style={{ color: '#667085' }}>Loading...</div></div>;
  }

  return (
    <div style={containerStyle}>
      <div style={headerStyle}>
        <button onClick={() => navigate('/settings/activity-screen-schemes')} style={backBtnStyle}>
          <ArrowLeft size={20} />
          Back
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ fontSize: 24, fontWeight: 600 }}>
          {isEditMode ? 'Edit Screen Scheme' : 'Create Screen Scheme'}
        </h2>
        <button
          onClick={handleSave}
          disabled={saving || !name.trim() || assignments.length !== activityTypes.length}
          style={{
            ...saveBtnStyle,
            opacity: (!name.trim() || assignments.length !== activityTypes.length) ? 0.5 : 1,
          }}
        >
          <Save size={16} />
          {saving ? 'Saving...' : 'Save Scheme'}
        </button>
      </div>

      <div style={sectionStyle}>
        <div style={fieldStyle}>
          <label style={labelStyle}>Scheme Name *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Software Development Screens"
            style={inputStyle}
          />
        </div>

        <div style={fieldStyle}>
          <label style={labelStyle}>Activity Type Scheme *</label>
          <select
            value={selectedTypeSchemeId}
            onChange={(e) => setSelectedTypeSchemeId(e.target.value)}
            style={selectStyle}
          >
            <option value="">Select scheme...</option>
            {typeSchemes.map(scheme => (
              <option key={scheme.id} value={scheme.id}>{scheme.name}</option>
            ))}
          </select>
        </div>

        <div style={fieldStyle}>
          <label style={labelStyle}>Activity Field Scheme *</label>
          <select
            value={selectedFieldSchemeId}
            onChange={(e) => setSelectedFieldSchemeId(e.target.value)}
            style={selectStyle}
          >
            <option value="">Select field scheme...</option>
            {fieldSchemes.map(scheme => (
              <option key={scheme.id} value={scheme.id}>{scheme.name}</option>
            ))}
          </select>
        </div>
      </div>

      {activityTypes.length > 0 && selectedFieldSchemeId && (
        <div style={workspaceStyle}>
          {/* Types List */}
          <div style={typesColumnStyle}>
            <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: '#111827' }}>Activity Types</h3>
            {activityTypes.map(type => {
              const hasAssignment = assignments.find(a => a.activityTypeId === type.id);
              
              return (
                <div
                  key={type.id}
                  onClick={() => setSelectedTypeId(type.id)}
                  style={{
                    ...typeItemStyle,
                    background: selectedTypeId === type.id ? '#F0F9FF' : '#fff',
                    borderColor: selectedTypeId === type.id ? '#6C8EBF' : '#EAECF0',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{
                      display: 'inline-flex',
                      width: 20,
                      height: 20,
                      borderRadius: 4,
                      background: type.color || '#6C8EBF',
                      color: '#fff',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                      {renderIcon(type.icon)}
                    </span>
                    <span style={{ fontWeight: 500, fontSize: 13 }}>{type.name}</span>
                  </div>
                  {hasAssignment && <span style={{ fontSize: 11, color: '#10B981' }}>✓</span>}
                </div>
              );
            })}
          </div>

          {/* Screen Editor */}
          {selectedTypeId && (
            <ScreenEditorPanel
              typeId={selectedTypeId}
              typeName={activityTypes.find(t => t.id === selectedTypeId)?.name || ''}
              assignment={currentAssignment}
              screens={screens}
              fieldSchemeFields={fieldSchemeFields}
              onUpdateScreen={updateScreenForType}
              onCreateScreen={createScreenInline}
              onAddField={addFieldToType}
              onRemoveField={removeFieldFromType}
              onToggleRequired={toggleRequiredForType}
            />
          )}
        </div>
      )}
    </div>
  );
}

function ScreenEditorPanel({
  typeId,
  typeName,
  assignment,
  screens,
  fieldSchemeFields,
  onUpdateScreen,
  onCreateScreen,
  onAddField,
  onRemoveField,
  onToggleRequired,
}: any) {
  const [screenSearch, setScreenSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [fieldSearch, setFieldSearch] = useState('');

  const filteredScreens = screens.filter((s: any) =>
    s.name.toLowerCase().includes(screenSearch.toLowerCase())
  );

  const filteredFields = fieldSchemeFields.filter((f: any) =>
    f.name.toLowerCase().includes(fieldSearch.toLowerCase()) &&
    (!assignment || !assignment.screenFields.find((sf: any) => sf.fieldId === f.id))
  );

  const currentScreen = assignment ? screens.find((s: any) => s.id === assignment.screenId) : null;
  const currentFields = assignment?.screenFields.map((sf: any) => ({
    ...sf,
    field: fieldSchemeFields.find((f: any) => f.id === sf.fieldId),
  })) || [];

  return (
    <div style={editorPanelStyle}>
      <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>
        Screen for {typeName}
      </h3>

      {/* Screen Selector */}
      <div style={{ marginBottom: 16 }}>
        <label style={labelStyle}>Select Screen</label>
        <input
          type="text"
          value={screenSearch}
          onChange={(e) => {
            setScreenSearch(e.target.value);
            setShowCreate(e.target.value.length > 0 && filteredScreens.length === 0);
          }}
          placeholder="Search or create screen..."
          style={inputStyle}
        />

        {screenSearch && (
          <div style={dropdownStyle}>
            {filteredScreens.map((screen: any) => (
              <div
                key={screen.id}
                onClick={() => {
                  onUpdateScreen(typeId, screen.id);
                  setScreenSearch('');
                  setShowCreate(false);
                }}
                style={dropdownItemStyle}
              >
                {screen.name}
              </div>
            ))}

            {showCreate && (
              <div
                onClick={() => {
                  onCreateScreen(typeId, screenSearch);
                  setScreenSearch('');
                  setShowCreate(false);
                }}
                style={{ ...dropdownItemStyle, color: '#10B981', fontWeight: 500 }}
              >
                <Plus size={14} style={{ marginRight: 6 }} />
                Create "{screenSearch}"
              </div>
            )}

            {!showCreate && filteredScreens.length === 0 && (
              <div style={{ padding: 12, color: '#667085', fontSize: 13 }}>No screens found</div>
            )}
          </div>
        )}

        {currentScreen && (
          <div style={{ marginTop: 8, fontSize: 13, color: '#10B981' }}>
            Selected: {currentScreen.name}
          </div>
        )}
      </div>

      {/* Field Search & Add */}
      {assignment && (
        <>
          <div style={{ marginBottom: 16 }}>
            <label style={labelStyle}>Add Fields</label>
            <input
              type="text"
              value={fieldSearch}
              onChange={(e) => setFieldSearch(e.target.value)}
              placeholder="Search fields to add..."
              style={inputStyle}
            />

            {fieldSearch && filteredFields.length > 0 && (
              <div style={dropdownStyle}>
                {filteredFields.slice(0, 5).map((field: any) => (
                  <div
                    key={field.id}
                    onClick={() => {
                      onAddField(typeId, field.id);
                      setFieldSearch('');
                    }}
                    style={dropdownItemStyle}
                  >
                    <Plus size={14} style={{ marginRight: 6 }} />
                    {field.name} <span style={{ color: '#667085', fontSize: 12, marginLeft: 8 }}>({field.type})</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Current Fields */}
          <div>
            <h4 style={{ fontSize: 14, fontWeight: 500, marginBottom: 8, color: '#667085' }}>
              Fields in Screen ({currentFields.length})
            </h4>
            {currentFields.map((sf: any) => (
              <div key={sf.fieldId} style={fieldItemStyle}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500, fontSize: 13 }}>{sf.field?.name}</div>
                  <div style={{ fontSize: 11, color: '#667085' }}>{sf.field?.type}</div>
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: sf.field?.key === 'SUMMARY' ? 'not-allowed' : 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={sf.required}
                    onChange={() => onToggleRequired(typeId, sf.fieldId)}
                    disabled={sf.field?.key === 'SUMMARY'}
                  />
                  <span style={{ fontSize: 12, color: '#667085' }}>Req</span>
                </label>

                {!sf.field?.isSystem && (
                  <button onClick={() => onRemoveField(typeId, sf.fieldId)} style={removeBtnStyle}>
                    <X size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const containerStyle: React.CSSProperties = { padding: '24px 32px', maxWidth: 1600 };
const headerStyle: React.CSSProperties = { marginBottom: 24 };
const backBtnStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px', background: 'none', border: '1px solid #EAECF0', borderRadius: 6, fontSize: 14, color: '#344054', cursor: 'pointer' };
const sectionStyle: React.CSSProperties = { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 24 };
const fieldStyle: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6 };
const labelStyle: React.CSSProperties = { fontSize: 13, fontWeight: 500, color: '#344054' };
const inputStyle: React.CSSProperties = { padding: '8px 12px', border: '1px solid #EAECF0', borderRadius: 6, fontSize: 14, outline: 'none' };
const selectStyle: React.CSSProperties = { width: '100%', padding: '8px 12px', border: '1px solid #EAECF0', borderRadius: 6, fontSize: 14, outline: 'none', background: '#fff' };
const workspaceStyle: React.CSSProperties = { display: 'grid', gridTemplateColumns: '250px 1fr', gap: 24, marginBottom: 32 };
const typesColumnStyle: React.CSSProperties = { border: '1px solid #EAECF0', borderRadius: 8, padding: 16, background: '#fff', maxHeight: 600, overflowY: 'auto' };
const typeItemStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 10, border: '1px solid #EAECF0', borderRadius: 6, marginBottom: 8, cursor: 'pointer' };
const editorPanelStyle: React.CSSProperties = { border: '1px solid #EAECF0', borderRadius: 8, padding: 20, background: '#fff' };
const dropdownStyle: React.CSSProperties = { position: 'absolute', zIndex: 10, background: '#fff', border: '1px solid #EAECF0', borderRadius: 6, marginTop: 4, maxHeight: 200, overflowY: 'auto', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', width: 'calc(100% - 24px)' };
const dropdownItemStyle: React.CSSProperties = { padding: '10px 12px', cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', borderBottom: '1px solid #F3F4F6' };
const fieldItemStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 12, padding: 10, border: '1px solid #EAECF0', borderRadius: 6, marginBottom: 6, background: '#F9FAFB' };
const removeBtnStyle: React.CSSProperties = { background: 'none', border: 'none', cursor: 'pointer', padding: 4, display: 'flex', alignItems: 'center', color: '#B42318' };
const saveBtnStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', border: 'none', borderRadius: 6, background: '#111827', color: '#fff', fontSize: 14, fontWeight: 500, cursor: 'pointer' };

