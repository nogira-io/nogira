import { useEffect, useState } from 'react';
const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, X, Plus, Grip } from 'lucide-react';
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

type SelectedField = {
  fieldId: string;
  field: FieldDefinition;
  required: boolean;
  hidden: boolean;
  orderIndex: number;
};

export default function FieldSchemeBuilder() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = id && id !== 'new';

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [availableFields, setAvailableFields] = useState<FieldDefinition[]>([]);
  const [selectedFields, setSelectedFields] = useState<SelectedField[]>([]);
  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchFields();
    if (isEditMode) {
      fetchScheme();
    }
  }, [id]);

  const fetchFields = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/fields`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch fields');
      const data = await response.json();
      
      // Filter active fields only
      const active = data.filter((f: any) => f.settings?.isActive !== false);
      setAvailableFields(active);

      // If creating new, auto-add system fields
      if (!isEditMode) {
        const systemFields = active.filter((f: any) => f.isSystem);
        const selected = systemFields.map((f: any, index: number) => ({
          fieldId: f.id,
          field: f,
          required: f.key === 'SUMMARY', // Summary always required
          hidden: false,
          orderIndex: index,
        }));
        setSelectedFields(selected);
      }
    } catch (error) {
      console.error('Failed to fetch fields:', error);
    }
  };

  const fetchScheme = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/field-schemes/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch scheme');
      const data = await response.json();

      setName(data.name);
      setDescription(data.description || '');

      const selected = data.fields.map((f: any) => ({
        fieldId: f.field.id,
        field: f.field,
        required: f.required,
        hidden: f.hidden,
        orderIndex: f.orderIndex,
      }));
      setSelectedFields(selected);
    } catch (error) {
      console.error('Failed to fetch scheme:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      alert('Please enter a scheme name');
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      
      // Create/update scheme metadata
      const metaUrl = isEditMode
        ? `${base}/api/workspace-settings/field-schemes/${id}`
        : `${base}/api/workspace-settings/field-schemes`;
      
      const metaResponse = await fetch(metaUrl, {
        method: isEditMode ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
        }),
      });

      if (!metaResponse.ok) {
        const error = await metaResponse.json();
        throw new Error(error.error);
      }

      const schemeData = await metaResponse.json();
      const schemeId = schemeData.id;

      // Save fields
      const fieldsPayload = selectedFields.map(f => ({
        fieldId: f.fieldId,
        required: f.required,
        hidden: f.hidden,
        orderIndex: f.orderIndex,
      }));

      const fieldsResponse = await fetch(`${base}/api/workspace-settings/field-schemes/${schemeId}/fields`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fields: fieldsPayload }),
      });

      if (!fieldsResponse.ok) {
        const error = await fieldsResponse.json();
        throw new Error(error.error);
      }

      navigate('/settings/activity-field-schemes');
    } catch (error: any) {
      console.error('Failed to save scheme:', error);
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  const addField = (field: FieldDefinition) => {
    if (selectedFields.find(f => f.fieldId === field.id)) return;

    const newField: SelectedField = {
      fieldId: field.id,
      field,
      required: false,
      hidden: false,
      orderIndex: selectedFields.length,
    };

    setSelectedFields([...selectedFields, newField]);
  };

  const removeField = (fieldId: string) => {
    const field = selectedFields.find(f => f.fieldId === fieldId);
    if (field?.field.isSystem) {
      alert('System fields cannot be removed');
      return;
    }

    setSelectedFields(selectedFields.filter(f => f.fieldId !== fieldId));
  };

  const toggleRequired = (fieldId: string) => {
    setSelectedFields(selectedFields.map(f => {
      if (f.fieldId === fieldId) {
        // Summary always required
        if (f.field.key === 'SUMMARY') return f;
        return { ...f, required: !f.required };
      }
      return f;
    }));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = selectedFields.findIndex(f => f.fieldId === active.id);
    const newIndex = selectedFields.findIndex(f => f.fieldId === over.id);

    const reordered = [...selectedFields];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);

    // Update orderIndex
    const updated = reordered.map((f, i) => ({ ...f, orderIndex: i }));
    setSelectedFields(updated);
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const getAvailableForSelection = () => {
    return availableFields.filter(f => !selectedFields.find(sf => sf.fieldId === f.id));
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
        <button onClick={() => navigate('/settings/activity-field-schemes')} style={backBtnStyle}>
          <ArrowLeft size={20} />
          Back to Field Schemes
        </button>
      </div>

      <h2 style={{ fontSize: 24, fontWeight: 600, marginBottom: 24 }}>
        {isEditMode ? 'Edit Field Scheme' : 'Create Field Scheme'}
      </h2>

      <div style={sectionStyle}>
        <div style={fieldStyle}>
          <label style={labelStyle}>Scheme Name *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Software Development Fields"
            style={inputStyle}
          />
        </div>

        <div style={fieldStyle}>
          <label style={labelStyle}>Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe this field scheme..."
            style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }}
          />
        </div>
      </div>

      <div style={columnsContainerStyle}>
        {/* Available Fields */}
        <div style={columnStyle}>
          <h3 style={columnHeaderStyle}>Available Fields</h3>
          <div style={fieldListStyle}>
            {getAvailableForSelection().map(field => (
              <div key={field.id} style={availableFieldItemStyle}>
                <div>
                  <div style={{ fontWeight: 500, fontSize: 14 }}>{field.name}</div>
                  <div style={{ fontSize: 12, color: '#667085' }}>
                    {field.type} • {field.key}
                  </div>
                </div>
                <button
                  onClick={() => addField(field)}
                  style={addBtnStyle}
                  title="Add to scheme"
                >
                  <Plus size={16} />
                </button>
              </div>
            ))}

            {getAvailableForSelection().length === 0 && (
              <div style={{ textAlign: 'center', padding: 24, color: '#667085', fontSize: 13 }}>
                All fields have been added to this scheme
              </div>
            )}
          </div>
        </div>

        {/* Selected Fields */}
        <div style={columnStyle}>
          <h3 style={columnHeaderStyle}>Selected Fields ({selectedFields.length})</h3>
          <p style={{ fontSize: 12, color: '#667085', marginBottom: 12 }}>
            System fields are locked and cannot be removed. Drag to reorder.
          </p>

          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={selectedFields.map(f => f.fieldId)} strategy={verticalListSortingStrategy}>
              <div style={fieldListStyle}>
                {selectedFields.map(selectedField => (
                  <SortableFieldItem
                    key={selectedField.fieldId}
                    selectedField={selectedField}
                    onRemove={removeField}
                    onToggleRequired={toggleRequired}
                  />
                ))}

                {selectedFields.length === 0 && (
                  <div style={{ textAlign: 'center', padding: 24, color: '#667085', fontSize: 13 }}>
                    No fields selected. Add fields from the left column.
                  </div>
                )}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      </div>

      <div style={actionsStyle}>
        <button onClick={() => navigate('/settings/activity-field-schemes')} style={cancelBtnStyle}>
          Cancel
        </button>
        <button
          onClick={handleSave}
          disabled={saving || !name.trim()}
          style={{
            ...saveBtnStyle,
            opacity: !name.trim() ? 0.5 : 1,
          }}
        >
          {saving ? 'Saving...' : 'Save Scheme'}
        </button>
      </div>
    </div>
  );
}

// Sortable Field Item
function SortableFieldItem({
  selectedField,
  onRemove,
  onToggleRequired,
}: {
  selectedField: SelectedField;
  onRemove: (fieldId: string) => void;
  onToggleRequired: (fieldId: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: selectedField.fieldId,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isLocked = selectedField.field.isSystem;
  const isSummary = selectedField.field.key === 'SUMMARY';

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        ...selectedFieldItemStyle,
        background: isLocked ? '#F9FAFB' : '#fff',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
        <div {...attributes} {...listeners} style={{ cursor: 'grab', color: '#667085' }}>
          <Grip size={16} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 500, fontSize: 14, color: '#111827' }}>
            {selectedField.field.name}
            {isLocked && <span style={{ fontSize: 11, color: '#10B981', marginLeft: 8 }}>SYSTEM</span>}
          </div>
          <div style={{ fontSize: 12, color: '#667085' }}>
            {selectedField.field.type} • {selectedField.field.key}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: isSummary ? 'not-allowed' : 'pointer' }}>
          <input
            type="checkbox"
            checked={selectedField.required}
            onChange={() => onToggleRequired(selectedField.fieldId)}
            disabled={isSummary}
            title={isSummary ? 'Summary is always required' : 'Toggle required'}
          />
          <span style={{ fontSize: 13, color: '#667085' }}>Required</span>
        </label>

        {!isLocked && (
          <button
            onClick={() => onRemove(selectedField.fieldId)}
            style={removeBtnStyle}
            title="Remove from scheme"
          >
            <X size={16} />
          </button>
        )}
      </div>
    </div>
  );
}

// Styles
const containerStyle: React.CSSProperties = {
  padding: '24px 32px',
  maxWidth: 1400,
};

const headerStyle: React.CSSProperties = {
  marginBottom: 24,
};

const backBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '6px 12px',
  background: 'none',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  fontSize: 14,
  color: '#344054',
  cursor: 'pointer',
};

const sectionStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 2fr',
  gap: 16,
  marginBottom: 32,
};

const fieldStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
};

const labelStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 500,
  color: '#344054',
};

const inputStyle: React.CSSProperties = {
  padding: '8px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  fontSize: 14,
  outline: 'none',
};

const columnsContainerStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: 24,
  marginBottom: 32,
};

const columnStyle: React.CSSProperties = {
  border: '1px solid #EAECF0',
  borderRadius: 8,
  padding: 16,
  background: '#fff',
};

const columnHeaderStyle: React.CSSProperties = {
  fontSize: 16,
  fontWeight: 600,
  marginBottom: 12,
  color: '#111827',
};

const fieldListStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  maxHeight: 500,
  overflowY: 'auto',
};

const availableFieldItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: 12,
  border: '1px solid #EAECF0',
  borderRadius: 6,
  background: '#fff',
};

const selectedFieldItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: 12,
  border: '1px solid #EAECF0',
  borderRadius: 6,
  marginBottom: 8,
};

const addBtnStyle: React.CSSProperties = {
  background: 'none',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  padding: 6,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  color: '#667085',
};

const removeBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 4,
  display: 'flex',
  alignItems: 'center',
  color: '#B42318',
};

const actionsStyle: React.CSSProperties = {
  display: 'flex',
  gap: 12,
  justifyContent: 'flex-end',
  paddingTop: 24,
  borderTop: '1px solid #EAECF0',
};

const cancelBtnStyle: React.CSSProperties = {
  padding: '8px 16px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  background: '#fff',
  color: '#344054',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

const saveBtnStyle: React.CSSProperties = {
  padding: '8px 16px',
  border: 'none',
  borderRadius: 6,
  background: '#111827',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

