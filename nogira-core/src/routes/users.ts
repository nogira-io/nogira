import { Router } from 'express';
import bcrypt from 'bcrypt';
import prisma from '../prisma.js';
import { sendActivationEmail } from '../services/email.js';
import { authenticateToken, requireSystemAdmin } from '../middleware/auth.js';

const router = Router();

// Get all users (System Admin only)
router.get('/', authenticateToken, requireSystemAdmin, async (req, res) => {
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

// Create new user
router.post('/', authenticateToken, requireSystemAdmin, async (req, res) => {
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

// Update user
router.patch('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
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

// Delete user
router.delete('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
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

export default router;

