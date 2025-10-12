import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, X, Plus, Save, Grip } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { DndContext, closestCenter, DragEndEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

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
              assignments={assignments}
              setAssignments={setAssignments}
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
  assignments,
  setAssignments,
  onUpdateScreen,
  onCreateScreen,
  onAddField,
  onRemoveField,
  onToggleRequired,
}: any) {
  const [screenSearch, setScreenSearch] = useState('');
  const [showScreenDropdown, setShowScreenDropdown] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [fieldSearch, setFieldSearch] = useState('');

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  const filteredScreens = screens.filter((s: any) =>
    s.name.toLowerCase().includes(screenSearch.toLowerCase())
  );

  const filteredFields = fieldSchemeFields.filter((f: any) => {
    const matchesSearch = !fieldSearch || f.name.toLowerCase().includes(fieldSearch.toLowerCase());
    const notInScreen = !assignment || !assignment.screenFields.find((sf: any) => sf.fieldId === f.id);
    return matchesSearch && notInScreen;
  });

  const currentScreen = assignment ? screens.find((s: any) => s.id === assignment.screenId) : null;
  const currentFields = assignment?.screenFields.map((sf: any) => ({
    ...sf,
    field: fieldSchemeFields.find((f: any) => f.id === sf.fieldId),
  })).sort((a: any, b: any) => a.orderIndex - b.orderIndex) || [];

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || !assignment || active.id === over.id) return;

    const oldIndex = currentFields.findIndex((f: any) => f.fieldId === active.id);
    const newIndex = currentFields.findIndex((f: any) => f.fieldId === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    // Reorder locally
    const reordered = [...currentFields];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);

    // Update orderIndex
    const updatedFields = reordered.map((f: any, idx: number) => ({
      ...f,
      orderIndex: idx,
    }));

    // Update state
    const newAssignments = assignments.map((a: any) =>
      a.activityTypeId === typeId
        ? { ...a, screenFields: updatedFields }
        : a
    );
    setAssignments(newAssignments);

    // Save to backend
    const token = localStorage.getItem('token');
    await fetch(`http://localhost:4003/api/screens/${assignment.screenId}/fields`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        fields: updatedFields.map((f: any) => ({
          fieldId: f.fieldId,
          orderIndex: f.orderIndex,
          required: f.required,
        })),
      }),
    });
  };

  const clearScreen = () => {
    // Remove the assignment for this type
    setAssignments(assignments.filter((a: any) => a.activityTypeId !== typeId));
    setScreenSearch('');
    setShowScreenDropdown(false);
  };

  const selectScreen = (screenId: string) => {
    onUpdateScreen(typeId, screenId);
    setScreenSearch('');
    setShowScreenDropdown(false);
  };

  const createScreen = async (screenName: string) => {
    await onCreateScreen(typeId, screenName);
    setScreenSearch('');
    setShowScreenDropdown(false);
  };

  return (
    <div style={editorPanelStyle}>
      <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>
        Screen for {typeName}
      </h3>

      {/* Improvement #1: Screen Selector with Better Spacing */}
      <div style={{ marginBottom: 24 }}>
        <label style={{ ...labelStyle, marginBottom: 8 }}>Select Screen</label>
        
        <div style={{ position: 'relative' }}>
          {currentScreen ? (
            <div style={selectedScreenStyle}>
              <span style={{ flex: 1, fontSize: 14 }}>{currentScreen.name}</span>
              <button
                onClick={clearScreen}
                style={clearScreenBtnStyle}
                title="Clear selection"
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            <input
              type="text"
              value={screenSearch}
              onChange={(e) => {
                setScreenSearch(e.target.value);
                setShowScreenDropdown(true);
                setShowCreate(e.target.value.length > 0 && filteredScreens.length === 0);
              }}
              onFocus={() => setShowScreenDropdown(true)}
              placeholder="Search or create screen..."
              style={inputStyle}
            />
          )}

          {showScreenDropdown && !currentScreen && screenSearch && (
            <div style={dropdownStyle}>
              {filteredScreens.map((screen: any) => (
                <div
                  key={screen.id}
                  onClick={() => selectScreen(screen.id)}
                  style={dropdownItemStyle}
                >
                  {screen.name}
                </div>
              ))}

              {showCreate && (
                <div
                  onClick={() => createScreen(screenSearch)}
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
        </div>
      </div>

      {/* Improvement #2: Two Column Layout for Fields */}
      {assignment && (
        <div style={twoColumnLayoutStyle}>
          {/* Left Column: Screen Fields (70%) */}
          <div style={screenFieldsColumnStyle}>
            <h4 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: '#111827' }}>
              Screen Fields ({currentFields.length})
            </h4>
            
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={currentFields.map((f: any) => f.fieldId)} strategy={verticalListSortingStrategy}>
                <div style={fieldsListStyle}>
                  {currentFields.map((sf: any, index: number) => (
                    <SortableFieldItem
                      key={sf.fieldId}
                      sf={sf}
                      index={index}
                      onToggleRequired={() => onToggleRequired(typeId, sf.fieldId)}
                      onRemove={() => onRemoveField(typeId, sf.fieldId)}
                    />
                  ))}

                  {currentFields.length === 0 && (
                    <div style={{ textAlign: 'center', padding: 32, color: '#667085', fontSize: 13 }}>
                      No fields in screen. Add fields from the right panel.
                    </div>
                  )}
                </div>
              </SortableContext>
            </DndContext>
          </div>

          {/* Right Column: Available Fields (30%) */}
          <div style={availableFieldsColumnStyle}>
            <h4 style={{ fontSize: 14, fontWeight: 600, marginBottom: 8, color: '#111827' }}>
              Add Fields
            </h4>
            
            <input
              type="text"
              value={fieldSearch}
              onChange={(e) => setFieldSearch(e.target.value)}
              placeholder="Search fields..."
              style={{ ...inputStyle, marginBottom: 12 }}
            />

            <div style={{ fontSize: 12, fontWeight: 500, color: '#667085', marginBottom: 8 }}>
              Available Fields
            </div>

            <div style={availableFieldsListStyle}>
              {filteredFields.map((field: any) => (
                <div key={field.id} style={availableFieldItemStyle}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500, fontSize: 12, color: '#344054' }}>
                      {field.name}
                    </div>
                    <div style={{ fontSize: 10, color: '#667085' }}>{field.type}</div>
                  </div>
                  <button
                    onClick={() => onAddField(typeId, field.id)}
                    style={addFieldBtnStyle}
                    title="Add to screen"
                  >
                    &lt;
                  </button>
                </div>
              ))}

              {filteredFields.length === 0 && (
                <div style={{ textAlign: 'center', padding: 16, color: '#667085', fontSize: 11 }}>
                  {fieldSearch ? 'No matching fields' : 'All fields added'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Sortable field item component
function SortableFieldItem({ sf, index, onToggleRequired, onRemove }: any) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: sf.fieldId });

  const style = {
    ...screenFieldItemStyle,
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    cursor: 'grab',
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
        <div {...listeners} style={{ display: 'flex', alignItems: 'center', cursor: 'grab', color: '#667085' }}>
          <Grip size={16} />
        </div>
        <span style={{ color: '#667085', fontSize: 12, fontWeight: 500, width: 20 }}>
          {index + 1}
        </span>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 500, fontSize: 13, color: '#111827' }}>
            {sf.field?.name}
            {sf.field?.isSystem && (
              <span style={{ fontSize: 10, color: '#10B981', marginLeft: 6, background: '#F0FDF4', padding: '2px 6px', borderRadius: 3 }}>
                SYSTEM
              </span>
            )}
          </div>
          <div style={{ fontSize: 11, color: '#667085' }}>{sf.field?.type}</div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <label style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 6, 
          cursor: sf.field?.key === 'SUMMARY' ? 'not-allowed' : 'pointer',
          fontSize: 12,
          color: '#667085',
        }}>
          <input
            type="checkbox"
            checked={sf.required}
            onChange={onToggleRequired}
            disabled={sf.field?.key === 'SUMMARY'}
          />
          Required
        </label>

        {!sf.field?.isSystem && (
          <button
            onClick={onRemove}
            style={removeFieldBtnStyle}
            title="Remove from screen"
          >
            <X size={14} />
          </button>
        )}
      </div>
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
const dropdownStyle: React.CSSProperties = { position: 'absolute', zIndex: 10, background: '#fff', border: '1px solid #EAECF0', borderRadius: 6, marginTop: 4, maxHeight: 200, overflowY: 'auto', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', width: '100%' };
const dropdownItemStyle: React.CSSProperties = { padding: '10px 12px', cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', borderBottom: '1px solid #F3F4F6' };
const saveBtnStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', border: 'none', borderRadius: 6, background: '#111827', color: '#fff', fontSize: 14, fontWeight: 500, cursor: 'pointer' };

// Improvement #1: Screen selector styles
const selectedScreenStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '8px 12px',
  border: '1px solid #10B981',
  borderRadius: 6,
  background: '#F0FDF4',
};

const clearScreenBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 4,
  display: 'flex',
  alignItems: 'center',
  color: '#667085',
};

// Improvement #2: Two column layout styles
const twoColumnLayoutStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '70% 30%',
  gap: 16,
};

const screenFieldsColumnStyle: React.CSSProperties = {
  border: '1px solid #EAECF0',
  borderRadius: 8,
  padding: 16,
  background: '#fff',
};

const availableFieldsColumnStyle: React.CSSProperties = {
  border: '1px solid #EAECF0',
  borderRadius: 8,
  padding: 16,
  background: '#FAFBFC',
};

const fieldsListStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  maxHeight: 400,
  overflowY: 'auto',
};

const screenFieldItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: 12,
  border: '1px solid #EAECF0',
  borderRadius: 6,
  background: '#fff',
};

const availableFieldsListStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  maxHeight: 350,
  overflowY: 'auto',
};

const availableFieldItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: 8,
  border: '1px solid #EAECF0',
  borderRadius: 4,
  background: '#fff',
};

const addFieldBtnStyle: React.CSSProperties = {
  background: '#10B981',
  border: 'none',
  borderRadius: 4,
  padding: '4px 10px',
  cursor: 'pointer',
  color: '#fff',
  fontSize: 12,
  fontWeight: 600,
};

const removeFieldBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 4,
  display: 'flex',
  alignItems: 'center',
  color: '#B42318',
};

