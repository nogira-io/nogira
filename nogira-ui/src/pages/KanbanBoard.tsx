import { useEffect, useState, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
  DragOverEvent,
  useDroppable,
  DragOverlay,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { ArrowLeft, Settings, Share2, ChevronDown, GripVertical, ArrowUpDown, X, Check, Plus, Trash2 } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import ActivityCard from '../components/Kanban/ActivityCard';
import VirtualizedColumn from '../components/Kanban/VirtualizedColumn';
import ActivityDetailModal from '../components/ActivityDetailModal';
import ColumnConfigModal from '../components/Kanban/ColumnConfigModal';
import BoardSettingsModal from '../components/Kanban/BoardSettingsModal';
import { getToken } from '../utils/auth';

type ActivityStatus = {
  id: string;
  key: string;
  name: string;
  category: string;
  color?: string;
};

type Activity = {
  id: string;
  key: string;
  summary: string;
  rank?: string | null;
  activityType: {
    key: string;
    name: string;
    icon?: string;
    color?: string;
  };
  currentStatus: {
    id: string;
    key: string;
    name: string;
    color?: string;
    category: string;
  };
  assignee?: {
    id: string;
    email: string;
    fullName?: string;
  } | null;
  reporter: {
    id: string;
    email: string;
    fullName?: string;
  };
  priority?: number | null;
  updatedAt: string;
  createdAt: string;
};

type BoardColumn = {
  id: string;
  name: string;
  orderIndex: number;
  statusMapping: string[]; // Array of status IDs
  wipLimit?: number | null;
  maxLimit?: number | null;
  color?: string | null;
};

type Board = {
  id: string;
  name: string;
  type: string;
  workspaceId: string;
  configuration: any;
  columns: BoardColumn[];
};

type SortOption = 'rank' | 'priority' | 'updated' | 'created' | 'assignee';

const SORT_LABELS: Record<SortOption, string> = {
  rank: 'Rank',
  priority: 'Priority',
  updated: 'Updated',
  created: 'Created',
  assignee: 'Assignee',
};

export default function KanbanBoard() {
  const { workspaceId, boardId } = useParams<{ workspaceId: string; boardId: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [board, setBoard] = useState<Board | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [validStatuses, setValidStatuses] = useState<Record<string, ActivityStatus[]>>({});
  const [workspaceStatuses, setWorkspaceStatuses] = useState<ActivityStatus[]>([]);
  const [sortBy, setSortBy] = useState<SortOption>('rank');
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [draggedActivity, setDraggedActivity] = useState<Activity | null>(null);
  const [expandedActivityId, setExpandedActivityId] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState<string | false | { type: 'column'; column: BoardColumn }>(false);
  const [users, setUsers] = useState<any[]>([]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  useEffect(() => {
    if (workspaceId && boardId) {
      fetchBoard();
      fetchActivities();
      fetchUsers();
      fetchWorkspaceStatuses();
    }
  }, [workspaceId, boardId]);

  const fetchWorkspaceStatuses = async () => {
    try {
      const token = getToken();
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      const response = await fetch(`${base}/api/workspaces/${workspaceId}/workflow-statuses`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setWorkspaceStatuses(Array.isArray(data) ? data : (data.statuses || []));
      }
    } catch (error) {
      console.error('Failed to fetch workspace statuses:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const token = getToken();
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      // Use system endpoint; ignore if not available
      const response = await fetch(`${base}/api/system/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) return;
      const data = await response.json();
      setUsers(Array.isArray(data) ? data : (data.users || []));
    } catch (_) {
      // noop
    }
  };

  const fetchBoard = async () => {
    try {
      const token = getToken();
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      const response = await fetch(`${base}/api/boards/${boardId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setBoard(data);
      }
    } catch (error) {
      console.error('Failed to fetch board:', error);
    }
  };

  const fetchActivities = async () => {
    setLoading(true);
    try {
      const token = getToken();
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      const response = await fetch(`${base}/api/workspaces/${workspaceId}/activities?limit=1000`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        let sortedActivities = data.activities || [];
        
        // Apply sorting
        switch (sortBy) {
          case 'rank':
            sortedActivities.sort((a: Activity, b: Activity) => {
              if (!a.rank && !b.rank) return 0;
              if (!a.rank) return 1;
              if (!b.rank) return -1;
              return a.rank.localeCompare(b.rank);
            });
            break;
          case 'priority':
            sortedActivities.sort((a: Activity, b: Activity) => {
              const prioA = a.priority ?? 999;
              const prioB = b.priority ?? 999;
              return prioA - prioB;
            });
            break;
          case 'updated':
            sortedActivities.sort((a: Activity, b: Activity) => 
              new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
            );
            break;
          case 'created':
            sortedActivities.sort((a: Activity, b: Activity) => 
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
            break;
          case 'assignee':
            sortedActivities.sort((a: Activity, b: Activity) => {
              const assigneeA = a.assignee?.email || '';
              const assigneeB = b.assignee?.email || '';
              return assigneeA.localeCompare(assigneeB);
            });
            break;
        }
        
        setActivities(sortedActivities);
      }
    } catch (error) {
      console.error('Failed to fetch activities:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivities();
  }, [sortBy]);

  const getValidTransitions = async (activityId: string) => {
    const token = getToken();
    const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
    try {
      const response = await fetch(`${base}/api/activities/${activityId}/valid-transitions`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setValidStatuses((prev) => ({
          ...prev,
          [activityId]: data.validStatuses || [],
        }));
        return data.validStatuses || [];
      }
    } catch (error) {
      console.error('Failed to fetch valid transitions:', error);
    }
    return [];
  };

  const handleDragStart = async (event: DragStartEvent) => {
    const { active } = event;
    const activity = activities.find((a) => a.id === active.id);
    if (activity) {
      // Clean prior logs for a focused debug session
      try { console.clear(); } catch {}
      console.log('[KANBAN][DRAG] start', { activityId: activity.id, currentStatus: activity.currentStatus });
      setDraggedActivity(activity);
      await getValidTransitions(activity.id);
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    // Visual feedback could be added here
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setDraggedActivity(null);

    if (!over || !board) {
      console.log('[KANBAN][DRAG] drop ignored (missing over/board)', { hasOver: !!over, hasBoard: !!board });
      return;
    }

    // If dropped onto itself, no-op
    if (over.id === active.id) {
      console.log('[KANBAN][DRAG] no-op drop (same item)');
      return;
    }

    const activity = activities.find((a) => a.id === active.id);
    if (!activity) {
      console.log('[KANBAN][DRAG] drop ignored (activity not found)', { activeId: active.id });
      return;
    }

    // Determine source column (based on current status)
    const sourceColumn = board.columns.find((c) => c.statusMapping.includes(activity.currentStatus.id));

    // Check if drop target is a status zone (format: "columnId-statusId")
    let targetColumnId: string;
    let targetStatusId: string | null = null;

    const overData: any = (over as any).data?.current || null;
    console.log('[KANBAN][DRAG] over payload', { overId: over.id, overData });
    if (overData && overData.type === 'zone') {
      targetColumnId = overData.columnId;
      targetStatusId = overData.statusId;
    } else if (overData && overData.type === 'column') {
      targetColumnId = overData.columnId;
    } else if (typeof over.id === 'string' && over.id.includes('-')) {
      // Multi-status zone drop
      const [colId, statusId] = over.id.split('-');
      targetColumnId = colId;
      targetStatusId = statusId;
    } else {
      // Column drop (single status or use first valid)
      targetColumnId = over.id as string;
      // Fallback: if over.id is an activity card id, infer its column from its status
      if (!board.columns.some((c) => c.id === targetColumnId)) {
        const overActivity = activities.find((a) => a.id === String(over.id));
        if (overActivity) {
          const statusKey = overActivity.currentStatus?.key;
          const status = workspaceStatuses.find((s) => s.key === statusKey);
          const inferred = status
            ? board.columns.find((c) => c.statusMapping.includes(status.id))
            : undefined;
          if (inferred) {
            console.log('[KANBAN][DRAG] inferred column from over activity', { overId: over.id, inferredColumnId: inferred.id, statusKey });
            targetColumnId = inferred.id;
            // If we dropped exactly over a card (no zone), keep targetStatusId null → first valid transition in that column
          }
        }
      }
    }

    // Find target column
    const targetColumn = board.columns.find((col) => col.id === targetColumnId);
    if (!targetColumn) {
      console.log('[KANBAN][DRAG] drop ignored (target column not found)', { targetColumnId });
      return;
    }
    console.log('[KANBAN][DRAG] drop', { overId: over.id, targetColumnId, targetStatusId, targetColumn });

    // If dropping within the same column and either no explicit status target or the target is the same status
    if (
      sourceColumn &&
      sourceColumn.id === targetColumn.id &&
      (!targetStatusId || targetStatusId === activity.currentStatus.id)
    ) {
      // --- RANK REORDER SUPPORT ---
      if (sortBy === 'rank') {
        const columnActivities = getActivitiesForColumn(targetColumn);
        const oldIndex = columnActivities.findIndex((a) => a.id === activity.id);
        // Resolve newIndex: if over is a card id in same column
        let newIndex = oldIndex;
        if (
          typeof over.id === 'string' &&
          over.id !== activity.id &&
          columnActivities.some(a => a.id === over.id)
        ) {
          newIndex = columnActivities.findIndex(a => a.id === over.id);
          if (oldIndex < newIndex) newIndex++;
        }
        if (newIndex !== oldIndex && newIndex >= 0) {
          const updated = [...columnActivities];
          const [moved] = updated.splice(oldIndex, 1);
          updated.splice(newIndex, 0, moved);

          // Optimistically update local state for items in this column only
          setActivities(prev => {
            const updatedIds = new Set(updated.map(a => a.id));
            const reordered: Record<string, Activity> = {};
            updated.forEach((a, i) => { reordered[a.id] = updated[i]; });
            return prev.map(a => (updatedIds.has(a.id) ? reordered[a.id] : a));
          });

          // Persist reorder by rank
          const token = getToken();
          const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
          fetch(`${base}/api/activities/reorder-bulk`, {
            method: 'PATCH',
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ activityIds: updated.map(a => a.id) }),
          }).finally(() => setTimeout(fetchActivities, 100));
        }
      }
      // No-op otherwise
      return;
    }

    // Check if activity is already in this column (same status) — guard for non-zone column drops
    const targetStatusIds = targetColumn.statusMapping;
    console.log('[KANBAN][DRAG] target column mapping', { targetStatusIds });
    if (!targetStatusId && targetStatusIds.includes(activity.currentStatus.id)) {
      console.log('[KANBAN][DRAG] already in column, abort');
      return; // Already in correct column
    }

    // Determine target status (for real status changes)
    let targetStatus: ActivityStatus | undefined;
    const validStatusesForActivity = validStatuses[activity.id] || [];
    console.log('[KANBAN][DRAG] valid transitions for activity', { activityId: activity.id, valid: validStatusesForActivity });

    if (targetStatusId) {
      // Dropped on specific status zone
      targetStatus = validStatusesForActivity.find((s) => s.id === targetStatusId);
    } else {
      // Dropped on column - use first valid transition status
      targetStatus = validStatusesForActivity.find((status) =>
        targetStatusIds.includes(status.id)
      );
    }

    if (!targetStatus) {
      // Do not alert for same-place drops; only alert when changing to different column/status is invalid
      console.log('[KANBAN][DRAG] invalid transition, ignoring silently when no effective change');
      return;
    }
    console.log('[KANBAN][DRAG] resolved target status', { targetStatus, validStatusesForActivity });

    // Update activity status
    try {
      const token = getToken();
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      console.log('[KANBAN][DRAG] PATCH move-to-status →', { activityId: activity.id, statusId: targetStatus.id });
      const response = await fetch(`${base}/api/activities/${activity.id}/move-to-status`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ statusId: targetStatus.id }),
      });

      if (response.ok) {
        let payload: any = null;
        try { payload = await response.json(); } catch {}
        console.log('[KANBAN][DRAG] PATCH success', payload);
        // Find the canonical status object (with key) for consistent rendering
        const canonicalStatus = workspaceStatuses.find((s) => s.id === targetStatus!.id) || (targetStatus as any);
        // Optimistically update local state
        setActivities((prev) =>
          prev.map((a) =>
            a.id === activity.id
              ? { ...a, currentStatus: canonicalStatus as any }
              : a
          )
        );
        // Refresh to get updated data
        setTimeout(() => {
          console.log('[KANBAN][DRAG] refreshing activities...');
          fetchActivities();
        }, 100);
      } else {
        let error: any = null;
        try { error = await response.json(); } catch {}
        console.error('[KANBAN][DRAG] PATCH failed', { status: response.status, error });
        alert((error && error.error) || 'Failed to move activity');
      }
    } catch (error) {
      console.error('[KANBAN][DRAG] network error', error);
      alert('Failed to move activity');
    }
  };

  const getActivitiesForColumn = (column: BoardColumn): Activity[] => {
    // Column stores status IDs; activities have currentStatus.key. Map IDs -> keys.
    const statusKeysInColumn = new Set(
      workspaceStatuses
        .filter((s) => column.statusMapping.includes(s.id))
        .map((s) => s.key)
    );
    return activities.filter((activity) => statusKeysInColumn.has(activity.currentStatus.key));
  };

  const getColumnActivityCount = (column: BoardColumn): number => {
    return getActivitiesForColumn(column).length;
  };

  const isColumnExceeded = (column: BoardColumn): boolean => {
    const count = getColumnActivityCount(column);
    if (column.wipLimit && count > column.wipLimit) return true;
    if (column.maxLimit && count > column.maxLimit) return true;
    return false;
  };

  const isLastColumn = (column: BoardColumn): boolean => {
    if (!board) return false;
    const sortedColumns = [...board.columns].sort((a, b) => a.orderIndex - b.orderIndex);
    return sortedColumns[sortedColumns.length - 1]?.id === column.id;
  };

  if (loading && !board) {
    return (
      <div style={{ padding: '24px', textAlign: 'center' }}>
        <p>Loading board...</p>
      </div>
    );
  }

  if (!board) {
    return (
      <div style={{ padding: '24px' }}>
        <p>Board not found</p>
      </div>
    );
  }

  // If this board isn't a Kanban, show Coming Soon (temporary placeholder for other types)
  if (board.type !== 'KANBAN') {
    return (
      <div style={{ padding: '24px 32px' }}>
        <div style={{ maxWidth: 600, margin: '0 auto', textAlign: 'center', padding: 60, background: '#FEF3C7', border: '1px solid #F59E0B', borderRadius: 12 }}>
          <h2 style={{ fontSize: 24, fontWeight: 600, marginBottom: 12, color: '#111827' }}>Coming Soon</h2>
          <p style={{ fontSize: 14, lineHeight: 1.6, color: '#344054' }}>
            This board type is coming soon. You can already create it and access it from the sidebar.
          </p>
        </div>
      </div>
    );
  }

  const sortedColumns = [...board.columns].sort((a, b) => a.orderIndex - b.orderIndex);

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: '#F9FAFB' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #EAECF0', padding: '16px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button
              onClick={() => navigate(`/workspaces/${workspaceId}`)}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                color: '#667085',
              }}
            >
              <ArrowLeft size={20} />
            </button>
            <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 600, color: '#111827' }}>
              {board.name}
            </h1>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Sort Button */}
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setShowSortMenu(!showSortMenu)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 12px',
                  background: '#fff',
                  border: '1px solid #EAECF0',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  color: '#344054',
                }}
              >
                <ArrowUpDown size={16} />
                Sort: {SORT_LABELS[sortBy]}
                <ChevronDown size={16} />
              </button>
              {showSortMenu && (
                <>
                  <div
                    style={{
                      position: 'fixed',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      zIndex: 1000,
                    }}
                    onClick={() => setShowSortMenu(false)}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: '100%',
                      right: 0,
                      marginTop: '8px',
                      background: '#fff',
                      border: '1px solid #EAECF0',
                      borderRadius: '6px',
                      boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                      zIndex: 1001,
                      minWidth: '160px',
                    }}
                  >
                    {Object.entries(SORT_LABELS).map(([key, label]) => (
                      <button
                        key={key}
                        onClick={() => {
                          setSortBy(key as SortOption);
                          setShowSortMenu(false);
                        }}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          background: sortBy === key ? '#F3F4F6' : 'transparent',
                          border: 'none',
                          textAlign: 'left',
                          cursor: 'pointer',
                          fontSize: '14px',
                          color: '#344054',
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <button
              onClick={() => setShowSettings('settings')}
              style={{
                padding: '8px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#667085',
              }}
            >
              <Settings size={20} />
            </button>
            <button
              onClick={() => setShowSettings('share')}
              style={{
                padding: '8px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: '#667085',
              }}
            >
              <Share2 size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* Board Content */}
      <div style={{ flex: 1, overflowX: 'auto', overflowY: 'hidden', padding: '24px' }}>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div
            style={{
              display: 'flex',
              gap: '16px',
              height: '100%',
              minWidth: 'max-content',
            }}
          >
              {sortedColumns.map((column) => {
              const columnActivities = getActivitiesForColumn(column);
              const exceeded = isColumnExceeded(column);
              const isDone = isLastColumn(column);
              const bgColor = exceeded
                ? '#FEE2E2' // red background
                : isDone
                ? '#D5E8D4' // green background for Done
                : '#fff'; // default

              return (
                <Column
                  key={column.id}
                  column={column}
                  activities={columnActivities}
                  background={bgColor}
                  validStatuses={validStatuses}
                  draggedActivity={draggedActivity}
                  onActivityClick={(activityId) => setExpandedActivityId(activityId)}
                  workspaceStatuses={workspaceStatuses}
                />
              );
            })}
          </div>
          <DragOverlay>
            {draggedActivity ? (
              <div style={{ opacity: 0.5 }}>
                <ActivityCard activity={draggedActivity} />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>

      {expandedActivityId && (
        <ActivityDetailModal
          activityId={expandedActivityId}
          onClose={() => setExpandedActivityId(null)}
        />
      )}

      {/* Share Modal */}
      {showSettings === 'share' && (
        <ShareModal
          boardId={boardId!}
          boardName={board.name}
          users={users}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* Settings Modal */}
      {showSettings === 'settings' && board && (
        <BoardSettingsModal
          board={board}
          workspaceStatuses={workspaceStatuses}
          workspaceId={workspaceId!}
          onClose={() => setShowSettings(false)}
          onBoardUpdated={() => {
            fetchBoard();
            setShowSettings(false);
          }}
        />
      )}

      {/* Column Configuration Modal */}
      {showSettings && typeof showSettings === 'object' && showSettings.type === 'column' && board && (
        <ColumnConfigModal
          column={showSettings.column}
          workspaceStatuses={workspaceStatuses}
          boardId={boardId!}
          onClose={() => setShowSettings(false)}
          onColumnUpdated={() => {
            fetchBoard();
            setShowSettings(false);
          }}
        />
      )}
    </div>
  );
}

// Share Modal Component
function ShareModal({
  boardId,
  boardName,
  users,
  onClose,
}: {
  boardId: string;
  boardName: string;
  users: any[];
  onClose: () => void;
}) {
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [sharing, setSharing] = useState(false);

  const handleShare = async () => {
    if (!selectedUserId) {
      alert('Please select a user');
      return;
    }

    setSharing(true);
    try {
      const token = getToken();
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL || 'http://localhost:4003';
      const response = await fetch(`${base}/api/boards/${boardId}/share`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId: selectedUserId }),
      });

      if (response.ok) {
        alert('Board shared successfully!');
        onClose();
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to share board');
      }
    } catch (error) {
      console.error('Failed to share board:', error);
      alert('Failed to share board');
    } finally {
      setSharing(false);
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
          maxWidth: '500px',
          width: '90%',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ marginTop: 0, fontSize: '20px', fontWeight: 600, color: '#111827' }}>
          Share Board
        </h2>
        <p style={{ color: '#667085', fontSize: '14px', marginBottom: '16px' }}>
          Share "{boardName}" with a user
        </p>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: 500, color: '#344054' }}>
            Select User
          </label>
          <select
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px',
              border: '1px solid #EAECF0',
              borderRadius: '6px',
              fontSize: '14px',
            }}
          >
            <option value="">Choose a user...</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.fullName || user.email}
              </option>
            ))}
          </select>
        </div>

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
            onClick={handleShare}
            disabled={sharing || !selectedUserId}
            style={{
              padding: '8px 16px',
              background: selectedUserId && !sharing ? '#3B82F6' : '#9CA3AF',
              border: 'none',
              borderRadius: '6px',
              cursor: selectedUserId && !sharing ? 'pointer' : 'not-allowed',
              fontSize: '14px',
              color: '#fff',
            }}
          >
            {sharing ? 'Sharing...' : 'Share'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Column Component
function Column({
  column,
  activities,
  background,
  validStatuses,
  draggedActivity,
  onActivityClick,
  workspaceStatuses,
}: {
  column: BoardColumn;
  activities: Activity[];
  background: string;
  validStatuses: Record<string, ActivityStatus[]>;
  draggedActivity: Activity | null;
  onActivityClick: (activityId: string) => void;
  workspaceStatuses: ActivityStatus[];
}) {
    const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: { type: 'column', columnId: column.id },
  });

  const canDrop = draggedActivity
    ? (validStatuses[draggedActivity.id] || []).some((status) =>
        column.statusMapping.includes(status.id)
      )
    : false;

  // Get status details for this column
  const columnStatuses = workspaceStatuses.filter((status) =>
    column.statusMapping.includes(status.id)
  );

  // If column has multiple statuses and we're dragging, split into zones
  const hasMultipleStatuses = column.statusMapping.length > 1;
  // Check if drag is from this column (strict: draggedActivity in this column by status key)
  const isDragFromThisColumn = draggedActivity && column.statusMapping.includes(draggedActivity.currentStatus.id);

  // showZones only if actual column-to-column move (draggedActivity not from here)
  const shouldShowZones = hasMultipleStatuses && draggedActivity && !isDragFromThisColumn;

  return (
    <div
      ref={setNodeRef}
      style={{
        width: '280px',
        minWidth: '280px',
        background,
        border: '1px solid #EAECF0',
        borderRadius: '8px',
        display: 'flex',
        flexDirection: 'column',
        opacity: isOver && canDrop ? 0.8 : 1,
        borderColor: isOver && canDrop ? '#3B82F6' : '#EAECF0',
      }}
    >
      {/* Column Header */}
      <div
        style={{
          padding: '12px 16px',
          borderBottom: '1px solid #EAECF0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ flex: 1 }}>
          <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: '#111827' }}>
            {column.name}
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#667085' }}>
            {activities.length} {activities.length === 1 ? 'item' : 'items'}
            {column.wipLimit && ` / ${column.wipLimit} WIP`}
          </p>
        </div>
      </div>

      {/* Column Content */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '8px',
          position: 'relative',
        }}
      >
        {shouldShowZones ? (
          // Multi-status drop zones for genuine column change
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '2px' }}>
            {columnStatuses.slice(0, 3).map((status) => {
              const zoneId = `${column.id}-${status.id}`;
              const zoneActivities = activities.filter((a) => a.currentStatus.key === status.key);
              const canDropInZone = draggedActivity
                ? (validStatuses[draggedActivity.id] || []).some((s) => s.id === status.id)
                : false;
              return (
                <StatusZone
                  key={status.id}
                  zoneId={zoneId}
                  columnId={column.id}
                  status={status}
                  activities={zoneActivities}
                  canDrop={canDropInZone}
                  onActivityClick={onActivityClick}
                  height={`${100 / Math.min(columnStatuses.length, 3)}%`}
                />
              );
            })}
          </div>
        ) : (
          // Otherwise: always single vertical drop (e.g. for reordering)
          <VirtualizedColumn activities={activities} onActivityClick={onActivityClick} showZones={false} />
        )}
      </div>
    </div>
  );
}

// Status Zone Component (for multi-status columns)
function StatusZone({
  zoneId,
  columnId,
  status,
  activities,
  canDrop,
  onActivityClick,
  height,
}: {
  zoneId: string;
  columnId: string;
  status: ActivityStatus;
  activities: Activity[];
  canDrop: boolean;
  onActivityClick: (activityId: string) => void;
  height: string;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: zoneId, data: { type: 'zone', columnId, statusId: status.id } });
  return (
    <div
      ref={setNodeRef}
      style={{
        flex: `0 0 ${height}`,
        minHeight: '100px',
        background: isOver && canDrop ? '#EFF6FF' : '#F9FAFB',
        border: isOver && canDrop ? '2px solid #3B82F6' : '1px dashed #D1D5DB',
        borderRadius: '4px',
        padding: '8px',
        overflowY: 'auto',
        transition: 'all 0.2s',
      }}
    >
      <div
        style={{
          fontSize: '12px',
          fontWeight: 500,
          color: '#667085',
          marginBottom: '8px',
          paddingBottom: '4px',
          borderBottom: '1px solid #EAECF0',
        }}
      >
        {status.name}
      </div>
      <SortableContext items={activities.map((a) => a.id)} strategy={verticalListSortingStrategy}>
        {activities.map((activity) => (
          <div key={activity.id} style={{ marginBottom: '8px' }}>
            <ActivityCard
              activity={activity}
              onClick={() => onActivityClick(activity.id)}
            />
          </div>
        ))}
      </SortableContext>
      {activities.length === 0 && (
        <div
          style={{
            padding: '16px',
            textAlign: 'center',
            color: '#9CA3AF',
            fontSize: '12px',
          }}
        >
          Drop here
        </div>
      )}
    </div>
  );
}
