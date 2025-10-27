import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Grip, Lock, Settings, X } from 'lucide-react';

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

interface SortableScreenFieldProps {
  screenField: ScreenField;
  onRemove: (fieldId: string) => void;
  onToggleRequired: (fieldId: string) => void;
  onConfigure: (screenField: ScreenField) => void;
  fieldConfigurations: Record<string, FieldConfiguration>;
}

export default function SortableScreenField({
  screenField,
  onRemove,
  onToggleRequired,
  onConfigure,
  fieldConfigurations,
}: SortableScreenFieldProps) {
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

// Styles from ScreenEditor
const selectedFieldItemStyle: React.CSSProperties = { 
  display: 'flex', 
  alignItems: 'center', 
  justifyContent: 'space-between', 
  padding: 12, 
  border: '1px solid #EAECF0', 
  borderRadius: 6, 
  marginBottom: 8 
};

const configBtnStyle: React.CSSProperties = { 
  background: 'none', 
  border: '1px solid #EAECF0', 
  borderRadius: 6, 
  padding: 6, 
  cursor: 'pointer', 
  display: 'flex', 
  alignItems: 'center', 
  color: '#667085' 
};

const removeBtnStyle: React.CSSProperties = { 
  background: 'none', 
  border: 'none', 
  cursor: 'pointer', 
  padding: 4, 
  display: 'flex', 
  alignItems: 'center', 
  color: '#B42318' 
};

// Export types for use in other components
export type { FieldDefinition, ScreenField, FieldConfiguration };



