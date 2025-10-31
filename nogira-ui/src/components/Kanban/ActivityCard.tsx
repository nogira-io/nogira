import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import * as LucideIcons from 'lucide-react';

type Activity = {
  id: string;
  key: string;
  summary: string;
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
  priority?: number | null;
};

// Helper to render Lucide icon dynamically
const renderIcon = (iconName?: string, size = 16, color?: string) => {
  if (!iconName) return null;
  const IconComponent = (LucideIcons as any)[iconName];
  if (!IconComponent) return null;
  return <IconComponent size={size} color={color || 'currentColor'} />;
};

const getPriorityColor = (priority?: number | null): string => {
  if (!priority) return '#667085';
  if (priority <= 2) return '#F04438'; // Critical/High
  if (priority <= 4) return '#F79009'; // Medium
  return '#667085'; // Low
};

const getPriorityLabel = (priority?: number | null): string => {
  if (!priority) return '';
  if (priority <= 2) return 'High';
  if (priority <= 4) return 'Medium';
  return 'Low';
};

export default function ActivityCard({
  activity,
  onClick,
}: {
  activity: Activity;
  onClick?: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging,
  } = useDraggable({
    id: activity.id,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.5 : 1,
    cursor: onClick ? 'pointer' : 'grab',
  };

  const getInitials = (email: string) => {
    return email
      .split('@')[0]
      .split('.')
      .map((part) => part[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  const cardStyle: React.CSSProperties = {
    ...style,
    background: '#fff',
    border: '1px solid #EAECF0',
    borderRadius: '6px',
    padding: '12px',
    height: '120px', // Fixed height
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
    transition: 'box-shadow 0.2s',
  };

  return (
    <div
      ref={setNodeRef}
      style={cardStyle}
      {...listeners}
      {...attributes}
      onClick={onClick}
      onMouseDown={(e) => {
        // Prevent card click when dragging
        if (e.button === 0 && e.detail === 1) {
          e.stopPropagation();
        }
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.05)';
      }}
    >
      {/* Activity Key and Type */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '12px',
            color: '#667085',
          }}
        >
          {renderIcon(activity.activityType.icon, 14, activity.activityType.color)}
          <span style={{ fontWeight: 500 }}>{activity.key}</span>
        </div>
        {activity.priority && (
          <div
            style={{
              fontSize: '10px',
              padding: '2px 6px',
              borderRadius: '4px',
              background: getPriorityColor(activity.priority) + '20',
              color: getPriorityColor(activity.priority),
              fontWeight: 500,
            }}
          >
            {getPriorityLabel(activity.priority)}
          </div>
        )}
      </div>

      {/* Summary */}
      <div
        style={{
          flex: 1,
          fontSize: '14px',
          color: '#111827',
          lineHeight: '1.4',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          marginBottom: '8px',
        }}
      >
        {activity.summary}
      </div>

      {/* Footer: Assignee */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {activity.assignee ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              color: '#667085',
            }}
          >
            <div
              style={{
                width: '20px',
                height: '20px',
                borderRadius: '50%',
                background: '#E5E7EB',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '10px',
                fontWeight: 500,
                color: '#344054',
              }}
            >
              {getInitials(activity.assignee.email)}
            </div>
            <span
              style={{
                maxWidth: '100px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {activity.assignee.fullName || activity.assignee.email.split('@')[0]}
            </span>
          </div>
        ) : (
          <div style={{ fontSize: '12px', color: '#9CA3AF' }}>Unassigned</div>
        )}
      </div>
    </div>
  );
}
