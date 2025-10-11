import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ReactFlow, {
  Node,
  Edge,
  addEdge,
  Connection,
  useNodesState,
  useEdgesState,
  Background,
  Controls,
  MiniMap,
  ConnectionMode,
  Panel,
  ReactFlowProvider,
  useReactFlow,
  MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { ArrowLeft, Save, Upload, Trash2, Search, X } from 'lucide-react';
import StatusNode from '../components/FlowNodes/StatusNode';
import StartNode from '../components/FlowNodes/StartNode';

// Define custom node types outside component to avoid re-creation warning
const nodeTypes = {
  statusNode: StatusNode,
  startNode: StartNode,
};

// Default edge options - dashed with arrow
const defaultEdgeOptions = {
  animated: true,
  style: { strokeDasharray: '5,5', stroke: '#667085' },
  markerEnd: {
    type: MarkerType.ArrowClosed,
    color: '#667085',
  },
};

type ActivityStatus = {
  id: string;
  key: string;
  name: string;
  category: 'TODO' | 'IN_PROGRESS' | 'DONE';
  color?: string;
  defaultDescription: string;
};

type ActivityFlow = {
  id: string;
  name: string;
  description?: string;
  version: number;
  isDraft: boolean;
  definitionJson?: any;
  nodes?: any[];
  transitions?: any[];
};

const STATUS_COLORS = {
  gray: { background: '#F5F5F5', text: '#666666' },
  blue: { background: '#DAE8FC', text: '#6C8EBF' },
  green: { background: '#D5E8D4', text: '#82B366' },
};

function FlowEditorInner() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const reactFlowInstance = useReactFlow();
  
  const [flow, setFlow] = useState<ActivityFlow | null>(null);
  const [statuses, setStatuses] = useState<ActivityStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // React Flow state
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  
  // Palette state
  const [searchQuery, setSearchQuery] = useState('');
  const [showPalette, setShowPalette] = useState(true);
  
  // Modals
  const [editingEdge, setEditingEdge] = useState<Edge | null>(null);
  const [edgeLabel, setEdgeLabel] = useState('');
  const [deleteNodeModal, setDeleteNodeModal] = useState<{node: Node, incomingCount: number, outgoingCount: number} | null>(null);
  
  // Auto-save timer
  const saveTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    fetchFlow();
    fetchStatuses();
  }, [id]);

  const fetchFlow = async () => {
    if (!id) return;
    
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${base}/api/activity-flows/${id}`, {
        credentials: 'include',
        headers,
      });
      
      if (!response.ok) throw new Error('Failed to fetch flow');
      const data = await response.json();
      setFlow(data);
      
      // Convert backend nodes to React Flow nodes
      if (data.nodes) {
        const reactFlowNodes: Node[] = data.nodes.map((node: any) => ({
          id: node.id,
          type: node.statusId ? 'statusNode' : 'startNode',
          position: { x: node.posX, y: node.posY },
          data: {
            status: node.status,
            label: node.label || '',
            description: node.description,
            isInitial: node.isInitial,
            onDelete: () => handleDeleteNode(node.id),
            onDescriptionChange: (desc: string) => {
              setNodes((nds) =>
                nds.map((n) =>
                  n.id === node.id ? { ...n, data: { ...n.data, description: desc } } : n
                )
              );
              triggerAutoSave();
            },
            onLabelChange: (label: string) => {
              setNodes((nds) =>
                nds.map((n) =>
                  n.id === node.id ? { ...n, data: { ...n.data, label } } : n
                )
              );
              triggerAutoSave();
            },
          },
        }));
        setNodes(reactFlowNodes);
      }
      
      // Convert backend transitions to React Flow edges
      if (data.transitions) {
        const reactFlowEdges: Edge[] = data.transitions.map((trans: any) => ({
          id: trans.id,
          source: trans.fromNodeId,
          target: trans.toNodeId,
          sourceHandle: trans.fromPort,
          targetHandle: trans.toPort,
          label: trans.label || '',
          animated: true, // Always animated dashed in editor
          style: { strokeDasharray: '5,5', stroke: '#667085' },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: '#667085',
          },
        }));
        setEdges(reactFlowEdges);
      }
    } catch (error) {
      console.error('Failed to fetch flow:', error);
      alert('Failed to load flow');
      navigate('/settings/activity-flows');
    } finally {
      setLoading(false);
    }
  };

  const fetchStatuses = async () => {
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${base}/api/activity-statuses`, {
        credentials: 'include',
        headers,
      });
      
      if (!response.ok) throw new Error('Failed to fetch statuses');
      const data = await response.json();
      setStatuses(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch statuses:', error);
    }
  };

  const handleConnect = useCallback(
    (connection: Connection) => {
      // Check if source is Start node
      const sourceNode = nodes.find((n) => n.id === connection.source);
      if (sourceNode?.type === 'startNode') {
        // Check if Start already has an outgoing transition
        const startOutgoingCount = edges.filter((e) => e.source === connection.source).length;
        if (startOutgoingCount >= 1) {
          alert('Start node can only have one outgoing transition. Delete the existing transition first or change its target.');
          return;
        }
      }

      // Add edge with default dashed style and arrow
      const newEdge = {
        ...connection,
        id: `edge-${Date.now()}`,
        animated: true,
        style: { strokeDasharray: '5,5', stroke: '#667085' },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: '#667085',
        },
      };

      setEdges((eds) => [...eds, newEdge as Edge]);
      triggerAutoSave();
    },
    [nodes, edges, setEdges]
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const statusId = event.dataTransfer.getData('application/reactflow');
      if (!statusId) return;

      const status = statuses.find(s => s.id === statusId);
      if (!status) return;

      // Calculate auto-label if status already exists
      const existingNodesWithStatus = nodes.filter((n: Node) => n.data?.status?.id === statusId);
      let autoLabel = '';
      if (existingNodesWithStatus.length > 0) {
        // Generate next letter: A, B, C...
        const nextLetter = String.fromCharCode(65 + existingNodesWithStatus.length); // A=65
        autoLabel = nextLetter;
        
        // Update existing nodes to have labels if they don't
        if (existingNodesWithStatus.length === 1 && !existingNodesWithStatus[0].data.label) {
          setNodes((nds) =>
            nds.map((n) =>
              n.id === existingNodesWithStatus[0].id
                ? { ...n, data: { ...n.data, label: 'A' } }
                : n
            )
          );
        }
      }

      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const nodeId = `node-${Date.now()}`;
      const newNode: Node = {
        id: nodeId,
        type: 'statusNode',
        position,
        data: {
          status,
          label: autoLabel,
          description: status.defaultDescription,
          isInitial: false,
          onDelete: () => handleDeleteNode(nodeId),
          onDescriptionChange: (desc: string) => {
            setNodes((nds) =>
              nds.map((n) =>
                n.id === nodeId ? { ...n, data: { ...n.data, description: desc } } : n
              )
            );
            triggerAutoSave();
          },
          onLabelChange: (label: string) => {
            setNodes((nds) =>
              nds.map((n) =>
                n.id === nodeId ? { ...n, data: { ...n.data, label } } : n
              )
            );
            triggerAutoSave();
          },
        },
      };

      setNodes((nds) => nds.concat(newNode));
      triggerAutoSave();
    },
    [reactFlowInstance, statuses, nodes, setNodes]
  );

  const triggerAutoSave = () => {
    if (saveTimeoutRef.current) {
      window.clearTimeout(saveTimeoutRef.current);
    }
    
    saveTimeoutRef.current = window.setTimeout(() => {
      saveFlow();
    }, 2000); // Auto-save after 2 seconds of inactivity
  };

  const saveFlow = async () => {
    if (!flow) return;
    
    setSaving(true);
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      const token = localStorage.getItem('token');
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      // Convert React Flow state to backend format
      const backendNodes = nodes.map((node) => ({
        id: node.id,
        statusId: node.data?.status?.id || null,
        isInitial: node.data?.isInitial || false,
        label: node.data?.label || '',
        description: node.data?.description || '',
        posX: Math.round(node.position.x),
        posY: Math.round(node.position.y),
      }));

      const backendTransitions = edges.map((edge) => ({
        id: edge.id,
        fromNodeId: edge.source,
        toNodeId: edge.target,
        fromPort: edge.sourceHandle || 'RIGHT_CENTER',
        toPort: edge.targetHandle || 'LEFT_CENTER',
        label: edge.label || '',
        style: 'DASHED',
      }));

      await fetch(`${base}/api/activity-flows/${flow.id}`, {
        method: 'PATCH',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          name: flow.name,
          description: flow.description,
          nodes: backendNodes,
          transitions: backendTransitions,
        }),
      });
      
      console.log('✅ Auto-saved');
    } catch (error) {
      console.error('Auto-save failed:', error);
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!flow) return;
    
    if (!confirm('Publish this flow? It will increment the version and make it available for use.')) {
      return;
    }

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      const token = localStorage.getItem('token');
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${base}/api/activity-flows/${flow.id}/publish`, {
        method: 'POST',
        headers,
        credentials: 'include',
      });
      
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        alert(data?.message || 'Failed to publish flow');
        return;
      }
      
      alert('Flow published successfully!');
      fetchFlow();
    } catch (error) {
      console.error('Publish error:', error);
      alert('Network error. Please try again.');
    }
  };

  const handleEdgeClick = (event: React.MouseEvent, edge: Edge) => {
    setEditingEdge(edge);
    setEdgeLabel(edge.label as string || '');
  };

  const handleEdgeLabelSave = () => {
    if (!editingEdge) return;
    
    setEdges((eds) =>
      eds.map((e) =>
        e.id === editingEdge.id ? { ...e, label: edgeLabel } : e
      )
    );
    setEditingEdge(null);
    triggerAutoSave();
  };

  const handleDeleteNode = (nodeId: string) => {
    const node = nodes.find((n) => n.id === nodeId);
    if (!node) return;

    // Don't allow deleting Start node
    if (node.type === 'startNode') {
      alert('Cannot delete the Start node');
      return;
    }

    // Count incoming and outgoing transitions
    const incomingCount = edges.filter((e) => e.target === nodeId).length;
    const outgoingCount = edges.filter((e) => e.source === nodeId).length;

    setDeleteNodeModal({ node, incomingCount, outgoingCount });
  };

  const confirmDeleteNode = () => {
    if (!deleteNodeModal) return;

    const nodeId = deleteNodeModal.node.id;

    // Remove node and all connected edges
    setNodes((nds) => nds.filter((n) => n.id !== nodeId));
    setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));

    setDeleteNodeModal(null);
    triggerAutoSave();
  };

  const filteredStatuses = statuses.filter(status => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      status.name.toLowerCase().includes(query) ||
      status.key.toLowerCase().includes(query)
    );
  });

  const getColorStyle = (colorKey: string) => {
    const colorDef = STATUS_COLORS[colorKey as keyof typeof STATUS_COLORS] || STATUS_COLORS.gray;
    return colorDef;
  };

  if (loading) {
    return <div style={{ padding: 20 }}>Loading flow editor...</div>;
  }

  if (!flow) {
    return <div style={{ padding: 20 }}>Flow not found</div>;
  }

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 56px)', background: '#fff' }}>
      {/* Left Palette */}
      {showPalette && (
        <div style={paletteStyle}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid #EAECF0' }}>
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Status Palette</h3>
            <div style={searchWrapStyle}>
              <Search size={16} style={{ color: '#667085' }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search statuses..."
                style={searchInputStyle}
              />
            </div>
          </div>
          
          <div style={{ padding: '12px 8px', overflowY: 'auto', flex: 1 }}>
            {filteredStatuses.map((status) => {
              const colors = getColorStyle(status.color || 'gray');
              return (
                <div
                  key={status.id}
                  style={{
                    ...statusPaletteItemStyle,
                    background: colors.background,
                    color: colors.text,
                  }}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/reactflow', status.id);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                >
                  <div style={{ fontWeight: 500 }}>{status.name}</div>
                  <div style={{ fontSize: 11, opacity: 0.7 }}>{status.category}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* React Flow Canvas */}
      <div style={{ flex: 1, position: 'relative' }}>
        {/* Top Toolbar */}
        <div style={toolbarStyle}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button onClick={() => navigate('/settings/activity-flows')} style={backBtnStyle}>
              <ArrowLeft size={18} />
              <span>Back</span>
            </button>
            
            <div style={{ borderLeft: '1px solid #EAECF0', height: 24 }} />
            
            <div>
              <div style={{ fontSize: 16, fontWeight: 600 }}>{flow.name}</div>
              <div style={{ fontSize: 12, color: '#667085' }}>
                v{flow.version} • {flow.isDraft ? 'Draft' : 'Published'}
                {saving && <span style={{ marginLeft: 8, color: '#10B981' }}>• Saving...</span>}
              </div>
            </div>
          </div>
          
          <div style={{ display: 'flex', gap: 8 }}>
            {flow.isDraft && (
              <button onClick={handlePublish} style={publishBtnStyle}>
                <Upload size={16} />
                <span>Publish</span>
              </button>
            )}
            <button onClick={() => setShowPalette(!showPalette)} style={secondaryBtnStyle}>
              {showPalette ? 'Hide' : 'Show'} Palette
            </button>
          </div>
        </div>

        {/* React Flow */}
        <div 
          style={{ height: 'calc(100% - 60px)' }}
          onDrop={onDrop}
          onDragOver={onDragOver}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={handleConnect}
            onEdgeClick={handleEdgeClick}
            nodeTypes={nodeTypes}
            defaultEdgeOptions={defaultEdgeOptions}
            connectionMode={ConnectionMode.Loose}
            fitView
            snapToGrid
            snapGrid={[15, 15]}
          >
            <Background />
            <Controls />
            <MiniMap nodeColor={(node) => {
              if (node.type === 'startNode') return '#111827';
              const colorKey = node.data?.status?.color || 'gray';
              const colors = STATUS_COLORS[colorKey as keyof typeof STATUS_COLORS] || STATUS_COLORS.gray;
              return colors.background;
            }} />
            <Panel position="top-right">
              <div style={infoPanelStyle}>
                <div style={{ fontSize: 12, color: '#667085' }}>
                  💡 Drag statuses from palette to canvas • Connect nodes via ports (hover to see)
                </div>
              </div>
            </Panel>
          </ReactFlow>
        </div>
      </div>

      {/* Edge Label Edit Modal */}
      {editingEdge && (
        <div style={overlayStyle} onClick={() => setEditingEdge(null)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeaderStyle}>
              <h3 style={{ fontSize: 18, fontWeight: 600 }}>Edit Transition Label</h3>
              <button onClick={() => setEditingEdge(null)} style={closeBtnStyle}>
                <X size={20} />
              </button>
            </div>
            
            <div style={{ marginBottom: 16 }}>
              <label style={labelStyle}>Label (optional)</label>
              <input
                type="text"
                value={edgeLabel}
                onChange={(e) => setEdgeLabel(e.target.value)}
                placeholder="e.g., Approved, Rejected, etc."
                style={inputStyle}
                autoFocus
              />
            </div>
            
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={() => setEditingEdge(null)} style={cancelBtnStyle}>
                Cancel
              </button>
              <button onClick={handleEdgeLabelSave} style={saveBtnStyle}>
                Save Label
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Node Modal */}
      {deleteNodeModal && (
        <div style={overlayStyle} onClick={() => setDeleteNodeModal(null)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeaderStyle}>
              <h3 style={{ fontSize: 18, fontWeight: 600 }}>Delete Node</h3>
              <button onClick={() => setDeleteNodeModal(null)} style={closeBtnStyle}>
                <X size={20} />
              </button>
            </div>
            
            <p style={{ fontSize: 14, color: '#344054', marginBottom: 16 }}>
              Are you sure you want to delete <strong>"{deleteNodeModal.node.data?.status?.name}"</strong>?
            </p>
            
            {(deleteNodeModal.incomingCount > 0 || deleteNodeModal.outgoingCount > 0) && (
              <div style={{ background: '#FEF3F2', padding: '12px', borderRadius: 6, marginBottom: 16 }}>
                <p style={{ fontSize: 13, color: '#B42318', marginBottom: 8, fontWeight: 500 }}>
                  ⚠️ This will also delete:
                </p>
                <ul style={{ fontSize: 13, color: '#B42318', marginLeft: 20 }}>
                  {deleteNodeModal.incomingCount > 0 && (
                    <li>{deleteNodeModal.incomingCount} incoming transition{deleteNodeModal.incomingCount > 1 ? 's' : ''}</li>
                  )}
                  {deleteNodeModal.outgoingCount > 0 && (
                    <li>{deleteNodeModal.outgoingCount} outgoing transition{deleteNodeModal.outgoingCount > 1 ? 's' : ''}</li>
                  )}
                </ul>
              </div>
            )}
            
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button onClick={() => setDeleteNodeModal(null)} style={cancelBtnStyle}>
                Cancel
              </button>
              <button onClick={confirmDeleteNode} style={{ ...saveBtnStyle, background: '#B42318' }}>
                Delete Node
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Wrap in ReactFlowProvider
export default function FlowEditor() {
  return (
    <ReactFlowProvider>
      <FlowEditorInner />
    </ReactFlowProvider>
  );
}

// Styles
const paletteStyle: React.CSSProperties = {
  width: 280,
  borderRight: '1px solid #EAECF0',
  background: '#FAFBFC',
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
};

const searchWrapStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '6px 10px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  background: '#fff',
};

const searchInputStyle: React.CSSProperties = {
  border: 'none',
  outline: 'none',
  fontSize: 13,
  width: '100%',
  background: 'transparent',
};

const statusPaletteItemStyle: React.CSSProperties = {
  padding: '10px 12px',
  margin: '4px 8px',
  borderRadius: 6,
  cursor: 'grab',
  border: '1px solid rgba(0,0,0,0.1)',
  transition: 'all 0.15s',
};

const toolbarStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '12px 16px',
  borderBottom: '1px solid #EAECF0',
  background: '#FAFBFC',
  height: 60,
};

const backBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '8px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  background: '#fff',
  color: '#344054',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

const publishBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '8px 16px',
  border: 'none',
  borderRadius: 6,
  background: '#10B981',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

const secondaryBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '8px 16px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  background: '#fff',
  color: '#344054',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

const infoPanelStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  padding: '8px 12px',
  fontSize: 12,
  boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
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
  zIndex: 3000,
};

const modalStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 12,
  padding: 24,
  width: '90%',
  maxWidth: 500,
  boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)',
};

const modalHeaderStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: 20,
};

const closeBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 4,
  color: '#667085',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 14,
  fontWeight: 500,
  marginBottom: 6,
  color: '#344054',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  fontSize: 14,
  outline: 'none',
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

const saveBtnStyle: React.CSSProperties = {
  padding: '10px 20px',
  border: 'none',
  borderRadius: 8,
  background: '#111827',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

