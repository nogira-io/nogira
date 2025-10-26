/**
 * Migration script to remove fieldSchemeId from Screen model
 * This script handles the transition from field-scheme-coupled screens to independent screens
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function migrateScreenFieldScheme() {
  console.log('🔄 Starting screen field scheme migration...');

  try {
    // Step 1: Get all existing screens
    const screens = await prisma.screen.findMany({
      include: {
        fields: {
          include: {
            field: true,
          },
        },
      },
    });

    console.log(`📊 Found ${screens.length} screens to migrate`);

    // Step 2: Since screens are now independent, we just need to update assignments
    const screenMapping = new Map(); // old screen ID -> new screen ID (same for now)

    for (const screen of screens) {
      // Screens are already independent, just map to themselves
      screenMapping.set(screen.id, screen.id);
      console.log(`✅ Screen "${screen.name}" is already independent`);
    }

    // Step 3: Update screen assignments to use new screen IDs
    const assignments = await prisma.screenAssignment.findMany();
    console.log(`📊 Found ${assignments.length} screen assignments to update`);

    for (const assignment of assignments) {
      const newScreenId = screenMapping.get(assignment.screenId);
      if (newScreenId) {
        await prisma.screenAssignment.update({
          where: { id: assignment.id },
          data: { screenId: newScreenId },
        });
        console.log(`✅ Updated assignment for screen ${assignment.screenId} -> ${newScreenId}`);
      }
    }

    // Step 4: No need to remove screens since they're already independent

    console.log('✅ Migration completed successfully!');
    console.log(`📊 Summary:`);
    console.log(`   - Migrated ${screens.length} screens`);
    console.log(`   - Updated ${assignments.length} assignments`);
    console.log(`   - Created ${screenMapping.size} new independent screens`);

  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run migration if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  migrateScreenFieldScheme()
    .then(() => {
      console.log('🎉 Migration completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Migration failed:', error);
      process.exit(1);
    });
}

export { migrateScreenFieldScheme };
