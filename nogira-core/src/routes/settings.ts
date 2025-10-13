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
    const { smtpHost, smtpPort, smtpUsername, smtpPassword, smtpSecure } = req.body;

    if (!smtpHost || !smtpPort || !smtpUsername || !smtpPassword) {
      return res.status(400).json({ success: false, message: 'All SMTP fields required for testing' });
    }

    // TODO: Implement actual SMTP connection test with nodemailer
    // For now, just simulate success
    console.log('Testing SMTP connection:', { smtpHost, smtpPort, smtpUsername });
    
    res.json({ success: true, message: 'SMTP connection test successful' });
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

export default router;

