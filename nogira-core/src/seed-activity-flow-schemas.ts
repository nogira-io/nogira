import prisma from './prisma.js';

type SchemeDefinition = {
  name: string;
  description: string;
  typeKeys: string[];
  flowName: string;
};

const defaultSchemes: SchemeDefinition[] = [
  {
    name: 'DEFAULT: Software Development',
    description: 'Standard workflow for development activities',
    typeKeys: ['STORY', 'TASK', 'BUG', 'SUB_TASK'],
    flowName: 'DEFAULT: Software Delivery Workflow',
  },
  {
    name: 'DEFAULT: Service Desk',
    description: 'Customer support and incident management workflow',
    typeKeys: ['INCIDENT', 'PROBLEM', 'REQUEST', 'CHANGE'],
    flowName: 'DEFAULT: Service Desk Workflow',
  },
  {
    name: 'DEFAULT: Project & Planning',
    description: 'Workflow for portfolio and planning activities',
    typeKeys: ['THEME', 'EPIC', 'INITIATIVE', 'FEATURE', 'DELIVERABLE', 'ACTION', 'RISK', 'MILESTONE'],
    flowName: 'DEFAULT: Project & Planning Workflow',
  },
  {
    name: 'DEFAULT: Universal',
    description: 'Simple three-state workflow for any activity type',
    typeKeys: [], // No specific types, available for all
    flowName: 'DEFAULT: Simplified Universal Workflow',
  },
];

export async function seedActivityFlowSchemas() {
  console.log('🌱 Seeding default activity flow schemas...');

  // Note: Flow schemas require an ActivityTypeScheme to exist first
  // For now, we'll create schemas without type scheme references (minimal seeding)
  // Full type→flow mapping will be handled when user creates type schemes

  for (const schemeDef of defaultSchemes) {
    // Check if schema already exists
    const existing = await prisma.activityFlowSchema.findFirst({
      where: { name: schemeDef.name },
    });

    if (existing) {
      console.log(`  → Flow schema already exists: ${schemeDef.name}`);
      continue;
    }

    // Find the target flow
    const flow = await prisma.activityFlow.findFirst({
      where: { name: schemeDef.flowName },
    });

    if (!flow) {
      console.warn(`  ⚠️  Flow "${schemeDef.flowName}" not found, skipping schema "${schemeDef.name}"`);
      continue;
    }

    // Find activity types
    const activityTypes = await prisma.activityType.findMany({
      where: schemeDef.typeKeys.length > 0
        ? { key: { in: schemeDef.typeKeys } }
        : undefined, // If empty, get all types
    });

    if (activityTypes.length === 0 && schemeDef.typeKeys.length > 0) {
      console.warn(`  ⚠️  No activity types found for schema "${schemeDef.name}", skipping`);
      continue;
    }

    // Create a basic ActivityTypeScheme for this flow schema
    // (requirement: flowSchemas need a typeScheme reference)
    const typeScheme = await prisma.activityTypeScheme.create({
      data: {
        name: schemeDef.name.replace('DEFAULT: ', 'DEFAULT Type Scheme: '),
        description: `Auto-generated type scheme for ${schemeDef.name}`,
        maxLevels: 1,
      },
    });

    // Add types to the scheme at level 0
    if (activityTypes.length > 0) {
      const level = await prisma.activityTypeSchemeLevel.create({
        data: {
          schemeId: typeScheme.id,
          level: 0,
        },
      });

      for (let i = 0; i < activityTypes.length; i++) {
        await prisma.activityTypeSchemeAssignment.create({
          data: {
            schemeLevelId: level.id,
            typeId: activityTypes[i].id,
            orderIndex: i,
          },
        });
      }
    }

    // Create flow schema
    const flowSchema = await prisma.activityFlowSchema.create({
      data: {
        name: schemeDef.name,
        activityTypeSchemeId: typeScheme.id,
      },
    });

    // Create flow assignments (map each type to the flow)
    for (const activityType of activityTypes) {
      await prisma.activityFlowAssignment.create({
        data: {
          flowSchemaId: flowSchema.id,
          activityTypeId: activityType.id,
          flowId: flow.id,
        },
      });
    }

    console.log(`  ✓ Created flow schema: ${schemeDef.name} (${activityTypes.length} types → ${flow.name})`);
  }

  console.log('✅ Activity flow schemas seeded');
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedActivityFlowSchemas()
    .then(() => {
      console.log('✅ Seed completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Seed failed:', error);
      process.exit(1);
    });
}

