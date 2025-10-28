import { useEffect, useState, useMemo } from 'react';
import { X } from 'lucide-react';
import ReactFlow, { Node, Edge, Background, Controls } from 'reactflow';
import 'reactflow/dist/style.css';

interface WorkflowModalProps {
  flowId: string;
  currentStatus: { id: string; name: string; color?: string };
  flowNodes?: any[];
  flowTransitions?: any[];
  onClose: () => void;
}

interface FlowData {
  nodes: Node[];
  edges: Edge[];
  currentStatusId: string;
}

// Define node types outside component to avoid React Flow warning
const nodeTypes = {
  default: ({ data }: { data: any }) => (
    <div style={{
      background: '#fff',
      border: '2px solid #EAECF0',
      borderRadius: 8,
      padding: '8px 12px',
      fontSize: 12,
      fontWeight: 500,
      minWidth: 80,
      textAlign: 'center'
    }}>
      {data.label}
    </div>
  )
};

export default function WorkflowModal({ flowId, currentStatus, flowNodes, flowTransitions, onClose }: WorkflowModalProps) {
  const [loading, setLoading] = useState(false);
  const [flowData, setFlowData] = useState<FlowData | null>(null);

  useEffect(() => {
    // Use passed flow data or create empty flow
    if (flowNodes && flowTransitions) {
      const nodes: Node[] = flowNodes.map((node: any, index) => ({
        id: node.id || `node-${index}`,
        data: { label: node.label || node.status?.name || 'Node' },
        position: { x: node.posX || index * 200, y: node.posY || 100 },
        type: 'default'
      }));

      const edges: Edge[] = flowTransitions.map((edge: any, index) => ({
        id: edge.id || `edge-${index}`,
        source: edge.fromNodeId || '',
        target: edge.toNodeId || '',
        label: edge.label || ''
      }));

      setFlowData({
        nodes,
        edges,
        currentStatusId: currentStatus.id
      });
      setLoading(false);
    }
  }, [flowNodes, flowTransitions, currentStatus.id]);

  if (loading || !flowData) {
    return (
      <div style={overlayStyle} onClick={onClose}>
        <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
          <div style={loadingStyle}>
            <div style={spinnerStyle}></div>
            <p>Loading workflow...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={headerStyle}>
          <h2 style={titleStyle}>Workflow</h2>
          <button onClick={onClose} style={iconButtonStyle}>
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div style={contentStyle}>
          <div style={{ width: '100%', height: '100%', minHeight: 400 }}>
            <ReactFlow
              nodes={flowData.nodes}
              edges={flowData.edges}
              fitView
              nodesDraggable={false}
            >
              <Background />
              <Controls />
            </ReactFlow>
          </div>

          {/* Current Status Info */}
          <div style={infoStyle}>
            <div style={statusInfoStyle}>
              <div style={{
                ...statusDotStyle,
                background: currentStatus.color || '#E5E7EB'
              }} />
              <span style={{ fontSize: 14, fontWeight: 500 }}>
                Current Status: {currentStatus.name}
              </span>
            </div>
            <p style={{ fontSize: 12, color: '#667085', marginTop: 8 }}>
              This view is read-only. Status transitions will be available in a future update.
            </p>
          </div>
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
  zIndex: 1001,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center'
};

const modalStyle: React.CSSProperties = {
  background: 'white',
  borderRadius: 12,
  width: '90%',
  maxWidth: 1000,
  maxHeight: '90vh',
  display: 'flex',
  flexDirection: 'column',
  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)'
};

const headerStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: 24,
  borderBottom: '1px solid #EAECF0'
};

const titleStyle: React.CSSProperties = {
  fontSize: 18,
  fontWeight: 600,
  color: '#111827',
  margin: 0
};

const iconButtonStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 4,
  color: '#667085'
};

const contentStyle: React.CSSProperties = {
  padding: 24,
  display: 'flex',
  flexDirection: 'column',
  gap: 16
};

const infoStyle: React.CSSProperties = {
  padding: 16,
  background: '#F9FAFB',
  border: '1px solid #EAECF0',
  borderRadius: 6
};

const statusInfoStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  fontSize: 14
};

const statusDotStyle: React.CSSProperties = {
  width: 12,
  height: 12,
  borderRadius: '50%'
};

const loadingStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 60,
  gap: 16
};

const spinnerStyle: React.CSSProperties = {
  width: 32,
  height: 32,
  border: '3px solid #E5E7EB',
  borderTop: '3px solid #000',
  borderRadius: '50%',
  animation: 'spin 1s linear infinite'
};

