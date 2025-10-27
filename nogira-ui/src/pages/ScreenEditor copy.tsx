import { useEffect, useState } from 'react';
const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, X, Plus, Grip, Lock, Settings, ChevronDown } from 'lucide-react';
import { DndContext, closestCenter, DragEndEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

type FieldDefinition = {
  id: string;
  key: string;
  name: string;
  type: string;
  isSystem: boolean;
  schemeId?: string;
};

type ScreenField = {
  fieldId: string;
  field: FieldDefinition;
  orderIndex: number;
  required: boolean;
  isLocked: boolean;
};

type FieldConfiguration = {
  defaultValue: string;
  requiredTo: 'none' | 'everyone';
  hideToCreation: 'none' | 'all';
  hideToView: 'none' | 'all';
  editableBy: 'all' | 'none';
};

// Field Configuration Modal Component
function FieldConfigurationModal({ 
  field, 
  configuration, 
  onSave, 
  onClose 
}: {
  field: FieldDefinition;
  configuration: FieldConfiguration;
  onSave: (config: FieldConfiguration) => void;
  onClose: () => void;
}) {
  const [config, setConfig] = useState<FieldConfiguration>(configuration);

  const handleSave = () => {
    onSave(config);
    onClose();
  };

  const renderDefaultValueInput = (field: FieldDefinition) => {
    switch (field.type) {
      case 'TEXT':
        return <input type="text" placeholder="Enter default value" value={config.defaultValue} onChange={(e) => setConfig({...config, defaultValue: e.target.value})} style={inputStyle} />;
      case 'SELECT':
        return <select value={config.defaultValue} onChange={(e) => setConfig({...config, defaultValue: e.target.value})} style={selectStyle}><option value="">Select option</option></select>;
      case 'DATE':
        return <input type="date" value={config.defaultValue} onChange={(e) => setConfig({...config, defaultValue: e.target.value})} style={inputStyle} />;
      default:
        return <input type="text" placeholder="Enter default value" value={config.defaultValue} onChange={(e) => setConfig({...config, defaultValue: e.target.value})} style={inputStyle} />;
    }
  };

  const TagSelector = ({ 
    value, 
    onChange, 
    options 
  }: {
    value: string;
    onChange: (value: string) => void;
    options: { value: string; label: string }[];
  }) => {
    return (
      <select value={value} onChange={(e) => onChange(e.target.value)} style={selectStyle}>
        {options.map(option => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    );
  };

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <h3 style={{ fontSize: 18, fontWeight: 600 }}>Configure {field.name}</h3>
          <button onClick={onClose} style={closeBtnStyle}>
            <X size={20} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Creation Layout Section */}
          <div>
            <h4 style={{ fontSize: 16, fontWeight: 600, color: '#111827', marginBottom: 16 }}>
              Creation Layout
            </h4>
            <div style={{ display: 'grid', gap: 16 }}>
              <div style={fieldStyle}>
                <label style={labelStyle}>Preloaded default value</label>
                {renderDefaultValueInput(field)}
              </div>

              <div style={fieldStyle}>
                <label style={labelStyle}>Required to</label>
                <TagSelector 
                  value={config.requiredTo} 
                  onChange={(value) => setConfig({...config, requiredTo: value as 'none' | 'everyone'})}
                  options={[
                    { value: 'none', label: 'None' },
                    { value: 'everyone', label: 'Everyone' }
                  ]}
                />
              </div>

              <div style={fieldStyle}>
                <label style={labelStyle}>Hide to</label>
                <TagSelector 
                  value={config.hideToCreation} 
                  onChange={(value) => setConfig({...config, hideToCreation: value as 'none' | 'all'})}
                  options={[
                    { value: 'none', label: 'None' },
                    { value: 'all', label: 'All' }
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Separator */}
          <div style={{ 
            height: 1, 
            backgroundColor: '#EAECF0', 
            margin: '8px 0' 
          }}></div>

          {/* View Layout Section */}
          <div>
            <h4 style={{ fontSize: 16, fontWeight: 600, color: '#111827', marginBottom: 16 }}>
              View Layout
            </h4>
            <div style={{ display: 'grid', gap: 16 }}>
              <div style={fieldStyle}>
                <label style={labelStyle}>Required to</label>
                <TagSelector 
                  value={config.requiredTo} 
                  onChange={(value) => setConfig({...config, requiredTo: value as 'none' | 'everyone'})}
                  options={[
                    { value: 'none', label: 'None' },
                    { value: 'everyone', label: 'Everyone' }
                  ]}
                />
              </div>

              <div style={fieldStyle}>
                <label style={labelStyle}>Hide to</label>
                <TagSelector 
                  value={config.hideToView} 
                  onChange={(value) => setConfig({...config, hideToView: value as 'none' | 'all'})}
                  options={[
                    { value: 'none', label: 'None' },
                    { value: 'all', label: 'All' }
                  ]}
                />
              </div>

              <div style={fieldStyle}>
                <label style={labelStyle}>Editable by</label>
                <TagSelector 
                  value={config.editableBy} 
                  onChange={(value) => setConfig({...config, editableBy: value as 'all' | 'none'})}
                  options={[
                    { value: 'all', label: 'All' },
                    { value: 'none', label: 'None' }
                  ]}
                />
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 24 }}>
          <button onClick={onClose} style={cancelBtnStyle}>
            Cancel
          </button>
          <button onClick={handleSave} style={saveBtnStyle}>
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ScreenEditor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = id && id !== 'new';

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [screenType, setScreenType] = useState<'STANDARD' | 'TRANSITION'>('STANDARD');
  const [selectedFieldSchemeId, setSelectedFieldSchemeId] = useState('');
  const [fieldSchemeFilter, setFieldSchemeFilter] = useState('');
  const [filteredSchemes, setFilteredSchemes] = useState<any[]>([]);
  const [fieldSchemes, setFieldSchemes] = useState<any[]>([]);
  const [availableFields, setAvailableFields] = useState<FieldDefinition[]>([]);
  const [allFields, setAllFields] = useState<FieldDefinition[]>([]);
  const [screenFields, setScreenFields] = useState<ScreenField[]>([]);
  const [fieldConfigurations, setFieldConfigurations] = useState<Record<string, FieldConfiguration>>({});
  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [selectedFieldForConfig, setSelectedFieldForConfig] = useState<ScreenField | null>(null);
  const [showSchemeDropdown, setShowSchemeDropdown] = useState(false);

  useEffect(() => {
    fetchFieldSchemes();
    fetchAllFields();
    if (isEditMode) {
      fetchScreen();
    }
  }, [id]);

  // Auto-add all system fields for Standard screens
  useEffect(() => {
    if (screenType === 'STANDARD' && allFields.length > 0 && screenFields.length === 0 && !isEditMode) {
      const systemFieldKeys = [
        'SUMMARY', 'DESCRIPTION', 'REPORTER', 'ASSIGNEE', 
        'PRIORITY', 'LABELS', 'DUE_DATE', 'START_DATE', 'RESOLUTION'
      ];
      
      const newFields: ScreenField[] = [];
      
      systemFieldKeys.forEach((key, index) => {
        const field = allFields.find(f => f.key === key);
        if (field) {
          newFields.push({
            fieldId: field.id,
            field: field,
            required: key === 'SUMMARY', // Only SUMMARY is required
            isLocked: true,
            orderIndex: index
          });
        }
      });
      
      if (newFields.length > 0) {
        setScreenFields(newFields);
      }
    }
  }, [screenType, allFields, isEditMode]);

  useEffect(() => {
    if (selectedFieldSchemeId) {
      fetchFieldsForScheme(selectedFieldSchemeId);
    }
  }, [selectedFieldSchemeId]);

  useEffect(() => {
    handleSchemeFilter(fieldSchemeFilter);
  }, [fieldSchemeFilter, fieldSchemes]);

  const fetchFieldSchemes = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/field-schemes`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      const data = await response.json();
      setFieldSchemes(data);
      setFilteredSchemes(data);
    } catch (error) {
      console.error('Failed to fetch field schemes');
    }
  };

  const fetchAllFields = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/fields`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error();
      const data = await response.json();
      setAllFields(data);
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

  const handleScreenTypeChange = (newType: 'STANDARD' | 'TRANSITION') => {
    setScreenType(newType);
    
    if (newType === 'STANDARD') {
      // Auto-add all system fields for Standard screens
      const systemFieldKeys = [
        'SUMMARY', 'DESCRIPTION', 'REPORTER', 'ASSIGNEE', 
        'PRIORITY', 'LABELS', 'DUE_DATE', 'START_DATE', 'RESOLUTION'
      ];
      
      const newFields: ScreenField[] = [];
      let orderIndex = screenFields.length;
      
      systemFieldKeys.forEach(key => {
        const field = allFields.find(f => f.key === key);
        if (field && !screenFields.find(sf => sf.fieldId === field.id)) {
          newFields.push({
            fieldId: field.id,
            field: field,
            required: key === 'SUMMARY', // Only SUMMARY is required
            isLocked: true,
            orderIndex: orderIndex++
          });
        }
      });
      
      if (newFields.length > 0) {
        setScreenFields(prev => [...prev, ...newFields]);
      }
    } else if (newType === 'TRANSITION') {
      // For transition screens, remove all system fields
      setScreenFields(prev => prev.filter(sf => 
        !['SUMMARY', 'DESCRIPTION', 'REPORTER', 'ASSIGNEE', 
          'PRIORITY', 'LABELS', 'DUE_DATE', 'START_DATE', 'RESOLUTION'].includes(sf.field.key)
      ));
    }
  };

  const fetchFieldsForScheme = async (schemeId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/field-schemes/${schemeId}`, {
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
      const response = await fetch(`${base}/api/workspace-settings/screens/${id}`, {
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
    if (!name.trim()) {
      alert('Please enter name');
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('token');

      const metaUrl = isEditMode
        ? `${base}/api/workspace-settings/screens/${id}`
        : `${base}/api/workspace-settings/screens`;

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
        }),
      });

      if (!metaResponse.ok) {
        const error = await metaResponse.json();
        throw new Error(error.error);
      }

      const screenData = await metaResponse.json();
      const screenId = screenData.id;

      // Save fields - for STANDARD screens, we need to include all system fields
      let fieldsPayload = screenFields.map(f => ({
        fieldId: f.fieldId,
        orderIndex: f.orderIndex,
        required: f.required,
      }));

      // For STANDARD screens, ensure we include all required system fields
      if (screenType === 'STANDARD') {
        const systemFieldIds = [
          'd2e2c063-a6cf-41b7-9d53-cd8ab10632c5', // SUMMARY
          '6178d366-5383-43b3-92d4-712719cfb4b4', // DESCRIPTION
          'cd9ee0fe-036e-4195-a382-bff896c40698', // REPORTER
          '5de793ef-6dba-4d94-9394-8c1ac34e213c', // ASSIGNEE
          '77cd3aac-5f3c-4230-ab3a-9ad1bd364310', // PRIORITY
          '6cf7273b-cfa2-4379-842d-198c1880e27f', // LABELS
          '54d10b68-f15f-4317-a26c-3e0b5553146b', // DUE_DATE
          '345ae279-25ac-4c6e-8880-d015123cbb0d', // START_DATE
          'fece8d5a-d28c-4689-ab44-b8d34ddbc8e4'  // RESOLUTION
        ];

        // Add any missing system fields
        systemFieldIds.forEach((fieldId, index) => {
          if (!fieldsPayload.find(f => f.fieldId === fieldId)) {
            fieldsPayload.push({
              fieldId: fieldId,
              orderIndex: index,
              required: fieldId === 'd2e2c063-a6cf-41b7-9d53-cd8ab10632c5' // SUMMARY is required
            });
          }
        });
      }

      console.log('Sending fields payload:', { fields: fieldsPayload });

      const fieldsResponse = await fetch(`${base}/api/workspace-settings/screens/${screenId}/fields`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fields: fieldsPayload }),
      });

      if (!fieldsResponse.ok) {
        const error = await fieldsResponse.json();
        console.error('Fields save error:', error);
        throw new Error(`Failed to save fields: ${error.error || 'Unknown error'}`);
      }

      // Save field configurations
      const configPayload = Object.entries(fieldConfigurations).map(([fieldId, config]) => ({
        fieldId,
        configuration: config
      }));

      if (configPayload.length > 0) {
        const configResponse = await fetch(`${base}/api/workspace-settings/screens/${screenId}/field-configurations`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ configurations: configPayload })
        });

        if (!configResponse.ok) {
          console.warn('Failed to save field configurations, but screen was saved');
        }
      }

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
    if (!selectedFieldSchemeId) {
      // Show all fields from all schemes when no scheme selected
      return allFields.filter(field => 
        !screenFields.find(sf => sf.fieldId === field.id)
      );
    }
    // Show fields from selected scheme only - use availableFields which is populated by fetchFieldsForScheme
    return availableFields.filter(field => 
      !screenFields.find(sf => sf.fieldId === field.id)
    );
  };

  const handleIncludeAll = () => {
    const fieldsToAdd = getAvailableForSelection();
    const newScreenFields = fieldsToAdd.map((field, index) => ({
      fieldId: field.id,
      field,
      orderIndex: screenFields.length + index,
      required: false,
      isLocked: false,
    }));
    setScreenFields([...screenFields, ...newScreenFields]);
  };

  const handleConfigureField = (screenField: ScreenField) => {
    setSelectedFieldForConfig(screenField);
    setShowConfigModal(true);
  };

  const updateFieldConfiguration = (fieldId: string, config: FieldConfiguration) => {
    setFieldConfigurations(prev => ({
      ...prev,
      [fieldId]: config
    }));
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
            onChange={(e) => handleScreenTypeChange(e.target.value as any)}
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

      </div>

      {(availableFields.length > 0 || allFields.length > 0) && (
        <div style={columnsContainerStyle}>
          <div style={columnStyle}>
            <h3 style={columnHeaderStyle}>Available Fields</h3>
            
            {/* Field Scheme Filter */}
            <div style={{ marginBottom: 16 }}>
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
            {getAvailableForSelection().length > 0 && (
              <button onClick={handleIncludeAll} style={includeAllBtnStyle}>
                Include All ({getAvailableForSelection().length})
              </button>
            )}
          </div>

          <div style={columnStyle}>
            {/* First row: Header and buttons (50% - 50%) */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              {/* Left column: Screen Fields header */}
              <div>
                <h3 style={columnHeaderStyle}>Screen Fields ({screenFields.length})</h3>
                <p style={{ fontSize: 12, color: '#667085' }}>
                  Drag to reorder. Locked fields can't be removed.
                </p>
              </div>

              {/* Right column: Action buttons */}
              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', alignItems: 'flex-start' }}>
                <button onClick={() => navigate('/settings/activity-screens')} style={cancelBtnStyle}>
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
                  {saving ? 'Saving...' : 'Save Screen'}
                </button>
              </div>
            </div>

            {/* Second row: Fields list (100%) */}
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={screenFields.map(f => f.fieldId)} strategy={verticalListSortingStrategy}>
                <div style={fieldListStyle}>
                  {screenFields.map(screenField => (
                    <SortableScreenField
                      key={screenField.fieldId}
                      screenField={screenField}
                      onRemove={removeField}
                      onToggleRequired={toggleRequired}
                      onConfigure={handleConfigureField}
                      fieldConfigurations={fieldConfigurations}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </div>
        </div>
      )}


      {/* Field Configuration Modal */}
      {showConfigModal && selectedFieldForConfig && (
        <FieldConfigurationModal
          field={selectedFieldForConfig.field}
          configuration={fieldConfigurations[selectedFieldForConfig.fieldId] || {
            defaultValue: '',
            requiredTo: 'none',
            hideToCreation: 'none',
            hideToView: 'none',
            editableBy: 'all'
          }}
          onSave={(config) => updateFieldConfiguration(selectedFieldForConfig.fieldId, config)}
          onClose={() => {
            setShowConfigModal(false);
            setSelectedFieldForConfig(null);
          }}
        />
      )}
    </div>
  );
}

function SortableScreenField({
  screenField,
  onRemove,
  onToggleRequired,
  onConfigure,
  fieldConfigurations,
}: {
  screenField: ScreenField;
  onRemove: (fieldId: string) => void;
  onToggleRequired: (fieldId: string) => void;
  onConfigure: (screenField: ScreenField) => void;
  fieldConfigurations: Record<string, FieldConfiguration>;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: screenField.fieldId,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isSummary = screenField.field.key === 'SUMMARY';
  
  // Get configuration for this field
  const config = fieldConfigurations[screenField.fieldId] || {
    defaultValue: '',
    requiredTo: 'none',
    hideToCreation: 'none',
    hideToView: 'none',
    editableBy: 'all'
  };

  // Format the configuration display
  const formatConfigValue = (value: string, label: string) => {
    const displayValue = value === 'none' ? 'none' : 
                        value === 'everyone' ? 'everyone' :
                        value === 'all' ? 'for all' : value;
    return `${label} (${displayValue})`;
  };

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        ...selectedFieldItemStyle,
        background: screenField.isLocked ? '#F9FAFB' : '#fff',
        display: 'grid',
        gridTemplateColumns: '30% 50% 20%',
        alignItems: 'center',
        padding: '12px 16px',
      }}
    >
      {/* Column 1: Drag handle, Name, Type */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div {...attributes} {...listeners} style={{ cursor: 'grab', color: '#667085' }}>
          <Grip size={16} />
        </div>
        <div>
          <div style={{ fontWeight: 500, fontSize: 14, color: '#111827' }}>
            {screenField.field.name}
            {screenField.isLocked && <Lock size={12} style={{ marginLeft: 6, color: '#10B981', display: 'inline' }} />}
          </div>
          <div style={{ fontSize: 12, color: '#667085' }}>{screenField.field.type}</div>
        </div>
      </div>

      {/* Column 2: Configuration display */}
      <div style={{ fontSize: 11, color: '#9CA3AF', lineHeight: 1.4 }}>
        <div>Creation: Default ({config.defaultValue || 'none'}), Required ({config.requiredTo}), Hide ({config.hideToCreation})</div>
        <div>View: Hide ({config.hideToView}), Editable ({config.editableBy})</div>
      </div>

      {/* Column 3: Action buttons */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: 8, 
        justifyContent: 'flex-end',
        minWidth: 0,
        overflow: 'hidden'
      }}>
        {!screenField.isLocked && (
          <button 
            onClick={() => onConfigure(screenField)} 
            style={{
              ...configBtnStyle, 
              border: 'none',
              flexShrink: 0
            }}
          >
            <Settings size={16} />
          </button>
        )}

        {!screenField.isLocked && (
          <button 
            onClick={() => onRemove(screenField.fieldId)} 
            style={{
              ...removeBtnStyle,
              flexShrink: 0
            }}
          >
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
const columnsContainerStyle: React.CSSProperties = { display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 24, marginBottom: 32 };
const columnStyle: React.CSSProperties = { border: '1px solid #EAECF0', borderRadius: 8, padding: 16, background: '#fff' };
const columnHeaderStyle: React.CSSProperties = { fontSize: 16, fontWeight: 600, marginBottom: 12, color: '#111827' };
const fieldListStyle: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 900, overflowY: 'auto' };
const availableFieldItemStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 12, border: '1px solid #EAECF0', borderRadius: 6, background: '#fff' };
const selectedFieldItemStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 12, border: '1px solid #EAECF0', borderRadius: 6, marginBottom: 8 };
const addBtnStyle: React.CSSProperties = { background: 'none', border: '1px solid #EAECF0', borderRadius: 6, padding: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', color: '#667085' };
const removeBtnStyle: React.CSSProperties = { background: 'none', border: 'none', cursor: 'pointer', padding: 4, display: 'flex', alignItems: 'center', color: '#B42318' };
const configBtnStyle: React.CSSProperties = { background: 'none', border: '1px solid #EAECF0', borderRadius: 6, padding: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', color: '#667085' };
const includeAllBtnStyle: React.CSSProperties = { width: '100%', padding: '8px 16px', border: '1px solid #EAECF0', borderRadius: 6, background: '#F9FAFB', color: '#344054', fontSize: 14, fontWeight: 500, cursor: 'pointer', marginTop: 12 };
const clearFilterBtnStyle: React.CSSProperties = { background: 'none', border: 'none', cursor: 'pointer', padding: 2, display: 'flex', alignItems: 'center', color: '#667085', borderRadius: 4 };
const dropdownStyle: React.CSSProperties = { position: 'absolute', top: '100%', left: 0, right: 0, background: '#fff', border: '1px solid #EAECF0', borderRadius: 6, boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', zIndex: 1000, maxHeight: 200, overflowY: 'auto' };
const dropdownItemStyle: React.CSSProperties = { padding: '8px 12px', cursor: 'pointer', fontSize: 14, color: '#344054', borderBottom: '1px solid #F3F4F6' };
const actionsStyle: React.CSSProperties = { display: 'flex', gap: 12, justifyContent: 'flex-end', paddingTop: 24, borderTop: '1px solid #EAECF0' };
const cancelBtnStyle: React.CSSProperties = { padding: '8px 16px', border: '1px solid #EAECF0', borderRadius: 6, background: '#fff', color: '#344054', fontSize: 14, fontWeight: 500, cursor: 'pointer' };
const saveBtnStyle: React.CSSProperties = { padding: '8px 16px', border: 'none', borderRadius: 6, background: '#111827', color: '#fff', fontSize: 14, fontWeight: 500, cursor: 'pointer' };
const overlayStyle: React.CSSProperties = { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0, 0, 0, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 };
const modalStyle: React.CSSProperties = { background: '#fff', borderRadius: 12, padding: 24, width: '90%', maxWidth: 600, boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' };
const modalHeaderStyle: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 };
const closeBtnStyle: React.CSSProperties = { background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#667085', display: 'flex', alignItems: 'center' };

