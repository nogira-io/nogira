import { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';
import { getToken } from '../../utils/auth';

type BoardColumn = {
  id: string;
  name: string;
  orderIndex: number;
  statusMapping: string[];
  wipLimit?: number | null;
  maxLimit?: number | null;
};

type ActivityStatus = {
  id: string;
  key: string;
  name: string;
  category: string;
  color?: string;
};

export default function ColumnConfigModal({
  column,
  workspaceStatuses,
  boardId,
  onClose,
  onColumnUpdated,
}: {
  column: BoardColumn;
  workspaceStatuses: ActivityStatus[];
  boardId: string;
  onClose: () => void;
  onColumnUpdated: () => void;
}) {
  const [name, setName] = useState(column.name);
  const [selectedStatusIds, setSelectedStatusIds] = useState<string[]>(column.statusMapping);
  const [wipLimit, setWipLimit] = useState<number | null>(column.wipLimit || null);
  const [maxLimit, setMaxLimit] = useState<number | null>(column.maxLimit || null);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = getToken();
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      const response = await fetch(`${base}/api/boards/${boardId}/columns/${column.id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          statusMapping: selectedStatusIds,
          wipLimit: wipLimit || null,
          maxLimit: maxLimit || null,
        }),
      });

      if (response.ok) {
        onColumnUpdated();
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to update column');
      }
    } catch (error) {
      console.error('Failed to update column:', error);
      alert('Failed to update column');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = (statusId: string) => {
    if (selectedStatusIds.includes(statusId)) {
      setSelectedStatusIds(selectedStatusIds.filter((id) => id !== statusId));
    } else {
      setSelectedStatusIds([...selectedStatusIds, statusId]);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2000,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: '8px',
          padding: '24px',
          maxWidth: '600px',
          width: '90%',
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 600, color: '#111827' }}>
            Configure Column
          </h2>
          <button
            onClick={onClose}
            style={{
              padding: '4px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#667085',
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Column Name */}
        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: 500, color: '#344054' }}>
            Column Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px',
              border: '1px solid #EAECF0',
              borderRadius: '6px',
              fontSize: '14px',
            }}
            placeholder="Enter column name"
          />
        </div>

        {/* Status Mapping */}
        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: 500, color: '#344054' }}>
            Map Statuses
          </label>
          <p style={{ fontSize: '12px', color: '#667085', marginBottom: '12px' }}>
            Select which statuses should appear in this column
          </p>
          <div
            style={{
              border: '1px solid #EAECF0',
              borderRadius: '6px',
              maxHeight: '300px',
              overflowY: 'auto',
              padding: '8px',
            }}
          >
            {workspaceStatuses.map((status) => {
              const isSelected = selectedStatusIds.includes(status.id);
              return (
                <div
                  key={status.id}
                  onClick={() => toggleStatus(status.id)}
                  style={{
                    padding: '12px',
                    marginBottom: '4px',
                    background: isSelected ? '#EFF6FF' : '#fff',
                    border: isSelected ? '2px solid #3B82F6' : '1px solid #EAECF0',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    transition: 'all 0.2s',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 500, color: '#111827' }}>
                      {status.name}
                    </div>
                    <div style={{ fontSize: '12px', color: '#667085' }}>
                      {status.key} • {status.category}
                    </div>
                  </div>
                  {isSelected && (
                    <div
                      style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        background: '#3B82F6',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#fff',
                      }}
                    >
                      <Check size={14} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* WIP Limits */}
        <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: 500, color: '#344054' }}>
              WIP Limit (optional)
            </label>
            <input
              type="number"
              value={wipLimit || ''}
              onChange={(e) => setWipLimit(e.target.value ? parseInt(e.target.value, 10) : null)}
              min="0"
              style={{
                width: '100%',
                padding: '8px 12px',
                border: '1px solid #EAECF0',
                borderRadius: '6px',
                fontSize: '14px',
              }}
              placeholder="No limit"
            />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: 500, color: '#344054' }}>
              Max Limit (optional)
            </label>
            <input
              type="number"
              value={maxLimit || ''}
              onChange={(e) => setMaxLimit(e.target.value ? parseInt(e.target.value, 10) : null)}
              min="0"
              style={{
                width: '100%',
                padding: '8px 12px',
                border: '1px solid #EAECF0',
                borderRadius: '6px',
                fontSize: '14px',
              }}
              placeholder="No limit"
            />
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <button
            onClick={onClose}
            style={{
              padding: '8px 16px',
              background: '#fff',
              border: '1px solid #EAECF0',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '14px',
              color: '#344054',
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !name || selectedStatusIds.length === 0}
            style={{
              padding: '8px 16px',
              background: name && selectedStatusIds.length > 0 && !saving ? '#3B82F6' : '#9CA3AF',
              border: 'none',
              borderRadius: '6px',
              cursor: name && selectedStatusIds.length > 0 && !saving ? 'pointer' : 'not-allowed',
              fontSize: '14px',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            {saving ? 'Saving...' : 'Save'}
            {!saving && <Check size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}
