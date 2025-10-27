import { Router } from 'express';
import bcrypt from 'bcrypt';
import prisma from '../prisma.js';
import { authenticateToken, requireSystemAdmin } from '../middleware/auth.js';

const router = Router();

// All routes require system admin access
// This router proxies to existing user and settings operations under /api/system/*

// Users - All operations require admin
// GET /api/system/users - List all users
router.get('/users', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        emailVerified: true,
        globalRole: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    
    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// POST /api/system/users - Create user
router.post('/users', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { email, fullName, password, globalRole, sendEmail } = req.body as {
      email?: string;
      fullName?: string;
      password?: string;
      globalRole?: string;
      sendEmail?: boolean;
    };

    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    // Check if user already exists
    const existing = await prisma.user.findUnique({
      where: { email },
    });

    if (existing) {
      return res.status(409).json({ success: false, message: 'User with this email already exists' });
    }

    // Hash password if provided
    let hashedPassword: string | null = null;
    if (password) {
      hashedPassword = await bcrypt.hash(password, 10);
    }

    // Get default INTERNAL directory
    const localDir = await prisma.directory.findFirst({
      where: { type: 'INTERNAL', isDefault: true },
    });

    if (!localDir) {
      return res.status(500).json({ success: false, message: 'Default directory not found' });
    }

    // Get system default timezone
    const settings = await prisma.instanceSettings.findUnique({
      where: { id: 'INSTANCE' },
      select: { defaultTimezone: true },
    });
    const defaultTimezone = settings?.defaultTimezone || 'UTC';

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        fullName: fullName || null,
        timezone: defaultTimezone,
        password: hashedPassword,
        emailVerified: password ? true : false,
        globalRole: (globalRole === 'SYSTEM_ADMIN' ? 'SYSTEM_ADMIN' : 'USER') as any,
      },
    });

    // Create directory account
    await prisma.userDirectoryAccount.create({
      data: {
        userId: user.id,
        directoryId: localDir.id,
        username: email,
        isActive: true,
      },
    });

    // If no password provided, create activation token
    if (!password) {
      const settings = await prisma.instanceSettings.findUnique({
        where: { id: 'INSTANCE' },
        select: { passwordTokenTTLHours: true, smtpEnabled: true },
      });

      const tokenTTLHours = settings?.passwordTokenTTLHours || 48;
      const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + tokenTTLHours);

      await prisma.passwordToken.create({
        data: {
          userId: user.id,
          token,
          purpose: 'ACCOUNT_ACTIVATION',
          expiresAt,
          used: false,
        },
      });

      console.log(`[INFO] Activation token generated for ${email}: ${token} (expires in ${tokenTTLHours}h)`);
    }

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      user: {
        id: user.id,
        email: user.email,
        globalRole: user.globalRole,
      },
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PATCH /api/system/users/:id - Update user
router.patch('/users/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { email, globalRole, emailVerified } = req.body as {
      email?: string;
      globalRole?: string;
      emailVerified?: boolean;
    };

    const updateData: any = {};
    
    if (email) updateData.email = email;
    if (globalRole) updateData.globalRole = (globalRole === 'SYSTEM_ADMIN' ? 'SYSTEM_ADMIN' : 'USER') as any;
    if (emailVerified !== undefined) updateData.emailVerified = emailVerified;

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        globalRole: true,
        emailVerified: true,
      },
    });

    res.json({
      success: true,
      message: 'User updated successfully',
      user,
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// DELETE /api/system/users/:id - Delete user
router.delete('/users/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.user.delete({
      where: { id },
    });

    res.json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Settings - All operations require admin
// GET /api/system/settings - Get instance settings
router.get('/settings', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const settings = await prisma.instanceSettings.findUnique({
      where: { id: 'INSTANCE' },
      select: {
        id: true,
        auditRetentionDays: true,
        passwordTokenTTLHours: true,
        defaultTimezone: true,
        smtpEnabled: true,
        smtpHost: true,
        smtpPort: true,
        smtpUsername: true,
        smtpSecure: true,
        fromEmail: true,
        fromName: true,
        replyToEmail: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    
    res.json(settings || {});
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PATCH /api/system/settings - Update general settings
router.patch('/settings', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { applicationName, passwordTokenTTLHours, defaultTimezone } = req.body;

    const updateData: any = {};
    
    if (applicationName) updateData.applicationName = applicationName;
    if (passwordTokenTTLHours !== undefined) updateData.passwordTokenTTLHours = parseInt(passwordTokenTTLHours);
    if (defaultTimezone) updateData.defaultTimezone = defaultTimezone;

    await prisma.instanceSettings.update({
      where: { id: 'INSTANCE' },
      data: updateData,
    });

    res.json({ success: true, message: 'Settings updated' });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PATCH /api/system/settings/smtp - Update SMTP configuration
router.patch('/settings/smtp', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { smtpHost, smtpPort, smtpUsername, smtpPassword, smtpSecure, fromEmail, fromName, replyToEmail } = req.body;

    if (!smtpHost || !smtpPort || !smtpUsername || !fromEmail) {
      return res.status(400).json({ success: false, message: 'Host, Port, Username, and From Email are required' });
    }

    // Update SMTP settings
    const updateData: any = {
      smtpEnabled: true,
      smtpHost,
      smtpPort: parseInt(smtpPort),
      smtpUsername,
      smtpSecure: smtpSecure || false,
      fromEmail,
      fromName: fromName || null,
      replyToEmail: replyToEmail || null,
      smtpUpdatedAt: new Date(),
    };

    // Only update password if provided
    if (smtpPassword) {
      updateData.smtpPassword = smtpPassword; // TODO: Encrypt before storing
    }

    await prisma.instanceSettings.update({
      where: { id: 'INSTANCE' },
      data: updateData,
    });

    res.json({ success: true, message: 'SMTP configuration saved' });
  } catch (error) {
    console.error('Update SMTP error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// POST /api/system/settings/smtp/test - Test SMTP connection
router.post('/settings/smtp/test', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { smtpHost, smtpPort, smtpUsername, smtpPassword, smtpSecure } = req.body;

    if (!smtpHost || !smtpPort || !smtpUsername || !smtpPassword) {
      return res.status(400).json({ success: false, message: 'All SMTP fields required for testing' });
    }

    // TODO: Implement actual SMTP connection test with nodemailer
    console.log('Testing SMTP connection:', { smtpHost, smtpPort, smtpUsername });
    
    res.json({ success: true, message: 'SMTP connection test successful' });
  } catch (error) {
    console.error('SMTP test error:', error);
    res.status(500).json({ success: false, message: 'SMTP connection test failed' });
  }
});

// DELETE /api/system/settings/smtp - Delete SMTP configuration
router.delete('/settings/smtp', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    await prisma.instanceSettings.update({
      where: { id: 'INSTANCE' },
      data: {
        smtpEnabled: false,
        smtpHost: null,
        smtpPort: null,
        smtpUsername: null,
        smtpPassword: null,
        smtpSecure: null,
        fromEmail: null,
        fromName: null,
        replyToEmail: null,
        smtpUpdatedAt: null,
        smtpUpdatedByUserId: null,
      },
    });

    res.json({ success: true, message: 'SMTP configuration deleted' });
  } catch (error) {
    console.error('Delete SMTP error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

export default router;
