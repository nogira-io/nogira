import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function seedSystemFields() {
  console.log('🌱 Seeding system fields...');

  const systemFields = [
    {
      key: 'SUMMARY',
      name: 'Summary',
      type: 'TEXT',
      uiHint: 'INPUT',
      isSystem: true,
      isEditable: false,
      settings: { maxLength: 255 },
    },
    {
      key: 'DESCRIPTION',
      name: 'Description',
      type: 'MARKDOWN',
      uiHint: 'MARKDOWN',
      isSystem: true,
      isEditable: false,
      settings: { maxLength: 10000 },
    },
    {
      key: 'REPORTER',
      name: 'Reporter',
      type: 'USER_SINGLE',
      uiHint: 'DROPDOWN',
      isSystem: true,
      isEditable: false,
      settings: {},
    },
    {
      key: 'ASSIGNEE',
      name: 'Assignee',
      type: 'USER_SINGLE',
      uiHint: 'DROPDOWN',
      isSystem: true,
      isEditable: false,
      settings: {},
    },
  ];

  for (const field of systemFields) {
    await prisma.fieldDefinition.upsert({
      where: { key: field.key },
      update: {},
      create: field as any,
    });
  }

  console.log(`✅ Seeded ${systemFields.length} system fields`);
}

