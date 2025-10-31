import { useEffect, useState, useRef } from 'react';
import { X, GitBranch, Info, Expand, Minimize2 } from 'lucide-react';
import ReactFlow, { Node, Edge, Background, Controls, MarkerType, ReactFlowInstance } from 'reactflow';
import 'reactflow/dist/style.css';
import ReadOnlyStatusNode from './FlowNodes/ReadOnlyStatusNode';
import ReadOnlyStartNode from './FlowNodes/ReadOnlyStartNode';

interface WorkflowModalProps {
  flowId: string;
  currentStatus: { id: string; name: string; color?: string };
  flowNodes?: any[];
  flowTransitions?: any[];
  onClose: () => void;
  // Enhanced props
  flowName?: string;
  flowVersion?: number;
  flowStatus?: 'DRAFT' | 'PUBLISHED';
  activityKey?: string;
}

// Same color scheme as FlowEditor
const STATUS_COLORS = {
  gray: { background: '#F5F5F5', text: '#666666' },
  blue: { background: '#DAE8FC', text: '#6C8EBF' },
  green: { background: '#D5E8D4', text: '#82B366' },
};

// Define node types for React Flow
const nodeTypes = {
  statusNode: ReadOnlyStatusNode,
  startNode: ReadOnlyStartNode,
};

export default function WorkflowModal({
  flowId,
  currentStatus,
  flowNodes,
  flowTransitions,
  onClose,
  flowName,
  flowVersion,
  flowStatus,
  activityKey
}: WorkflowModalProps) {
  const [loading, setLoading] = useState(false);
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const reactFlowInstance = useRef<ReactFlowInstance | null>(null);

  useEffect(() => {
    if (flowNodes && flowTransitions) {
      console.log('Processing flow data:', { flowNodes, flowTransitions, currentStatus });
      
      // Convert backend nodes to ReactFlow nodes with exact same styling as FlowEditor
      const reactFlowNodes: Node[] = flowNodes.map((node: any) => {
        if (node.isInitial) {
          // Start Node - using custom ReadOnlyStartNode component
          return {
            id: node.id,
            type: 'startNode',
            position: { x: node.posX, y: node.posY },
            data: {},
          };
        } else {
          // Status Node - using custom ReadOnlyStatusNode component
          const colors = STATUS_COLORS[node.status?.color as keyof typeof STATUS_COLORS] || STATUS_COLORS.gray;
          const isCurrentStatus = node.statusId === currentStatus.id;
          
          return {
            id: node.id,
            type: 'statusNode',
            position: { x: node.posX, y: node.posY },
            data: {
              status: node.status,
              label: node.label,
              description: node.description,
              colors: colors,
              isCurrentStatus: isCurrentStatus
            }
          };
        }
      });
      setNodes(reactFlowNodes);

      // Convert backend transitions to ReactFlow edges (using same approach as FlowPreviewModal)
      const reactFlowEdges: Edge[] = flowTransitions.map((trans: any) => ({
        id: trans.id,
        source: trans.fromNodeId,
        target: trans.toNodeId,
        sourceHandle: trans.fromPort,
        targetHandle: trans.toPort,
        label: trans.label || '',
        style: { strokeDasharray: '5,5', stroke: '#667085' },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: '#667085',
        },
      }));
      setEdges(reactFlowEdges);

      console.log('Processed nodes and edges:', { nodes: reactFlowNodes, edges: reactFlowEdges });
      setLoading(false);
    }
  }, [flowNodes, flowTransitions, currentStatus.id]);

  // Auto-fit view when expanding
  useEffect(() => {
    if (isExpanded && reactFlowInstance.current && nodes.length > 0) {
      // Small delay to ensure DOM has updated
      setTimeout(() => {
        reactFlowInstance.current?.fitView({ padding: 0.2 });
      }, 100);
    }
  }, [isExpanded, nodes]);

  const handleToggleExpand = () => {
    setIsExpanded(!isExpanded);
  };

  // Dynamic modal styles based on expanded state
  const dynamicModalStyle: React.CSSProperties = {
    ...modalStyle,
    ...(isExpanded ? {
      width: '90vw',
      height: '90vh',
      maxWidth: 'none',
      maxHeight: 'none',
    } : {
      maxWidth: 900,
      maxHeight: '85vh',
    }),
    transition: 'width 0.2s ease, height 0.2s ease, max-width 0.2s ease, max-height 0.2s ease',
  };

  // Calculate canvas height (accounting for header, info bar, and footer)
  const headerHeight = 80; // Approximate header height
  const infoBarHeight = 60; // Approximate info bar height
  const footerHeight = 70; // Approximate footer height
  const canvasHeight = isExpanded 
    ? `calc(90vh - ${headerHeight + infoBarHeight + footerHeight}px)`
    : 500;

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={dynamicModalStyle} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={modalHeaderStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <GitBranch size={20} style={{ color: '#6C8EBF' }} />
            <div>
              <h3 style={{ fontSize: 18, fontWeight: 600 }}>
                {loading ? 'Loading...' : `${flowName || 'Workflow'} ${flowVersion ? `v${flowVersion}` : ''}`}
              </h3>
              <div style={{ fontSize: 13, color: '#667085', marginTop: 4 }}>
                Activity: {activityKey || 'Unknown'} • Status: {flowStatus || 'PUBLISHED'}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button onClick={handleToggleExpand} style={expandBtnStyle} title={isExpanded ? 'Minimize' : 'Expand'}>
              {isExpanded ? <Minimize2 size={20} /> : <Expand size={20} />}
            </button>
            <button onClick={onClose} style={closeBtnStyle}>
              <X size={20} />
            </button>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: 24, textAlign: 'center', color: '#667085' }}>
            Loading workflow...
          </div>
        ) : (
          <>
            {/* Info Bar */}
            <div style={{ padding: '16px 24px', borderBottom: '1px solid #EAECF0' }}>
              <div style={{ 
                display: 'flex',
                gap: 24,
                fontSize: 13,
                color: '#667085',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Info size={14} />
                  <span><strong>Current Status:</strong> {currentStatus.name}</span>
                </div>
                <div><strong>Nodes:</strong> {flowNodes?.length || 0}</div>
                <div><strong>Transitions:</strong> {flowTransitions?.length || 0}</div>
                <div><strong>Status:</strong> <span style={{ 
                  color: flowStatus === 'DRAFT' ? '#F59E0B' : '#10B981',
                  fontWeight: 500,
                }}>{flowStatus || 'Published'}</span></div>
              </div>
            </div>
            
            {/* React Flow Canvas - Using exact same structure as working FlowPreviewModal */}
            <div style={{ height: canvasHeight, background: '#F9FAFB' }}>
              <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                fitView={!isExpanded}
                onInit={(instance) => {
                  reactFlowInstance.current = instance;
                }}
                attributionPosition="bottom-left"
                nodesDraggable={false}
                nodesConnectable={false}
                elementsSelectable={false}
                panOnDrag={true}
                zoomOnScroll={true}
                zoomOnPinch={true}
              >
                <Background />
                <Controls showInteractive={false} />
              </ReactFlow>
            </div>
          </>
        )}

        {/* Footer */}
        <div style={{ padding: '16px 24px', borderTop: '1px solid #EAECF0', textAlign: 'right' }}>
          <button onClick={onClose} style={cancelBtnStyle}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// Styles - Using exact same styles as working FlowPreviewModal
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
  zIndex: 2000,
};

const modalStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 12,
  padding: 24,
  width: '90%',
  boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)',
};

const modalHeaderStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: 20,
};

const expandBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 4,
  color: '#667085',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const closeBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 4,
  color: '#667085',
};

const cancelBtnStyle: React.CSSProperties = {
  padding: '10px 20px',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  background: '#fff',
  color: '#344054',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};