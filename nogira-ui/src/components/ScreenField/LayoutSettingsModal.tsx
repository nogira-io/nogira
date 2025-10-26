import { useState } from 'react';
import { X, Save } from 'lucide-react';

type LayoutSettings = {
  creationDefaultValue?: string;
  creationRequiredTo?: 'none' | 'all' | 'user_role';
  creationHideTo?: 'none' | 'all' | 'user_role';
  viewHideTo?: 'none' | 'all' | 'user_role';
  viewEditableBy?: 'none' | 'all' | 'user_role';
};

type LayoutSettingsModalProps = {
  isOpen: boolean;
  onClose: () => void;
  fieldName: string;
  currentSettings: LayoutSettings;
  onSave: (settings: LayoutSettings) => void;
};

export default function LayoutSettingsModal({
  isOpen,
  onClose,
  fieldName,
  currentSettings,
  onSave,
}: LayoutSettingsModalProps) {
  const [settings, setSettings] = useState<LayoutSettings>(currentSettings);

  const handleSave = () => {
    onSave(settings);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
        <div style={headerStyle}>
          <h3 style={titleStyle}>Layout Settings for {fieldName}</h3>
          <button onClick={onClose} style={closeButtonStyle}>
            <X size={20} />
          </button>
        </div>

        <div style={contentStyle}>
          {/* Creation Layout */}
          <div style={sectionStyle}>
            <h4 style={sectionTitleStyle}>In Creation Layout</h4>
            
            <div style={fieldGroupStyle}>
              <label style={labelStyle}>Preloaded default value</label>
              <input
                type="text"
                value={settings.creationDefaultValue || ''}
                onChange={(e) => setSettings({ ...settings, creationDefaultValue: e.target.value })}
                placeholder="EMPTY (default)"
                style={inputStyle}
              />
            </div>

            <div style={fieldGroupStyle}>
              <label style={labelStyle}>Required to</label>
              <select
                value={settings.creationRequiredTo || 'none'}
                onChange={(e) => setSettings({ ...settings, creationRequiredTo: e.target.value as any })}
                style={selectStyle}
              >
                <option value="none">None (default)</option>
                <option value="all">All</option>
                <option value="user_role">USER_ROLE</option>
              </select>
            </div>

            <div style={fieldGroupStyle}>
              <label style={labelStyle}>Hide to</label>
              <select
                value={settings.creationHideTo || 'none'}
                onChange={(e) => setSettings({ ...settings, creationHideTo: e.target.value as any })}
                style={selectStyle}
              >
                <option value="none">None (default)</option>
                <option value="all">All</option>
                <option value="user_role">USER_ROLE</option>
              </select>
            </div>
          </div>

          {/* View Layout */}
          <div style={sectionStyle}>
            <h4 style={sectionTitleStyle}>View Layout</h4>
            
            <div style={fieldGroupStyle}>
              <label style={labelStyle}>Hide to</label>
              <select
                value={settings.viewHideTo || 'none'}
                onChange={(e) => setSettings({ ...settings, viewHideTo: e.target.value as any })}
                style={selectStyle}
              >
                <option value="none">None (default)</option>
                <option value="all">All</option>
                <option value="user_role">USER_ROLE</option>
              </select>
            </div>

            <div style={fieldGroupStyle}>
              <label style={labelStyle}>Editable by</label>
              <select
                value={settings.viewEditableBy || 'all'}
                onChange={(e) => setSettings({ ...settings, viewEditableBy: e.target.value as any })}
                style={selectStyle}
              >
                <option value="none">None (default)</option>
                <option value="all">All</option>
                <option value="user_role">USER_ROLE</option>
              </select>
            </div>
          </div>
        </div>

        <div style={footerStyle}>
          <button onClick={onClose} style={cancelButtonStyle}>
            Close
          </button>
          <button onClick={handleSave} style={saveButtonStyle}>
            <Save size={16} />
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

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
  width: '90%',
  maxWidth: 600,
  maxHeight: '90vh',
  overflow: 'hidden',
  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
};

const headerStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '20px 24px',
  borderBottom: '1px solid #EAECF0',
};

const titleStyle: React.CSSProperties = {
  fontSize: 18,
  fontWeight: 600,
  color: '#111827',
  margin: 0,
};

const closeButtonStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 4,
  color: '#667085',
  display: 'flex',
  alignItems: 'center',
};

const contentStyle: React.CSSProperties = {
  padding: '24px',
  maxHeight: '60vh',
  overflowY: 'auto',
};

const sectionStyle: React.CSSProperties = {
  marginBottom: 24,
};

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 600,
  color: '#111827',
  marginBottom: 16,
};

const fieldGroupStyle: React.CSSProperties = {
  marginBottom: 16,
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 13,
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

const footerStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: 12,
  padding: '16px 24px',
  borderTop: '1px solid #EAECF0',
};

const cancelButtonStyle: React.CSSProperties = {
  padding: '8px 16px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  background: '#fff',
  color: '#344054',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

const saveButtonStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '8px 16px',
  border: 'none',
  borderRadius: 6,
  background: '#111827',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};
