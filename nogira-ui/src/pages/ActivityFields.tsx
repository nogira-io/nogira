import { useEffect, useState } from 'react';
const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
import { Plus, Pencil, Settings, Trash2, ToggleLeft, ToggleRight, X } from 'lucide-react';

type FieldDefinition = {
  id: string;
  key: string;
  name: string;
  type: string;
  uiHint: string;
  isSystem: boolean;
  isEditable: boolean;
  settings: any;
  options?: Array<{
    id: string;
    key: string;
    label: string;
    color?: string;
    orderIndex: number;
  }>;
  _count?: {
    values: number;
  };
  updatedAt: string;
};

export default function ActivityFields() {
  const [fields, setFields] = useState<FieldDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState<FieldDefinition | null>(null);
  const [deleteModal, setDeleteModal] = useState<FieldDefinition | null>(null);
  const [deactivateModal, setDeactivateModal] = useState<FieldDefinition | null>(null);
  const [optionsModal, setOptionsModal] = useState<FieldDefinition | null>(null);

  useEffect(() => {
    fetchFields();
  }, []);

  const fetchFields = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/fields`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch fields');
      const data = await response.json();
      setFields(data);
    } catch (error) {
      console.error('Failed to fetch fields:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteModal) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/fields/${deleteModal.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete field');
      }

      setDeleteModal(null);
      fetchFields();
    } catch (error: any) {
      console.error('Failed to delete field:', error);
      alert(error.message);
    }
  };

  const handleDeactivate = async () => {
    if (!deactivateModal) return;

    try {
      const token = localStorage.getItem('token');
      const isActive = deactivateModal.settings?.isActive !== false;
      const endpoint = isActive ? 'deactivate' : 'activate';
      
      const response = await fetch(`${base}/api/workspace-settings/fields/${deactivateModal.id}/${endpoint}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Failed to update field status');

      setDeactivateModal(null);
      fetchFields();
    } catch (error) {
      console.error('Failed to update field status:', error);
      alert('Failed to update field status');
    }
  };

  const handleActivate = async (fieldId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/fields/${fieldId}/activate`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Failed to activate field');
      fetchFields();
    } catch (error) {
      console.error('Failed to activate field:', error);
      alert('Failed to activate field');
    }
  };

  const isFieldActive = (field: FieldDefinition) => {
    return field.settings?.isActive !== false;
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
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 600, marginBottom: 8 }}>Activity Fields</h2>
          <p style={{ fontSize: 14, color: '#667085' }}>
            Define custom data fields for activities (text, numbers, dates, dropdowns, user pickers)
          </p>
        </div>
        <button onClick={() => setCreateModal(true)} style={createBtnStyle}>
          <Plus size={16} />
          Create Field
        </button>
      </div>

      <div style={tableContainerStyle}>
        <table style={tableStyle}>
          <thead>
            <tr style={theadRowStyle}>
              <th style={thStyle}>Name</th>
              <th style={thStyle}>Key</th>
              <th style={thStyle}>Type</th>
              <th style={thStyle}>UI Hint</th>
              <th style={{ ...thStyle, width: 100, textAlign: 'center' }}>System?</th>
              <th style={{ ...thStyle, width: 120 }}>Updated</th>
              <th style={{ ...thStyle, width: 180, textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {fields.map((field) => {
              const isActive = isFieldActive(field);
              const hasOptions = ['SINGLE_SELECT', 'MULTI_SELECT'].includes(field.type);
              
              return (
                <tr key={field.id} style={tbodyRowStyle}>
                  <td style={tdStyle}>
                    <div style={{ fontWeight: 500, color: '#111827', opacity: isActive ? 1 : 0.5 }}>
                      {field.name}
                      {!isActive && <span style={{ fontSize: 12, color: '#F59E0B', marginLeft: 8 }}>(Inactive)</span>}
                    </div>
                  </td>
                  <td style={tdStyle}>
                    <code style={{ fontSize: 12, color: '#667085', background: '#F9FAFB', padding: '2px 6px', borderRadius: 4 }}>
                      {field.key}
                    </code>
                  </td>
                  <td style={tdStyle}>
                    <span style={{ fontSize: 13, color: '#344054' }}>{field.type}</span>
                  </td>
                  <td style={tdStyle}>
                    <span style={{ fontSize: 13, color: '#667085' }}>{field.uiHint}</span>
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'center' }}>
                    {field.isSystem ? (
                      <span style={{ fontSize: 12, color: '#10B981', fontWeight: 500 }}>✓ System</span>
                    ) : (
                      <span style={{ fontSize: 12, color: '#667085' }}>Custom</span>
                    )}
                  </td>
                  <td style={tdStyle}>
                    <div style={{ fontSize: 13, color: '#667085' }}>
                      {new Date(field.updatedAt).toLocaleDateString()}
                    </div>
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      {hasOptions && (
                        <button
                          onClick={() => setOptionsModal(field)}
                          style={iconBtnStyle}
                          title="Manage Options"
                        >
                          <Settings size={16} />
                        </button>
                      )}

                      {!field.isSystem && (
                        <button
                          onClick={() => setEditModal(field)}
                          style={iconBtnStyle}
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>
                      )}

                      {!field.isSystem && (
                        <>
                          {isActive ? (
                            <button
                              onClick={() => setDeactivateModal(field)}
                              style={iconBtnStyle}
                              title="Deactivate"
                            >
                              <ToggleRight size={16} style={{ color: '#10B981' }} />
                            </button>
                          ) : (
                            <button
                              onClick={() => handleActivate(field.id)}
                              style={iconBtnStyle}
                              title="Activate"
                            >
                              <ToggleLeft size={16} style={{ color: '#667085' }} />
                            </button>
                          )}

                          <button
                            onClick={() => setDeleteModal(field)}
                            style={{
                              ...deleteIconBtnStyle,
                              opacity: field._count && field._count.values > 0 ? 0.5 : 1,
                            }}
                            title="Delete"
                            disabled={field._count && field._count.values > 0}
                          >
                            <Trash2 size={16} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Create/Edit Modal */}
      {(createModal || editModal) && (
        <FieldFormModal
          field={editModal}
          onClose={() => {
            setCreateModal(false);
            setEditModal(null);
          }}
          onSave={() => {
            setCreateModal(false);
            setEditModal(null);
            fetchFields();
          }}
        />
      )}

      {/* Delete Modal */}
      {deleteModal && (
        <DeleteFieldModal
          field={deleteModal}
          onClose={() => setDeleteModal(null)}
          onConfirm={handleDelete}
        />
      )}

      {/* Deactivate Modal */}
      {deactivateModal && (
        <DeactivateFieldModal
          field={deactivateModal}
          onClose={() => setDeactivateModal(null)}
          onConfirm={handleDeactivate}
        />
      )}

      {/* Options Modal */}
      {optionsModal && (
        <ManageOptionsModal
          field={optionsModal}
          onClose={() => setOptionsModal(null)}
        />
      )}
    </div>
  );
}

// Field Type to UI Hint Mapping
const FIELD_TYPE_UI_HINTS: Record<string, Array<{ value: string; label: string }>> = {
  TEXT: [
    { value: 'INPUT', label: 'Text Input' },
    { value: 'EMAIL', label: 'Email Input' },
    { value: 'PHONE', label: 'Phone Input' },
  ],
  TEXTAREA: [
    { value: 'TEXTAREA', label: 'Plain Textarea' },
    { value: 'CODE', label: 'Code Editor' },
  ],
  MARKDOWN: [
    { value: 'MARKDOWN', label: 'Markdown Editor' },
    { value: 'RICH_TEXT', label: 'Rich Text Editor' },
  ],
  NUMBER: [
    { value: 'INPUT', label: 'Number Input' },
    { value: 'SLIDER', label: 'Slider' },
    { value: 'STEPPER', label: 'Stepper (+/-)' },
  ],
  TOGGLE: [
    { value: 'CHECKBOX', label: 'Checkbox' },
    { value: 'TOGGLE', label: 'Toggle Switch' },
    { value: 'YES_NO_BUTTONS', label: 'Yes/No Buttons' },
  ],
  DATE: [
    { value: 'DATE_PICKER', label: 'Date Picker' },
    { value: 'CALENDAR', label: 'Calendar View' },
  ],
  DATETIME: [
    { value: 'DATETIME_PICKER', label: 'Date Time Picker' },
  ],
  SINGLE_SELECT: [
    { value: 'DROPDOWN', label: 'Dropdown' },
    { value: 'RADIO', label: 'Radio Buttons' },
    { value: 'BUTTON_GROUP', label: 'Button Group' },
  ],
  MULTI_SELECT: [
    { value: 'DROPDOWN', label: 'Multi Dropdown' },
    { value: 'CHECKBOXES', label: 'Checkboxes' },
    { value: 'TAGS', label: 'Tag Selector' },
  ],
  USER_SINGLE: [
    { value: 'USER_PICKER', label: 'User Picker' },
    { value: 'DROPDOWN', label: 'User Dropdown' },
  ],
  USER_MULTI: [
    { value: 'USER_PICKER', label: 'Multi User Picker' },
    { value: 'TAGS', label: 'User Tags' },
  ],
  URL: [
    { value: 'INPUT', label: 'URL Input' },
    { value: 'LINK_PREVIEW', label: 'Link with Preview' },
  ],
};

// Field Form Modal (Create/Edit)
function FieldFormModal({ 
  field, 
  onClose, 
  onSave 
}: { 
  field: FieldDefinition | null; 
  onClose: () => void; 
  onSave: () => void;
}) {
  const isEdit = !!field;
  const [name, setName] = useState(field?.name || '');
  const [key, setKey] = useState(field?.key || '');
  const [type, setType] = useState(field?.type || 'TEXT');
  const [uiHint, setUiHint] = useState(field?.uiHint || 'INPUT');
  const [maxLength, setMaxLength] = useState((field?.settings?.maxLength || 255).toString());
  const [allowDecimal, setAllowDecimal] = useState(field?.settings?.allowDecimal || false);
  const [saving, setSaving] = useState(false);

  // Auto-generate key from name for new fields
  useEffect(() => {
    if (!isEdit && name) {
      const sanitized = name.toUpperCase().replace(/[^A-Z0-9]/g, '_');
      setKey(`CF_${sanitized}`);
    }
  }, [name, isEdit]);

  // Auto-update UI Hint when Field Type changes
  useEffect(() => {
    const validHints = FIELD_TYPE_UI_HINTS[type] || [];
    const isCurrentHintValid = validHints.some(h => h.value === uiHint);
    
    if (!isCurrentHintValid && validHints.length > 0) {
      // Auto-select first valid hint if current selection is invalid
      setUiHint(validHints[0].value);
    }
  }, [type]);

  const handleSave = async () => {
    if (!name.trim()) {
      alert('Please enter a field name');
      return;
    }

    if (!key.trim()) {
      alert('Please enter a field key');
      return;
    }

    // Validate CF_ prefix for custom fields
    if (!key.startsWith('CF_')) {
      alert('Custom field keys must start with CF_');
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const settings: any = {};
      
      if (type === 'TEXT' || type === 'TEXTAREA') {
        settings.maxLength = parseInt(maxLength) || 255;
      }
      if (type === 'NUMBER') {
        settings.allowDecimal = allowDecimal;
      }

      const payload = {
        name: name.trim(),
        key: key.trim(),
        type,
        uiHint,
        settings,
      };

      const url = isEdit 
        ? `${base}/api/workspace-settings/fields/${field.id}`
        : `${base}/api/workspace-settings/fields`;
      
      const method = isEdit ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to save field');
      }

      onSave();
    } catch (error: any) {
      console.error('Failed to save field:', error);
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <h3 style={{ fontSize: 18, fontWeight: 600 }}>
            {isEdit ? 'Edit Field' : 'Create Field'}
          </h3>
          <button onClick={onClose} style={closeBtnStyle}>
            <X size={20} />
          </button>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Field Name *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Story Points"
            style={inputStyle}
            disabled={isEdit && field.isSystem}
          />
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Field Key *</label>
          <input
            type="text"
            value={key}
            onChange={(e) => {
              const val = e.target.value.toUpperCase();
              if (val.startsWith('CF_')) {
                setKey(val);
              }
            }}
            placeholder="CF_STORY_POINTS"
            style={inputStyle}
            disabled={isEdit && field.isSystem}
          />
          <div style={{ fontSize: 12, color: '#667085', marginTop: 4 }}>
            Custom fields must start with CF_
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
          <div>
            <label style={labelStyle}>Field Type *</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              style={selectStyle}
              disabled={isEdit}
            >
              <option value="TEXT">Text (short)</option>
              <option value="TEXTAREA">Text Area (plain)</option>
              <option value="MARKDOWN">Text Area (Markdown)</option>
              <option value="NUMBER">Number</option>
              <option value="TOGGLE">Toggle</option>
              <option value="DATE">Date</option>
              <option value="DATETIME">Date Time</option>
              <option value="SINGLE_SELECT">Single Select</option>
              <option value="MULTI_SELECT">Multi Select</option>
              <option value="USER_SINGLE">User Picker (single)</option>
              <option value="USER_MULTI">User Picker (multi)</option>
              <option value="URL">URL</option>
            </select>
            <div style={{ fontSize: 11, color: '#667085', marginTop: 4 }}>
              {isEdit ? 'Type cannot be changed after creation' : 'Defines what data is stored'}
            </div>
          </div>

          <div>
            <label style={labelStyle}>UI Hint *</label>
            <select
              value={uiHint}
              onChange={(e) => setUiHint(e.target.value)}
              style={selectStyle}
            >
              {(FIELD_TYPE_UI_HINTS[type] || []).map(hint => (
                <option key={hint.value} value={hint.value}>
                  {hint.label}
                </option>
              ))}
            </select>
            <div style={{ fontSize: 11, color: '#667085', marginTop: 4 }}>
              How this field appears in screens
            </div>
          </div>
        </div>

        {/* Type-specific settings */}
        {(type === 'TEXT' || type === 'TEXTAREA') && (
          <div style={{ marginBottom: 16 }}>
            <label style={labelStyle}>Max Length</label>
            <input
              type="number"
              value={maxLength}
              onChange={(e) => setMaxLength(e.target.value)}
              placeholder="255"
              style={inputStyle}
            />
          </div>
        )}

        {type === 'NUMBER' && (
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={allowDecimal}
                onChange={(e) => setAllowDecimal(e.target.checked)}
              />
              <span style={{ fontSize: 14, color: '#344054' }}>Allow Decimal Values</span>
            </label>
          </div>
        )}

        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={cancelBtnStyle}>
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving} style={saveBtnStyle}>
            {saving ? 'Saving...' : isEdit ? 'Update Field' : 'Create Field'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Delete Field Modal
function DeleteFieldModal({ 
  field, 
  onClose, 
  onConfirm 
}: { 
  field: FieldDefinition; 
  onClose: () => void; 
  onConfirm: () => void;
}) {
  const [confirmName, setConfirmName] = useState('');

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <h3 style={{ fontSize: 18, fontWeight: 600 }}>Delete Field</h3>
          <button onClick={onClose} style={closeBtnStyle}>
            <X size={20} />
          </button>
        </div>

        <p style={{ fontSize: 14, color: '#344054', marginBottom: 16 }}>
          Are you sure you want to delete <strong>"{field.name}"</strong>?
        </p>

        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Type the field name to confirm:</label>
          <input
            type="text"
            value={confirmName}
            onChange={(e) => setConfirmName(e.target.value)}
            placeholder={field.name}
            style={inputStyle}
            autoFocus
          />
        </div>

        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={cancelBtnStyle}>
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={confirmName !== field.name}
            style={{
              ...deleteBtnStyle,
              opacity: confirmName === field.name ? 1 : 0.5,
            }}
          >
            Delete Field
          </button>
        </div>
      </div>
    </div>
  );
}

// Deactivate Field Modal
function DeactivateFieldModal({ 
  field, 
  onClose, 
  onConfirm 
}: { 
  field: FieldDefinition; 
  onClose: () => void; 
  onConfirm: () => void;
}) {
  const isActive = field.settings?.isActive !== false;

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <h3 style={{ fontSize: 18, fontWeight: 600 }}>
            {isActive ? 'Deactivate Field' : 'Activate Field'}
          </h3>
          <button onClick={onClose} style={closeBtnStyle}>
            <X size={20} />
          </button>
        </div>

        <p style={{ fontSize: 14, color: '#344054', marginBottom: 24 }}>
          {isActive ? (
            <>
              Are you sure you want to deactivate <strong>"{field.name}"</strong>?
              <br /><br />
              Deactivated fields will not be available for new field schemes or screens,
              but existing usage will remain intact.
            </>
          ) : (
            <>
              Activate <strong>"{field.name}"</strong>?
            </>
          )}
        </p>

        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={cancelBtnStyle}>
            Cancel
          </button>
          <button onClick={onConfirm} style={saveBtnStyle}>
            {isActive ? 'Deactivate' : 'Activate'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Manage Options Modal (placeholder for now)
function ManageOptionsModal({ 
  field, 
  onClose 
}: { 
  field: FieldDefinition; 
  onClose: () => void;
}) {
  const [options, setOptions] = useState(field.options || []);
  const [newLabel, setNewLabel] = useState('');
  const [newColor, setNewColor] = useState('#6C8EBF');

  const fetchOptions = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/fields/${field.id}/options`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch options');
      const data = await response.json();
      setOptions(data);
    } catch (error) {
      console.error('Failed to fetch options:', error);
    }
  };

  const handleAddOption = async () => {
    if (!newLabel.trim()) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/fields/${field.id}/options`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          label: newLabel.trim(),
          color: newColor,
        }),
      });

      if (!response.ok) throw new Error('Failed to create option');

      setNewLabel('');
      setNewColor('#6C8EBF');
      fetchOptions();
    } catch (error) {
      console.error('Failed to create option:', error);
      alert('Failed to create option');
    }
  };

  const handleDeleteOption = async (optionId: string) => {
    if (!confirm('Delete this option?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/field-options/${optionId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error);
      }

      fetchOptions();
    } catch (error: any) {
      console.error('Failed to delete option:', error);
      alert(error.message);
    }
  };

  useEffect(() => {
    fetchOptions();
  }, []);

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={{ ...modalStyle, maxWidth: 600 }} onClick={(e) => e.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <h3 style={{ fontSize: 18, fontWeight: 600 }}>
            Manage Options - {field.name}
          </h3>
          <button onClick={onClose} style={closeBtnStyle}>
            <X size={20} />
          </button>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Add Option</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Option label"
              style={{ ...inputStyle, flex: 1 }}
              onKeyDown={(e) => e.key === 'Enter' && handleAddOption()}
            />
            <input
              type="color"
              value={newColor}
              onChange={(e) => setNewColor(e.target.value)}
              style={{ width: 50, height: 38, border: '1px solid #EAECF0', borderRadius: 6 }}
            />
            <button onClick={handleAddOption} style={saveBtnStyle}>
              <Plus size={16} />
            </button>
          </div>
        </div>

        <div style={{ maxHeight: 300, overflowY: 'auto' }}>
          {options.map((option) => (
            <div
              key={option.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 12,
                border: '1px solid #EAECF0',
                borderRadius: 6,
                marginBottom: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 4,
                    background: option.color || '#6C8EBF',
                  }}
                />
                <span style={{ fontSize: 14, fontWeight: 500 }}>{option.label}</span>
                <code style={{ fontSize: 11, color: '#667085', background: '#F9FAFB', padding: '2px 6px', borderRadius: 3 }}>
                  {option.key}
                </code>
              </div>
              <button
                onClick={() => handleDeleteOption(option.id)}
                style={{ ...deleteIconBtnStyle }}
                title="Delete"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}

          {options.length === 0 && (
            <div style={{ textAlign: 'center', padding: 24, color: '#667085', fontSize: 13 }}>
              No options yet. Add your first option above.
            </div>
          )}
        </div>

        <div style={{ marginTop: 16, textAlign: 'right' }}>
          <button onClick={onClose} style={cancelBtnStyle}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// Styles
const containerStyle: React.CSSProperties = {
  padding: '24px 32px',
};

const headerStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: 24,
};

const createBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '8px 16px',
  background: '#111827',
  color: '#fff',
  border: 'none',
  borderRadius: 6,
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

const tableContainerStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  overflow: 'hidden',
};

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
};

const theadRowStyle: React.CSSProperties = {
  background: '#F9FAFB',
  borderBottom: '1px solid #EAECF0',
};

const thStyle: React.CSSProperties = {
  padding: '12px 16px',
  textAlign: 'left',
  fontSize: 12,
  fontWeight: 600,
  color: '#667085',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
};

const tbodyRowStyle: React.CSSProperties = {
  borderBottom: '1px solid #EAECF0',
};

const tdStyle: React.CSSProperties = {
  padding: '16px',
  fontSize: 14,
  color: '#344054',
};

const iconBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 6,
  color: '#667085',
  display: 'flex',
  alignItems: 'center',
  borderRadius: 6,
};

const deleteIconBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 6,
  color: '#B42318',
  display: 'flex',
  alignItems: 'center',
  borderRadius: 6,
};

const overlayStyle: React.CSSProperties = {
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

const modalStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 12,
  padding: 24,
  width: '90%',
  maxWidth: 600,
  maxHeight: '90vh',
  overflowY: 'auto',
  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
};

const modalHeaderStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: 24,
};

const closeBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 4,
  color: '#667085',
  display: 'flex',
  alignItems: 'center',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 14,
  fontWeight: 500,
  color: '#344054',
  marginBottom: 6,
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  fontSize: 14,
  outline: 'none',
};

const selectStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  fontSize: 14,
  outline: 'none',
  background: '#fff',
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

const deleteBtnStyle: React.CSSProperties = {
  padding: '8px 16px',
  border: 'none',
  borderRadius: 6,
  background: '#B42318',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};
