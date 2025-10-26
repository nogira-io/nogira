#!/usr/bin/env node
/**
 * Emergency Admin User Creation Script
 * 
 * Usage:
 *   npm run emergency-admin
 *   node dist/emergency-admin.js
 *   docker exec nogira-core node dist/emergency-admin.js
 * 
 * This script creates a new SYSTEM_ADMIN user when you've lost access.
 * Industry standard approach used by Docker, Kubernetes, and most self-hosted tools.
 */

import bcrypt from 'bcrypt';
import prisma from './prisma.js';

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

async function createEmergencyAdmin() {
  console.log('🚨 Emergency Admin User Creation');
  console.log('==================================\n');

  try {
    // Check if Local directory exists
    let localDir = await prisma.directory.findFirst({
      where: { type: 'INTERNAL', isDefault: true }
    });

    if (!localDir) {
      console.log('📁 Creating Local directory...');
      localDir = await prisma.directory.create({
        data: {
          name: 'Local',
          type: 'INTERNAL',
          isDefault: true,
          isActive: true,
        },
      });
      console.log('✅ Local directory created');
    } else {
      console.log('✅ Local directory found');
    }

    // Generate credentials
    const adminEmail = generateAdminEmail();
    const adminPassword = generatePassword();
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    // Create SYSTEM_ADMIN user
    const adminUser = await prisma.user.create({
      data: {
        email: adminEmail,
        password: hashedPassword,
        emailVerified: true,
        globalRole: 'SYSTEM_ADMIN',
      },
    });
    console.log('✅ SYSTEM_ADMIN user created');

    // Create UserDirectoryAccount
    await prisma.userDirectoryAccount.create({
      data: {
        userId: adminUser.id,
        directoryId: localDir.id,
        username: adminEmail,
        isActive: true,
      },
    });
    console.log('✅ User linked to Local directory');

    // Display credentials
    console.log('\n========================================');
    console.log('   EMERGENCY ADMIN CREDENTIALS');
    console.log('========================================');
    console.log(`Email:    ${adminEmail}`);
    console.log(`Password: ${adminPassword}`);
    console.log('========================================');
    console.log('⚠️  IMPORTANT: Save these credentials!');
    console.log('   You can now login and manage other users.\n');

  } catch (error) {
    console.error('❌ Error creating emergency admin:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  createEmergencyAdmin();
}

export { createEmergencyAdmin };

