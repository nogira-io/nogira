import { useMemo, useState } from 'react';
import { X, Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { getToken } from '../../utils/auth';

type Board = {
  id: string;
  name: string;
  type: string;
  workspaceId: string;
  configuration: any;
  columns: Array<{
    id: string;
    name: string;
    orderIndex: number;
    statusMapping: string[];
    wipLimit?: number | null;
    maxLimit?: number | null;
  }>;
};

type ActivityStatus = {
  id: string;
  key: string;
  name: string;
  category: string;
};

export default function BoardSettingsModal({
  board,
  workspaceStatuses,
  workspaceId,
  onClose,
  onBoardUpdated,
}: {
  board: Board;
  workspaceStatuses: ActivityStatus[];
  workspaceId: string;
  onClose: () => void;
  onBoardUpdated: () => void;
}) {
  const [boardName, setBoardName] = useState(board.name);
  type ColumnLocal = {
    id?: string;
    name: string;
    orderIndex: number;
    statusIds: string[];
    wipLimit: number | null;
  };
  const initialColumns: ColumnLocal[] = useMemo(
    () =>
      board.columns
        .slice()
        .sort((a, b) => a.orderIndex - b.orderIndex)
        .map((c) => ({
          id: c.id,
          name: c.name,
          orderIndex: c.orderIndex,
          statusIds: c.statusMapping.slice(),
          wipLimit: c.wipLimit ?? null,
        })),
    [board.columns]
  );
  const [columns, setColumns] = useState<ColumnLocal[]>(initialColumns);
  const [selectedColumnIdx, setSelectedColumnIdx] = useState<number>(0);
  const [saving, setSaving] = useState(false);

  const assignedStatusIds = useMemo(() => new Set(columns.flatMap((c) => c.statusIds)), [columns]);
  const availableStatuses = useMemo(
    () => workspaceStatuses.filter((s) => !assignedStatusIds.has(s.id)),
    [workspaceStatuses, assignedStatusIds]
  );

  const moveColumn = (idx: number, direction: -1 | 1) => {
    const newIdx = idx + direction;
    if (newIdx < 0 || newIdx >= columns.length) return;
    const next = columns.slice();
    const [item] = next.splice(idx, 1);
    next.splice(newIdx, 0, item);
    setColumns(next.map((c, i) => ({ ...c, orderIndex: i })));
    setSelectedColumnIdx(newIdx);
  };

  const addColumn = () => {
    const next: ColumnLocal = {
      id: undefined,
      name: `Column ${columns.length + 1}`,
      orderIndex: columns.length,
      statusIds: [],
      wipLimit: null,
    };
    setColumns([...columns, next]);
    setSelectedColumnIdx(columns.length);
  };

  const deleteColumn = (idx: number) => {
    if (columns.length <= 1) return; // keep at least one
    const next = columns.slice();
    next.splice(idx, 1);
    setColumns(next.map((c, i) => ({ ...c, orderIndex: i })));
    setSelectedColumnIdx(Math.max(0, idx - 1));
  };

  const assignStatusToColumn = (statusId: string, targetIdx: number) => {
    // Remove from any column (unique constraint)
    const next = columns.map((c) => ({ ...c, statusIds: c.statusIds.filter((id) => id !== statusId) }));
    next[targetIdx] = {
      ...next[targetIdx],
      statusIds: [...next[targetIdx].statusIds, statusId],
    };
    setColumns(next);
  };

  const removeStatusFromColumn = (statusId: string, colIdx: number) => {
    const next = columns.slice();
    next[colIdx] = { ...next[colIdx], statusIds: next[colIdx].statusIds.filter((id) => id !== statusId) };
    setColumns(next);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = getToken();
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';

      // Update board name
      await fetch(`${base}/api/boards/${board.id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: boardName,
        }),
      });

      // Compute CRUD for columns
      const originalById = new Map(board.columns.map((c) => [c.id, c]));
      const currentIds = new Set(columns.filter((c) => c.id).map((c) => c.id as string));
      const deletedIds = board.columns.map((c) => c.id).filter((id) => !currentIds.has(id));

      // Delete removed columns (except ensure at least one remains)
      for (const colId of deletedIds) {
        await fetch(`${base}/api/boards/${board.id}/columns/${colId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      }

      // Create or update columns
      for (const col of columns) {
        if (!col.id) {
          // create
          const res = await fetch(`${base}/api/boards/${board.id}/columns`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              name: col.name,
              orderIndex: col.orderIndex,
              statusMapping: col.statusIds,
              wipLimit: col.wipLimit,
            }),
          });
          if (res.ok) {
            const created = await res.json();
            col.id = created.id;
          }
        } else {
          const original = originalById.get(col.id);
          await fetch(`${base}/api/boards/${board.id}/columns/${col.id}`, {
            method: 'PATCH',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              name: col.name !== original?.name ? col.name : undefined,
              statusMapping: col.statusIds,
              wipLimit: col.wipLimit,
              orderIndex: col.orderIndex,
            }),
          });
        }
      }

      // Reorder columns explicitly (if endpoint exists)
      try {
        await fetch(`${base}/api/boards/${board.id}/columns/reorder`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            order: columns.map((c) => ({ id: c.id, orderIndex: c.orderIndex })),
          }),
        });
      } catch {}

      onBoardUpdated();
    } catch (error) {
      console.error('Failed to update board settings:', error);
      alert('Failed to update board settings');
    } finally {
      setSaving(false);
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
          maxWidth: '700px',
          width: '90%',
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 600, color: '#111827' }}>
            Kanban Board Settings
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

        {/* Board Name */}
        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: 500, color: '#344054' }}>
            Board Name
          </label>
          <input
            type="text"
            value={boardName}
            onChange={(e) => setBoardName(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px',
              border: '1px solid #EAECF0',
              borderRadius: '6px',
              fontSize: '14px',
            }}
            placeholder="Enter board name"
          />
        </div>

        {/* Two-pane mapping: statuses (left) → columns (right) */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '16px', marginBottom: '24px' }}>
          {/* Left: Available Statuses */}
          <div style={{ border: '1px solid #EAECF0', borderRadius: 6, padding: 12 }}>
            <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 8, color: '#111827' }}>Statuses</div>
            <div style={{ fontSize: 12, color: '#667085', marginBottom: 8 }}>Drag or click to assign to a column (unique)</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {availableStatuses.length === 0 ? (
                <div style={{ fontSize: 12, color: '#9CA3AF' }}>All statuses assigned</div>
              ) : (
                availableStatuses.map((s) => (
                  <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid #EAECF0', borderRadius: 6, padding: '6px 8px' }}>
                    <span style={{ fontSize: 13 }}>{s.name}</span>
                    <button
                      onClick={() => assignStatusToColumn(s.id, selectedColumnIdx)}
                      style={{ padding: '4px 8px', border: '1px solid #EAECF0', borderRadius: 6, background: '#fff', cursor: 'pointer', fontSize: 12 }}
                    >
                      Add to column
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right: Columns builder */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ fontSize: 14, fontWeight: 500, color: '#111827' }}>Columns</div>
              <button onClick={addColumn} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px', border: '1px solid #EAECF0', borderRadius: 6, background: '#fff', cursor: 'pointer', fontSize: 13 }}>
                <Plus size={14} /> Add column
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {columns.map((col, idx) => (
                <div key={col.id || `new-${idx}`} style={{ border: '1px solid #EAECF0', borderRadius: 6, padding: 12, background: selectedColumnIdx === idx ? '#F9FAFB' : '#fff' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: 8, alignItems: 'center' }}>
                    <input
                      type="text"
                      value={col.name}
                      onChange={(e) => {
                        const next = columns.slice();
                        next[idx] = { ...col, name: e.target.value };
                        setColumns(next);
                      }}
                      onFocus={() => setSelectedColumnIdx(idx)}
                      style={{ padding: '8px 10px', border: '1px solid #EAECF0', borderRadius: 6, fontSize: 13 }}
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 12, color: '#667085' }}>WIP</span>
                      <input
                        type="number"
                        min={0}
                        value={col.wipLimit ?? ''}
                        onChange={(e) => {
                          const v = e.target.value ? parseInt(e.target.value, 10) : null;
                          const next = columns.slice();
                          next[idx] = { ...col, wipLimit: v };
                          setColumns(next);
                        }}
                        style={{ width: 80, padding: '6px 8px', border: '1px solid #EAECF0', borderRadius: 6, fontSize: 13 }}
                        placeholder="∞"
                      />
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => moveColumn(idx, -1)} disabled={idx === 0} title="Up" style={{ padding: 6, border: '1px solid #EAECF0', borderRadius: 6, background: '#fff', cursor: idx === 0 ? 'not-allowed' : 'pointer' }}>
                        <ArrowUp size={14} />
                      </button>
                      <button onClick={() => moveColumn(idx, +1)} disabled={idx === columns.length - 1} title="Down" style={{ padding: 6, border: '1px solid #EAECF0', borderRadius: 6, background: '#fff', cursor: idx === columns.length - 1 ? 'not-allowed' : 'pointer' }}>
                        <ArrowDown size={14} />
                      </button>
                      <button onClick={() => deleteColumn(idx)} disabled={columns.length <= 1} title="Delete" style={{ padding: 6, border: '1px solid #EAECF0', borderRadius: 6, background: '#fff', cursor: columns.length <= 1 ? 'not-allowed' : 'pointer' }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  {/* Status chips */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                    {col.statusIds.length === 0 ? (
                      <span style={{ fontSize: 12, color: '#9CA3AF' }}>No statuses</span>
                    ) : (
                      col.statusIds.map((sid) => {
                        const s = workspaceStatuses.find((x) => x.id === sid);
                        if (!s) return null;
                        return (
                          <span key={sid} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 8px', borderRadius: 999, border: '1px solid #EAECF0', background: '#F9FAFB', fontSize: 12 }}>
                            {s.name}
                            <button onClick={() => removeStatusFromColumn(sid, idx)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#667085' }}>×</button>
                          </span>
                        );
                      })
                    )}
                  </div>
                </div>
              ))}
            </div>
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
            disabled={saving || !boardName}
            style={{
              padding: '8px 16px',
              background: boardName && !saving ? '#3B82F6' : '#9CA3AF',
              border: 'none',
              borderRadius: '6px',
              cursor: boardName && !saving ? 'pointer' : 'not-allowed',
              fontSize: '14px',
              color: '#fff',
            }}
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
