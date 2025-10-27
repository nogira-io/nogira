import { useEffect, useState } from 'react';
const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, X, Plus, Save } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import LayoutSettingsModal from '../components/ScreenField/LayoutSettingsModal';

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
  const [typeSchemes, setTypeSchemes] = useState<any[]>([]);
  const [activityTypes, setActivityTypes] = useState<any[]>([]);
  const [screens, setScreens] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<ScreenAssignment[]>([]);
  const [selectedTypeId, setSelectedTypeId] = useState<string | null>(null);
  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [availableFields, setAvailableFields] = useState<any[]>([]);
  const [fieldSearchQuery, setFieldSearchQuery] = useState('');
  const [selectedScreenId, setSelectedScreenId] = useState<string | null>(null);
  const [screenSearchQuery, setScreenSearchQuery] = useState('');
  const [selectedScreen, setSelectedScreen] = useState<any>(null);
  const [showCreateScreen, setShowCreateScreen] = useState(false);
  const [selectedFieldSchemeId, setSelectedFieldSchemeId] = useState('');
  const [fieldSchemes, setFieldSchemes] = useState<any[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [fieldSchemeFilter, setFieldSchemeFilter] = useState('');
  const [filteredSchemes, setFilteredSchemes] = useState<any[]>([]);
  const [showSchemeDropdown, setShowSchemeDropdown] = useState(false);
  const [allFields, setAllFields] = useState<any[]>([]);
  const [layoutSettingsModal, setLayoutSettingsModal] = useState<{
    isOpen: boolean;
    fieldId: string;
    fieldName: string;
    settings: any;
  }>({
    isOpen: false,
    fieldId: '',
    fieldName: '',
    settings: {},
  });

  useEffect(() => {
    fetchTypeSchemes();
    fetchFieldSchemes();
    fetchAllScreens();
    fetchAllFields();
    if (isEditMode) fetchScheme();
  }, [id]);

  useEffect(() => {
    if (selectedTypeSchemeId) fetchTypesForScheme(selectedTypeSchemeId);
  }, [selectedTypeSchemeId]);

  useEffect(() => {
    if (selectedFieldSchemeId) {
      fetchAvailableFields();
    }
  }, [selectedFieldSchemeId]);

  useEffect(() => {
    handleSchemeFilter(fieldSchemeFilter);
  }, [fieldSchemeFilter, fieldSchemes]);

  const fetchTypeSchemes = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/activity-schemes`, {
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
      const response = await fetch(`${base}/api/workspace-settings/field-schemes`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      setFieldSchemes(await response.json());
    } catch (error) {
      console.error('Failed to fetch field schemes');
    }
  };

  const fetchAllScreens = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/screens?screenType=STANDARD`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      setScreens(await response.json());
    } catch (error) {
      console.error('Failed to fetch screens');
    }
  };

  const fetchAllFields = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/fields`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      setAllFields(await response.json());
    } catch (error) {
      console.error('Failed to fetch all fields');
    }
  };

  const handleSchemeFilter = (value: string) => {
    setFieldSchemeFilter(value);
    setShowSchemeDropdown(value.length > 0);
    const filtered = fieldSchemes.filter(scheme => 
      scheme.name.toLowerCase().includes(value.toLowerCase())
    );
    setFilteredSchemes(filtered);
  };

  const fetchTypesForScheme = async (schemeId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/activity-schemes/${schemeId}`, {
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

  const fetchAvailableFields = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/field-schemes/${selectedFieldSchemeId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      const scheme = await response.json();
      setAvailableFields(scheme.fields.map((f: any) => f.field));
    } catch (error) {
      console.error('Failed to fetch available fields');
    }
  };

  const fetchScheme = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/screen-schemes/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      const data = await response.json();

      setName(data.name);
      setDescription(data.description || '');
      setSelectedTypeSchemeId(data.activityTypeSchemeId);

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
    if (!name.trim() || !selectedTypeSchemeId) {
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
        ? `${base}/api/workspace-settings/screen-schemes/${id}`
        : `${base}/api/workspace-settings/screen-schemes`;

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
        }),
      });

      if (!metaResponse.ok) throw new Error();
      const schemeData = await metaResponse.json();
      const schemeId = schemeData.id;

      // Save screen fields for each type
      for (const assignment of assignments) {
        const screenFieldsResponse = await fetch(`${base}/api/workspace-settings/screens/${assignment.screenId}/fields`, {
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

      const assignmentsResponse = await fetch(`${base}/api/workspace-settings/screen-schemes/${schemeId}/assignments`, {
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
    try {
      const token = localStorage.getItem('token');
      
      // Create screen
      const response = await fetch(`${base}/api/workspace-settings/screens`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: screenName,
          screenType: 'STANDARD',
        }),
      });

      if (!response.ok) throw new Error();
      const newScreen = await response.json();

      // Add ALL fields from Field Scheme to the new screen
      const allFieldsPayload = availableFields.map((field: any, index: number) => ({
        fieldId: field.id,
        orderIndex: index,
        required: field.key === 'SUMMARY', // Only Summary required by default
        isLocked: field.isSystem, // System fields locked
      }));

      await fetch(`${base}/api/workspace-settings/screens/${newScreen.id}/fields`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fields: allFieldsPayload }),
      });

      // Refresh screens list
      await fetchAllScreens();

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

    const field = availableFields.find((f: any) => f.id === fieldId);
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

    const field = availableFields.find((f: any) => f.id === fieldId);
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
        isLocked: availableFields.find((fld: any) => fld.id === f.fieldId)?.isSystem || false,
      }));

      const response = await fetch(`${base}/api/workspace-settings/screens/${screenId}/fields`, {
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

  const handleAddField = (fieldId: string) => {
    if (!selectedTypeId) return;
    addFieldToType(selectedTypeId, fieldId);
  };

  const handleReorderFields = (fields: any[]) => {
    if (!selectedTypeId) return;
    const assignment = assignments.find(a => a.activityTypeId === selectedTypeId);
    if (!assignment) return;

    setAssignments(assignments.map(a => 
      a.activityTypeId === selectedTypeId 
        ? { ...a, screenFields: fields }
        : a
    ));

    saveScreenFields(assignment.screenId, fields);
  };

  const handleToggleRequired = (fieldId: string) => {
    if (!selectedTypeId) return;
    toggleRequiredForType(selectedTypeId, fieldId);
  };

  const handleRemoveField = (fieldId: string) => {
    if (!selectedTypeId) return;
    removeFieldFromType(selectedTypeId, fieldId);
  };

  const handleOpenLayoutSettings = (fieldId: string, fieldName: string) => {
    setLayoutSettingsModal({
      isOpen: true,
      fieldId,
      fieldName,
      settings: {}, // TODO: Load existing settings
    });
  };

  const handleSaveLayoutSettings = async (fieldId: string, settings: Record<string, any>) => {
    try {
      const token = localStorage.getItem('token');
      const currentAssignment = assignments.find(a => a.activityTypeId === selectedTypeId);
      
      if (!currentAssignment) {
        console.error('No current assignment found');
        return;
      }

      const response = await fetch(`${base}/api/workspace-settings/screens/${currentAssignment.screenId}/fields/${fieldId}/layout-settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          creationDefaultValue: settings.creationDefaultValue,
          creationRequiredTo: settings.creationRequiredTo,
          creationHideTo: settings.creationHideTo,
          viewHideTo: settings.viewHideTo,
          viewEditableBy: settings.viewEditableBy,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save layout settings');
      }

      console.log('Layout settings saved successfully');
    } catch (error) {
      console.error('Failed to save layout settings:', error);
      alert('Failed to save layout settings');
    }
  };

  const renderIcon = (iconName: string) => {
    if (!iconName) return null;
    const IconComponent = (LucideIcons as any)[iconName];
    return IconComponent ? <IconComponent size={14} /> : null;
  };

  const currentAssignment = selectedTypeId ? assignments.find(a => a.activityTypeId === selectedTypeId) : null;
  const currentScreen = selectedScreenId ? screens.find(s => s.id === selectedScreenId) : null;
  const currentScreenFields = currentScreen?.fields?.map((f: any) => ({
    id: f.field.id,
    name: f.field.name,
    type: f.field.type,
    key: f.field.key,
    isSystem: f.field.isSystem,
    required: f.required,
    orderIndex: f.orderIndex,
  })).sort((a: any, b: any) => a.orderIndex - b.orderIndex) || [];

  const getAvailableForSelection = () => {
    if (!selectedFieldSchemeId) {
      // Show all fields from all schemes when no scheme selected
      return allFields.filter(field => 
        !currentScreenFields.find((sf: any) => sf.id === field.id)
      );
    }
    // Show fields from selected scheme only
    return availableFields.filter(field => 
      !currentScreenFields.find((sf: any) => sf.id === field.id)
    );
  };

  const handleSaveScreen = async () => {
    if (!selectedScreenId || !selectedTypeId) return;
    
    try {
      const token = localStorage.getItem('token');
      // Update screen assignment
      const assignment = assignments.find(a => a.activityTypeId === selectedTypeId);
      if (assignment) {
        assignment.screenId = selectedScreenId;
        setAssignments([...assignments]);
      } else {
        setAssignments([...assignments, {
          activityTypeId: selectedTypeId,
          screenId: selectedScreenId,
          screenFields: currentScreenFields,
        }]);
      }
      setHasUnsavedChanges(false);
    } catch (error) {
      console.error('Failed to save screen assignment');
    }
  };

  const handleCreateScreen = async () => {
    if (!screenSearchQuery.trim()) return;
    
    try {
      const token = localStorage.getItem('token');
      
      // Create new screen
      const response = await fetch(`${base}/api/workspace-settings/screens`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: screenSearchQuery.trim(),
          screenType: 'STANDARD',
        }),
      });

      if (!response.ok) throw new Error();
      const newScreen = await response.json();

      // Add default fields to the new screen
      const defaultFieldsPayload = availableFields.map((field: any, index: number) => ({
        fieldId: field.id,
        orderIndex: index,
        required: field.key === 'SUMMARY', // Only Summary required by default
        isLocked: field.isSystem, // System fields locked
      }));

      await fetch(`${base}/api/workspace-settings/screens/${newScreen.id}/fields`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fields: defaultFieldsPayload }),
      });

      // Refresh screens list
      await fetchAllScreens();

      // Select the new screen
      setSelectedScreen(newScreen);
      setSelectedScreenId(newScreen.id);
      setScreenSearchQuery('');
      setShowCreateScreen(false);
    } catch (error) {
      console.error('Failed to create screen');
      alert('Failed to create screen');
    }
  };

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
          <label style={labelStyle}>Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description..."
            style={textareaStyle}
            rows={3}
          />
        </div>
      </div>

      {activityTypes.length > 0 && (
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

          {/* Screen Configuration */}
          {selectedTypeId && (
            <div style={screenConfigStyle}>
              <div style={screenConfigHeaderStyle}>
                <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>
                  Screen for {activityTypes.find(t => t.id === selectedTypeId)?.name}
                </h3>
              </div>

              <div style={screenSelectorStyle}>
                <div style={fieldStyle}>
                  <label style={labelStyle}>Screen</label>
                  <div style={screenSearchContainerStyle}>
                    {selectedScreen && (
                      <div style={screenTagStyle}>
                        <span>{selectedScreen.name}</span>
                        <button
                          onClick={() => {
                            setSelectedScreen(null);
                            setSelectedScreenId(null);
                            setShowCreateScreen(false);
                          }}
                          style={tagCloseButtonStyle}
                        >
                          ×
                        </button>
                      </div>
                    )}
                    {!selectedScreen && (
                      <div style={screenSearchInputContainerStyle}>
                        <input
                          type="text"
                          value={screenSearchQuery}
                          onChange={(e) => {
                            setScreenSearchQuery(e.target.value);
                            setShowCreateScreen(false);
                          }}
                          placeholder="Search for a screen..."
                          style={inputStyle}
                        />
                        {screenSearchQuery && (
                          <div style={screenSearchResultsStyle}>
                            {screens
                              .filter(screen => 
                                screen.name.toLowerCase().includes(screenSearchQuery.toLowerCase())
                              )
                              .slice(0, 5)
                              .map(screen => (
                                <div
                                  key={screen.id}
                                  onClick={() => {
                                    setSelectedScreen(screen);
                                    setSelectedScreenId(screen.id);
                                    setScreenSearchQuery('');
                                    setShowCreateScreen(false);
                                  }}
                                  style={screenSearchResultItemStyle}
                                >
                                  {screen.name}
                                </div>
                              ))}
                            {screens.filter(screen => 
                              screen.name.toLowerCase().includes(screenSearchQuery.toLowerCase())
                            ).length === 0 && (
                              <div
                                onClick={() => setShowCreateScreen(true)}
                                style={createScreenOptionStyle}
                              >
                                + Create "{screenSearchQuery}" (Standard Screen)
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Two-Panel Layout */}
              <div style={twoPanelLayoutStyle}>
                {/* Left Panel: Screen Fields */}
                <div style={leftPanelStyle}>
                  <div style={panelHeaderStyle}>
                    <h4 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Screen Fields</h4>
                    <button
                      onClick={handleSaveScreen}
                      disabled={!hasUnsavedChanges}
                      style={{
                        ...saveScreenButtonStyle,
                        opacity: hasUnsavedChanges ? 1 : 0.5,
                        cursor: hasUnsavedChanges ? 'pointer' : 'not-allowed',
                      }}
                    >
                      Save Screen
                    </button>
                  </div>
                  <div style={fieldsListStyle}>
                    {currentScreenFields.map((field: any, index: number) => (
                      <div key={field.id} style={selectedFieldItemStyle}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
                          <div>
                            <div style={{ fontWeight: 500, fontSize: 14, color: '#111827' }}>
                              {field.name}
                              {field.isSystem && (
                                <span style={{ marginLeft: 6, color: '#10B981' }}>
                                  🔒
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 12, color: '#667085' }}>{field.type}</div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <input
                            type="checkbox"
                            checked={field.required}
                            onChange={() => handleToggleRequired(field.id)}
                            disabled={field.key === 'SUMMARY'}
                            style={{ marginRight: 8 }}
                          />
                          <button
                            onClick={() => handleOpenLayoutSettings(field.id, field.name)}
                            style={settingsButtonStyle}
                          >
                            ⚙️
                          </button>
                          {!field.isSystem && (
                            <button
                              onClick={() => handleRemoveField(field.id)}
                              style={removeButtonStyle}
                            >
                              <X size={16} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right Panel: Available Fields */}
                <div style={rightPanelStyle}>
                  <div style={panelHeaderStyle}>
                    <h4 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>Available Fields</h4>
                  </div>
                  
                  {/* Field Scheme Filter */}
                  <div style={{ padding: '12px 16px', borderBottom: '1px solid #EAECF0' }}>
                    <label style={labelStyle}>Filter by Field Scheme</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="text"
                        value={fieldSchemeFilter}
                        onChange={(e) => setFieldSchemeFilter(e.target.value)}
                        placeholder="Type to search field schemes..."
                        style={{...inputStyle, width: '100%'}}
                      />
                      {showSchemeDropdown && (
                        <div style={dropdownStyle}>
                          {filteredSchemes.map(scheme => (
                            <div
                              key={scheme.id}
                              onClick={() => {
                                setSelectedFieldSchemeId(scheme.id);
                                setFieldSchemeFilter('');
                                setShowSchemeDropdown(false);
                              }}
                              style={dropdownItemStyle}
                            >
                              {scheme.name}
                            </div>
                          ))}
                          {filteredSchemes.length === 0 && (
                            <div style={dropdownItemStyle}>No schemes found</div>
                          )}
                        </div>
                      )}
                    </div>
                    {selectedFieldSchemeId && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                        <span style={{ fontSize: 12, color: '#667085' }}>
                          Selected: {fieldSchemes.find(s => s.id === selectedFieldSchemeId)?.name}
                        </span>
                        <button 
                          onClick={() => {
                            setSelectedFieldSchemeId('');
                            setFieldSchemeFilter('');
                            setShowSchemeDropdown(false);
                          }}
                          style={clearFilterBtnStyle}
                          title="Clear filter"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Field Search */}
                  <div style={{ padding: '12px 16px', borderBottom: '1px solid #EAECF0' }}>
                    <input
                      type="text"
                      value={fieldSearchQuery}
                      onChange={(e) => setFieldSearchQuery(e.target.value)}
                      placeholder="Search fields..."
                      style={{...inputStyle, width: '100%'}}
                    />
                  </div>

                  <div style={fieldsListStyle}>
                    {getAvailableForSelection()
                      .filter(field => 
                        !fieldSearchQuery || 
                        field.name.toLowerCase().includes(fieldSearchQuery.toLowerCase())
                      )
                      .map(field => (
                        <div key={field.id} style={availableFieldItemStyle}>
                          <div>
                            <div style={{ fontWeight: 500, fontSize: 14 }}>{field.name}</div>
                            <div style={{ fontSize: 12, color: '#667085' }}>{field.type}</div>
                          </div>
                          <button onClick={() => handleAddField(field.id)} style={addBtnStyle}>
                            <Plus size={16} />
                          </button>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Layout Settings Modal */}
      <LayoutSettingsModal
        isOpen={layoutSettingsModal.isOpen}
        onClose={() => setLayoutSettingsModal({ ...layoutSettingsModal, isOpen: false })}
        fieldName={layoutSettingsModal.fieldName}
        currentSettings={layoutSettingsModal.settings}
        onSave={(settings) => handleSaveLayoutSettings(layoutSettingsModal.fieldId, settings)}
      />

      {/* Create Screen Confirmation Modal */}
      {showCreateScreen && (
        <div style={modalOverlayStyle} onClick={() => setShowCreateScreen(false)}>
          <div style={modalContentStyle} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeaderStyle}>
              <h3 style={modalTitleStyle}>Create New Screen</h3>
              <button onClick={() => setShowCreateScreen(false)} style={modalCloseButtonStyle}>
                ×
              </button>
            </div>
            <div style={modalBodyStyle}>
              <p>Create a new Standard Screen named "{screenSearchQuery}"?</p>
              <p style={{ fontSize: 12, color: '#667085', marginTop: 8 }}>
                This will create a screen with default fields from the selected field scheme.
              </p>
            </div>
            <div style={modalFooterStyle}>
              <button onClick={() => setShowCreateScreen(false)} style={modalCancelButtonStyle}>
                Cancel
              </button>
              <button onClick={handleCreateScreen} style={modalConfirmButtonStyle}>
                Create Screen
              </button>
            </div>
          </div>
        </div>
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

// New two-panel layout styles
const twoPanelLayoutStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '66% 33%',
  gap: 16,
  height: 600,
};

const leftPanelStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
};

const rightPanelStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
};
const saveBtnStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', border: 'none', borderRadius: 6, background: '#111827', color: '#fff', fontSize: 14, fontWeight: 500, cursor: 'pointer' };

// New styles for the updated layout
const textareaStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  fontSize: 14,
  outline: 'none',
  resize: 'vertical',
  fontFamily: 'inherit',
};

const screenConfigStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
  flex: 1,
};

const screenConfigHeaderStyle: React.CSSProperties = {
  padding: '16px 0',
  borderBottom: '1px solid #EAECF0',
};

const screenSelectorStyle: React.CSSProperties = {
  padding: '16px',
  background: '#F9FAFB',
  borderRadius: 8,
};

const panelHeaderStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '12px 16px',
  background: '#F9FAFB',
  borderBottom: '1px solid #EAECF0',
  borderRadius: '8px 8px 0 0',
};

const saveScreenButtonStyle: React.CSSProperties = {
  padding: '6px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  background: '#fff',
  color: '#344054',
  fontSize: 12,
  fontWeight: 500,
  cursor: 'pointer',
};

const fieldsListStyle: React.CSSProperties = {
  maxHeight: 400,
  overflowY: 'auto',
  padding: '8px',
};

const fieldItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  padding: '8px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  marginBottom: 4,
  background: '#fff',
  gap: 8,
};

const settingsButtonStyle: React.CSSProperties = {
  padding: '4px 8px',
  border: '1px solid #EAECF0',
  borderRadius: 4,
  background: '#fff',
  color: '#667085',
  fontSize: 12,
  cursor: 'pointer',
};

const removeButtonStyle: React.CSSProperties = {
  padding: '4px 8px',
  border: '1px solid #EAECF0',
  borderRadius: 4,
  background: '#fff',
  color: '#DC2626',
  fontSize: 12,
  cursor: 'pointer',
};

const addButtonStyle: React.CSSProperties = {
  padding: '4px 8px',
  border: '1px solid #EAECF0',
  borderRadius: 4,
  background: '#10B981',
  color: '#fff',
  fontSize: 12,
  cursor: 'pointer',
};

// Screen search styles
const screenSearchContainerStyle: React.CSSProperties = {
  position: 'relative',
  width: '100%',
};

const screenTagStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '6px 12px',
  background: '#F0F9FF',
  border: '1px solid #6C8EBF',
  borderRadius: 6,
  fontSize: 14,
  color: '#111827',
};

const tagCloseButtonStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#667085',
  cursor: 'pointer',
  fontSize: 16,
  padding: 0,
  width: 20,
  height: 20,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const screenSearchInputContainerStyle: React.CSSProperties = {
  position: 'relative',
  width: '100%',
};

const screenSearchResultsStyle: React.CSSProperties = {
  position: 'absolute',
  top: '100%',
  left: 0,
  right: 0,
  background: '#fff',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
  zIndex: 10,
  maxHeight: 200,
  overflowY: 'auto',
};

const screenSearchResultItemStyle: React.CSSProperties = {
  padding: '8px 12px',
  cursor: 'pointer',
  fontSize: 14,
  color: '#111827',
  borderBottom: '1px solid #F3F4F6',
};

const createScreenOptionStyle: React.CSSProperties = {
  padding: '8px 12px',
  cursor: 'pointer',
  fontSize: 14,
  color: '#10B981',
  background: '#F0FDF4',
  borderBottom: '1px solid #F3F4F6',
  fontWeight: 500,
};

// Additional styles from ScreenEditor
const availableFieldItemStyle: React.CSSProperties = { 
  display: 'flex', 
  alignItems: 'center', 
  justifyContent: 'space-between', 
  padding: 12, 
  border: '1px solid #EAECF0', 
  borderRadius: 6, 
  background: '#fff' 
};

const selectedFieldItemStyle: React.CSSProperties = { 
  display: 'flex', 
  alignItems: 'center', 
  justifyContent: 'space-between', 
  padding: 12, 
  border: '1px solid #EAECF0', 
  borderRadius: 6, 
  marginBottom: 8,
  background: '#fff'
};

const addBtnStyle: React.CSSProperties = { 
  background: 'none', 
  border: '1px solid #EAECF0', 
  borderRadius: 6, 
  padding: 6, 
  cursor: 'pointer', 
  display: 'flex', 
  alignItems: 'center', 
  color: '#667085' 
};

const dropdownStyle: React.CSSProperties = { 
  position: 'absolute', 
  top: '100%', 
  left: 0, 
  right: 0, 
  background: '#fff', 
  border: '1px solid #EAECF0', 
  borderRadius: 6, 
  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', 
  zIndex: 1000, 
  maxHeight: 200, 
  overflowY: 'auto' 
};

const dropdownItemStyle: React.CSSProperties = { 
  padding: '8px 12px', 
  cursor: 'pointer', 
  fontSize: 14, 
  color: '#344054', 
  borderBottom: '1px solid #F3F4F6' 
};

const clearFilterBtnStyle: React.CSSProperties = { 
  background: 'none', 
  border: 'none', 
  cursor: 'pointer', 
  padding: 2, 
  display: 'flex', 
  alignItems: 'center', 
  color: '#667085', 
  borderRadius: 4 
};

// Modal styles
const modalOverlayStyle: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  background: 'rgba(0, 0, 0, 0.5)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
};

const modalContentStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 12,
  width: '90%',
  maxWidth: 400,
  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
};

const modalHeaderStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '20px 24px',
  borderBottom: '1px solid #EAECF0',
};

const modalTitleStyle: React.CSSProperties = {
  fontSize: 18,
  fontWeight: 600,
  color: '#111827',
  margin: 0,
};

const modalCloseButtonStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 4,
  color: '#667085',
  fontSize: 20,
};

const modalBodyStyle: React.CSSProperties = {
  padding: '20px 24px',
};

const modalFooterStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: 12,
  padding: '16px 24px',
  borderTop: '1px solid #EAECF0',
};

const modalCancelButtonStyle: React.CSSProperties = {
  padding: '8px 16px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  background: '#fff',
  color: '#344054',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

const modalConfirmButtonStyle: React.CSSProperties = {
  padding: '8px 16px',
  border: 'none',
  borderRadius: 6,
  background: '#10B981',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

