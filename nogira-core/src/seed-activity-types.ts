import prisma from './prisma.js';

const defaultActivityTypes = [
  // Portfolio types
  { key: 'THEME', name: 'Theme', description: 'Strategic theme for portfolio planning', icon: 'Target', color: '#F97316' },
  { key: 'EPIC', name: 'Epic', description: 'Large body of work', icon: 'Zap', color: '#A855F7' },
  { key: 'INITIATIVE', name: 'Initiative', description: 'Strategic initiative', icon: 'Flag', color: '#EAB308' },
  
  // Program types
  { key: 'FEATURE', name: 'Feature', description: 'Product feature', icon: 'Sparkles', color: '#3B82F6' },
  
  // Development types
  { key: 'STORY', name: 'Story', description: 'User story', icon: 'BookOpen', color: '#10B981' },
  { key: 'TASK', name: 'Task', description: 'Generic task', icon: 'CheckSquare', color: '#6366F1' },
  { key: 'BUG', name: 'Bug', description: 'Software bug', icon: 'Bug', color: '#EF4444' },
  { key: 'SUB_TASK', name: 'Sub-task', description: 'Subtask of another item', icon: 'ListTree', color: '#6B7280' },
  
  // Service Desk types
  { key: 'INCIDENT', name: 'Incident', description: 'Service incident', icon: 'AlertTriangle', color: '#EF4444' },
  { key: 'PROBLEM', name: 'Problem', description: 'Root cause problem', icon: 'AlertCircle', color: '#F97316' },
  { key: 'REQUEST', name: 'Request', description: 'Service request', icon: 'Mail', color: '#3B82F6' },
  { key: 'CHANGE', name: 'Change', description: 'Change request', icon: 'GitBranch', color: '#8B5CF6' },
];

export async function seedActivityTypes() {
  console.log('🌱 Seeding default activity types...');

  for (const typeData of defaultActivityTypes) {
    const existing = await prisma.activityType.findUnique({
      where: { key: typeData.key },
    });

    if (!existing) {
      await prisma.activityType.create({
        data: typeData,
      });
      console.log(`  ✓ Created activity type: ${typeData.name} (${typeData.key})`);
    } else {
      console.log(`  → Activity type already exists: ${typeData.name} (${typeData.key})`);
    }
  }

  console.log('✅ Activity types seeded');
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedActivityTypes()
    .then(() => {
      console.log('✅ Seed completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Seed failed:', error);
      process.exit(1);
    });
}

