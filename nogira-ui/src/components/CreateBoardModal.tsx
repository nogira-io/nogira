import { useState } from 'react';
import { X, Layout, Repeat2, FolderKanban, GanttChart, ChartNoAxesCombined, Kanban } from 'lucide-react';

type BoardType = {
  key: string;
  name: string;
  icon: any;
};

const BOARD_TYPES: BoardType[] = [
  { key: 'KANBAN', name: 'Kanban', icon: Kanban },
  { key: 'SCRUM', name: 'Scrum', icon: Repeat2 },
  { key: 'PI_PLANNING', name: 'PI Planning', icon: FolderKanban },
  { key: 'ROADMAP', name: 'Roadmap', icon: GanttChart },
  { key: 'REPORT', name: 'Report', icon: ChartNoAxesCombined },
];

export default function CreateBoardModal({
  workspaceId,
  onClose,
  onSuccess,
}: {
  workspaceId: string;
  onClose: () => void;
  onSuccess: (boardId: string) => void;
}) {
  const [boardName, setBoardName] = useState('');
  const [boardType, setBoardType] = useState<BoardType | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async () => {
    if (!boardName.trim()) {
      setError('Please enter a board name');
      return;
    }

    if (!boardType) {
      setError('Please select a board type');
      return;
    }

    setCreating(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';

      const response = await fetch(`${base}/api/boards`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: boardName,
          type: boardType.key,
          workspaceId: workspaceId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to create board');
      }

      const board = await response.json();
      onSuccess(board.id);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create board');
    } finally {
      setCreating(false);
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
        zIndex: 1000,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: 8,
          width: '90%',
          maxWidth: 500,
          padding: 24,
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>Create Board</h2>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}
          >
            <X size={20} />
          </button>
        </div>

        {error && (
          <div
            style={{
              padding: 12,
              background: '#FEF2F2',
              border: '1px solid #FECACA',
              borderRadius: 6,
              color: '#DC2626',
              fontSize: 13,
              marginBottom: 16,
            }}
          >
            {error}
          </div>
        )}

        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#344054', marginBottom: 8 }}>
            Board Name
          </label>
          <input
            type="text"
            value={boardName}
            onChange={(e) => setBoardName(e.target.value)}
            placeholder="Enter board name"
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #D0D5DD',
              borderRadius: 6,
              fontSize: 13,
            }}
            autoFocus
          />
        </div>

        <div style={{ marginBottom: 24 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#344054', marginBottom: 12 }}>
            Board Type
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
            {BOARD_TYPES.map((type) => {
              const IconComponent = type.icon;
              return (
                <button
                  key={type.key}
                  onClick={() => setBoardType(type)}
                  style={{
                    padding: 12,
                    border: '1px solid #D0D5DD',
                    borderRadius: 6,
                    background: boardType?.key === type.key ? '#F2F4F7' : '#fff',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 13,
                    color: '#344054',
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={(e) => {
                    if (boardType?.key !== type.key) {
                      e.currentTarget.style.background = '#FAFAFA';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (boardType?.key !== type.key) {
                      e.currentTarget.style.background = '#fff';
                    }
                  }}
                >
                  <IconComponent size={24} style={{ color: boardType?.key === type.key ? '#111827' : '#667085' }} />
                  <span style={{ fontWeight: boardType?.key === type.key ? 500 : 400 }}>{type.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button
            onClick={onClose}
            style={{
              padding: '8px 16px',
              border: '1px solid #D0D5DD',
              borderRadius: 6,
              background: '#fff',
              fontSize: 13,
              cursor: 'pointer',
            }}
            disabled={creating}
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            style={{
              padding: '8px 16px',
              border: 'none',
              borderRadius: 6,
              background: '#111827',
              color: '#fff',
              fontSize: 13,
              cursor: creating ? 'not-allowed' : 'pointer',
              opacity: creating ? 0.6 : 1,
            }}
            disabled={creating}
          >
            {creating ? 'Creating...' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  );
}

