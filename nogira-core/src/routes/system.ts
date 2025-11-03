import { Router } from 'express';
import bcrypt from 'bcrypt';
import prisma from '../prisma.js';
import { sendActivationEmail } from '../services/email.js';
import { authenticateToken, requireSystemAdmin, requireAdminOrSystemAdmin, requireAdminReadOnlyOrSystemAdmin } from '../middleware/auth.js';

const router = Router();

// All routes require system admin access
// This router proxies to existing user and settings operations under /api/system/*

// Users - List users (SYSADMIN full, ADMIN self + same-domain)
// GET /api/system/users - List users
router.get('/users', authenticateToken, requireAdminOrSystemAdmin, async (req, res) => {
  try {
    const current = (req as any).user as { email: string; globalRole: string };

    const select = {
      id: true,
      email: true,
      emailVerified: true,
      globalRole: true,
      createdAt: true,
      updatedAt: true,
      fullName: true,
    } as const;

    let users;
    if (current.globalRole === 'SYSTEM_ADMIN') {
      users = await prisma.user.findMany({ select, orderBy: { createdAt: 'desc' } });
    } else {
      // ADMIN: self + same-domain (read-only)
      const domain = current.email.split('@')[1]?.toLowerCase();
      users = await prisma.user.findMany({
        where: {
          OR: [
            { email: current.email },
            ...(domain ? [{ email: { endsWith: `@${domain}` } }] : []),
          ],
        },
        select,
        orderBy: { createdAt: 'desc' },
      });
    }
    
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
    const timezoneSettings = await prisma.instanceSettings.findUnique({
      where: { id: 'INSTANCE' },
      select: { defaultTimezone: true },
    });
    const defaultTimezone = timezoneSettings?.defaultTimezone || 'UTC';

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        fullName: fullName || null,
        timezone: defaultTimezone,
        password: hashedPassword,
        emailVerified: password ? true : false,
        globalRole: (globalRole === 'SYSTEM_ADMIN' ? 'SYSTEM_ADMIN' : globalRole === 'ADMIN' ? 'ADMIN' : 'USER') as any,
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

    // If no password provided OR sendEmail is requested, create activation token
    let emailSent = false;
    let settings = null;
    if (!password || sendEmail) {
      settings = await prisma.instanceSettings.findUnique({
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

      // Send activation email if sendEmail is requested AND SMTP is enabled
      if (sendEmail && settings?.smtpEnabled) {
        console.log(`[INFO] Activation token generated for ${email}: ${token} (expires in ${tokenTTLHours}h)`);
        console.log(`[EMAIL] Sending activation email to ${email}...`);
        
        emailSent = await sendActivationEmail(email, token, tokenTTLHours);
        
        if (emailSent) {
          console.log(`[EMAIL] Activation email sent successfully to ${email}`);
        } else {
          console.warn(`[EMAIL] Failed to send activation email to ${email} - token is still valid for ${tokenTTLHours}h`);
        }
      } else if (sendEmail && !settings?.smtpEnabled) {
        console.warn(`[EMAIL] Email invitation requested but SMTP is not enabled for ${email}`);
        const frontendUrl = process.env.FRONTEND_URL;
        if (frontendUrl) {
          console.log(`[INFO] Activation link: ${frontendUrl}/activate/${token}`);
        } else {
          console.log(`[INFO] Activation path: /activate/${token}`);
        }
      } else {
        console.log(`[INFO] Activation token generated for ${email}: ${token} (expires in ${tokenTTLHours}h)`);
        const frontendUrl = process.env.FRONTEND_URL;
        if (frontendUrl) {
          console.log(`[INFO] SMTP not configured - activation link: ${frontendUrl}/activate/${token}`);
        } else {
          console.warn('[WARN] FRONTEND_URL is not configured; unable to render full activation link.');
          console.log(`[INFO] Activation path: /activate/${token}`);
        }
      }
    }

    // Determine response message based on whether email was sent
    let responseMessage = 'User created successfully';
    if (sendEmail && settings?.smtpEnabled) {
      responseMessage = emailSent 
        ? 'User created successfully. Activation email sent.'
        : 'User created successfully, but activation email failed to send. Token is still valid.';
    }

    res.status(201).json({
      success: true,
      message: responseMessage,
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
router.patch('/users/:id', authenticateToken, requireAdminOrSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const currentUser = (req as any).user as { userId: string; globalRole: string; email: string };
    const { email, globalRole, emailVerified } = req.body as {
      email?: string;
      globalRole?: string;
      emailVerified?: boolean;
    };

    // If ADMIN, check if trying to assign SYSTEM_ADMIN role
    if (currentUser.globalRole === 'ADMIN' && globalRole === 'SYSTEM_ADMIN') {
      return res.status(403).json({ 
        success: false, 
        message: 'Administrators cannot assign System Administrator role' 
      });
    }

    // If ADMIN, check if editing user from different domain (only allow same-domain users)
    if (currentUser.globalRole === 'ADMIN') {
      const targetUser = await prisma.user.findUnique({
        where: { id },
        select: { email: true },
      });
      
      if (!targetUser) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }
      
      const currentDomain = currentUser.email.split('@')[1];
      const targetDomain = targetUser.email.split('@')[1];
      
      if (currentDomain !== targetDomain && id !== currentUser.userId) {
        return res.status(403).json({ 
          success: false, 
          message: 'You can only edit users from your own domain' 
        });
      }
    }

    const updateData: any = {};
    
    if (email) updateData.email = email;
    if (globalRole) updateData.globalRole = (globalRole === 'SYSTEM_ADMIN' ? 'SYSTEM_ADMIN' : globalRole === 'ADMIN' ? 'ADMIN' : 'USER') as any;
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

// Settings - Get requires admin (read-only for ADMIN), write requires system admin
// GET /api/system/settings - Get instance settings
router.get('/settings', authenticateToken, requireAdminReadOnlyOrSystemAdmin, async (req, res) => {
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
        logoData: true,
        logoMimeType: true,
        logoFileName: true,
        selfRegistrationEnabled: true,
        accessRequestExpirationDays: true,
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

// PATCH /api/system/settings - Update general settings (System Admin only)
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

// PATCH /api/system/settings/smtp - Update SMTP configuration (System Admin only)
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

// POST /api/system/settings/smtp/test - Test SMTP connection (System Admin only)
router.post('/settings/smtp/test', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { smtpHost, smtpPort, smtpUsername, smtpPassword, smtpSecure, testEmail, fromEmail, fromName } = req.body;

    if (!smtpHost || !smtpPort || !smtpUsername || !smtpPassword) {
      return res.status(400).json({ success: false, message: 'All SMTP fields required for testing' });
    }

    if (!testEmail || !testEmail.includes('@')) {
      return res.status(400).json({ success: false, message: 'Valid test email address is required' });
    }

    if (!fromEmail) {
      return res.status(400).json({ success: false, message: 'From email is required for testing' });
    }

    // Import the test email function
    const { sendTestEmail } = await import('../services/email.js');
    
    // Send actual test email
    const result = await sendTestEmail(testEmail, {
      host: smtpHost,
      port: parseInt(smtpPort),
      username: smtpUsername,
      password: smtpPassword,
      secure: smtpSecure || false,
      fromEmail,
      fromName: fromName || undefined,
    });

    if (!result.success) {
      return res.status(400).json({ success: false, message: result.message });
    }
    
    res.json({ success: true, message: result.message });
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

// Logo management endpoints
// GET /api/system/settings/logo - Get current logo (Admin read-only, System Admin full)
router.get('/settings/logo', authenticateToken, requireAdminReadOnlyOrSystemAdmin, async (req, res) => {
  try {
    const settings = await prisma.instanceSettings.findUnique({
      where: { id: 'INSTANCE' },
      select: {
        logoData: true,
        logoMimeType: true,
        logoFileName: true,
      },
    });

    if (!settings || !settings.logoData) {
      return res.json({ success: true, logo: null });
    }

    res.json({
      success: true,
      logo: {
        data: settings.logoData,
        mimeType: settings.logoMimeType,
        fileName: settings.logoFileName,
      },
    });
  } catch (error) {
    console.error('Get logo error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// POST /api/system/settings/logo - Upload/update logo (System Admin only)
router.post('/settings/logo', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { logoData, mimeType, fileName } = req.body;

    if (!logoData || !mimeType) {
      return res.status(400).json({ success: false, message: 'Logo data and MIME type are required' });
    }

    // Validate MIME type
    const validMimeTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml'];
    if (!validMimeTypes.includes(mimeType)) {
      return res.status(400).json({ success: false, message: 'Invalid image format. Supported: PNG, JPG, SVG' });
    }

    // Validate base64 format (basic check)
    if (!logoData.startsWith('data:') && !logoData.match(/^[A-Za-z0-9+/=]+$/)) {
      return res.status(400).json({ success: false, message: 'Invalid logo data format' });
    }

    await prisma.instanceSettings.update({
      where: { id: 'INSTANCE' },
      data: {
        logoData,
        logoMimeType: mimeType,
        logoFileName: fileName || null,
      },
    });

    res.json({ success: true, message: 'Logo updated successfully' });
  } catch (error) {
    console.error('Update logo error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// DELETE /api/system/settings/logo - Remove logo
router.delete('/settings/logo', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    await prisma.instanceSettings.update({
      where: { id: 'INSTANCE' },
      data: {
        logoData: null,
        logoMimeType: null,
        logoFileName: null,
      },
    });

    res.json({ success: true, message: 'Logo removed successfully' });
  } catch (error) {
    console.error('Delete logo error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Public endpoint to get logo (no auth required for login page)
router.get('/settings/logo/public', async (req, res) => {
  try {
    const settings = await prisma.instanceSettings.findUnique({
      where: { id: 'INSTANCE' },
      select: {
        logoData: true,
        logoMimeType: true,
        logoFileName: true,
      },
    });

    if (!settings || !settings.logoData) {
      return res.json({ success: true, logo: null });
    }

    res.json({
      success: true,
      logo: {
        data: settings.logoData,
        mimeType: settings.logoMimeType,
        fileName: settings.logoFileName,
      },
    });
  } catch (error) {
    console.error('Get public logo error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Get registration settings (public endpoint for checking registration status)
router.get('/settings/registration', async (req, res) => {
  try {
    const settings = await prisma.instanceSettings.findUnique({
      where: { id: 'INSTANCE' },
      select: {
        selfRegistrationEnabled: true,
        accessRequestExpirationDays: true,
      },
    });

    res.json({
      success: true,
      selfRegistrationEnabled: settings?.selfRegistrationEnabled ?? false,
      accessRequestExpirationDays: settings?.accessRequestExpirationDays ?? 30,
    });
  } catch (error) {
    console.error('Get registration settings error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Update registration settings (System Admin only)
router.patch('/settings/registration', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { selfRegistrationEnabled, accessRequestExpirationDays } = req.body;

    const updateData: any = {};
    
    if (typeof selfRegistrationEnabled === 'boolean') {
      updateData.selfRegistrationEnabled = selfRegistrationEnabled;
    }
    
    if (accessRequestExpirationDays !== undefined) {
      const days = parseInt(accessRequestExpirationDays);
      if (days < 1 || days > 365) {
        return res.status(400).json({ success: false, message: 'Expiration days must be between 1 and 365' });
      }
      updateData.accessRequestExpirationDays = days;
    }

    await prisma.instanceSettings.update({
      where: { id: 'INSTANCE' },
      data: updateData,
    });

    res.json({ success: true, message: 'Registration settings updated' });
  } catch (error) {
    console.error('Update registration settings error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

export default router;
