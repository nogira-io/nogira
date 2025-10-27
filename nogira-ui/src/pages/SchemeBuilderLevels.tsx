import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Save, X, ChevronRight, Plus, Minus } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import LevelBasedHierarchyEditor, { LevelData } from '../components/LevelBasedHierarchyEditor';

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
};

export default function SchemeBuilderLevels() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const [schemeName, setSchemeName] = useState('');
  const [schemeDescription, setSchemeDescription] = useState('');
  const [maxLevels, setMaxLevels] = useState(4);
  const [availableTypes, setAvailableTypes] = useState<ActivityType[]>([]);
  const [levels, setLevels] = useState<LevelData[]>([]);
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
        setMaxLevels(scheme.maxLevels || 4);
        
        // Build levels from scheme
        const loadedLevels: LevelData[] = scheme.levels.map((l: any) => ({
          level: l.level,
          types: l.assignments.map((a: any) => ({
            id: a.id,
            typeId: a.typeId,
            name: a.type.name,
            icon: a.type.icon,
            color: a.type.color,
          })),
        }));
        setLevels(loadedLevels);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!schemeName) {
      alert('Scheme name is required');
      return;
    }

    if (levels.length === 0 || levels.every(l => l.types.length === 0)) {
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
          maxLevels,
          isDefault: false,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        alert(data?.message || 'Failed to save scheme');
        return;
      }

      const data = await response.json();
      const schemeId = data.scheme?.id || id;

      // Save levels
      const levelsPayload = levels
        .filter(l => l.types.length > 0)
        .map(l => ({
          level: l.level,
          typeIds: l.types.map(t => t.typeId),
        }));

      await fetch(`${base}/api/workspace-settings/activity-schemes/${schemeId}/levels`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ levels: levelsPayload }),
      });

      navigate('/settings/activity-schemes');
    } catch (error) {
      console.error('Save error:', error);
      alert('Network error. Please try again.');
    }
  };

  const handleAddType = (type: ActivityType) => {
    // Add to Level 0 by default
    const newLevels = [...levels];
    let level0 = newLevels.find(l => l.level === 0);
    
    if (!level0) {
      level0 = { level: 0, types: [] };
      newLevels.push(level0);
    }

    level0.types.push({
      id: `temp-${Date.now()}-${Math.random()}`,
      typeId: type.id,
      name: type.name,
      icon: type.icon,
      color: type.color,
    });

    setLevels(newLevels);
  };

  const handleRemoveType = (typeId: string) => {
    // Remove type from all levels where it appears
    const newLevels = levels.map(l => ({
      ...l,
      types: l.types.filter(t => t.typeId !== typeId),
    })).filter(l => l.types.length > 0);

    setLevels(newLevels);
  };

  const adjustMaxLevels = (delta: number) => {
    const newMax = maxLevels + delta;
    if (newMax < 1 || newMax > 5) return;
    
    // If decreasing and there are types in levels >= newMax, warn
    const hasTypesInHigherLevels = levels.some(l => l.level >= newMax && l.types.length > 0);
    if (delta < 0 && hasTypesInHigherLevels) {
      if (!confirm(`This will remove types from Level ${newMax} and above. Continue?`)) {
        return;
      }
      // Remove types from levels >= newMax
      const filtered = levels.filter(l => l.level < newMax);
      setLevels(filtered);
    }
    
    setMaxLevels(newMax);
  };

  if (loading) {
    return <div style={{ padding: 20 }}>Loading...</div>;
  }

  const selectedTypeIds = new Set(levels.flatMap(l => l.types.map(t => t.typeId)));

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
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 16 }}>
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
            <label style={labelStyle}>Max Levels (1-5)</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                onClick={() => adjustMaxLevels(-1)}
                disabled={maxLevels <= 1}
                style={{
                  ...levelBtnStyle,
                  opacity: maxLevels <= 1 ? 0.3 : 1,
                  cursor: maxLevels <= 1 ? 'not-allowed' : 'pointer',
                }}
              >
                <Minus size={16} />
              </button>
              <div style={levelDisplayStyle}>{maxLevels}</div>
              <button
                onClick={() => adjustMaxLevels(1)}
                disabled={maxLevels >= 5}
                style={{
                  ...levelBtnStyle,
                  opacity: maxLevels >= 5 ? 0.3 : 1,
                  cursor: maxLevels >= 5 ? 'not-allowed' : 'pointer',
                }}
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          <label style={labelStyle}>Description</label>
          <textarea
            value={schemeDescription}
            onChange={(e) => setSchemeDescription(e.target.value)}
            placeholder="Describe this scheme..."
            style={{ ...inputStyle, minHeight: 60, fontFamily: 'inherit' }}
          />
        </div>
      </div>

      {/* Type Selection with Hierarchy Editor */}
      <div style={sectionStyle}>
        <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Build Activity Type Hierarchy</h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 24 }}>
          {/* Available Types */}
          <div>
            <h4 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: '#667085' }}>Available Types</h4>
            <div style={{ border: '1px solid #EAECF0', borderRadius: 8, padding: 8, minHeight: 400, maxHeight: 600, overflowY: 'auto' }}>
              {availableTypes
                .filter(t => !selectedTypeIds.has(t.id))
                .map(type => (
                  <div
                    key={type.id}
                    onClick={() => handleAddType(type)}
                    style={typeItemStyle}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ ...iconBoxStyle, background: type.color || '#F3F4F6' }}>
                        {renderIcon(type.icon, 14, '#fff')}
                      </div>
                      <span>{type.name}</span>
                    </div>
                    <ChevronRight size={14} color="#667085" />
                  </div>
                ))}
              {availableTypes.filter(t => !selectedTypeIds.has(t.id)).length === 0 && (
                <div style={{ padding: 32, textAlign: 'center', color: '#667085', fontSize: 13 }}>
                  All types added
                </div>
              )}
            </div>
          </div>

          {/* Hierarchy Editor */}
          <div>
            <LevelBasedHierarchyEditor
              levels={levels}
              maxLevels={maxLevels}
              onChange={setLevels}
              onRemoveType={handleRemoveType}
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
  padding: '8px 10px',
  borderRadius: 6,
  cursor: 'pointer',
  marginBottom: 4,
  transition: 'background 0.15s',
};

const iconBoxStyle: React.CSSProperties = {
  width: 20,
  height: 20,
  borderRadius: 4,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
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

const levelBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 32,
  height: 32,
  border: '1px solid #EAECF0',
  borderRadius: 6,
  background: '#fff',
  cursor: 'pointer',
  transition: 'all 0.2s',
};

const levelDisplayStyle: React.CSSProperties = {
  fontSize: 18,
  fontWeight: 600,
  width: 40,
  textAlign: 'center',
  color: '#111827',
};

