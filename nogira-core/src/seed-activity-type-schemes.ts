import prisma from './prisma.js';

type TypeSchemeDefinition = {
  name: string;
  description: string;
  maxLevels: number;
  hierarchy: string[][]; // Each array is a level (index 0 = L0, index 1 = L1, etc.)
};

const defaultSchemes: TypeSchemeDefinition[] = [
  {
    name: 'DEFAULT: Portfolio Type Scheme',
    description: 'Three-level hierarchy for portfolio management',
    maxLevels: 3,
    hierarchy: [
      ['INITIATIVE'],  // L0 (lowest)
      ['EPIC'],        // L1
      ['THEME'],       // L2 (highest)
    ],
  },
  {
    name: 'DEFAULT: Program Type Scheme',
    description: 'Single-level scheme for program management',
    maxLevels: 1,
    hierarchy: [
      ['FEATURE'],     // L0
    ],
  },
  {
    name: 'DEFAULT: Development Type Scheme',
    description: 'Two-level hierarchy for development teams',
    maxLevels: 2,
    hierarchy: [
      ['SUB_TASK'],               // L0 (lowest)
      ['STORY', 'TASK', 'BUG'],   // L1 (highest)
    ],
  },
  {
    name: 'DEFAULT: Software Type Scheme',
    description: 'Three-level hierarchy for software development',
    maxLevels: 3,
    hierarchy: [
      ['SUB_TASK'],               // L0 (lowest)
      ['STORY', 'TASK', 'BUG'],   // L1
      ['FEATURE'],                // L2 (highest)
    ],
  },
  {
    name: 'DEFAULT: Service Desk Type Scheme',
    description: 'Single-level scheme for service desk operations',
    maxLevels: 1,
    hierarchy: [
      ['INCIDENT', 'PROBLEM', 'REQUEST', 'CHANGE'],  // L0
    ],
  },
  {
    name: 'DEFAULT: Generic Type Scheme',
    description: 'Simple two-level hierarchy for general use',
    maxLevels: 2,
    hierarchy: [
      ['SUB_TASK'],    // L0 (lowest)
      ['TASK'],        // L1 (highest)
    ],
  },
  {
    name: 'DEFAULT: Project Type Scheme',
    description: 'Two-level hierarchy for project management',
    maxLevels: 2,
    hierarchy: [
      ['DELIVERABLE', 'MILESTONE'],  // L0 (lowest)
      ['PROJECT'],                   // L1 (highest)
    ],
  },
];

export async function seedActivityTypeSchemes() {
  console.log('🌱 Seeding default activity type schemes...');

  for (const schemeDef of defaultSchemes) {
    // Check if scheme already exists
    const existing = await prisma.activityTypeScheme.findFirst({
      where: { name: schemeDef.name },
    });

    if (existing) {
      console.log(`  → Type scheme already exists: ${schemeDef.name}`);
      continue;
    }

    // Create scheme
    const scheme = await prisma.activityTypeScheme.create({
      data: {
        name: schemeDef.name,
        description: schemeDef.description,
        maxLevels: schemeDef.maxLevels,
        isDefault: true,
      },
    });

    // Create levels and assignments
    for (let levelIdx = 0; levelIdx < schemeDef.hierarchy.length; levelIdx++) {
      const typeKeys = schemeDef.hierarchy[levelIdx];
      
      // Create level
      const level = await prisma.activityTypeSchemeLevel.create({
        data: {
          schemeId: scheme.id,
          level: levelIdx,
        },
      });

      // Get activity types by keys
      const activityTypes = await prisma.activityType.findMany({
        where: { key: { in: typeKeys } },
      });

      if (activityTypes.length !== typeKeys.length) {
        const missing = typeKeys.filter(k => !activityTypes.find(t => t.key === k));
        console.warn(`  ⚠️  Missing types for ${schemeDef.name} L${levelIdx}: ${missing.join(', ')}`);
      }

      // Create assignments
      for (let orderIdx = 0; orderIdx < activityTypes.length; orderIdx++) {
        await prisma.activityTypeSchemeAssignment.create({
          data: {
            schemeLevelId: level.id,
            typeId: activityTypes[orderIdx].id,
            orderIndex: orderIdx,
          },
        });
      }
    }

    const typeCount = schemeDef.hierarchy.flat().length;
    console.log(`  ✓ Created type scheme: ${schemeDef.name} (${schemeDef.hierarchy.length} levels, ${typeCount} types)`);
  }

  console.log('✅ Activity type schemes seeded');
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedActivityTypeSchemes()
    .then(() => {
      console.log('✅ Seed completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Seed failed:', error);
      process.exit(1);
    });
}

