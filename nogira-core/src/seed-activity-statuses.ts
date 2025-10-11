import prisma from './prisma.js';

const defaultStatuses = [
  {
    key: 'TODO',
    name: 'To Do',
    category: 'TODO' as const,
    color: 'gray',
    defaultDescription: 'Work that has not been started yet',
  },
  {
    key: 'IN_PROGRESS',
    name: 'In Progress',
    category: 'IN_PROGRESS' as const,
    color: 'blue',
    defaultDescription: 'Work that is actively being performed',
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

