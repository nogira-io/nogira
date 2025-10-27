import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Save, X, ChevronRight } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import HierarchyEditor, { HierarchyNode } from '../components/HierarchyEditor';

// Helper to render Lucide icon dynamically
const renderIcon = (iconName?: string, size = 18, color?: string) => {
  if (!iconName) return <span style={{ fontSize: size }}>📋</span>;
  
  const IconComponent = (LucideIcons as any)[iconName];
  if (!IconComponent) return <span style={{ fontSize: size }}>📋</span>;
  
  return <IconComponent size={size} color={color || 'currentColor'} />;
};

type ActivityType = {
  id: string;
  key: string;
  name: string;
  icon?: string;
  color?: string;
  isSubtaskCapable: boolean;
};

export default function SchemeBuilder() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const [schemeName, setSchemeName] = useState('');
  const [schemeDescription, setSchemeDescription] = useState('');
  const [availableTypes, setAvailableTypes] = useState<ActivityType[]>([]);
  const [hierarchyNodes, setHierarchyNodes] = useState<HierarchyNode[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      
      // Fetch available types
      const typesRes = await fetch(`${base}/api/workspace-settings/activity-types`, { credentials: 'include' });
      const types = await typesRes.json();
      setAvailableTypes(types);

      // If editing, fetch scheme
      if (id) {
        const schemeRes = await fetch(`${base}/api/workspace-settings/activity-schemes/${id}`, { credentials: 'include' });
        const scheme = await schemeRes.json();
        setSchemeName(scheme.name);
        setSchemeDescription(scheme.description || '');
        
        // Build hierarchy from nodes
        const nodes: HierarchyNode[] = scheme.nodes.map((n: any) => ({
          id: n.id,
          typeId: n.typeId,
          type: n.type,
          parentId: n.parentId,
          orderIndex: n.orderIndex,
          depth: calculateDepth(n.parentId, scheme.nodes),
        }));
        setHierarchyNodes(nodes);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateDepth = (parentId: string | null, nodes: any[]): number => {
    if (!parentId) return 0;
    const parent = nodes.find((n: any) => n.id === parentId);
    if (!parent) return 0;
    return 1 + calculateDepth(parent.parentId, nodes);
  };

  const handleSave = async () => {
    if (!schemeName) {
      alert('Scheme name is required');
      return;
    }

    if (hierarchyNodes.length === 0) {
      alert('Please add at least one activity type to the scheme');
      return;
    }

    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      
      // Create or update scheme
      const url = id ? `${base}/api/workspace-settings/activity-schemes/${id}` : `${base}/api/workspace-settings/activity-schemes`;
      const method = id ? 'PATCH' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: schemeName,
          description: schemeDescription,
          isDefault: false,
        }),
      });

      if (!response.ok) {
        alert('Failed to save scheme');
        return;
      }

      const data = await response.json();
      const schemeId = data.scheme?.id || id;

      // Save hierarchy nodes
      const nodes = hierarchyNodes.map(node => ({
        typeId: node.typeId,
        parentId: node.parentId,
        orderIndex: node.orderIndex,
      }));

      await fetch(`${base}/api/workspace-settings/activity-schemes/${schemeId}/nodes`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ nodes }),
      });

      navigate('/settings/activity-schemes');
    } catch (error) {
      console.error('Save error:', error);
      alert('Network error. Please try again.');
    }
  };

  const handleAddType = (type: ActivityType) => {
    // Add as root node at the end
    const newNode: HierarchyNode = {
      id: `temp-${Date.now()}-${Math.random()}`,
      typeId: type.id,
      type,
      parentId: null,
      orderIndex: hierarchyNodes.length,
      depth: 0,
    };
    setHierarchyNodes([...hierarchyNodes, newNode]);
  };

  const handleRemoveType = (typeId: string) => {
    setHierarchyNodes(prev => prev.filter(n => n.typeId !== typeId));
  };

  if (loading) {
    return <div style={{ padding: 20 }}>Loading...</div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600 }}>{id ? 'Edit' : 'Create'} Scheme</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => navigate('/settings/activity-schemes')} style={cancelBtnStyle}>
            <X size={16} />
            <span>Cancel</span>
          </button>
          <button onClick={handleSave} style={saveBtnStyle}>
            <Save size={16} />
            <span>Save Scheme</span>
          </button>
        </div>
      </div>

      {/* Scheme Info */}
      <div style={sectionStyle}>
        <div style={{ display: 'grid', gap: 16 }}>
          <div>
            <label style={labelStyle}>Scheme Name *</label>
            <input
              type="text"
              value={schemeName}
              onChange={(e) => setSchemeName(e.target.value)}
              placeholder="Software Development Scheme"
              style={inputStyle}
              required
            />
          </div>

          <div>
            <label style={labelStyle}>Description</label>
            <textarea
              value={schemeDescription}
              onChange={(e) => setSchemeDescription(e.target.value)}
              placeholder="Describe this scheme..."
              style={{ ...inputStyle, minHeight: 60, fontFamily: 'inherit' }}
            />
          </div>
        </div>
      </div>

      {/* Type Selection with Hierarchy Editor */}
      <div style={sectionStyle}>
        <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Build Activity Type Hierarchy</h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 24 }}>
          {/* Available Types */}
          <div>
            <h4 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: '#667085' }}>Available Types</h4>
            <div style={{ border: '1px solid #EAECF0', borderRadius: 8, padding: 8, minHeight: 400, maxHeight: 500, overflowY: 'auto' }}>
              {availableTypes
                .filter(t => !hierarchyNodes.some(n => n.typeId === t.id))
                .map(type => (
                  <div
                    key={type.id}
                    onClick={() => handleAddType(type)}
                    style={typeItemStyle}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ ...typeIconStyle, background: type.color || '#F3F4F6' }}>
                        {renderIcon(type.icon, 16, '#fff')}
                      </div>
                      <span>{type.name}</span>
                    </div>
                    <ChevronRight size={16} color="#667085" />
                  </div>
                ))}
              {availableTypes.filter(t => !hierarchyNodes.some(n => n.typeId === t.id)).length === 0 && (
                <div style={{ padding: 32, textAlign: 'center', color: '#667085', fontSize: 13 }}>
                  All types added to hierarchy
                </div>
              )}
            </div>
          </div>

          {/* Hierarchy Editor */}
          <div>
            <h4 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: '#667085' }}>Arrange Hierarchy</h4>
            <HierarchyEditor
              nodes={hierarchyNodes}
              onChange={setHierarchyNodes}
              onRemove={handleRemoveType}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// Styles
const sectionStyle: React.CSSProperties = {
  background: '#fff',
  border: '1px solid #EAECF0',
  borderRadius: 12,
  padding: 20,
  marginBottom: 16,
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

const typeItemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '8px 12px',
  borderRadius: 6,
  cursor: 'pointer',
  marginBottom: 4,
  transition: 'background 0.15s',
  background: 'transparent',
};

const typeIconStyle: React.CSSProperties = {
  width: 24,
  height: 24,
  borderRadius: 4,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 14,
};

const cancelBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '10px 16px',
  border: '1px solid #EAECF0',
  borderRadius: 8,
  background: '#fff',
  color: '#344054',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

const saveBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '10px 16px',
  border: 'none',
  borderRadius: 8,
  background: '#111827',
  color: '#fff',
  fontSize: 14,
  fontWeight: 500,
  cursor: 'pointer',
};

const tableContainerStyle: React.CSSProperties = {
  border: '1px solid #EAECF0',
  borderRadius: 12,
  overflow: 'hidden',
  background: '#fff',
};

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
};

const headerRowStyle: React.CSSProperties = {
  background: '#F9FAFB',
  borderBottom: '1px solid #EAECF0',
};

const headerCellStyle: React.CSSProperties = {
  padding: '12px 16px',
  textAlign: 'left',
  fontSize: 12,
  fontWeight: 600,
  color: '#667085',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
};

const rowStyle: React.CSSProperties = {
  borderBottom: '1px solid #EAECF0',
  transition: 'background 0.15s',
};

const cellStyle: React.CSSProperties = {
  padding: '12px 16px',
  fontSize: 14,
  color: '#344054',
};

const iconBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 6,
  color: '#667085',
  display: 'flex',
  alignItems: 'center',
  borderRadius: 6,
};

const deleteBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 6,
  color: '#B42318',
  display: 'flex',
  alignItems: 'center',
  borderRadius: 6,
};

