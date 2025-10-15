import prisma from './prisma.js';

type FlowSchemeDefinition = {
  name: string;
  description: string;
  typeSchemeKey: string; // Key of existing ActivityTypeScheme
  mappings: Array<{
    activityTypeKey: string;
    flowName: string;
  }>;
};

const defaultFlowSchemes: FlowSchemeDefinition[] = [
  {
    name: 'DEFAULT: Development Flow Scheme',
    description: 'Development workflows for agile teams',
    typeSchemeKey: 'DEFAULT: Development Type Scheme',
    mappings: [
      { activityTypeKey: 'STORY', flowName: 'DEFAULT: Software Delivery Workflow' },
      { activityTypeKey: 'TASK', flowName: 'DEFAULT: Software Delivery Workflow' },
      { activityTypeKey: 'BUG', flowName: 'DEFAULT: Software Delivery Workflow' },
      { activityTypeKey: 'SUB_TASK', flowName: 'DEFAULT: Task Workflow' },
    ],
  },
  {
    name: 'DEFAULT: Generic Flow Scheme',
    description: 'Simple workflows for general use',
    typeSchemeKey: 'DEFAULT: Generic Type Scheme',
    mappings: [
      { activityTypeKey: 'TASK', flowName: 'DEFAULT: Simplified Universal Workflow' },
      { activityTypeKey: 'SUB_TASK', flowName: 'DEFAULT: Task Workflow' },
    ],
  },
  {
    name: 'DEFAULT: Portfolio Flow Scheme',
    description: 'Strategic planning workflows',
    typeSchemeKey: 'DEFAULT: Portfolio Type Scheme',
    mappings: [
      { activityTypeKey: 'THEME', flowName: 'DEFAULT: Project & Planning Workflow' },
      { activityTypeKey: 'EPIC', flowName: 'DEFAULT: Project & Planning Workflow' },
      { activityTypeKey: 'INITIATIVE', flowName: 'DEFAULT: Project & Planning Workflow' },
    ],
  },
  {
    name: 'DEFAULT: Program Flow Scheme',
    description: 'Program management workflows',
    typeSchemeKey: 'DEFAULT: Program Type Scheme',
    mappings: [
      { activityTypeKey: 'FEATURE', flowName: 'DEFAULT: Project & Planning Workflow' },
    ],
  },
  {
    name: 'DEFAULT: Project Flow Scheme',
    description: 'Project management workflows',
    typeSchemeKey: 'DEFAULT: Project Type Scheme',
    mappings: [
      { activityTypeKey: 'PROJECT', flowName: 'DEFAULT: Project & Planning Workflow' },
      { activityTypeKey: 'DELIVERABLE', flowName: 'DEFAULT: Project & Planning Workflow' },
      { activityTypeKey: 'MILESTONE', flowName: 'DEFAULT: Project & Planning Workflow' },
    ],
  },
  {
    name: 'DEFAULT: Service Desk Flow Scheme',
    description: 'Customer support and incident workflows',
    typeSchemeKey: 'DEFAULT: Service Desk Type Scheme',
    mappings: [
      { activityTypeKey: 'INCIDENT', flowName: 'DEFAULT: Service Desk Workflow' },
      { activityTypeKey: 'PROBLEM', flowName: 'DEFAULT: Service Desk Workflow' },
      { activityTypeKey: 'REQUEST', flowName: 'DEFAULT: Service Desk Workflow' },
      { activityTypeKey: 'CHANGE', flowName: 'DEFAULT: Service Desk Workflow' },
    ],
  },
  {
    name: 'DEFAULT: Software Flow Scheme',
    description: 'Complete software development workflows',
    typeSchemeKey: 'DEFAULT: Software Type Scheme',
    mappings: [
      { activityTypeKey: 'FEATURE', flowName: 'DEFAULT: Software Delivery Workflow' },
      { activityTypeKey: 'STORY', flowName: 'DEFAULT: Software Delivery Workflow' },
      { activityTypeKey: 'TASK', flowName: 'DEFAULT: Software Delivery Workflow' },
      { activityTypeKey: 'BUG', flowName: 'DEFAULT: Software Delivery Workflow' },
      { activityTypeKey: 'SUB_TASK', flowName: 'DEFAULT: Task Workflow' },
    ],
  },
];

export async function seedActivityFlowSchemas() {
  console.log('🌱 Seeding default activity flow schemas...');

  for (const schemeDef of defaultFlowSchemes) {
    // Check if schema already exists
    const existing = await prisma.activityFlowSchema.findFirst({
      where: { name: schemeDef.name },
    });

    if (existing) {
      console.log(`  → Flow schema already exists: ${schemeDef.name}`);
      continue;
    }

    // Find the activity type scheme
    const typeScheme = await prisma.activityTypeScheme.findFirst({
      where: { name: schemeDef.typeSchemeKey },
    });

    if (!typeScheme) {
      console.warn(`  ⚠️  Type scheme "${schemeDef.typeSchemeKey}" not found, skipping flow schema "${schemeDef.name}"`);
      continue;
    }

    // Create flow schema
    const flowSchema = await prisma.activityFlowSchema.create({
      data: {
        name: schemeDef.name,
        description: schemeDef.description,
        activityTypeSchemeId: typeScheme.id,
      },
    });

    // Create flow assignments (map each type to its flow)
    let assignmentCount = 0;
    for (const mapping of schemeDef.mappings) {
      // Find activity type
      const activityType = await prisma.activityType.findUnique({
        where: { key: mapping.activityTypeKey },
      });

      if (!activityType) {
        console.warn(`  ⚠️  Activity type "${mapping.activityTypeKey}" not found, skipping mapping`);
        continue;
      }

      // Find flow
      const flow = await prisma.activityFlow.findFirst({
        where: { name: mapping.flowName },
      });

      if (!flow) {
        console.warn(`  ⚠️  Flow "${mapping.flowName}" not found, skipping mapping`);
        continue;
      }

      // Create assignment
      await prisma.activityFlowAssignment.create({
        data: {
          flowSchemaId: flowSchema.id,
          activityTypeId: activityType.id,
          flowId: flow.id,
          pinnedVersionNumber: null, // Use latest by default
        },
      });

      assignmentCount++;
    }

    console.log(`  ✓ Created flow schema: ${schemeDef.name} (${assignmentCount} type→flow mappings)`);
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
