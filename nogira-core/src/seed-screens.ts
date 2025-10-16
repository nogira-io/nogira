import prisma from './prisma.js';

type ScreenDefinition = {
  name: string;
  description: string;
  fieldScheme: string;
  fields: string[];
  types: string[];
};

export async function seedScreens() {
  console.log('🌱 Seeding default screens...');

  // Define screens directly based on the YAML file
  const screensData: ScreenDefinition[] = [
    {
      name: "DEFAULT: Scrum Screen",
      description: "Optimised screen for software development stories and bugs",
      fieldScheme: "DEFAULT: Software Field Scheme",
      fields: [
        "Summary (Required)",
        "Description",
        "Story Points",
        "Sprint",
        "Fix Version",
        "Priority (Required)",
        "Assignee",
        "Reporter (Required)",
        "Labels",
        "Component",
        "Environment",
        "Acceptance Criteria",
        "Due Date",
        "Start Date"
      ],
      types: ["Story", "Task", "Bug"]
    },
    {
      name: "DEFAULT: Kanban Screen",
      description: "Lightweight screen for continuous flow tasks",
      fieldScheme: "DEFAULT: Software Field Scheme",
      fields: [
        "Summary (Required)",
        "Description",
        "Priority (Required)",
        "Assignee",
        "Reporter (Required)",
        "Labels",
        "Component",
        "Due Date"
      ],
      types: ["Task", "Bug"]
    },
    {
      name: "DEFAULT: Project Management Screen",
      description: "Comprehensive screen for project-level tracking and planning",
      fieldScheme: "DEFAULT: Project Field Scheme",
      fields: [
        "Summary (Required)",
        "Description",
        "Owner (Required)",
        "Progress",
        "Budget",
        "Risk Level",
        "Dependencies",
        "Start Date",
        "Due Date",
        "Resolution"
      ],
      types: ["Project", "Deliverable", "Milestone"]
    },
    {
      name: "DEFAULT: Portfolio Screen",
      description: "Three-level screen for portfolio and program management",
      fieldScheme: "DEFAULT: Complete Field Scheme",
      fields: [
        "Summary (Required)",
        "Description",
        "Owner (Required)",
        "Progress",
        "Budget",
        "Risk Level",
        "Dependencies",
        "Start Date",
        "Due Date",
        "Resolution"
      ],
      types: ["Theme", "Epic", "Initiative"]
    },
    {
      name: "DEFAULT: Service Desk Screen",
      description: "Screen for customer support and incident management",
      fieldScheme: "DEFAULT: Service Desk Field Scheme",
      fields: [
        "Summary (Required)",
        "Description",
        "Reporter (Required)",
        "Assignee",
        "Request Type",
        "Impact",
        "Urgency",
        "Affected Service",
        "Customer",
        "Root Cause",
        "SLA Target",
        "Priority (Required)",
        "Labels",
        "Due Date"
      ],
      types: ["Incident", "Problem", "Request", "Change"]
    },
    {
      name: "DEFAULT: Program Screen",
      description: "Simplified screen for managing features at program level",
      fieldScheme: "DEFAULT: Program Type Scheme",
      fields: [
        "Summary (Required)",
        "Description",
        "Owner (Required)",
        "Progress",
        "Dependencies",
        "Risk Level",
        "Start Date",
        "Due Date"
      ],
      types: ["Feature"]
    },
    {
      name: "DEFAULT: Generic Screen",
      description: "Minimal screen for simple task management and generic use",
      fieldScheme: "DEFAULT: Minimal Field Scheme",
      fields: [
        "Summary (Required)",
        "Description",
        "Reporter (Required)",
        "Assignee",
        "Priority (Required)"
      ],
      types: ["Task", "Sub-task"]
    },
    {
      name: "DEFAULT: Software Generic Screen",
      description: "Generic screen for software-related features and sub-tasks",
      fieldScheme: "DEFAULT: Software Field Scheme",
      fields: [
        "Summary (Required)",
        "Description",
        "Reporter (Required)",
        "Assignee (Required)",
        "Priority (Required)",
        "Labels",
        "Component",
        "Environment",
        "Fix Version",
        "Story Points",
        "Sprint",
        "Acceptance Criteria",
        "Due Date",
        "Start Date"
      ],
      types: ["Feature", "Sub-task"]
    },
    {
      name: "DEFAULT: Development Generic Screen",
      description: "Simplified screen for development sub-tasks and internal work items",
      fieldScheme: "DEFAULT: Software Field Scheme",
      fields: [
        "Summary (Required)",
        "Description",
        "Assignee (Required)",
        "Reporter",
        "Priority (Required)",
        "Labels",
        "Component",
        "Environment",
        "Due Date",
        "Start Date"
      ],
      types: ["Sub-task"]
    }
  ];

  // First, create the missing "DEFAULT: Program Type Scheme" field scheme
  await createProgramFieldScheme();

  for (const screenDef of screensData) {
    // Find the field scheme
    const fieldScheme = await prisma.fieldScheme.findUnique({
      where: { name: screenDef.fieldScheme },
    });

    if (!fieldScheme) {
      console.warn(`  ⚠️  Field scheme "${screenDef.fieldScheme}" not found, skipping screen "${screenDef.name}"`);
      continue;
    }

    // Upsert screen
    const screen = await prisma.screen.upsert({
      where: { name: screenDef.name },
      create: {
        name: screenDef.name,
        description: screenDef.description,
        screenType: 'STANDARD',
        fieldSchemeId: fieldScheme.id,
      },
      update: {}, // Don't update if already exists
    });

    console.log(`  ✓ Created/verified screen: ${screenDef.name}`);

    // Process screen fields
    await processScreenFields(screen.id, screenDef.fields, screenDef.name);

    // Note: Screen assignments will be handled separately when you provide the details
    console.log(`  → Screen "${screenDef.name}" ready for ${screenDef.types.join(', ')} types`);
  }

  console.log('✅ Screens seeded');
}

async function createProgramFieldScheme() {
  // Check if "DEFAULT: Program Type Scheme" already exists
  const existing = await prisma.fieldScheme.findUnique({
    where: { name: 'DEFAULT: Program Type Scheme' },
  });

  if (existing) {
    console.log('  → Program field scheme already exists');
    return;
  }

  // Create the Program field scheme
  const scheme = await prisma.fieldScheme.create({
    data: {
      name: 'DEFAULT: Program Type Scheme',
      description: 'Field scheme for program-level feature management',
    },
  });

  // Define fields for program management
  const programFields = [
    { fieldKey: 'SUMMARY', required: true, hidden: false, orderIndex: 0 },
    { fieldKey: 'DESCRIPTION', required: false, hidden: false, orderIndex: 1 },
    { fieldKey: 'OWNER', required: true, hidden: false, orderIndex: 2 },
    { fieldKey: 'PROGRESS', required: false, hidden: false, orderIndex: 3 },
    { fieldKey: 'DEPENDENCIES', required: false, hidden: false, orderIndex: 4 },
    { fieldKey: 'RISK_LEVEL', required: false, hidden: false, orderIndex: 5 },
    { fieldKey: 'START_DATE', required: false, hidden: false, orderIndex: 6 },
    { fieldKey: 'DUE_DATE', required: false, hidden: false, orderIndex: 7 },
  ];

  let addedCount = 0;
  for (const fieldMapping of programFields) {
    // Find field by key
    const field = await prisma.fieldDefinition.findUnique({
      where: { key: fieldMapping.fieldKey },
    });

    if (!field) {
      console.warn(`  ⚠️  Field "${fieldMapping.fieldKey}" not found, skipping`);
      continue;
    }

    // Create field scheme field
    await prisma.fieldSchemeField.create({
      data: {
        fieldSchemeId: scheme.id,
        fieldId: field.id,
        required: fieldMapping.required,
        hidden: fieldMapping.hidden,
        orderIndex: fieldMapping.orderIndex,
      },
    });

    addedCount++;
  }

  console.log(`  ✓ Created field scheme: DEFAULT: Program Type Scheme (${addedCount} fields)`);
}

async function processScreenFields(screenId: string, fields: string[], screenName: string) {
  let addedCount = 0;
  let skippedCount = 0;

  for (let i = 0; i < fields.length; i++) {
    const fieldSpec = fields[i];
    
    // Parse field name and required status
    const isRequired = fieldSpec.includes('(Required)');
    const fieldName = fieldSpec.replace(' (Required)', '').trim();
    
    // Convert to uppercase key (standardize)
    const fieldKey = fieldName.toUpperCase().replace(/\s+/g, '_');

    // Find field definition by key
    const field = await prisma.fieldDefinition.findUnique({
      where: { key: fieldKey },
    });

    if (!field) {
      console.warn(`  ⚠️  Field "${fieldKey}" not found for screen "${screenName}", skipping`);
      skippedCount++;
      continue;
    }

    // Check if screen field already exists
    const existingScreenField = await prisma.screenField.findUnique({
      where: {
        screenId_fieldId: {
          screenId: screenId,
          fieldId: field.id,
        },
      },
    });

    if (!existingScreenField) {
      // Create screen field
      await prisma.screenField.create({
        data: {
          screenId: screenId,
          fieldId: field.id,
          orderIndex: i,
          required: isRequired,
          isLocked: false, // Not locked for custom screens
        },
      });
      addedCount++;
    }
  }

  console.log(`    → Added ${addedCount} fields, skipped ${skippedCount} missing fields`);
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedScreens()
    .catch((error) => {
      console.error('Screen seeding error:', error);
      process.exit(1);
    })
    .finally(() => {
      prisma.$disconnect();
    });
}
