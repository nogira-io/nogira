import prisma from './prisma.js';

const defaultStatuses = [
  // Basic workflow statuses
  {
    key: 'TODO',
    name: 'To Do',
    category: 'TODO' as const,
    color: 'gray',
    defaultDescription: 'Work that has not been started yet',
  },
  {
    key: 'OPEN',
    name: 'Open',
    category: 'TODO' as const,
    color: 'gray',
    defaultDescription: 'Item has been created and is awaiting action',
  },
  {
    key: 'IN_PROGRESS',
    name: 'In Progress',
    category: 'IN_PROGRESS' as const,
    color: 'blue',
    defaultDescription: 'Work that is actively being performed',
  },
  {
    key: 'IN_REVIEW',
    name: 'In Review',
    category: 'IN_PROGRESS' as const,
    color: 'blue',
    defaultDescription: 'Item is under review or awaiting approval',
  },
  {
    key: 'WAITING',
    name: 'Waiting',
    category: 'IN_PROGRESS' as const,
    color: 'gray',
    defaultDescription: 'Item is waiting for external dependencies',
  },
  {
    key: 'WAITING_FOR_CUSTOMER',
    name: 'Waiting for Customer',
    category: 'IN_PROGRESS' as const,
    color: 'gray',
    defaultDescription: 'Awaiting response or action from customer',
  },
  {
    key: 'ON_HOLD',
    name: 'On Hold',
    category: 'IN_PROGRESS' as const,
    color: 'gray',
    defaultDescription: 'Item is temporarily paused or blocked',
  },
  {
    key: 'REOPENED',
    name: 'Reopened',
    category: 'IN_PROGRESS' as const,
    color: 'green',
    defaultDescription: 'Item was previously closed and has been reopened',
  },
  {
    key: 'RESOLVED',
    name: 'Resolved',
    category: 'DONE' as const,
    color: 'green',
    defaultDescription: 'Item has been resolved and is awaiting verification',
  },
  {
    key: 'COMPLETED',
    name: 'Completed',
    category: 'DONE' as const,
    color: 'green',
    defaultDescription: 'Item has been fully completed',
  },
  {
    key: 'CLOSED',
    name: 'Closed',
    category: 'DONE' as const,
    color: 'gray',
    defaultDescription: 'Item has been closed and archived',
  },
  {
    key: 'CANCELLED',
    name: 'Cancelled',
    category: 'DONE' as const,
    color: 'green',
    defaultDescription: 'Item has been cancelled and will not be completed',
  },
  {
    key: 'DONE',
    name: 'Done',
    category: 'DONE' as const,
    color: 'green',
    defaultDescription: 'Work that has been completed',
  },
];

export async function seedActivityStatuses() {
  console.log('Seeding default Activity Statuses...');

  for (const status of defaultStatuses) {
    await prisma.activityStatus.upsert({
      where: { key: status.key },
      create: status,
      update: {}, // Don't update if already exists
    });
    console.log(`✓ Created/verified status: ${status.name} (${status.key})`);
  }

  console.log('Activity Statuses seeding completed.');
}

