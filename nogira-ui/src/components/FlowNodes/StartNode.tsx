import { memo, useState } from 'react';
import { Handle, Position } from 'reactflow';

type StartNodeProps = {
  selected: boolean;
};

const StartNode = memo(({ selected }: StartNodeProps) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      style={{
        ...circleStyle,
        borderColor: selected ? '#6C8EBF' : '#111827',
        boxShadow: selected ? '0 0 0 3px #DAE8FC' : '0 2px 6px rgba(0,0,0,0.2)',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div style={{ color: '#fff', fontSize: 11, fontWeight: 600 }}>START</div>

      {/* 12 Connection Ports - Always present, only source (Start node only outputs), opacity changes on hover */}
      <>
        {/* Top ports */}
        <Handle type="source" position={Position.Top} id="TOP_LEFT" style={{ ...handleStyle, left: '25%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Top} id="TOP_CENTER" style={{ ...handleStyle, left: '50%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Top} id="TOP_RIGHT" style={{ ...handleStyle, left: '75%', opacity: isHovered ? 1 : 0 }} />

        {/* Right ports */}
        <Handle type="source" position={Position.Right} id="RIGHT_TOP" style={{ ...handleStyle, top: '25%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Right} id="RIGHT_CENTER" style={{ ...handleStyle, top: '50%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Right} id="RIGHT_BOTTOM" style={{ ...handleStyle, top: '75%', opacity: isHovered ? 1 : 0 }} />

        {/* Bottom ports */}
        <Handle type="source" position={Position.Bottom} id="BOTTOM_LEFT" style={{ ...handleStyle, left: '25%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Bottom} id="BOTTOM_CENTER" style={{ ...handleStyle, left: '50%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Bottom} id="BOTTOM_RIGHT" style={{ ...handleStyle, left: '75%', opacity: isHovered ? 1 : 0 }} />

        {/* Left ports */}
        <Handle type="source" position={Position.Left} id="LEFT_TOP" style={{ ...handleStyle, top: '25%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Left} id="LEFT_CENTER" style={{ ...handleStyle, top: '50%', opacity: isHovered ? 1 : 0 }} />
        <Handle type="source" position={Position.Left} id="LEFT_BOTTOM" style={{ ...handleStyle, top: '75%', opacity: isHovered ? 1 : 0 }} />
      </>
    </div>
  );
});

StartNode.displayName = 'StartNode';

export default StartNode;

// Styles
const circleStyle: React.CSSProperties = {
  width: 80,
  height: 80,
  borderRadius: '50%',
  background: '#111827',
  border: '3px solid #111827',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  position: 'relative',
  transition: 'all 0.2s',
};

const handleStyle: React.CSSProperties = {
  width: 10,
  height: 10,
  background: '#6C8EBF',
  border: '2px solid #fff',
  borderRadius: '50%',
};

