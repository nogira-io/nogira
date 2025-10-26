import prisma from './prisma.js';

type FieldSchemeDefinition = {
  name: string;
  description: string;
  fields: Array<{
    fieldKey: string;
    required: boolean;
    hidden: boolean;
    orderIndex: number;
  }>;
};

const defaultFieldSchemes: FieldSchemeDefinition[] = [
  {
    name: 'DEFAULT: Minimal Field Scheme',
    description: 'Essential fields only for simple tracking',
    fields: [
      { fieldKey: 'SUMMARY', required: true, hidden: false, orderIndex: 0 },
      { fieldKey: 'DESCRIPTION', required: false, hidden: false, orderIndex: 1 },
      { fieldKey: 'REPORTER', required: true, hidden: false, orderIndex: 2 },
      { fieldKey: 'ASSIGNEE', required: false, hidden: false, orderIndex: 3 },
    ],
  },
  {
    name: 'DEFAULT: Software Field Scheme',
    description: 'Complete field set for software development teams',
    fields: [
      // System fields
      { fieldKey: 'SUMMARY', required: true, hidden: false, orderIndex: 0 },
      { fieldKey: 'DESCRIPTION', required: false, hidden: false, orderIndex: 1 },
      { fieldKey: 'REPORTER', required: true, hidden: false, orderIndex: 2 },
      { fieldKey: 'ASSIGNEE', required: false, hidden: false, orderIndex: 3 },
      // Universal
      { fieldKey: 'PRIORITY', required: true, hidden: false, orderIndex: 4 },
      { fieldKey: 'LABELS', required: false, hidden: false, orderIndex: 5 },
      { fieldKey: 'DUE_DATE', required: false, hidden: false, orderIndex: 6 },
      { fieldKey: 'START_DATE', required: false, hidden: false, orderIndex: 7 },
      { fieldKey: 'RESOLUTION', required: false, hidden: false, orderIndex: 8 },
      // Software-specific
      { fieldKey: 'STORY_POINTS', required: false, hidden: false, orderIndex: 9 },
      { fieldKey: 'SPRINT', required: false, hidden: false, orderIndex: 10 },
      { fieldKey: 'FIX_VERSION', required: false, hidden: false, orderIndex: 11 },
      { fieldKey: 'COMPONENT', required: false, hidden: false, orderIndex: 12 },
      { fieldKey: 'ENVIRONMENT', required: false, hidden: false, orderIndex: 13 },
      { fieldKey: 'ACCEPTANCE_CRITERIA', required: false, hidden: false, orderIndex: 14 },
    ],
  },
  {
    name: 'DEFAULT: Service Desk Field Scheme',
    description: 'Complete field set for customer support and incident management',
    fields: [
      // System fields
      { fieldKey: 'SUMMARY', required: true, hidden: false, orderIndex: 0 },
      { fieldKey: 'DESCRIPTION', required: false, hidden: false, orderIndex: 1 },
      { fieldKey: 'REPORTER', required: true, hidden: false, orderIndex: 2 },
      { fieldKey: 'ASSIGNEE', required: false, hidden: false, orderIndex: 3 },
      // Universal
      { fieldKey: 'PRIORITY', required: true, hidden: false, orderIndex: 4 },
      { fieldKey: 'LABELS', required: false, hidden: false, orderIndex: 5 },
      { fieldKey: 'DUE_DATE', required: false, hidden: false, orderIndex: 6 },
      { fieldKey: 'START_DATE', required: false, hidden: false, orderIndex: 7 },
      { fieldKey: 'RESOLUTION', required: false, hidden: false, orderIndex: 8 },
      // Service Desk-specific
      { fieldKey: 'REQUEST_TYPE', required: true, hidden: false, orderIndex: 9 },
      { fieldKey: 'IMPACT', required: true, hidden: false, orderIndex: 10 },
      { fieldKey: 'URGENCY', required: true, hidden: false, orderIndex: 11 },
      { fieldKey: 'AFFECTED_SERVICE', required: false, hidden: false, orderIndex: 12 },
      { fieldKey: 'CUSTOMER', required: false, hidden: false, orderIndex: 13 },
      { fieldKey: 'ROOT_CAUSE', required: false, hidden: false, orderIndex: 14 },
      { fieldKey: 'SLA_TARGET', required: false, hidden: false, orderIndex: 15 },
    ],
  },
  {
    name: 'DEFAULT: Project Field Scheme',
    description: 'Complete field set for project and portfolio management',
    fields: [
      // System fields
      { fieldKey: 'SUMMARY', required: true, hidden: false, orderIndex: 0 },
      { fieldKey: 'DESCRIPTION', required: false, hidden: false, orderIndex: 1 },
      { fieldKey: 'REPORTER', required: true, hidden: false, orderIndex: 2 },
      { fieldKey: 'ASSIGNEE', required: false, hidden: false, orderIndex: 3 },
      // Universal
      { fieldKey: 'PRIORITY', required: true, hidden: false, orderIndex: 4 },
      { fieldKey: 'LABELS', required: false, hidden: false, orderIndex: 5 },
      { fieldKey: 'DUE_DATE', required: false, hidden: false, orderIndex: 6 },
      { fieldKey: 'START_DATE', required: false, hidden: false, orderIndex: 7 },
      { fieldKey: 'RESOLUTION', required: false, hidden: false, orderIndex: 8 },
      // Project-specific
      { fieldKey: 'OWNER', required: false, hidden: false, orderIndex: 9 },
      { fieldKey: 'PROGRESS', required: false, hidden: false, orderIndex: 10 },
      { fieldKey: 'BUDGET', required: false, hidden: false, orderIndex: 11 },
      { fieldKey: 'RISK_LEVEL', required: false, hidden: false, orderIndex: 12 },
      { fieldKey: 'DEPENDENCIES', required: false, hidden: false, orderIndex: 13 },
    ],
  },
  {
    name: 'DEFAULT: Complete Field Scheme',
    description: 'All available fields for maximum flexibility',
    fields: [
      // System fields
      { fieldKey: 'SUMMARY', required: true, hidden: false, orderIndex: 0 },
      { fieldKey: 'DESCRIPTION', required: false, hidden: false, orderIndex: 1 },
      { fieldKey: 'REPORTER', required: true, hidden: false, orderIndex: 2 },
      { fieldKey: 'ASSIGNEE', required: false, hidden: false, orderIndex: 3 },
      // Universal
      { fieldKey: 'PRIORITY', required: true, hidden: false, orderIndex: 4 },
      { fieldKey: 'LABELS', required: false, hidden: false, orderIndex: 5 },
      { fieldKey: 'DUE_DATE', required: false, hidden: false, orderIndex: 6 },
      { fieldKey: 'START_DATE', required: false, hidden: false, orderIndex: 7 },
      { fieldKey: 'RESOLUTION', required: false, hidden: false, orderIndex: 8 },
      // Software
      { fieldKey: 'STORY_POINTS', required: false, hidden: false, orderIndex: 9 },
      { fieldKey: 'SPRINT', required: false, hidden: false, orderIndex: 10 },
      { fieldKey: 'FIX_VERSION', required: false, hidden: false, orderIndex: 11 },
      { fieldKey: 'COMPONENT', required: false, hidden: false, orderIndex: 12 },
      { fieldKey: 'ENVIRONMENT', required: false, hidden: false, orderIndex: 13 },
      { fieldKey: 'ACCEPTANCE_CRITERIA', required: false, hidden: false, orderIndex: 14 },
      // Service Desk
      { fieldKey: 'REQUEST_TYPE', required: false, hidden: false, orderIndex: 15 },
      { fieldKey: 'IMPACT', required: false, hidden: false, orderIndex: 16 },
      { fieldKey: 'URGENCY', required: false, hidden: false, orderIndex: 17 },
      { fieldKey: 'AFFECTED_SERVICE', required: false, hidden: false, orderIndex: 18 },
      { fieldKey: 'CUSTOMER', required: false, hidden: false, orderIndex: 19 },
      { fieldKey: 'ROOT_CAUSE', required: false, hidden: false, orderIndex: 20 },
      { fieldKey: 'SLA_TARGET', required: false, hidden: false, orderIndex: 21 },
      // Project
      { fieldKey: 'OWNER', required: false, hidden: false, orderIndex: 22 },
      { fieldKey: 'PROGRESS', required: false, hidden: false, orderIndex: 23 },
      { fieldKey: 'BUDGET', required: false, hidden: false, orderIndex: 24 },
      { fieldKey: 'RISK_LEVEL', required: false, hidden: false, orderIndex: 25 },
      { fieldKey: 'DEPENDENCIES', required: false, hidden: false, orderIndex: 26 },
    ],
  },
  {
    name: 'DEFAULT: Program Type Scheme',
    description: 'Field scheme for program-level feature management',
    fields: [
      { fieldKey: 'SUMMARY', required: true, hidden: false, orderIndex: 0 },
      { fieldKey: 'DESCRIPTION', required: false, hidden: false, orderIndex: 1 },
      { fieldKey: 'OWNER', required: true, hidden: false, orderIndex: 2 },
      { fieldKey: 'PROGRESS', required: false, hidden: false, orderIndex: 3 },
      { fieldKey: 'DEPENDENCIES', required: false, hidden: false, orderIndex: 4 },
      { fieldKey: 'RISK_LEVEL', required: false, hidden: false, orderIndex: 5 },
      { fieldKey: 'START_DATE', required: false, hidden: false, orderIndex: 6 },
      { fieldKey: 'DUE_DATE', required: false, hidden: false, orderIndex: 7 },
    ],
  },
];

export async function seedFieldSchemes() {
  console.log('🌱 Seeding default field schemes...');

  for (const schemeDef of defaultFieldSchemes) {
    // Upsert field scheme (create if not exists, don't update if exists)
    const scheme = await prisma.fieldScheme.upsert({
      where: { name: schemeDef.name },
      create: {
        name: schemeDef.name,
        description: schemeDef.description,
      },
      update: {}, // Don't update if already exists
    });

    // Add fields to scheme (upsert each field mapping)
    let addedCount = 0;
    for (const fieldMapping of schemeDef.fields) {
      // Find field by key
      const field = await prisma.fieldDefinition.findUnique({
        where: { key: fieldMapping.fieldKey },
      });

      if (!field) {
        console.warn(`  ⚠️  Field "${fieldMapping.fieldKey}" not found, skipping`);
        continue;
      }

      // Upsert field scheme field
      await prisma.fieldSchemeField.upsert({
        where: {
          fieldSchemeId_fieldId: {
            fieldSchemeId: scheme.id,
            fieldId: field.id,
          },
        },
        create: {
          fieldSchemeId: scheme.id,
          fieldId: field.id,
          required: fieldMapping.required,
          hidden: fieldMapping.hidden,
          orderIndex: fieldMapping.orderIndex,
        },
        update: {}, // Don't update if already exists
      });

      addedCount++;
    }

    console.log(`  ✓ Created/verified field scheme: ${schemeDef.name} (${addedCount} fields)`);
  }

  console.log('✅ Field schemes seeded');
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedFieldSchemes()
    .then(() => {
      console.log('✅ Seed completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Seed failed:', error);
      process.exit(1);
    });
}

