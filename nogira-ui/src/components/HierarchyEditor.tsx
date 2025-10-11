import { useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  DragStartEvent,
  DragEndEvent,
  DragOverEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, MoreVertical, Trash2, ChevronRight, ChevronDown } from 'lucide-react';
import * as LucideIcons from 'lucide-react';

const MAX_DEPTH = 5;
const INDENT_SIZE = 24;

// Helper to render Lucide icon dynamically
const renderIcon = (iconName?: string, size = 16, color?: string) => {
  if (!iconName) return <span>📋</span>;
  const IconComponent = (LucideIcons as any)[iconName];
  if (!IconComponent) return <span>📋</span>;
  return <IconComponent size={size} color={color || 'currentColor'} />;
};

export type HierarchyNode = {
  id: string;
  typeId: string;
  type?: {
    key: string;
    name: string;
    icon?: string;
    color?: string;
    isSubtaskCapable: boolean;
  };
  parentId: string | null;
  orderIndex: number;
  depth: number;
};

interface HierarchyEditorProps {
  nodes: HierarchyNode[];
  onChange: (nodes: HierarchyNode[]) => void;
  onRemove: (typeId: string) => void;
}

export default function HierarchyEditor({ nodes, onChange, onRemove }: HierarchyEditorProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [dropPosition, setDropPosition] = useState<'before' | 'after' | 'into' | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set(nodes.map(n => n.id)));

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) {
      setOverId(null);
      return;
    }
    
    setOverId(over.id as string);
    // Determine drop position based on mouse position
    // For now, simplified - just track overId
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    setOverId(null);
    setDropPosition(null);

    if (!over || active.id === over.id) return;

    const activeNode = nodes.find(n => n.id === active.id);
    const overNode = nodes.find(n => n.id === over.id);

    if (!activeNode || !overNode) return;

    // Simple reordering - move to same parent as over node
    const newNodes = [...nodes];
    const activeIndex = newNodes.findIndex(n => n.id === active.id);
    const overIndex = newNodes.findIndex(n => n.id === over.id);

    // Move in array
    const reordered = arrayMove(newNodes, activeIndex, overIndex);

    // Update order indices
    reordered.forEach((node, idx) => {
      node.orderIndex = idx;
    });

    onChange(reordered);
  };

  const handleIndent = (nodeId: string) => {
    const nodeIndex = nodes.findIndex(n => n.id === nodeId);
    if (nodeIndex <= 0) return; // Can't indent first item

    const node = nodes[nodeIndex];
    const prevSibling = nodes[nodeIndex - 1];

    // Check if previous sibling can have children
    if (!prevSibling.type?.isSubtaskCapable) {
      alert(`Cannot add child to ${prevSibling.type?.name} (not subtask capable)`);
      return;
    }

    // Check max depth
    if (node.depth >= MAX_DEPTH) {
      alert(`Maximum nesting depth is ${MAX_DEPTH} levels`);
      return;
    }

    const newNodes = [...nodes];
    newNodes[nodeIndex] = {
      ...node,
      parentId: prevSibling.id,
      depth: prevSibling.depth + 1,
    };

    onChange(newNodes);
  };

  const handleOutdent = (nodeId: string) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node || !node.parentId) return; // Already at root

    const parent = nodes.find(n => n.id === node.parentId);
    if (!parent) return;

    const newNodes = [...nodes];
    const nodeIndex = newNodes.findIndex(n => n.id === nodeId);
    
    newNodes[nodeIndex] = {
      ...node,
      parentId: parent.parentId,
      depth: parent.depth,
    };

    onChange(newNodes);
  };

  const handleRemove = (nodeId: string) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    // Remove node and all its descendants
    const toRemove = new Set<string>([nodeId]);
    const findDescendants = (parentId: string) => {
      nodes.filter(n => n.parentId === parentId).forEach(child => {
        toRemove.add(child.id);
        findDescendants(child.id);
      });
    };
    findDescendants(nodeId);

    const newNodes = nodes.filter(n => !toRemove.has(n.id));
    onChange(newNodes);
    
    // Also remove from selected types
    onRemove(node.typeId);
  };

  const toggleExpand = (nodeId: string) => {
    const newExpanded = new Set(expanded);
    if (expanded.has(nodeId)) {
      newExpanded.delete(nodeId);
    } else {
      newExpanded.add(nodeId);
    }
    setExpanded(newExpanded);
  };

  const getVisibleNodes = () => {
    return nodes.filter(node => {
      if (!node.parentId) return true; // Root nodes always visible
      
      // Check if all ancestors are expanded
      let current = node;
      while (current.parentId) {
        if (!expanded.has(current.parentId)) return false;
        current = nodes.find(n => n.id === current.parentId)!;
        if (!current) return false;
      }
      return true;
    });
  };

  const visibleNodes = getVisibleNodes();
  const activeNode = nodes.find(n => n.id === activeId);

  if (nodes.length === 0) {
    return (
      <div style={emptyStateStyle}>
        <p style={{ fontSize: 14, color: '#667085' }}>
          Click types from the left to add them to the hierarchy
        </p>
      </div>
    );
  }

  return (
    <div>
      <p style={{ fontSize: 13, color: '#667085', marginBottom: 12, padding: '8px 12px', background: '#F9FAFB', borderRadius: 6 }}>
        💡 <strong>Tip:</strong> Drag to reorder. Use arrows (→/←) to indent/outdent.
      </p>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={visibleNodes.map(n => n.id)} strategy={verticalListSortingStrategy}>
          <div style={treeContainerStyle}>
            {visibleNodes.map((node) => {
              const hasChildren = nodes.some(n => n.parentId === node.id);
              const isExpanded = expanded.has(node.id);
              
              return (
                <SortableItem
                  key={node.id}
                  node={node}
                  hasChildren={hasChildren}
                  isExpanded={isExpanded}
                  onToggleExpand={() => toggleExpand(node.id)}
                  onIndent={() => handleIndent(node.id)}
                  onOutdent={() => handleOutdent(node.id)}
                  onRemove={() => handleRemove(node.id)}
                  isOver={overId === node.id}
                />
              );
            })}
          </div>
        </SortableContext>

        <DragOverlay>
          {activeNode && (
            <div style={{ ...nodeStyle, opacity: 0.8, boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ ...iconBoxStyle, background: activeNode.type?.color || '#F3F4F6' }}>
                  {renderIcon(activeNode.type?.icon, 16, '#fff')}
                </div>
                <span>{activeNode.type?.name}</span>
              </div>
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

function SortableItem({
  node,
  hasChildren,
  isExpanded,
  onToggleExpand,
  onIndent,
  onOutdent,
  onRemove,
  isOver,
}: {
  node: HierarchyNode;
  hasChildren: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onIndent: () => void;
  onOutdent: () => void;
  onRemove: () => void;
  isOver: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: node.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const canIndent = node.depth < MAX_DEPTH;
  const canOutdent = node.depth > 0;

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        paddingLeft: node.depth * INDENT_SIZE,
      }}
    >
      <div
        style={{
          ...nodeStyle,
          background: isOver ? '#F0FDF4' : '#fff',
          borderColor: isOver ? '#10B981' : '#EAECF0',
        }}
      >
        {/* Expand/Collapse Button */}
        <button
          onClick={onToggleExpand}
          style={{
            ...expandBtnStyle,
            visibility: hasChildren ? 'visible' : 'hidden',
          }}
        >
          {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>

        {/* Drag Handle */}
        <div {...listeners} {...attributes} style={dragHandleStyle}>
          <GripVertical size={16} color="#667085" />
        </div>

        {/* Icon + Name */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
          <div style={{ ...iconBoxStyle, background: node.type?.color || '#F3F4F6' }}>
            {renderIcon(node.type?.icon, 16, '#fff')}
          </div>
          <span style={{ fontWeight: 500 }}>{node.type?.name}</span>
        </div>

        {/* Indent/Outdent Buttons */}
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            onClick={onOutdent}
            disabled={!canOutdent}
            style={{
              ...actionBtnStyle,
              opacity: canOutdent ? 1 : 0.3,
              cursor: canOutdent ? 'pointer' : 'not-allowed',
            }}
            title="Outdent (move left)"
          >
            ←
          </button>
          <button
            onClick={onIndent}
            disabled={!canIndent}
            style={{
              ...actionBtnStyle,
              opacity: canIndent ? 1 : 0.3,
              cursor: canIndent ? 'pointer' : 'not-allowed',
            }}
            title="Indent (move right)"
          >
            →
          </button>
        </div>

        {/* Remove Button */}
        <button onClick={onRemove} style={removeBtnStyle} title="Remove from scheme">
          <Trash2 size={14} color="#B42318" />
        </button>
      </div>
    </div>
  );
}

// Styles
const treeContainerStyle: React.CSSProperties = {
  border: '1px solid #EAECF0',
  borderRadius: 8,
  padding: 8,
  minHeight: 400,
  background: '#fff',
};

const emptyStateStyle: React.CSSProperties = {
  border: '1px dashed #EAECF0',
  borderRadius: 8,
  padding: 48,
  textAlign: 'center',
  background: '#FAFBFC',
};

const nodeStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '8px 12px',
  marginBottom: 4,
  borderRadius: 6,
  border: '1px solid #EAECF0',
  background: '#fff',
  transition: 'all 0.2s',
};

const expandBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 2,
  display: 'flex',
  alignItems: 'center',
  color: '#667085',
};

const dragHandleStyle: React.CSSProperties = {
  cursor: 'grab',
  display: 'flex',
  alignItems: 'center',
  padding: 4,
};

const iconBoxStyle: React.CSSProperties = {
  width: 24,
  height: 24,
  borderRadius: 4,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

const actionBtnStyle: React.CSSProperties = {
  background: 'none',
  border: '1px solid #EAECF0',
  borderRadius: 4,
  width: 24,
  height: 24,
  cursor: 'pointer',
  fontSize: 12,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: '#667085',
};

const removeBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: 4,
  display: 'flex',
  alignItems: 'center',
};

