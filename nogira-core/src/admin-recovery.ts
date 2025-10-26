#!/usr/bin/env node
/**
 * Admin Recovery via Environment Variables
 * 
 * Usage:
 *   EMERGENCY_ADMIN_EMAIL=admin@example.com EMERGENCY_ADMIN_PASSWORD=SecurePass123! npm start
 *   docker run -e EMERGENCY_ADMIN_EMAIL=admin@example.com -e EMERGENCY_ADMIN_PASSWORD=SecurePass123! nogira-core
 * 
 * This approach uses environment variables to create admin users on startup.
 * Industry standard used by Grafana, Prometheus, and many monitoring tools.
 */

import bcrypt from 'bcrypt';
import prisma from './prisma.js';

async function createAdminFromEnv() {
  const adminEmail = process.env.EMERGENCY_ADMIN_EMAIL;
  const adminPassword = process.env.EMERGENCY_ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    return; // No emergency admin requested
  }

  console.log('🚨 Emergency Admin from Environment Variables');
  console.log('==============================================\n');

  try {
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: adminEmail }
    });

    if (existingUser) {
      console.log(`✅ Admin user ${adminEmail} already exists`);
      return;
    }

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
    }

    // Hash password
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

    console.log('\n========================================');
    console.log('   EMERGENCY ADMIN CREATED');
    console.log('========================================');
    console.log(`Email:    ${adminEmail}`);
    console.log('Password: [from environment variable]');
    console.log('========================================\n');

  } catch (error) {
    console.error('❌ Error creating emergency admin:', error);
  }
}

export { createAdminFromEnv };

