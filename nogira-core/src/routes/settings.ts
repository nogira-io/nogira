import { Router } from 'express';
import prisma from '../prisma.js';
import { authenticateToken, requireSystemAdmin } from '../middleware/auth.js';

const router = Router();

// Get instance settings (System Admin only)
router.get('/', authenticateToken, requireSystemAdmin, async (req, res) => {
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

// Update general settings
router.patch('/', authenticateToken, requireSystemAdmin, async (req, res) => {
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

// Update SMTP configuration
router.patch('/smtp', authenticateToken, requireSystemAdmin, async (req, res) => {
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

// Test SMTP connection
router.post('/smtp/test', authenticateToken, requireSystemAdmin, async (req, res) => {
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

// Delete SMTP configuration
router.delete('/smtp', authenticateToken, requireSystemAdmin, async (req, res) => {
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
// GET /api/system/settings/logo - Get current logo
router.get('/logo', authenticateToken, requireSystemAdmin, async (req, res) => {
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

// POST /api/system/settings/logo - Upload/update logo
router.post('/logo', authenticateToken, requireSystemAdmin, async (req, res) => {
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
router.delete('/logo', authenticateToken, requireSystemAdmin, async (req, res) => {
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
router.get('/logo/public', async (req, res) => {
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
router.get('/registration', async (req, res) => {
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
router.patch('/registration', authenticateToken, requireSystemAdmin, async (req, res) => {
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

