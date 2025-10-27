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
import { ArrowLeft, Save, Upload, Trash2, Search, X, Pen } from 'lucide-react';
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
  latestPublishedVersionNumber: number;
  latestPublishedVersionId: string | null;
  currentDraftVersionId: string | null;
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
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  
  // React Flow state
  const [nodes, setNodes, onNodesChangeBase] = useNodesState([]);
  const [edges, setEdges, onEdgesChangeBase] = useEdgesState([]);

  // Wrap to track unsaved changes
  const onNodesChange = useCallback((changes: any) => {
    onNodesChangeBase(changes);
    // Only mark as changed if it's a position or data change (not selection)
    const hasRealChange = changes.some((c: any) => c.type === 'position' || c.type === 'remove');
    if (hasRealChange) {
      setHasUnsavedChanges(true);
    }
  }, [onNodesChangeBase]);

  const onEdgesChange = useCallback((changes: any) => {
    onEdgesChangeBase(changes);
    const hasRealChange = changes.some((c: any) => c.type === 'remove');
    if (hasRealChange) {
      setHasUnsavedChanges(true);
    }
  }, [onEdgesChangeBase]);
  
  // Palette state
  const [searchQuery, setSearchQuery] = useState('');
  const [showPalette, setShowPalette] = useState(true);
  
  // Modals
  const [editingEdge, setEditingEdge] = useState<Edge | null>(null);
  const [edgeLabel, setEdgeLabel] = useState('');
  const [deleteNodeModal, setDeleteNodeModal] = useState<{
    node: Node, 
    incomingEdges: Edge[], 
    outgoingEdges: Edge[]
  } | null>(null);
  const [deleteNodeConfirmName, setDeleteNodeConfirmName] = useState('');
  const [unsavedWarningModal, setUnsavedWarningModal] = useState(false);
  const [validationModal, setValidationModal] = useState<string[] | null>(null);
  const [publishSuccessModal, setPublishSuccessModal] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [tempName, setTempName] = useState('');

  useEffect(() => {
    fetchFlow();
    fetchStatuses();
  }, [id]);

  const fetchFlow = async () => {
    if (!id) return;
    
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${base}/api/workspace-settings/activity-flows/${id}`, {
        credentials: 'include',
        headers,
      });
      
      if (!response.ok) throw new Error('Failed to fetch flow');
      const data = await response.json();
      setFlow(data);
      
      // Convert backend nodes to React Flow nodes
      if (data.nodes) {
        const reactFlowNodes: Node[] = data.nodes.map((node: any) => {
          const nodeId = node.id; // Capture the node ID
          return {
            id: nodeId,
            type: node.statusId ? 'statusNode' : 'startNode',
            position: { x: node.posX, y: node.posY },
            data: {
              status: node.status,
              label: node.label || '',
              description: node.description,
              isInitial: node.isInitial,
              onDelete: () => {
                console.log('⚡ onDelete closure called with captured nodeId:', nodeId);
                handleDeleteNode(nodeId);
              },
            onDescriptionChange: (desc: string) => {
              setNodes((nds) =>
                nds.map((n) => {
                  if (n.id === node.id) {
                    // Preserve all callbacks when updating
                    return { 
                      ...n, 
                      data: { 
                        ...n.data, 
                        description: desc,
                        // Preserve callbacks
                        onDelete: n.data.onDelete,
                        onDescriptionChange: n.data.onDescriptionChange,
                        onLabelChange: n.data.onLabelChange,
                      } 
                    };
                  }
                  return n;
                })
              );
              setHasUnsavedChanges(true);
            },
            onLabelChange: (label: string) => {
              setNodes((nds) =>
                nds.map((n) => {
                  if (n.id === node.id) {
                    // Preserve all callbacks when updating
                    return { 
                      ...n, 
                      data: { 
                        ...n.data, 
                        label,
                        // Preserve callbacks
                        onDelete: n.data.onDelete,
                        onDescriptionChange: n.data.onDescriptionChange,
                        onLabelChange: n.data.onLabelChange,
                      } 
                    };
                  }
                  return n;
                })
              );
              setHasUnsavedChanges(true);
            },
            },
          };
        });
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
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const token = localStorage.getItem('token');
      const headers: HeadersInit = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${base}/api/workspace-settings/activity-statuses`, {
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
      setHasUnsavedChanges(true);
    },
    [nodes, edges, setEdges]
  );

  const handleEdgeUpdate = useCallback(
    (oldEdge: Edge, newConnection: Connection) => {
      setEdges((els) => {
        // Remove old edge and add new one
        const filtered = els.filter((e) => e.id !== oldEdge.id);
        const newEdge = {
          ...newConnection,
          id: oldEdge.id, // Keep same ID
          label: oldEdge.label,
          animated: true,
          style: { strokeDasharray: '5,5', stroke: '#667085' },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: '#667085',
          },
        };
        return [...filtered, newEdge as Edge];
      });
      
      setHasUnsavedChanges(true);
    },
    [setEdges]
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
            nds.map((n) => {
              if (n.id === existingNodesWithStatus[0].id) {
                // Preserve all callbacks when adding label
                return { 
                  ...n, 
                  data: { 
                    ...n.data, 
                    label: 'A',
                    // Preserve callbacks
                    onDelete: n.data.onDelete,
                    onDescriptionChange: n.data.onDescriptionChange,
                    onLabelChange: n.data.onLabelChange,
                  } 
                };
              }
              return n;
            })
          );
          setHasUnsavedChanges(true);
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
          onDelete: () => {
            console.log('⚡ onDelete closure called with captured nodeId (new node):', nodeId);
            handleDeleteNode(nodeId);
          },
          onDescriptionChange: (desc: string) => {
            setNodes((nds) =>
              nds.map((n) => {
                if (n.id === nodeId) {
                  // Preserve all callbacks when updating
                  return { 
                    ...n, 
                    data: { 
                      ...n.data, 
                      description: desc,
                      // Preserve callbacks
                      onDelete: n.data.onDelete,
                      onDescriptionChange: n.data.onDescriptionChange,
                      onLabelChange: n.data.onLabelChange,
                    } 
                  };
                }
                return n;
              })
            );
            setHasUnsavedChanges(true);
          },
          onLabelChange: (label: string) => {
            setNodes((nds) =>
              nds.map((n) => {
                if (n.id === nodeId) {
                  // Preserve all callbacks when updating
                  return { 
                    ...n, 
                    data: { 
                      ...n.data, 
                      label,
                      // Preserve callbacks
                      onDelete: n.data.onDelete,
                      onDescriptionChange: n.data.onDescriptionChange,
                      onLabelChange: n.data.onLabelChange,
                    } 
                  };
                }
                return n;
              })
            );
            setHasUnsavedChanges(true);
          },
        },
      };

      setNodes((nds) => nds.concat(newNode));
      setHasUnsavedChanges(true);
    },
    [reactFlowInstance, statuses, nodes, setNodes]
  );

  const handleSaveDraft = async () => {
    if (!flow) return;
    
    setSaving(true);
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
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

      await fetch(`${base}/api/workspace-settings/activity-flows/${flow.id}`, {
        method: 'PATCH',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          name: tempName || flow.name,
          description: flow.description,
          nodes: backendNodes,
          transitions: backendTransitions,
        }),
      });
      
      setHasUnsavedChanges(false);
      setFlow({ ...flow, name: tempName || flow.name });
      setEditingName(false);
    } catch (error) {
      console.error('Save draft failed:', error);
      alert('Failed to save draft. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const validatePublish = (): string[] => {
    const errors: string[] = [];

    // Find Start node
    const startNode = nodes.find((n) => n.type === 'startNode');
    if (startNode) {
      const startOutgoing = edges.filter((e) => e.source === startNode.id);
      if (startOutgoing.length === 0) {
        errors.push('Start node has no outgoing transitions');
      }
    }

    // Check all non-Start nodes for incoming transitions
    const nonStartNodes = nodes.filter((n) => n.type !== 'startNode');
    for (const node of nonStartNodes) {
      const incoming = edges.filter((e) => e.target === node.id);
      if (incoming.length === 0) {
        const statusName = node.data?.status?.name || 'Unknown';
        errors.push(`Status "${statusName}" has no incoming transitions`);
      }
    }

    return errors;
  };

  const handlePublish = async () => {
    if (!flow) return;
    
    // Validate before publishing
    const validationErrors = validatePublish();
    if (validationErrors.length > 0) {
      setValidationModal(validationErrors);
      return;
    }

    setSaving(true);
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const token = localStorage.getItem('token');
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${base}/api/workspace-settings/activity-flows/${flow.id}/publish`, {
        method: 'POST',
        headers,
        credentials: 'include',
      });
      
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        alert(data?.message || 'Failed to publish flow');
        setSaving(false);
        return;
      }
      
      setPublishSuccessModal(true);
      setHasUnsavedChanges(false);
      fetchFlow();
    } catch (error) {
      console.error('Publish error:', error);
      alert('Network error. Please try again.');
    } finally {
      setSaving(false);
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
    setHasUnsavedChanges(true);
  };

  const handleDeleteEdge = () => {
    if (!editingEdge) return;
    
    // No confirmation needed for regular transitions (Start restriction removed)
    setEdges((eds) => eds.filter((e) => e.id !== editingEdge.id));
    setEditingEdge(null);
    setHasUnsavedChanges(true);
  };

  const handleDeleteNode = useCallback((nodeId: string) => {
    console.log('🚀 handleDeleteNode called with nodeId:', nodeId);
    console.log('🔍 All node IDs in state:', nodes.map(n => ({ id: n.id, name: n.data?.status?.name })));
    const node = nodes.find((n) => n.id === nodeId);
    console.log('📍 Found node:', node);
    
    if (!node) {
      console.error('❌ Node not found!');
      console.error('Available nodes:', nodes);
      return;
    }

    // Don't allow deleting Start node
    if (node.type === 'startNode') {
      alert('Cannot delete the Start node');
      return;
    }

    // Get incoming and outgoing transitions with details
    const incomingEdges = edges.filter((e) => e.target === nodeId);
    const outgoingEdges = edges.filter((e) => e.source === nodeId);

    console.log('📊 Opening delete modal:', { 
      node: node.data?.status?.name, 
      incoming: incomingEdges.length, 
      outgoing: outgoingEdges.length 
    });
    
    setDeleteNodeModal({ node, incomingEdges, outgoingEdges });
    setDeleteNodeConfirmName('');
  }, [nodes, edges]);

  const confirmDeleteNode = async () => {
    if (!deleteNodeModal) return;

    const statusName = deleteNodeModal.node.data?.status?.name || '';
    const nodeLabel = deleteNodeModal.node.data?.label || '';
    const fullName = nodeLabel ? `${statusName} (${nodeLabel})` : statusName;

    // Validate confirmation name
    if (deleteNodeConfirmName !== fullName) {
      return;
    }

    const nodeId = deleteNodeModal.node.id;

    // Remove node and all connected edges
    setNodes((nds) => nds.filter((n) => n.id !== nodeId));
    setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));

    setDeleteNodeModal(null);
    setDeleteNodeConfirmName('');
    setHasUnsavedChanges(true);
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
            <button 
              onClick={() => {
                if (hasUnsavedChanges) {
                  setUnsavedWarningModal(true);
                } else {
                  navigate('/settings/activity-flows');
                }
              }} 
              style={backBtnStyle}
            >
              <ArrowLeft size={18} />
              <span>Back</span>
            </button>
            
            <div style={{ borderLeft: '1px solid #EAECF0', height: 24 }} />
            
            <div>
              {editingName ? (
                <input
                  type="text"
                  value={tempName}
                  onChange={(e) => {
                    const value = e.target.value;
                    // Allow alphanumeric, spaces, hyphens, underscores, colons
                    if (/^[a-zA-Z0-9\s\-_:]*$/.test(value) && value.length <= 100) {
                      setTempName(value);
                    }
                  }}
                  onBlur={() => {
                    if (tempName.trim() && tempName !== flow.name) {
                      setHasUnsavedChanges(true);
                    } else {
                      setTempName(flow.name);
                      setEditingName(false);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      if (tempName.trim() && tempName !== flow.name) {
                        setHasUnsavedChanges(true);
                        setEditingName(false);
                      }
                    } else if (e.key === 'Escape') {
                      setTempName(flow.name);
                      setEditingName(false);
                    }
                  }}
                  autoFocus
                  style={{
                    fontSize: 16,
                    fontWeight: 600,
                    border: '1px solid #3B82F6',
                    borderRadius: 4,
                    padding: '4px 8px',
                    outline: 'none',
                    width: 300,
                  }}
                />
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div 
                    style={{ fontSize: 16, fontWeight: 600, cursor: 'pointer' }}
                    onClick={() => {
                      setTempName(flow.name);
                      setEditingName(true);
                    }}
                  >
                    {flow.name}
                  </div>
                  <button
                    onClick={() => {
                      setTempName(flow.name);
                      setEditingName(true);
                    }}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#667085', display: 'flex' }}
                    title="Edit name"
                  >
                    <Pen size={14} />
                  </button>
                </div>
              )}
              <div style={{ fontSize: 12, color: '#667085' }}>
                {flow.latestPublishedVersionNumber === 0 
                  ? `Draft (will become v1 on publish)` 
                  : `Draft (will become v${flow.latestPublishedVersionNumber + 1} on publish)`}
              </div>
            </div>
          </div>
          
          <div style={{ display: 'flex', gap: 8 }}>
            <button 
              onClick={handleSaveDraft}
              disabled={!hasUnsavedChanges || saving}
              style={{
                ...secondaryBtnStyle,
                opacity: (!hasUnsavedChanges || saving) ? 0.5 : 1,
                cursor: (!hasUnsavedChanges || saving) ? 'not-allowed' : 'pointer',
              }}
            >
              <Save size={16} />
              <span>{saving ? 'Saving...' : 'Save Draft'}</span>
            </button>
            <button 
              onClick={handlePublish}
              disabled={hasUnsavedChanges || saving}
              style={{
                ...publishBtnStyle,
                opacity: (hasUnsavedChanges || saving) ? 0.5 : 1,
                cursor: (hasUnsavedChanges || saving) ? 'not-allowed' : 'pointer',
              }}
            >
              <Upload size={16} />
              <span>Publish</span>
            </button>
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
            onReconnect={handleEdgeUpdate}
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
              <h3 style={{ fontSize: 18, fontWeight: 600 }}>Edit Transition</h3>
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
              <div style={{ fontSize: 12, color: '#667085', marginTop: 4 }}>
                Tip: Drag edge endpoints to change ports
              </div>
            </div>
            
            <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between' }}>
              <button onClick={handleDeleteEdge} style={deleteEdgeBtnStyle}>
                <Trash2 size={16} />
                <span>Delete</span>
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => setEditingEdge(null)} style={cancelBtnStyle}>
                  Cancel
                </button>
                <button onClick={handleEdgeLabelSave} style={saveBtnStyle}>
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Node Modal */}
      {deleteNodeModal && (() => {
        const statusName = deleteNodeModal.node.data?.status?.name || '';
        const nodeLabel = deleteNodeModal.node.data?.label || '';
        const fullName = nodeLabel ? `${statusName} (${nodeLabel})` : statusName;
        const totalTransitions = deleteNodeModal.incomingEdges.length + deleteNodeModal.outgoingEdges.length;

        return (
          <div style={overlayStyle} onClick={() => setDeleteNodeModal(null)}>
            <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
              <div style={modalHeaderStyle}>
                <h3 style={{ fontSize: 18, fontWeight: 600 }}>Delete Status Node</h3>
                <button onClick={() => setDeleteNodeModal(null)} style={closeBtnStyle}>
                  <X size={20} />
                </button>
              </div>
              
              <p style={{ fontSize: 14, color: '#344054', marginBottom: 16 }}>
                Are you sure you want to delete <strong>"{fullName}"</strong>?
              </p>
              
              {totalTransitions > 0 && (
                <div style={{ background: '#FEF3F2', padding: '12px', borderRadius: 6, marginBottom: 16 }}>
                  <p style={{ fontSize: 13, color: '#B42318', marginBottom: 8, fontWeight: 500 }}>
                    ⚠️ This will also delete {totalTransitions} transition{totalTransitions > 1 ? 's' : ''}:
                  </p>
                  
                  {deleteNodeModal.incomingEdges.length > 0 && (
                    <div style={{ marginBottom: 8 }}>
                      <div style={{ fontSize: 12, fontWeight: 500, color: '#B42318', marginBottom: 4 }}>
                        Incoming ({deleteNodeModal.incomingEdges.length}):
                      </div>
                      <ul style={{ fontSize: 12, color: '#B42318', marginLeft: 20, marginTop: 4 }}>
                        {deleteNodeModal.incomingEdges.map((edge) => {
                          const sourceNode = nodes.find((n) => n.id === edge.source);
                          const sourceName = sourceNode?.data?.status?.name || 'Start';
                          const sourceLabel = sourceNode?.data?.label || '';
                          const fullSourceName = sourceLabel ? `${sourceName} (${sourceLabel})` : sourceName;
                          return (
                            <li key={edge.id}>
                              {fullSourceName} → {fullName}
                              {edge.label && <span style={{ opacity: 0.8 }}> ["{edge.label}"]</span>}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                  
                  {deleteNodeModal.outgoingEdges.length > 0 && (
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 500, color: '#B42318', marginBottom: 4 }}>
                        Outgoing ({deleteNodeModal.outgoingEdges.length}):
                      </div>
                      <ul style={{ fontSize: 12, color: '#B42318', marginLeft: 20, marginTop: 4 }}>
                        {deleteNodeModal.outgoingEdges.map((edge) => {
                          const targetNode = nodes.find((n) => n.id === edge.target);
                          const targetName = targetNode?.data?.status?.name || 'Unknown';
                          const targetLabel = targetNode?.data?.label || '';
                          const fullTargetName = targetLabel ? `${targetName} (${targetLabel})` : targetName;
                          return (
                            <li key={edge.id}>
                              {fullName} → {fullTargetName}
                              {edge.label && <span style={{ opacity: 0.8 }}> ["{edge.label}"]</span>}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </div>
              )}
              
              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>
                  Type the status name to confirm: <strong>{fullName}</strong>
                </label>
                <input
                  type="text"
                  value={deleteNodeConfirmName}
                  onChange={(e) => setDeleteNodeConfirmName(e.target.value)}
                  placeholder="Enter status name"
                  style={inputStyle}
                  autoFocus
                />
              </div>
              
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button onClick={() => setDeleteNodeModal(null)} style={cancelBtnStyle}>
                  Cancel
                </button>
                <button
                  onClick={confirmDeleteNode}
                  style={{
                    ...saveBtnStyle,
                    background: '#B42318',
                    opacity: deleteNodeConfirmName === fullName ? 1 : 0.5,
                    cursor: deleteNodeConfirmName === fullName ? 'pointer' : 'not-allowed',
                  }}
                  disabled={deleteNodeConfirmName !== fullName}
                >
                  Delete Node
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Unsaved Changes Warning Modal */}
      {unsavedWarningModal && (
        <div style={overlayStyle} onClick={() => setUnsavedWarningModal(false)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeaderStyle}>
              <h3 style={{ fontSize: 18, fontWeight: 600 }}>Unsaved Changes</h3>
              <button onClick={() => setUnsavedWarningModal(false)} style={closeBtnStyle}>
                <X size={20} />
              </button>
            </div>
            <p style={{ marginBottom: 20, color: '#344054' }}>
              Are you sure you want to leave without saving your draft?
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button 
                onClick={() => setUnsavedWarningModal(false)} 
                style={secondaryBtnStyle}
              >
                No
              </button>
              <button 
                onClick={() => {
                  setUnsavedWarningModal(false);
                  setHasUnsavedChanges(false);
                  navigate('/settings/activity-flows');
                }}
                style={publishBtnStyle}
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Publish Validation Failed Modal */}
      {validationModal && (
        <div style={overlayStyle} onClick={() => setValidationModal(null)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeaderStyle}>
              <h3 style={{ fontSize: 18, fontWeight: 600, color: '#B42318' }}>
                Publish Validation Failed
              </h3>
              <button onClick={() => setValidationModal(null)} style={closeBtnStyle}>
                <X size={20} />
              </button>
            </div>
            <p style={{ marginBottom: 16, color: '#344054' }}>
              ⚠️ Cannot publish this flow due to the following issues:
            </p>
            <ul style={{ marginBottom: 20, paddingLeft: 20, color: '#344054' }}>
              {validationModal.map((error, idx) => (
                <li key={idx} style={{ marginBottom: 8 }}>{error}</li>
              ))}
            </ul>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button onClick={() => setValidationModal(null)} style={secondaryBtnStyle}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Publish Success Modal */}
      {publishSuccessModal && (
        <div style={overlayStyle} onClick={() => setPublishSuccessModal(false)}>
          <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeaderStyle}>
              <h3 style={{ fontSize: 18, fontWeight: 600, color: '#10B981' }}>
                🎉 Congratulations!
              </h3>
              <button onClick={() => setPublishSuccessModal(false)} style={closeBtnStyle}>
                <X size={20} />
              </button>
            </div>
            <p style={{ marginBottom: 20, color: '#344054' }}>
              Your changes have been published! You can now use this workflow in your schemes.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button 
                onClick={() => {
                  setPublishSuccessModal(false);
                  navigate('/settings/activity-flows');
                }}
                style={publishBtnStyle}
              >
                OK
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

const deleteEdgeBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '10px 20px',
  border: 'none',
  borderRadius: 8,
  background: '#B42318',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

