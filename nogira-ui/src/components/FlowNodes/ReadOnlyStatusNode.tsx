import { memo } from 'react';
import { Handle, Position } from 'reactflow';

const STATUS_COLORS = {
  gray: { background: '#F5F5F5', text: '#666666' },
  blue: { background: '#DAE8FC', text: '#6C8EBF' },
  green: { background: '#D5E8D4', text: '#82B366' },
};

type ReadOnlyStatusNodeProps = {
  data: {
    status: any;
    label: string;
    description: string;
    colors: { background: string; text: string };
    isCurrentStatus?: boolean;
  };
  selected: boolean;
};

const ReadOnlyStatusNode = memo(({ data, selected }: ReadOnlyStatusNodeProps) => {
  const colors = data.colors || STATUS_COLORS.gray;
  const truncatedDescription = data.description.length > 80
    ? data.description.substring(0, 80) + '...'
    : data.description;

  return (
    <div
      style={{
        ...nodeContainerStyle,
        borderColor: data.isCurrentStatus ? '#6C8EBF' : '#EAECF0',
        boxShadow: data.isCurrentStatus ? '0 0 0 2px #DAE8FC' : '0 2px 4px rgba(0,0,0,0.1)',
      }}
    >
      {/* Header */}
      <div style={{ ...headerStyle, background: colors.background, color: colors.text }}>
        <div style={{ fontWeight: 600, fontSize: 14 }}>
          {data.status?.name || 'Unknown'}
          {data.label && <span style={{ marginLeft: 6, fontSize: 12, opacity: 0.8 }}>({data.label})</span>}
        </div>
      </div>

      {/* Description */}
      <div style={bodyStyle}>
        <div style={{ fontSize: 13, color: '#667085' }}>
          {truncatedDescription || 'No description'}
        </div>
      </div>

      {/* 12 Connection Ports - Hidden but functional for edge connections */}
      <>
        {/* Top ports - stacked source and target */}
        <Handle type="target" position={Position.Top} id="TOP_LEFT" style={{ ...handleStyle, left: '25%', opacity: 0 }} />
        <Handle type="source" position={Position.Top} id="TOP_LEFT" style={{ ...handleStyle, left: '25%', opacity: 0 }} />
        <Handle type="target" position={Position.Top} id="TOP_CENTER" style={{ ...handleStyle, left: '50%', opacity: 0 }} />
        <Handle type="source" position={Position.Top} id="TOP_CENTER" style={{ ...handleStyle, left: '50%', opacity: 0 }} />
        <Handle type="target" position={Position.Top} id="TOP_RIGHT" style={{ ...handleStyle, left: '75%', opacity: 0 }} />
        <Handle type="source" position={Position.Top} id="TOP_RIGHT" style={{ ...handleStyle, left: '75%', opacity: 0 }} />

        {/* Right ports - stacked source and target */}
        <Handle type="target" position={Position.Right} id="RIGHT_TOP" style={{ ...handleStyle, top: '25%', opacity: 0 }} />
        <Handle type="source" position={Position.Right} id="RIGHT_TOP" style={{ ...handleStyle, top: '25%', opacity: 0 }} />
        <Handle type="target" position={Position.Right} id="RIGHT_CENTER" style={{ ...handleStyle, top: '50%', opacity: 0 }} />
        <Handle type="source" position={Position.Right} id="RIGHT_CENTER" style={{ ...handleStyle, top: '50%', opacity: 0 }} />
        <Handle type="target" position={Position.Right} id="RIGHT_BOTTOM" style={{ ...handleStyle, top: '75%', opacity: 0 }} />
        <Handle type="source" position={Position.Right} id="RIGHT_BOTTOM" style={{ ...handleStyle, top: '75%', opacity: 0 }} />

        {/* Bottom ports - stacked source and target */}
        <Handle type="target" position={Position.Bottom} id="BOTTOM_LEFT" style={{ ...handleStyle, left: '25%', opacity: 0 }} />
        <Handle type="source" position={Position.Bottom} id="BOTTOM_LEFT" style={{ ...handleStyle, left: '25%', opacity: 0 }} />
        <Handle type="target" position={Position.Bottom} id="BOTTOM_CENTER" style={{ ...handleStyle, left: '50%', opacity: 0 }} />
        <Handle type="source" position={Position.Bottom} id="BOTTOM_CENTER" style={{ ...handleStyle, left: '50%', opacity: 0 }} />
        <Handle type="target" position={Position.Bottom} id="BOTTOM_RIGHT" style={{ ...handleStyle, left: '75%', opacity: 0 }} />
        <Handle type="source" position={Position.Bottom} id="BOTTOM_RIGHT" style={{ ...handleStyle, left: '75%', opacity: 0 }} />

        {/* Left ports - stacked source and target */}
        <Handle type="target" position={Position.Left} id="LEFT_TOP" style={{ ...handleStyle, top: '25%', opacity: 0 }} />
        <Handle type="source" position={Position.Left} id="LEFT_TOP" style={{ ...handleStyle, top: '25%', opacity: 0 }} />
        <Handle type="target" position={Position.Left} id="LEFT_CENTER" style={{ ...handleStyle, top: '50%', opacity: 0 }} />
        <Handle type="source" position={Position.Left} id="LEFT_CENTER" style={{ ...handleStyle, top: '50%', opacity: 0 }} />
        <Handle type="target" position={Position.Left} id="LEFT_BOTTOM" style={{ ...handleStyle, top: '75%', opacity: 0 }} />
        <Handle type="source" position={Position.Left} id="LEFT_BOTTOM" style={{ ...handleStyle, top: '75%', opacity: 0 }} />
      </>
    </div>
  );
});

ReadOnlyStatusNode.displayName = 'ReadOnlyStatusNode';

export default ReadOnlyStatusNode;

// Styles - exact same as StatusNode.tsx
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

const handleStyle: React.CSSProperties = {
  width: 10,
  height: 10,
  background: '#6C8EBF',
  border: '2px solid #fff',
  borderRadius: '50%',
};