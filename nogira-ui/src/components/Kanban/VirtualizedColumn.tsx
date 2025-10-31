import { useState, useEffect, useRef, useMemo } from 'react';
import ActivityCard from './ActivityCard';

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

const CARD_HEIGHT = 136; // 120px card + 8px margin bottom (x2 for gap)
const BUFFER_SIZE = 3; // Number of cards to render outside viewport

export default function VirtualizedColumn({
  activities,
  onActivityClick,
  showZones,
}: {
  activities: Activity[];
  onActivityClick: (activityId: string) => void;
  showZones: boolean;
}) {
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      setScrollTop(container.scrollTop);
    };

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerHeight(entry.contentRect.height);
      }
    });

    container.addEventListener('scroll', handleScroll);
    resizeObserver.observe(container);

    // Initialize container height
    setContainerHeight(container.clientHeight);

    return () => {
      container.removeEventListener('scroll', handleScroll);
      resizeObserver.disconnect();
    };
  }, []);

  const { startIndex, endIndex, totalHeight, offsetY } = useMemo(() => {
    const totalItems = activities.length;
    const totalHeight = totalItems * CARD_HEIGHT;

    // Calculate visible range
    const visibleStart = Math.floor(scrollTop / CARD_HEIGHT);
    const visibleEnd = Math.ceil((scrollTop + containerHeight) / CARD_HEIGHT);

    // Add buffer
    const startIndex = Math.max(0, visibleStart - BUFFER_SIZE);
    const endIndex = Math.min(totalItems, visibleEnd + BUFFER_SIZE);

    // Calculate offset for positioning
    const offsetY = startIndex * CARD_HEIGHT;

    return {
      startIndex,
      endIndex,
      totalHeight,
      offsetY,
    };
  }, [scrollTop, containerHeight, activities.length]);

  const visibleActivities = useMemo(() => {
    return activities.slice(startIndex, endIndex);
  }, [activities, startIndex, endIndex]);

  if (activities.length === 0) {
    return (
      <div
        style={{
          padding: '24px',
          textAlign: 'center',
          color: '#667085',
          fontSize: '14px',
        }}
      >
        No activities
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      style={{
        flex: 1,
        overflowY: 'auto',
        padding: '8px',
        position: 'relative',
      }}
    >
      {/* Spacer for items before viewport */}
      <div style={{ height: offsetY }} />

      {/* Visible items */}
      {visibleActivities.map((activity) => (
        <div
          key={activity.id}
          style={{
            marginBottom: '8px',
            height: CARD_HEIGHT - 16,
          }}
        >
          <ActivityCard activity={activity} onClick={() => onActivityClick(activity.id)} />
        </div>
      ))}

      {/* Spacer for items after viewport */}
      <div style={{ height: totalHeight - offsetY - (visibleActivities.length * CARD_HEIGHT) }} />
    </div>
  );
}
