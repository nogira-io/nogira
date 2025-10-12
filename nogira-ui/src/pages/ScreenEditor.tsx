import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, X, Plus, Grip, Lock } from 'lucide-react';
import { DndContext, closestCenter, DragEndEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

type FieldDefinition = {
  id: string;
  key: string;
  name: string;
  type: string;
  isSystem: boolean;
};

type ScreenField = {
  fieldId: string;
  field: FieldDefinition;
  orderIndex: number;
  required: boolean;
  isLocked: boolean;
};

export default function ScreenEditor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = id && id !== 'new';

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [screenType, setScreenType] = useState<'STANDARD' | 'TRANSITION'>('STANDARD');
  const [selectedFieldSchemeId, setSelectedFieldSchemeId] = useState('');
  const [fieldSchemes, setFieldSchemes] = useState<any[]>([]);
  const [availableFields, setAvailableFields] = useState<FieldDefinition[]>([]);
  const [screenFields, setScreenFields] = useState<ScreenField[]>([]);
  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchFieldSchemes();
    if (isEditMode) {
      fetchScreen();
    }
  }, [id]);

  useEffect(() => {
    if (selectedFieldSchemeId) {
      fetchFieldsForScheme(selectedFieldSchemeId);
    }
  }, [selectedFieldSchemeId]);

  const fetchFieldSchemes = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:4003/api/field-schemes', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      const data = await response.json();
      setFieldSchemes(data);
    } catch (error) {
      console.error('Failed to fetch field schemes');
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

      const fields = scheme.fields.map((f: any) => f.field);
      setAvailableFields(fields);
    } catch (error) {
      console.error('Failed to fetch fields for scheme');
    }
  };

  const fetchScreen = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:4003/api/screens/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      const data = await response.json();

      setName(data.name);
      setDescription(data.description || '');
      setScreenType(data.screenType);
      setSelectedFieldSchemeId(data.fieldSchemeId);

      const fields = data.fields.map((f: any) => ({
        fieldId: f.field.id,
        field: f.field,
        orderIndex: f.orderIndex,
        required: f.required,
        isLocked: f.isLocked,
      }));
      setScreenFields(fields);
    } catch (error) {
      console.error('Failed to fetch screen');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!name.trim() || !selectedFieldSchemeId) {
      alert('Please enter name and select Field Scheme');
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('token');

      const metaUrl = isEditMode
        ? `http://localhost:4003/api/screens/${id}`
        : 'http://localhost:4003/api/screens';

      const metaResponse = await fetch(metaUrl, {
        method: isEditMode ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          screenType,
          fieldSchemeId: selectedFieldSchemeId,
        }),
      });

      if (!metaResponse.ok) {
        const error = await metaResponse.json();
        throw new Error(error.error);
      }

      const screenData = await metaResponse.json();
      const screenId = screenData.id;

      // Save fields
      const fieldsPayload = screenFields.map(f => ({
        fieldId: f.fieldId,
        orderIndex: f.orderIndex,
        required: f.required,
        isLocked: f.isLocked,
      }));

      const fieldsResponse = await fetch(`http://localhost:4003/api/screens/${screenId}/fields`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fields: fieldsPayload }),
      });

      if (!fieldsResponse.ok) throw new Error();

      navigate('/settings/activity-screens');
    } catch (error: any) {
      console.error('Failed to save screen:', error);
      alert(error.message || 'Failed to save screen');
    } finally {
      setSaving(false);
    }
  };

  const addField = (field: FieldDefinition) => {
    if (screenFields.find(f => f.fieldId === field.id)) return;

    const newField: ScreenField = {
      fieldId: field.id,
      field,
      orderIndex: screenFields.length,
      required: false,
      isLocked: false,
    };

    setScreenFields([...screenFields, newField]);
  };

  const removeField = (fieldId: string) => {
    const field = screenFields.find(f => f.fieldId === fieldId);
    if (field?.isLocked) {
      alert('Locked fields cannot be removed');
      return;
    }

    setScreenFields(screenFields.filter(f => f.fieldId !== fieldId));
  };

  const toggleRequired = (fieldId: string) => {
    setScreenFields(screenFields.map(f => {
      if (f.fieldId === fieldId) {
        if (f.field.key === 'SUMMARY') return f;
        return { ...f, required: !f.required };
      }
      return f;
    }));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = screenFields.findIndex(f => f.fieldId === active.id);
    const newIndex = screenFields.findIndex(f => f.fieldId === over.id);

    const reordered = [...screenFields];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);

    const updated = reordered.map((f, i) => ({ ...f, orderIndex: i }));
    setScreenFields(updated);
  };

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const getAvailableForSelection = () => {
    return availableFields.filter(f => !screenFields.find(sf => sf.fieldId === f.id));
  };

  if (loading) {
    return (
      <div style={containerStyle}>
        <div style={{ fontSize: 14, color: '#667085' }}>Loading...</div>
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      <div style={headerStyle}>
        <button onClick={() => navigate('/settings/activity-screens')} style={backBtnStyle}>
          <ArrowLeft size={20} />
          Back to Screens
        </button>
      </div>

      <h2 style={{ fontSize: 24, fontWeight: 600, marginBottom: 24 }}>
        {isEditMode ? 'Edit Screen' : 'Create Screen'}
      </h2>

      <div style={sectionStyle}>
        <div style={fieldStyle}>
          <label style={labelStyle}>Screen Name *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Story Screen"
            style={inputStyle}
          />
        </div>

        <div style={fieldStyle}>
          <label style={labelStyle}>Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description"
            style={inputStyle}
          />
        </div>
      </div>

      <div style={sectionStyle}>
        <div style={fieldStyle}>
          <label style={labelStyle}>Screen Type *</label>
          <select
            value={screenType}
            onChange={(e) => setScreenType(e.target.value as any)}
            style={selectStyle}
            disabled={isEditMode ? true : false}
          >
            <option value="STANDARD">Standard</option>
            <option value="TRANSITION">Transition</option>
          </select>
          {isEditMode && (
            <div style={{ fontSize: 11, color: '#667085', marginTop: 4 }}>
              Type cannot be changed after creation
            </div>
          )}
        </div>

        <div style={fieldStyle}>
          <label style={labelStyle}>Field Scheme *</label>
          <select
            value={selectedFieldSchemeId}
            onChange={(e) => setSelectedFieldSchemeId(e.target.value)}
            style={selectStyle}
          >
            <option value="">Select a field scheme...</option>
            {fieldSchemes.map(scheme => (
              <option key={scheme.id} value={scheme.id}>
                {scheme.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {availableFields.length > 0 && (
        <div style={columnsContainerStyle}>
          <div style={columnStyle}>
            <h3 style={columnHeaderStyle}>Available Fields</h3>
            <div style={fieldListStyle}>
              {getAvailableForSelection().map(field => (
                <div key={field.id} style={availableFieldItemStyle}>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: 14 }}>{field.name}</div>
                    <div style={{ fontSize: 12, color: '#667085' }}>{field.type}</div>
                  </div>
                  <button onClick={() => addField(field)} style={addBtnStyle}>
                    <Plus size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div style={columnStyle}>
            <h3 style={columnHeaderStyle}>Screen Fields ({screenFields.length})</h3>
            <p style={{ fontSize: 12, color: '#667085', marginBottom: 12 }}>
              Drag to reorder. Locked fields can't be removed.
            </p>

            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={screenFields.map(f => f.fieldId)} strategy={verticalListSortingStrategy}>
                <div style={fieldListStyle}>
                  {screenFields.map(screenField => (
                    <SortableScreenField
                      key={screenField.fieldId}
                      screenField={screenField}
                      onRemove={removeField}
                      onToggleRequired={toggleRequired}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </div>
        </div>
      )}

      <div style={actionsStyle}>
        <button onClick={() => navigate('/settings/activity-screens')} style={cancelBtnStyle}>
          Cancel
        </button>
        <button
          onClick={handleSave}
          disabled={saving || !name.trim() || !selectedFieldSchemeId}
          style={{
            ...saveBtnStyle,
            opacity: (!name.trim() || !selectedFieldSchemeId) ? 0.5 : 1,
          }}
        >
          {saving ? 'Saving...' : 'Save Screen'}
        </button>
      </div>
    </div>
  );
}

function SortableScreenField({
  screenField,
  onRemove,
  onToggleRequired,
}: {
  screenField: ScreenField;
  onRemove: (fieldId: string) => void;
  onToggleRequired: (fieldId: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: screenField.fieldId,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isSummary = screenField.field.key === 'SUMMARY';

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        ...selectedFieldItemStyle,
        background: screenField.isLocked ? '#F9FAFB' : '#fff',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
        <div {...attributes} {...listeners} style={{ cursor: 'grab', color: '#667085' }}>
          <Grip size={16} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 500, fontSize: 14, color: '#111827' }}>
            {screenField.field.name}
            {screenField.isLocked && <Lock size={12} style={{ marginLeft: 6, color: '#10B981', display: 'inline' }} />}
          </div>
          <div style={{ fontSize: 12, color: '#667085' }}>{screenField.field.type}</div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: isSummary ? 'not-allowed' : 'pointer' }}>
          <input
            type="checkbox"
            checked={screenField.required}
            onChange={() => onToggleRequired(screenField.fieldId)}
            disabled={isSummary}
          />
          <span style={{ fontSize: 13, color: '#667085' }}>Required</span>
        </label>

        {!screenField.isLocked && (
          <button onClick={() => onRemove(screenField.fieldId)} style={removeBtnStyle}>
            <X size={16} />
          </button>
        )}
      </div>
    </div>
  );
}

const containerStyle: React.CSSProperties = { padding: '24px 32px', maxWidth: 1400 };
const headerStyle: React.CSSProperties = { marginBottom: 24 };
const backBtnStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px', background: 'none', border: '1px solid #EAECF0', borderRadius: 6, fontSize: 14, color: '#344054', cursor: 'pointer' };
const sectionStyle: React.CSSProperties = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 };
const fieldStyle: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6 };
const labelStyle: React.CSSProperties = { fontSize: 14, fontWeight: 500, color: '#344054' };
const inputStyle: React.CSSProperties = { padding: '8px 12px', border: '1px solid #EAECF0', borderRadius: 6, fontSize: 14, outline: 'none' };
const selectStyle: React.CSSProperties = { width: '100%', padding: '8px 12px', border: '1px solid #EAECF0', borderRadius: 6, fontSize: 14, outline: 'none', background: '#fff' };
const columnsContainerStyle: React.CSSProperties = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 32 };
const columnStyle: React.CSSProperties = { border: '1px solid #EAECF0', borderRadius: 8, padding: 16, background: '#fff' };
const columnHeaderStyle: React.CSSProperties = { fontSize: 16, fontWeight: 600, marginBottom: 12, color: '#111827' };
const fieldListStyle: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 500, overflowY: 'auto' };
const availableFieldItemStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 12, border: '1px solid #EAECF0', borderRadius: 6, background: '#fff' };
const selectedFieldItemStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 12, border: '1px solid #EAECF0', borderRadius: 6, marginBottom: 8 };
const addBtnStyle: React.CSSProperties = { background: 'none', border: '1px solid #EAECF0', borderRadius: 6, padding: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', color: '#667085' };
const removeBtnStyle: React.CSSProperties = { background: 'none', border: 'none', cursor: 'pointer', padding: 4, display: 'flex', alignItems: 'center', color: '#B42318' };
const actionsStyle: React.CSSProperties = { display: 'flex', gap: 12, justifyContent: 'flex-end', paddingTop: 24, borderTop: '1px solid #EAECF0' };
const cancelBtnStyle: React.CSSProperties = { padding: '8px 16px', border: '1px solid #EAECF0', borderRadius: 6, background: '#fff', color: '#344054', fontSize: 14, fontWeight: 500, cursor: 'pointer' };
const saveBtnStyle: React.CSSProperties = { padding: '8px 16px', border: 'none', borderRadius: 6, background: '#111827', color: '#fff', fontSize: 14, fontWeight: 500, cursor: 'pointer' };

