import { useEffect, useState } from 'react';
const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Search, X } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import ReactFlow, { Background, Controls, Node as FlowNode, Edge as FlowEdge, MarkerType } from 'reactflow';
import 'reactflow/dist/style.css';

type ActivityType = {
  id: string;
  key: string;
  name: string;
  icon: string;
  color: string;
};

type ActivityFlow = {
  id: string;
  name: string;
  version: number;
  isDraft: boolean;
  updatedAt: string;
};

type ActivityTypeScheme = {
  id: string;
  name: string;
};

type FlowMapping = {
  activityTypeId: string;
  flowId: string;
};

export default function FlowSchemeBuilder() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = id && id !== 'new';

  const [name, setName] = useState('');
  const [selectedTypeSchemeId, setSelectedTypeSchemeId] = useState('');
  const [typeSchemes, setTypeSchemes] = useState<ActivityTypeScheme[]>([]);
  const [activityTypes, setActivityTypes] = useState<ActivityType[]>([]);
  const [flows, setFlows] = useState<ActivityFlow[]>([]);
  const [mappings, setMappings] = useState<FlowMapping[]>([]);
  
  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [previewFlowId, setPreviewFlowId] = useState<string | null>(null);

  useEffect(() => {
    fetchTypeSchemes();
    fetchFlows();
    if (isEditMode) {
      fetchSchema();
    }
  }, [id]);

  useEffect(() => {
    if (selectedTypeSchemeId) {
      fetchTypesForScheme(selectedTypeSchemeId);
    }
  }, [selectedTypeSchemeId]);

  const fetchTypeSchemes = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/activity-schemes`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch type schemes');
      const data = await response.json();
      setTypeSchemes(data);
    } catch (error) {
      console.error('Failed to fetch type schemes:', error);
    }
  };

  const fetchFlows = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/activity-flows`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch flows');
      const data = await response.json();
      // Filter only published flows
      setFlows(data.filter((f: ActivityFlow) => !f.isDraft));
    } catch (error) {
      console.error('Failed to fetch flows:', error);
    }
  };

  const fetchTypesForScheme = async (schemeId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/activity-schemes/${schemeId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch scheme details');
      const scheme = await response.json();

      // Extract all activity types from the scheme levels
      const types: ActivityType[] = [];
      if (scheme.levels) {
        for (const level of scheme.levels) {
          if (level.assignments) {
            for (const assignment of level.assignments) {
              // The API returns 'type' not 'activityType'
              const activityType = assignment.type || assignment.activityType;
              if (activityType && !types.find(t => t.id === activityType.id)) {
                types.push(activityType);
              }
            }
          }
        }
      }

      setActivityTypes(types);

      // Auto-select most recent flow for each type if creating new schema
      if (!isEditMode && types.length > 0 && flows.length > 0) {
        const mostRecentFlow = [...flows].sort((a, b) => 
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        )[0];

        const autoMappings = types.map(type => ({
          activityTypeId: type.id,
          flowId: mostRecentFlow.id,
        }));
        setMappings(autoMappings);
      }
    } catch (error) {
      console.error('Failed to fetch types for scheme:', error);
    }
  };

  const fetchSchema = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/activity-flow-schemas/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch schema');
      const data = await response.json();

      setName(data.name);
      setSelectedTypeSchemeId(data.activityTypeSchemeId);
      
      // Set mappings from assignments
      const existingMappings = data.assignments.map((a: any) => ({
        activityTypeId: a.activityTypeId,
        flowId: a.flowId,
      }));
      setMappings(existingMappings);
    } catch (error) {
      console.error('Failed to fetch schema:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      alert('Please enter a schema name');
      return;
    }

    if (!selectedTypeSchemeId) {
      alert('Please select an Activity Type Scheme');
      return;
    }

    if (mappings.length !== activityTypes.length) {
      alert('All activity types must be mapped to a flow');
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const payload = {
        name: name.trim(),
        activityTypeSchemeId: selectedTypeSchemeId,
        assignments: mappings,
      };

      const url = isEditMode
        ? `${base}/api/workspace-settings/activity-flow-schemas/${id}`
        : `${base}/api/workspace-settings/activity-flow-schemas`;

      const method = isEditMode ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to save schema');
      }

      navigate('/settings/activity-flow-schemes');
    } catch (error: any) {
      console.error('Failed to save schema:', error);
      alert(error.message || 'Failed to save schema');
    } finally {
      setSaving(false);
    }
  };

  const updateMapping = (activityTypeId: string, flowId: string) => {
    setMappings(prev => {
      const existing = prev.find(m => m.activityTypeId === activityTypeId);
      if (existing) {
        return prev.map(m => m.activityTypeId === activityTypeId ? { ...m, flowId } : m);
      } else {
        return [...prev, { activityTypeId, flowId }];
      }
    });
  };

  const renderIcon = (iconName: string, size: number = 16) => {
    if (!iconName) return null;
    
    // Dynamically get the Lucide icon component
    const IconComponent = (LucideIcons as any)[iconName];
    
    if (IconComponent) {
      return <IconComponent size={size} />;
    }
    
    // Fallback to emoji if icon not found
    return <span>{iconName}</span>;
  };

  if (loading) {
    return (
      <div style={containerStyle}>
        <div style={{ fontSize: 14, color: '#667085' }}>Loading...</div>
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      {/* Header */}
      <div style={headerStyle}>
        <button onClick={() => navigate('/settings/activity-flow-schemes')} style={backBtnStyle}>
          <ArrowLeft size={20} />
          Back to Activity Flow Schemes
        </button>
      </div>

      <h2 style={{ fontSize: 24, fontWeight: 600, marginBottom: 24 }}>
        {isEditMode ? 'Edit Activity Flow Schema' : 'Create Activity Flow Schema'}
      </h2>

      {/* Schema Details */}
      <div style={sectionStyle}>
        <div style={fieldStyle}>
          <label style={labelStyle}>Schema Name *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Software Development Flows"
            style={inputStyle}
          />
        </div>

        <div style={fieldStyle}>
          <label style={labelStyle}>Activity Type Scheme *</label>
          <select
            value={selectedTypeSchemeId}
            onChange={(e) => setSelectedTypeSchemeId(e.target.value)}
            style={selectStyle}
          >
            <option value="">Select a scheme...</option>
            {typeSchemes.map(scheme => (
              <option key={scheme.id} value={scheme.id}>
                {scheme.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mappings Table */}
      {activityTypes.length > 0 && (
        <div style={mappingsContainerStyle}>
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>
            Map Activity Types to Flows
          </h3>
          <p style={{ fontSize: 13, color: '#667085', marginBottom: 16 }}>
            All types must be mapped to a published flow
          </p>

          <div style={tableContainerStyle}>
            <table style={tableStyle}>
              <thead>
                <tr style={theadRowStyle}>
                  <th style={thStyle}>Activity Type</th>
                  <th style={thStyle}>Flow (Published)</th>
                  <th style={{ ...thStyle, width: 80, textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {activityTypes.map(type => {
                  const mapping = mappings.find(m => m.activityTypeId === type.id);
                  const selectedFlow = mapping ? flows.find(f => f.id === mapping.flowId) : null;

                  return (
                    <tr key={type.id} style={tbodyRowStyle}>
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: 24,
                            height: 24,
                            borderRadius: 4,
                            background: type.color || '#6C8EBF',
                            color: '#fff',
                            fontSize: 12,
                          }}>
                            {renderIcon(type.icon)}
                          </span>
                          <span style={{ fontWeight: 500 }}>{type.name}</span>
                        </div>
                      </td>
                      <td style={tdStyle}>
                        <select
                          value={mapping?.flowId || ''}
                          onChange={(e) => updateMapping(type.id, e.target.value)}
                          style={selectStyle}
                        >
                          <option value="">Select flow...</option>
                          {flows.map(flow => (
                            <option key={flow.id} value={flow.id}>
                              {flow.name} v{flow.version}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        {selectedFlow && (
                          <button
                            onClick={() => setPreviewFlowId(selectedFlow.id)}
                            style={iconBtnStyle}
                            title="Preview Flow"
                          >
                            <ExternalLink size={16} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div style={{ 
            marginTop: 16, 
            padding: 12, 
            background: '#F9FAFB', 
            borderRadius: 6,
            fontSize: 13,
            color: '#667085',
          }}>
            {mappings.length} of {activityTypes.length} types mapped
          </div>
        </div>
      )}

      {/* Actions */}
      <div style={actionsStyle}>
        <button onClick={() => navigate('/settings/activity-flow-schemes')} style={cancelBtnStyle}>
          Cancel
        </button>
        <button
          onClick={handleSave}
          disabled={saving || !name.trim() || !selectedTypeSchemeId || mappings.length !== activityTypes.length}
          style={{
            ...saveBtnStyle,
            opacity: (!name.trim() || !selectedTypeSchemeId || mappings.length !== activityTypes.length) ? 0.5 : 1,
          }}
        >
          {saving ? 'Saving...' : 'Save Schema'}
        </button>
      </div>

      {/* Preview Modal */}
      {previewFlowId && (
        <FlowPreviewModal
          flowId={previewFlowId}
          onClose={() => setPreviewFlowId(null)}
        />
      )}
    </div>
  );
}

// Flow Preview Modal Component with ReactFlow visualization
function FlowPreviewModal({ flowId, onClose }: { flowId: string; onClose: () => void }) {
  const [flow, setFlow] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [nodes, setNodes] = useState<FlowNode[]>([]);
  const [edges, setEdges] = useState<FlowEdge[]>([]);

  useEffect(() => {
    fetchFlow();
  }, [flowId]);

  const fetchFlow = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${base}/api/workspace-settings/activity-flows/${flowId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Failed to fetch flow');
      const data = await response.json();
      setFlow(data);

      // Convert backend nodes to ReactFlow nodes
      if (data.nodes) {
        const flowNodes: FlowNode[] = data.nodes.map((node: any) => ({
          id: node.id,
          type: node.statusId ? 'default' : 'input',
          position: { x: node.posX, y: node.posY },
          data: { 
            label: node.statusId ? 
              `${node.status?.name || 'Unknown'}${node.label ? ` (${node.label})` : ''}` : 
              'START' 
          },
          style: {
            background: node.statusId ? '#fff' : '#000',
            color: node.statusId ? '#000' : '#fff',
            border: '2px solid #EAECF0',
            borderRadius: node.statusId ? 8 : '50%',
            padding: 10,
            fontSize: 12,
          },
        }));
        setNodes(flowNodes);
      }

      // Convert backend transitions to ReactFlow edges
      if (data.transitions) {
        const flowEdges: FlowEdge[] = data.transitions.map((trans: any) => ({
          id: trans.id,
          source: trans.fromNodeId,
          target: trans.toNodeId,
          label: trans.label || '',
          style: { strokeDasharray: '5,5', stroke: '#667085' },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: '#667085',
          },
        }));
        setEdges(flowEdges);
      }
    } catch (error) {
      console.error('Failed to fetch flow:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={{ ...modalStyle, maxWidth: 900, maxHeight: '85vh' }} onClick={(e) => e.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <h3 style={{ fontSize: 18, fontWeight: 600 }}>
            {loading ? 'Loading...' : `${flow?.name} v${flow?.version}`}
          </h3>
          <button onClick={onClose} style={closeBtnStyle}>
            <X size={20} />
          </button>
        </div>

        {loading ? (
          <div style={{ padding: 24, textAlign: 'center', color: '#667085' }}>
            Loading flow...
          </div>
        ) : (
          <>
            <div style={{ padding: '16px 24px', borderBottom: '1px solid #EAECF0' }}>
              <div style={{ 
                display: 'flex',
                gap: 24,
                fontSize: 13,
                color: '#667085',
              }}>
                <div><strong>Nodes:</strong> {flow?.nodes?.length || 0}</div>
                <div><strong>Transitions:</strong> {flow?.transitions?.length || 0}</div>
                <div><strong>Status:</strong> <span style={{ 
                  color: flow?.isDraft ? '#F59E0B' : '#10B981',
                  fontWeight: 500,
                }}>{flow?.isDraft ? 'Draft' : 'Published'}</span></div>
              </div>
            </div>
            
            <div style={{ height: 500, background: '#F9FAFB' }}>
              <ReactFlow
                nodes={nodes}
                edges={edges}
                fitView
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

        <div style={{ padding: '16px 24px', borderTop: '1px solid #EAECF0', textAlign: 'right' }}>
          <button onClick={onClose} style={cancelBtnStyle}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// Styles
const containerStyle: React.CSSProperties = {
  padding: '24px 32px',
  maxWidth: 1200,
};

const headerStyle: React.CSSProperties = {
  marginBottom: 24,
};

const backBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '6px 12px',
  background: 'none',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  fontSize: 14,
  color: '#344054',
  cursor: 'pointer',
};

const sectionStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: 16,
  marginBottom: 32,
};

const fieldStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
};

const labelStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 500,
  color: '#344054',
};

const inputStyle: React.CSSProperties = {
  padding: '8px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  fontSize: 14,
  outline: 'none',
};

const selectStyle: React.CSSProperties = {
  padding: '8px 12px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  fontSize: 14,
  outline: 'none',
  background: '#fff',
};

const mappingsContainerStyle: React.CSSProperties = {
  marginBottom: 32,
};

const tableContainerStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  overflow: 'hidden',
};

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
};

const theadRowStyle: React.CSSProperties = {
  background: '#F9FAFB',
  borderBottom: '1px solid #EAECF0',
};

const thStyle: React.CSSProperties = {
  padding: '12px 16px',
  textAlign: 'left',
  fontSize: 12,
  fontWeight: 600,
  color: '#667085',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
};

const tbodyRowStyle: React.CSSProperties = {
  borderBottom: '1px solid #EAECF0',
};

const tdStyle: React.CSSProperties = {
  padding: '16px',
  fontSize: 14,
  color: '#344054',
};

const iconBtnStyle: React.CSSProperties = {
  background: 'none',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  padding: 8,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  color: '#667085',
};

const actionsStyle: React.CSSProperties = {
  display: 'flex',
  gap: 12,
  justifyContent: 'flex-end',
  paddingTop: 24,
  borderTop: '1px solid #EAECF0',
};

const cancelBtnStyle: React.CSSProperties = {
  padding: '8px 16px',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  background: '#fff',
  color: '#344054',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

const saveBtnStyle: React.CSSProperties = {
  padding: '8px 16px',
  border: 'none',
  borderRadius: 6,
  background: '#111827',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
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
  zIndex: 1000,
};

const modalStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 12,
  width: '90%',
  maxWidth: 700,
  maxHeight: '80vh',
  overflow: 'auto',
  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
};

const modalHeaderStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: 24,
  borderBottom: '1px solid #EAECF0',
};

const closeBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 4,
  color: '#667085',
  display: 'flex',
  alignItems: 'center',
};

