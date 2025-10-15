import { useState } from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  DragStartEvent,
  DragEndEvent,
  DragOverEvent,
  useDroppable,
} from '@dnd-kit/core';
import {
  SortableContext,
  horizontalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, X } from 'lucide-react';
import * as LucideIcons from 'lucide-react';

const MAX_DEPTH = 5;

// Helper to render Lucide icon dynamically
const renderIcon = (iconName?: string, size = 16, color?: string) => {
  if (!iconName) return <span>📋</span>;
  const IconComponent = (LucideIcons as any)[iconName];
  if (!IconComponent) return <span>📋</span>;
  return <IconComponent size={size} color={color || 'currentColor'} />;
};

export type LevelData = {
  level: number;
  types: {
    id: string;
    typeId: string;
    name: string;
    icon?: string;
    color?: string;
  }[];
};

interface LevelBasedHierarchyEditorProps {
  levels: LevelData[];
  maxLevels: number;
  onChange: (levels: LevelData[]) => void;
  onRemoveType: (typeId: string) => void;
}

export default function LevelBasedHierarchyEditor({
  levels,
  maxLevels,
  onChange,
  onRemoveType,
}: LevelBasedHierarchyEditorProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeLevel, setActiveLevel] = useState<number | null>(null);
  const [overLevel, setOverLevel] = useState<number | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const id = event.active.id as string;
    setActiveId(id);
    
    // Find which level this item is from
    for (const levelData of levels) {
      if (levelData.types.some(t => t.id === id)) {
        setActiveLevel(levelData.level);
        break;
      }
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { over } = event;
    if (!over) {
      setOverLevel(null);
      return;
    }

    // Determine which level we're over
    const levelMatch = (over.id as string).match(/^level-(\d+)$/);
    if (levelMatch) {
      setOverLevel(parseInt(levelMatch[1]));
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (!over) {
      setActiveId(null);
      setActiveLevel(null);
      setOverLevel(null);
      return;
    }

    const activeItemId = active.id as string;
    const overId = over.id as string;

    // Check if dropping on a level container
    const levelMatch = overId.match(/^level-(\d+)$/);
    if (levelMatch) {
      const targetLevel = parseInt(levelMatch[1]);
      
      // Validate level is allowed (previous level must have types)
      if (targetLevel > 0) {
        const prevLevel = levels.find(l => l.level === targetLevel - 1);
        if (!prevLevel || prevLevel.types.length === 0) {
          // Don't allow drop - previous level is empty
          setActiveId(null);
          setActiveLevel(null);
          setOverLevel(null);
          return;
        }
      }
      
      moveItemToLevel(activeItemId, activeLevel!, targetLevel);
    } else {
      // Dropping on another item - reorder within same level
      reorderWithinLevel(activeItemId, overId);
    }

    setActiveId(null);
    setActiveLevel(null);
    setOverLevel(null);
  };

  const moveItemToLevel = (itemId: string, fromLevel: number, toLevel: number) => {
    if (fromLevel === toLevel) return;

    const newLevels = [...levels];
    
    // Find and remove item from source level
    const sourceLevelData = newLevels.find(l => l.level === fromLevel);
    if (!sourceLevelData) return;

    const item = sourceLevelData.types.find(t => t.id === itemId);
    if (!item) return;

    sourceLevelData.types = sourceLevelData.types.filter(t => t.id !== itemId);

    // Add to target level
    let targetLevelData = newLevels.find(l => l.level === toLevel);
    if (!targetLevelData) {
      // Create new level if it doesn't exist
      targetLevelData = { level: toLevel, types: [] };
      newLevels.push(targetLevelData);
      newLevels.sort((a, b) => a.level - b.level);
    }

    targetLevelData.types.push(item);

    // Clean up empty levels
    const cleaned = newLevels.filter(l => l.types.length > 0);
    
    onChange(cleaned);
  };

  const reorderWithinLevel = (activeId: string, overId: string) => {
    const newLevels = [...levels];
    
    // Find which level contains both items
    for (const levelData of newLevels) {
      const activeIndex = levelData.types.findIndex(t => t.id === activeId);
      const overIndex = levelData.types.findIndex(t => t.id === overId);
      
      if (activeIndex !== -1 && overIndex !== -1) {
        const [removed] = levelData.types.splice(activeIndex, 1);
        levelData.types.splice(overIndex, 0, removed);
        break;
      }
    }

    onChange(newLevels);
  };

  const removeType = (itemId: string, levelNum: number) => {
    const newLevels = [...levels];
    const levelData = newLevels.find(l => l.level === levelNum);
    
    if (!levelData) return;

    const item = levelData.types.find(t => t.id === itemId);
    if (!item) return;

    // Remove from this level
    levelData.types = levelData.types.filter(t => t.id !== itemId);

    // Clean up empty levels and renumber
    const cleaned = newLevels.filter(l => l.types.length > 0);
    
    // If removing created a gap, shift levels up
    const renumbered = cleaned.map((l, idx) => ({
      ...l,
      level: idx,
    }));

    onChange(renumbered);
    onRemoveType(item.typeId);
  };

  const activeItem = levels
    .flatMap(l => l.types)
    .find(t => t.id === activeId);

  if (levels.length === 0 || levels.every(l => l.types.length === 0)) {
    return (
      <div style={emptyStateStyle}>
        <p style={{ fontSize: 14, color: '#667085' }}>
          Click types from Available to add them to the hierarchy
        </p>
      </div>
    );
  }

  // Ensure we have levels 0 to maxLevels-1
  const allLevels: LevelData[] = [];
  for (let i = 0; i < maxLevels; i++) {
    const existing = levels.find(l => l.level === i);
    allLevels.push(existing || { level: i, types: [] });
  }

  // Check if a level is enabled (Level 0 always enabled, others need previous level to have types)
  const isLevelEnabled = (levelNum: number): boolean => {
    if (levelNum === 0) return true;
    const prevLevel = levels.find(l => l.level === levelNum - 1);
    return prevLevel !== undefined && prevLevel.types.length > 0;
  };

  return (
    <div>
      <p style={{ fontSize: 13, color: '#667085', marginBottom: 12, padding: '8px 12px', background: '#F9FAFB', borderRadius: 6 }}>
        💡 <strong>Tip:</strong> Drag types between levels. Add at least one type to a level before using the next level.
      </p>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div style={levelsContainerStyle}>
          {allLevels.slice().reverse().map((levelData) => {
            const enabled = isLevelEnabled(levelData.level);
            const isValidDrop = enabled && overLevel === levelData.level && activeId !== null;
            const isInvalidDrop = !enabled && overLevel === levelData.level && activeId !== null;
            
            return (
              <LevelSection
                key={levelData.level}
                levelData={levelData}
                onRemove={(itemId) => removeType(itemId, levelData.level)}
                isOver={isValidDrop}
                isInvalidDrop={isInvalidDrop}
                isDisabled={!enabled}
              />
            );
          })}
        </div>

        <DragOverlay>
          {activeItem && (
            <div style={{ ...chipStyle, opacity: 0.8, boxShadow: '0 4px 12px rgba(0,0,0,0.15)', cursor: 'grabbing' }}>
              <div style={{ ...iconBoxStyle, background: activeItem.color || '#F3F4F6' }}>
                {renderIcon(activeItem.icon, 16, '#fff')}
              </div>
              <span style={{ fontWeight: 500 }}>{activeItem.name}</span>
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

function LevelSection({
  levelData,
  onRemove,
  isOver,
  isInvalidDrop,
  isDisabled,
}: {
  levelData: LevelData;
  onRemove: (itemId: string) => void;
  isOver: boolean;
  isInvalidDrop: boolean;
  isDisabled: boolean;
}) {
  const { setNodeRef } = useDroppable({
    id: `level-${levelData.level}`,
    disabled: isDisabled,
  });

  return (
    <div style={levelSectionStyle}>
      <div style={levelHeaderStyle}>
        <span style={{ fontWeight: 600, fontSize: 13, color: isDisabled ? '#98A2B3' : '#667085' }}>
          Level {levelData.level}
        </span>
        <span style={{ fontSize: 12, color: '#98A2B3' }}>
          {levelData.types.length} type{levelData.types.length !== 1 ? 's' : ''}
        </span>
      </div>

      <SortableContext items={levelData.types.map(t => t.id)} strategy={horizontalListSortingStrategy}>
        <div
          ref={setNodeRef}
          style={{
            ...levelContentStyle,
            background: isOver ? '#F0FDF4' : isInvalidDrop ? '#FEF3F2' : '#FAFBFC',
            borderColor: isOver ? '#10B981' : isInvalidDrop ? '#FDA29B' : '#EAECF0',
            cursor: isInvalidDrop ? 'not-allowed' : isDisabled ? 'default' : 'default',
            opacity: isDisabled ? 0.5 : 1,
            minHeight: 80,
          }}
        >
          {levelData.types.length === 0 ? (
            <div style={emptyLevelStyle}>
              {isDisabled ? '← Add types to previous level first' : 'Drop types here'}
            </div>
          ) : (
            levelData.types.map((type) => (
              <SortableTypeChip
                key={type.id}
                type={type}
                onRemove={() => onRemove(type.id)}
              />
            ))
          )}
        </div>
      </SortableContext>
    </div>
  );
}

function SortableTypeChip({
  type,
  onRemove,
}: {
  type: {
    id: string;
    name: string;
    icon?: string;
    color?: string;
  };
  onRemove: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: type.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <div style={chipStyle}>
        <div {...listeners} {...attributes} style={dragHandleStyle}>
          <GripVertical size={14} color="#667085" />
        </div>

        <div style={{ ...iconBoxStyle, background: type.color || '#F3F4F6' }}>
          {renderIcon(type.icon, 16, '#fff')}
        </div>

        <span style={{ fontWeight: 500, flex: 1 }}>{type.name}</span>

        <button onClick={onRemove} style={removeBtnStyle} title="Remove from level">
          <X size={14} color="#B42318" />
        </button>
      </div>
    </div>
  );
}

// Styles
const emptyStateStyle: React.CSSProperties = {
  border: '1px dashed #EAECF0',
  borderRadius: 8,
  padding: 48,
  textAlign: 'center',
  background: '#FAFBFC',
};

const levelsContainerStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
  padding: 16,
  border: '1px solid #EAECF0',
  borderRadius: 8,
  background: '#fff',
  minHeight: 400,
};

const levelSectionStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
};

const levelHeaderStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '6px 12px',
  background: '#F9FAFB',
  borderRadius: 6,
};

const levelContentStyle: React.CSSProperties = {
  minHeight: 80,
  padding: 12,
  border: '2px dashed #EAECF0',
  borderRadius: 6,
  display: 'flex',
  flexWrap: 'wrap',
  gap: 8,
  alignContent: 'flex-start',
  transition: 'all 0.2s',
};

const emptyLevelStyle: React.CSSProperties = {
  width: '100%',
  padding: 20,
  textAlign: 'center',
  fontSize: 13,
  color: '#98A2B3',
};

const chipStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '6px 8px 6px 4px',
  background: '#fff',
  border: '1px solid #EAECF0',
  borderRadius: 6,
  fontSize: 13,
  cursor: 'default',
  transition: 'all 0.2s',
};

const dragHandleStyle: React.CSSProperties = {
  cursor: 'grab',
  display: 'flex',
  alignItems: 'center',
  padding: 2,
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

const removeBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 2,
  display: 'flex',
  alignItems: 'center',
  opacity: 0.6,
  transition: 'opacity 0.2s',
};

