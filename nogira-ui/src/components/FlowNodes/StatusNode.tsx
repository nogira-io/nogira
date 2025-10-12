import { memo, useState } from 'react';
import { Handle, Position } from 'reactflow';
import { Trash2, X, PenLine } from 'lucide-react';

const STATUS_COLORS = {
  gray: { background: '#F5F5F5', text: '#666666' },
  blue: { background: '#DAE8FC', text: '#6C8EBF' },
  green: { background: '#D5E8D4', text: '#82B366' },
};

type StatusNodeProps = {
  data: {
    status: any;
    label: string;
    description: string;
    onDelete?: () => void;
    onDescriptionChange?: (desc: string) => void;
    onLabelChange?: (label: string) => void;
  };
  selected: boolean;
};

const StatusNode = memo(({ data, selected }: StatusNodeProps) => {
  const [isHovered, setIsHovered] = useState(false);
  const [showDescriptionModal, setShowDescriptionModal] = useState(false);
  const [localDescription, setLocalDescription] = useState(data.description || '');
  const [localLabel, setLocalLabel] = useState(data.label || '');

  const colors = STATUS_COLORS[data.status?.color as keyof typeof STATUS_COLORS] || STATUS_COLORS.gray;

  const truncatedDescription = localDescription.length > 80
    ? localDescription.substring(0, 80) + '...'
    : localDescription;

  const handleDescriptionSave = async () => {
    if (data.onDescriptionChange) {
      data.onDescriptionChange(localDescription);
    }
    if (data.onLabelChange) {
      data.onLabelChange(localLabel);
    }
    setShowDescriptionModal(false);
    
    // Trigger immediate save by calling parent's save function if provided
    if ((data as any).onSaveImmediate) {
      await (data as any).onSaveImmediate();
    }
  };

  return (
    <div
      style={{
        ...nodeContainerStyle,
        borderColor: selected ? '#6C8EBF' : '#EAECF0',
        boxShadow: selected ? '0 0 0 2px #DAE8FC' : '0 2px 4px rgba(0,0,0,0.1)',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Header */}
      <div style={{ ...headerStyle, background: colors.background, color: colors.text }}>
        <div style={{ fontWeight: 600, fontSize: 14 }}>
          {data.status?.name || 'Unknown'}
          {data.label && <span style={{ marginLeft: 6, fontSize: 12, opacity: 0.8 }}>({data.label})</span>}
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              setShowDescriptionModal(true);
            }} 
            style={iconNodeBtnStyle} 
            title="Edit label and description"
          >
            <PenLine size={14} />
          </button>
          {data.onDelete && (
            <button 
              onClick={(e) => {
                e.stopPropagation();
                console.log('🗑️ Delete button clicked!', {
                  hasCallback: !!data.onDelete,
                  statusName: data.status?.name,
                  label: data.label,
                });
                if (data.onDelete) {
                  console.log('🔥 Calling onDelete callback...');
                  data.onDelete();
                } else {
                  console.error('❌ onDelete callback is undefined!');
                }
              }} 
              style={deleteNodeBtnStyle} 
              title="Delete node"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Description (read-only, click pen to edit) */}
      <div style={bodyStyle}>
        <div style={{ fontSize: 13, color: '#667085' }}>
          {truncatedDescription || 'No description'}
        </div>
      </div>

      {/* Edit Modal */}
      {showDescriptionModal && (
        <div style={modalOverlayStyle} onClick={() => setShowDescriptionModal(false)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeaderStyle}>
              <h4 style={{ fontSize: 16, fontWeight: 600 }}>Edit Node</h4>
              <button onClick={() => setShowDescriptionModal(false)} style={closeModalBtnStyle}>
                <X size={18} />
              </button>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={labelStyle}>Label (optional)</label>
              <input
                type="text"
                value={localLabel}
                onChange={(e) => setLocalLabel(e.target.value)}
                placeholder="e.g., A, B, Main, Alt..."
                style={inputStyle}
                maxLength={20}
              />
              <div style={{ fontSize: 11, color: '#667085', marginTop: 2 }}>
                Used to distinguish multiple instances of the same status
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={labelStyle}>Description</label>
              <textarea
                value={localDescription}
                onChange={(e) => setLocalDescription(e.target.value.slice(0, 1000))}
                style={textareaStyle}
                rows={4}
                placeholder="Describe this status..."
              />
              <div style={{ fontSize: 11, color: '#667085', marginTop: 4, textAlign: 'right' }}>
                {localDescription.length}/1000
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={() => setShowDescriptionModal(false)} style={cancelBtnStyle}>
                Cancel
              </button>
              <button onClick={handleDescriptionSave} style={saveBtnStyle}>
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 12 Connection Ports - Always present, opacity changes on hover */}
      <>
        {/* Top ports - stacked source and target */}
        <Handle type="target" position={Position.Top} id="TOP_LEFT" style={{ ...handleStyle, left: '25%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Top} id="TOP_LEFT" style={{ ...handleStyle, left: '25%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="target" position={Position.Top} id="TOP_CENTER" style={{ ...handleStyle, left: '50%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Top} id="TOP_CENTER" style={{ ...handleStyle, left: '50%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="target" position={Position.Top} id="TOP_RIGHT" style={{ ...handleStyle, left: '75%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Top} id="TOP_RIGHT" style={{ ...handleStyle, left: '75%', opacity: isHovered ? 1 : 0 }} />

        {/* Right ports - stacked source and target */}
        <Handle type="target" position={Position.Right} id="RIGHT_TOP" style={{ ...handleStyle, top: '25%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Right} id="RIGHT_TOP" style={{ ...handleStyle, top: '25%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="target" position={Position.Right} id="RIGHT_CENTER" style={{ ...handleStyle, top: '50%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Right} id="RIGHT_CENTER" style={{ ...handleStyle, top: '50%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="target" position={Position.Right} id="RIGHT_BOTTOM" style={{ ...handleStyle, top: '75%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Right} id="RIGHT_BOTTOM" style={{ ...handleStyle, top: '75%', opacity: isHovered ? 1 : 0 }} />

        {/* Bottom ports - stacked source and target */}
        <Handle type="target" position={Position.Bottom} id="BOTTOM_LEFT" style={{ ...handleStyle, left: '25%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Bottom} id="BOTTOM_LEFT" style={{ ...handleStyle, left: '25%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="target" position={Position.Bottom} id="BOTTOM_CENTER" style={{ ...handleStyle, left: '50%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Bottom} id="BOTTOM_CENTER" style={{ ...handleStyle, left: '50%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="target" position={Position.Bottom} id="BOTTOM_RIGHT" style={{ ...handleStyle, left: '75%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Bottom} id="BOTTOM_RIGHT" style={{ ...handleStyle, left: '75%', opacity: isHovered ? 1 : 0 }} />

        {/* Left ports - stacked source and target */}
        <Handle type="target" position={Position.Left} id="LEFT_TOP" style={{ ...handleStyle, top: '25%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Left} id="LEFT_TOP" style={{ ...handleStyle, top: '25%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="target" position={Position.Left} id="LEFT_CENTER" style={{ ...handleStyle, top: '50%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Left} id="LEFT_CENTER" style={{ ...handleStyle, top: '50%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="target" position={Position.Left} id="LEFT_BOTTOM" style={{ ...handleStyle, top: '75%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Left} id="LEFT_BOTTOM" style={{ ...handleStyle, top: '75%', opacity: isHovered ? 1 : 0 }} />
      </>
    </div>
  );
});

StatusNode.displayName = 'StatusNode';

export default StatusNode;

// Styles
const nodeContainerStyle: React.CSSProperties = {
  background: '#fff',
  border: '2px solid #EAECF0',
  borderRadius: 8,
  minWidth: 200,
  maxWidth: 300,
  overflow: 'hidden',
};

const headerStyle: React.CSSProperties = {
  padding: '10px 12px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  borderBottom: '1px solid rgba(0,0,0,0.1)',
};

const bodyStyle: React.CSSProperties = {
  padding: '12px',
  minHeight: 60,
};

const deleteNodeBtnStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.9)',
  border: 'none',
  borderRadius: 4,
  padding: 4,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  color: '#B42318',
};

const iconNodeBtnStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.9)',
  border: 'none',
  borderRadius: 4,
  padding: 4,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  color: '#667085',
};

const textareaStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px',
  border: '1px solid #EAECF0',
  borderRadius: 4,
  fontSize: 13,
  fontFamily: 'inherit',
  outline: 'none',
  resize: 'vertical',
};

const linkBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#6C8EBF',
  fontSize: 12,
  cursor: 'pointer',
  padding: 0,
  textDecoration: 'underline',
};

const handleStyle: React.CSSProperties = {
  width: 10,
  height: 10,
  background: '#6C8EBF',
  border: '2px solid #fff',
  borderRadius: '50%',
};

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
  zIndex: 10000,
};

const modalStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 8,
  padding: 20,
  width: '90%',
  maxWidth: 400,
  boxShadow: '0 10px 25px rgba(0, 0, 0, 0.3)',
};

const modalHeaderStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: 16,
};

const closeModalBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 2,
  color: '#667085',
  display: 'flex',
  alignItems: 'center',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 13,
  fontWeight: 500,
  marginBottom: 4,
  color: '#344054',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 10px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  fontSize: 13,
  outline: 'none',
};

const cancelBtnStyle: React.CSSProperties = {
  padding: '8px 16px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  background: '#fff',
  color: '#344054',
  fontSize: 13,
  fontWeight: 500,
  cursor: 'pointer',
};

const saveBtnStyle: React.CSSProperties = {
  padding: '8px 16px',
  border: 'none',
  borderRadius: 6,
  background: '#111827',
  color: '#fff',
  fontSize: 13,
  fontWeight: 500,
  cursor: 'pointer',
};

