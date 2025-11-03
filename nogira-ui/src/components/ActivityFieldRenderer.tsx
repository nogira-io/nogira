import React from 'react';
import { getCurrentUser } from '../utils/auth';

interface Field {
  fieldId: string;
  fieldName: string;
  fieldKey: string;
  fieldType: string;
  value: any;
  isEditable: boolean;
  isSystem: boolean;
  required: boolean;
  options?: Array<{ id: string; label: string; color?: string; }>;
  settings?: any;
  uiHint?: string;
}

interface ActivityFieldRendererProps {
  field: Field;
  editingField: string | null;
  editValue: any;
  users: Array<{ id: string; email: string; fullName?: string; }>;
  onChange: (value: any) => void;
  onBlur: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onStartEdit: (fieldId: string, currentValue: any) => void;
}

const inputStyle: React.CSSProperties = { 
  width: '100%', 
  padding: '8px 12px', 
  border: '1px solid #EAECF0', 
  borderRadius: 6, 
  fontSize: 14, 
  outline: 'none' 
};

const textareaStyle: React.CSSProperties = { 
  width: '100%', 
  padding: '8px 12px', 
  border: '1px solid #EAECF0', 
  borderRadius: 6, 
  fontSize: 14, 
  outline: 'none', 
  fontFamily: 'inherit', 
  resize: 'vertical' 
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

export default function ActivityFieldRenderer({
  field,
  editingField,
  editValue,
  users,
  onChange,
  onBlur,
  onKeyDown,
  onStartEdit
}: ActivityFieldRendererProps) {
  const currentUser = getCurrentUser();
  const isEditing = editingField === field.fieldId;
  const value = editValue !== null ? editValue : field.value || '';

  // Read-only display for non-editable fields
  if (!field.isEditable) {
    return (
      <div style={{
        padding: '8px 12px',
        fontSize: 14,
        color: field.value ? '#344054' : '#98A2B3'
      }}>
        {field.value || '—'}
      </div>
    );
  }

  // Read-only click-to-edit display
  if (!isEditing) {
    return (
      <div
        onClick={() => onStartEdit(field.fieldId, field.value || '')}
        style={{
          padding: '8px 12px',
          border: '1px solid #EAECF0',
          borderRadius: 6,
          fontSize: 14,
          cursor: 'pointer',
          background: field.value ? '#F9FAFB' : '#fff',
          color: field.value ? '#344054' : '#98A2B3',
          minHeight: '38px',
          display: 'flex',
          alignItems: 'center'
        }}
      >
        {field.value || 'Click to edit'}
      </div>
    );
  }

  // Editing state - render appropriate input based on field type
  switch (field.fieldType) {
    case 'TEXT':
    case 'URL':
      return (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          style={inputStyle}
          autoFocus
          placeholder={`Enter ${field.fieldName.toLowerCase()}`}
        />
      );

    case 'TEXTAREA':
    case 'MARKDOWN':
      return (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          style={textareaStyle}
          rows={4}
          placeholder={`Enter ${field.fieldName.toLowerCase()}`}
        />
      );

    case 'NUMBER':
      return (
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          style={inputStyle}
          step={(field.settings && field.settings.allowDecimal) ? '0.01' : '1'}
          autoFocus
          placeholder={`Enter ${field.fieldName.toLowerCase()}`}
        />
      );

    case 'TOGGLE':
      return (
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '8px 12px' }}>
          <input
            type="checkbox"
            checked={value === true || value === 'true'}
            onChange={(e) => onChange(e.target.checked)}
            onBlur={onBlur}
            onKeyDown={onKeyDown}
            style={{ cursor: 'pointer' }}
          />
          <span style={{ fontSize: 14, color: '#344054' }}>
            {field.fieldName} {field.required && <span style={{ color: '#B42318' }}>*</span>}
          </span>
        </label>
      );

    case 'DATE':
      return (
        <input
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          style={inputStyle}
          autoFocus
        />
      );

    case 'DATETIME':
      return (
        <input
          type="datetime-local"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          style={inputStyle}
          autoFocus
        />
      );

    case 'SINGLE_SELECT':
      return (
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          style={selectStyle}
          autoFocus
        >
          <option value="">Select {field.fieldName}</option>
          {(field.options || []).map(option => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      );

    case 'MULTI_SELECT':
      const multiValue = Array.isArray(value) ? value : (value ? [value].filter(Boolean) : []);
      return (
        <div>
          <select
            multiple
            value={multiValue}
            onChange={(e) => {
              const selected = Array.from(e.target.selectedOptions, option => option.value);
              onChange(selected);
            }}
            onBlur={onBlur}
            style={{ ...selectStyle, height: 100 }}
          >
            {(field.options || []).map(option => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
          <div style={{ fontSize: 11, color: '#667085', marginTop: 4 }}>
            Hold Ctrl/Cmd to select multiple
          </div>
        </div>
      );

    case 'USER_SINGLE':
      return (
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          style={selectStyle}
          autoFocus
        >
          <option value="">Select user</option>
          {(users || []).map(user => {
            const displayName = user.fullName || 'Unknown';
            const isSysAdmin = currentUser?.globalRole === 'SYSTEM_ADMIN';
            const isAdmin = currentUser?.globalRole === 'ADMIN';
            const currentDomain = currentUser?.email?.split('@')[1]?.toLowerCase();
            const userDomain = user.email?.split('@')[1]?.toLowerCase();
            const sameDomain = currentDomain && userDomain && currentDomain === userDomain;
            
            let label = displayName;
            if (isSysAdmin && user.email) {
              label = `${displayName} (${user.email})`;
            } else if (isAdmin && sameDomain && user.email) {
              label = `${displayName} (${user.email})`;
            }
            
            return (
              <option key={user.id} value={user.id}>
                {label}
              </option>
            );
          })}
        </select>
      );

    case 'USER_MULTI':
      const userMultiValue = Array.isArray(value) ? value : (value ? [value].filter(Boolean) : []);
      return (
        <div>
          <select
            multiple
            value={userMultiValue}
            onChange={(e) => {
              const selected = Array.from(e.target.selectedOptions, option => option.value);
              onChange(selected);
            }}
            onBlur={onBlur}
            style={{ ...selectStyle, height: 100 }}
          >
            {(users || []).map(user => {
              const displayName = user.fullName || 'Unknown';
              const isSysAdmin = currentUser?.globalRole === 'SYSTEM_ADMIN';
              const isAdmin = currentUser?.globalRole === 'ADMIN';
              const currentDomain = currentUser?.email?.split('@')[1]?.toLowerCase();
              const userDomain = user.email?.split('@')[1]?.toLowerCase();
              const sameDomain = currentDomain && userDomain && currentDomain === userDomain;
              
              let label = displayName;
              if (isSysAdmin && user.email) {
                label = `${displayName} (${user.email})`;
              } else if (isAdmin && sameDomain && user.email) {
                label = `${displayName} (${user.email})`;
              }
              
              return (
                <option key={user.id} value={user.id}>
                  {label}
                </option>
              );
            })}
          </select>
          <div style={{ fontSize: 11, color: '#667085', marginTop: 4 }}>
            Hold Ctrl/Cmd to select multiple
          </div>
        </div>
      );

    default:
      return (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          onKeyDown={onKeyDown}
          style={inputStyle}
          autoFocus
          placeholder={`Enter ${field.fieldName.toLowerCase()}`}
        />
      );
  }
}

