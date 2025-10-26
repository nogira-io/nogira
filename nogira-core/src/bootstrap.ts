import bcrypt from 'bcrypt';
import prisma from './prisma.js';
import { seedActivityTypes } from './seed-activity-types.js';
import { seedActivityStatuses } from './seed-activity-statuses.js';
import { seedSystemFields } from './seed-system-fields.js';
import { seedCustomFields } from './seed-custom-fields.js';
import { seedFieldSchemes } from './seed-field-schemes.js';
import { seedActivityFlows } from './seed-activity-flows.js';
import { seedActivityTypeSchemes } from './seed-activity-type-schemes.js';
import { seedActivityFlowSchemas } from './seed-activity-flow-schemas.js';
import { seedScreens } from './seed-screens.js';
import { seedScreenSchemes } from './seed-screen-schemes.js';

// Generate random string with specified charset and length
function generateRandom(length: number, charset: string): string {
  let result = '';
  for (let i = 0; i < length; i++) {
    result += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  return result;
}

// Generate random email: 8 chars (lowercase alphanumeric) + @nogira.local
function generateAdminEmail(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const randomPart = generateRandom(8, chars);
  return `${randomPart}@nogira.local`;
}

// Generate random password: 12 chars (alphanumeric + special chars)
function generatePassword(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789$%&!+=';
  return generateRandom(12, chars);
}

export async function bootstrapInstance() {
  console.log('🔍 Checking instance initialization...');

  // Check if InstanceSettings exists
  const settings = await prisma.instanceSettings.findUnique({
    where: { id: 'INSTANCE' },
  });

  if (settings) {
    console.log('✅ Instance already initialized');
    return;
  }

  console.log('🚀 First startup detected - initializing instance...\n');

  // 1. Create InstanceSettings singleton
  await prisma.instanceSettings.create({
    data: {
      id: 'INSTANCE',
      auditRetentionDays: null,
      passwordTokenTTLHours: 48,
      smtpEnabled: false,
    },
  });
  console.log('✅ Created InstanceSettings');

  // 2. Create default INTERNAL directory
  const localDir = await prisma.directory.create({
    data: {
      name: 'Local',
      type: 'INTERNAL',
      isDefault: true,
      isActive: true,
    },
  });
  console.log('✅ Created default Local directory');

  // 3. Generate SYSTEM_ADMIN credentials
  const adminEmail = generateAdminEmail();
  const adminPassword = generatePassword();
  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  // 4. Create SYSTEM_ADMIN user
  const adminUser = await prisma.user.create({
    data: {
      email: adminEmail,
      password: hashedPassword,
      emailVerified: true,
      globalRole: 'SYSTEM_ADMIN',
    },
  });
  console.log('✅ Created SYSTEM_ADMIN user');

  // 5. Create UserDirectoryAccount for admin in Local directory
  await prisma.userDirectoryAccount.create({
    data: {
      userId: adminUser.id,
      directoryId: localDir.id,
      username: adminEmail,
      isActive: true,
    },
  });
  console.log('✅ Linked SYSTEM_ADMIN to Local directory');

  // 6. Print credentials
  console.log('\n========================================');
  console.log('   NoGira Instance Initialized');
  console.log('========================================');
  console.log('SYSTEM ADMIN CREDENTIALS (save these!)');
  console.log(`Email:    ${adminEmail}`);
  console.log(`Password: ${adminPassword}`);
  console.log('========================================\n');
  console.log('⚠️  IMPORTANT: Save these credentials now!');
  console.log('   SMTP is disabled. Enable it in settings to send password reset emails.\n');

  // 7. Seed default activity types
  await seedActivityTypes();

  // 8. Seed default activity statuses
  await seedActivityStatuses();

  // 9. Seed system fields
  await seedSystemFields();

  // 10. Seed custom fields
  await seedCustomFields();

  // 11. Seed field schemes (requires system + custom fields)
  await seedFieldSchemes();

  // 12. Seed default activity flows (requires statuses)
  await seedActivityFlows();

  // 13. Seed default activity type schemes (requires types)
  await seedActivityTypeSchemes();

  // 14. Seed default activity flow schemes (requires type schemes + flows)
  await seedActivityFlowSchemas();

  // 15. Seed default screens (requires field schemes)
  await seedScreens();

  // 16. Seed default screen schemes (requires screens + activity type schemes)
  await seedScreenSchemes();
}

