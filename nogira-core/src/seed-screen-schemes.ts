import prisma from './prisma.js';

type ScreenSchemeMapping = {
  activityTypeKey: string;
  screenName: string;
};

type ScreenSchemeDefinition = {
  name: string;
  description: string;
  fieldScheme: string;
  typeScheme: string;
  mappings: ScreenSchemeMapping[];
};

export async function seedScreenSchemes() {
  console.log('🌱 Seeding default screen schemes...');

  // Define screen schemes directly based on the YAML file
  const screenSchemesData: ScreenSchemeDefinition[] = [
    {
      name: "DEFAULT: Development Screen Scheme",
      description: "Screen scheme for development teams",
      fieldScheme: "DEFAULT: Software Field Scheme",
      typeScheme: "DEFAULT: Development Type Scheme",
      mappings: [
        { activityTypeKey: "STORY", screenName: "DEFAULT: Scrum Screen" },
        { activityTypeKey: "TASK", screenName: "DEFAULT: Kanban Screen" },
        { activityTypeKey: "BUG", screenName: "DEFAULT: Scrum Screen" },
        { activityTypeKey: "SUB_TASK", screenName: "DEFAULT: Development Generic Screen" }
      ]
    },
    {
      name: "DEFAULT: Generic Screen Scheme",
      description: "Screen scheme for general task management",
      fieldScheme: "DEFAULT: Minimal Field Scheme",
      typeScheme: "DEFAULT: Generic Type Scheme",
      mappings: [
        { activityTypeKey: "TASK", screenName: "DEFAULT: Generic Screen" },
        { activityTypeKey: "SUB_TASK", screenName: "DEFAULT: Generic Screen" }
      ]
    },
    {
      name: "DEFAULT: Portfolio Screen Scheme",
      description: "Screen scheme for portfolio-level management",
      fieldScheme: "DEFAULT: Complete Field Scheme",
      typeScheme: "DEFAULT: Portfolio Type Scheme",
      mappings: [
        { activityTypeKey: "THEME", screenName: "DEFAULT: Portfolio Screen" },
        { activityTypeKey: "EPIC", screenName: "DEFAULT: Portfolio Screen" },
        { activityTypeKey: "INITIATIVE", screenName: "DEFAULT: Portfolio Screen" }
      ]
    },
    {
      name: "DEFAULT: Program Screen Scheme",
      description: "Screen scheme for program-level feature management",
      fieldScheme: "DEFAULT: Project Field Scheme",
      typeScheme: "DEFAULT: Program Type Scheme",
      mappings: [
        { activityTypeKey: "FEATURE", screenName: "DEFAULT: Program Screen" }
      ]
    },
    {
      name: "DEFAULT: Project Screen Scheme",
      description: "Screen scheme for project and delivery tracking",
      fieldScheme: "DEFAULT: Project Field Scheme",
      typeScheme: "DEFAULT: Project Type Scheme",
      mappings: [
        { activityTypeKey: "PROJECT", screenName: "DEFAULT: Project Management Screen" },
        { activityTypeKey: "DELIVERABLE", screenName: "DEFAULT: Project Management Screen" },
        { activityTypeKey: "MILESTONE", screenName: "DEFAULT: Project Management Screen" }
      ]
    },
    {
      name: "DEFAULT: Service Desk Screen Scheme",
      description: "Screen scheme for service desk operations",
      fieldScheme: "DEFAULT: Service Desk Field Scheme",
      typeScheme: "DEFAULT: Service Desk Type Scheme",
      mappings: [
        { activityTypeKey: "INCIDENT", screenName: "DEFAULT: Service Desk Screen" },
        { activityTypeKey: "PROBLEM", screenName: "DEFAULT: Service Desk Screen" },
        { activityTypeKey: "REQUEST", screenName: "DEFAULT: Service Desk Screen" },
        { activityTypeKey: "CHANGE", screenName: "DEFAULT: Service Desk Screen" }
      ]
    },
    {
      name: "DEFAULT: Software Screen Scheme",
      description: "Screen scheme for software development lifecycle",
      fieldScheme: "DEFAULT: Software Field Scheme",
      typeScheme: "DEFAULT: Software Type Scheme",
      mappings: [
        { activityTypeKey: "FEATURE", screenName: "DEFAULT: Software Generic Screen" },
        { activityTypeKey: "STORY", screenName: "DEFAULT: Scrum Screen" },
        { activityTypeKey: "TASK", screenName: "DEFAULT: Kanban Screen" },
        { activityTypeKey: "BUG", screenName: "DEFAULT: Scrum Screen" },
        { activityTypeKey: "SUB_TASK", screenName: "DEFAULT: Software Generic Screen" }
      ]
    }
  ];

  for (const schemeDef of screenSchemesData) {
    await processScreenScheme(schemeDef);
  }

  console.log('✅ Screen schemes seeded');
}

async function processScreenScheme(schemeDef: ScreenSchemeDefinition) {
  // Find the field scheme
  const fieldScheme = await prisma.fieldScheme.findUnique({
    where: { name: schemeDef.fieldScheme },
  });

  if (!fieldScheme) {
    console.warn(`  ⚠️  Field scheme "${schemeDef.fieldScheme}" not found, skipping screen scheme "${schemeDef.name}"`);
    return;
  }

  // Find the activity type scheme
  const activityTypeScheme = await prisma.activityTypeScheme.findUnique({
    where: { name: schemeDef.typeScheme },
  });

  if (!activityTypeScheme) {
    console.warn(`  ⚠️  Activity type scheme "${schemeDef.typeScheme}" not found, skipping screen scheme "${schemeDef.name}"`);
    return;
  }

  // Upsert screen scheme
  const screenScheme = await prisma.screenScheme.upsert({
    where: { name: schemeDef.name },
    create: {
      name: schemeDef.name,
      description: schemeDef.description,
      activityTypeSchemeId: activityTypeScheme.id,
      fieldSchemeId: fieldScheme.id,
    },
    update: {}, // Don't update if already exists
  });

  console.log(`  ✓ Created/verified screen scheme: ${schemeDef.name}`);

  // Process screen assignments
  await processScreenAssignments(screenScheme.id, schemeDef.mappings, schemeDef.name);

  console.log(`  → Screen scheme "${schemeDef.name}" ready with ${schemeDef.mappings.length} type mappings`);
}

async function processScreenAssignments(screenSchemeId: string, mappings: ScreenSchemeMapping[], schemeName: string) {
  let addedCount = 0;
  let skippedCount = 0;
  const missingItems: string[] = [];

  for (const mapping of mappings) {
    // Find activity type by key
    const activityType = await prisma.activityType.findUnique({
      where: { key: mapping.activityTypeKey },
    });

    if (!activityType) {
      console.warn(`  ⚠️  Activity type "${mapping.activityTypeKey}" not found for screen scheme "${schemeName}", skipping`);
      missingItems.push(`ActivityType: ${mapping.activityTypeKey}`);
      skippedCount++;
      continue;
    }

    // Find screen by name
    const screen = await prisma.screen.findUnique({
      where: { name: mapping.screenName },
    });

    if (!screen) {
      console.warn(`  ⚠️  Screen "${mapping.screenName}" not found for screen scheme "${schemeName}", skipping`);
      missingItems.push(`Screen: ${mapping.screenName}`);
      skippedCount++;
      continue;
    }

    // Check if screen assignment already exists
    const existingAssignment = await prisma.screenAssignment.findUnique({
      where: {
        screenSchemeId_activityTypeId: {
          screenSchemeId: screenSchemeId,
          activityTypeId: activityType.id,
        },
      },
    });

    if (!existingAssignment) {
      // Create screen assignment
      await prisma.screenAssignment.create({
        data: {
          screenSchemeId: screenSchemeId,
          activityTypeId: activityType.id,
          screenId: screen.id,
        },
      });
      addedCount++;
    }
  }

  if (missingItems.length > 0) {
    console.warn(`    ⚠️  Missing dependencies: ${missingItems.join(', ')}`);
  }

  console.log(`    → Added ${addedCount} assignments, skipped ${skippedCount} missing items`);
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedScreenSchemes()
    .catch((error) => {
      console.error('Screen scheme seeding error:', error);
      process.exit(1);
    })
    .finally(() => {
      prisma.$disconnect();
    });
}

