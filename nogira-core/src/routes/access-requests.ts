import { Router } from 'express';
import prisma from '../prisma.js';
import { authenticateToken, requireSystemAdmin, requireAdminOrSystemAdmin } from '../middleware/auth.js';
import { sendAccessRequestNotification, sendAccessRequestConfirmation, sendAccessRequestDecision } from '../services/email.js';

const router = Router();

// Submit access request (public endpoint)
router.post('/', async (req, res) => {
  try {
    const { email, fullName, reason } = req.body;

    if (!email || !email.includes('@')) {
      return res.status(400).json({ success: false, message: 'Valid email is required' });
    }

    if (!reason || reason.trim().length < 10) {
      return res.status(400).json({ success: false, message: 'Reason must be at least 10 characters' });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res.status(409).json({ success: false, message: 'A user with this email already exists' });
    }

    // Check if there's already a pending request for this email
    const existingRequest = await prisma.accessRequest.findUnique({
      where: { email },
    });

    if (existingRequest && existingRequest.status === 'PENDING') {
      return res.status(409).json({ success: false, message: 'A pending access request already exists for this email' });
    }

    // Get expiration days from settings
    const settings = await prisma.instanceSettings.findUnique({
      where: { id: 'INSTANCE' },
      select: { accessRequestExpirationDays: true },
    });

    const expirationDays = settings?.accessRequestExpirationDays ?? 30;
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expirationDays);

    // Create access request
    const accessRequest = await prisma.accessRequest.create({
      data: {
        email: email.trim().toLowerCase(),
        fullName: fullName?.trim() || null,
        reason: reason.trim(),
        status: 'PENDING',
        requestedAt: new Date(),
        expiresAt,
      },
    });

    // Send confirmation email to requester
    try {
      await sendAccessRequestConfirmation(email, fullName || email);
    } catch (emailError) {
      console.error('Failed to send confirmation email:', emailError);
      // Don't fail the request if email fails
    }

    // Send notification to admins
    try {
      const admins = await prisma.user.findMany({
        where: { globalRole: 'SYSTEM_ADMIN' },
        select: { email: true },
      });

      for (const admin of admins) {
        try {
          await sendAccessRequestNotification(admin.email, email, fullName || email, reason);
        } catch (emailError) {
          console.error(`Failed to send notification to ${admin.email}:`, emailError);
        }
      }
    } catch (emailError) {
      console.error('Failed to send admin notifications:', emailError);
      // Don't fail the request if email fails
    }

    res.json({
      success: true,
      message: 'Access request submitted successfully. You will be notified once it is reviewed.',
      requestId: accessRequest.id,
    });
  } catch (error) {
    console.error('Create access request error:', error);
    res.status(500).json({ success: false, message: 'Failed to submit access request' });
  }
});

// Get all access requests (System Admin sees all, ADMIN sees empty)
router.get('/admin', authenticateToken, requireAdminOrSystemAdmin, async (req, res) => {
  try {
    const currentUser = (req as any).user as { globalRole: string };
    
    // ADMIN sees empty table, SYSTEM_ADMIN sees all
    if (currentUser.globalRole === 'ADMIN') {
      return res.json({
        success: true,
        requests: [],
      });
    }

    const { status } = req.query;

    const where: any = {};
    if (status && (status === 'PENDING' || status === 'APPROVED' || status === 'DENIED' || status === 'EXPIRED')) {
      where.status = status;
    }

    // Check for expired requests
    const now = new Date();
    await prisma.accessRequest.updateMany({
      where: {
        status: 'PENDING',
        expiresAt: { lt: now },
      },
      data: {
        status: 'EXPIRED',
      },
    });

    const requests = await prisma.accessRequest.findMany({
      where,
      orderBy: { requestedAt: 'desc' },
      include: {
        reviewedByUser: {
          select: {
            id: true,
            email: true,
            fullName: true,
          },
        },
      },
    });

    res.json({
      success: true,
      requests,
    });
  } catch (error) {
    console.error('Get access requests error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Update access request (approve/deny) (System Admin only)
router.patch('/admin/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes, role } = req.body as { status?: string; notes?: string; role?: 'USER' | 'ADMIN' | 'SYSTEM_ADMIN' };

    if (!status || (status !== 'APPROVED' && status !== 'DENIED')) {
      return res.status(400).json({ success: false, message: 'Status must be APPROVED or DENIED' });
    }

    const request = await prisma.accessRequest.findUnique({
      where: { id },
    });

    if (!request) {
      return res.status(404).json({ success: false, message: 'Access request not found' });
    }

    if (request.status !== 'PENDING') {
      return res.status(400).json({ success: false, message: 'Only pending requests can be updated' });
    }

    const userId = (req as any).user?.id;

    // Update request
    const updatedRequest = await prisma.accessRequest.update({
      where: { id },
      data: {
        status,
        reviewedAt: new Date(),
        reviewedBy: userId,
        notes: notes?.trim() || null,
      },
    });

    // If approved, create user account
    if (status === 'APPROVED') {
      try {
        // Get default INTERNAL directory
        const localDir = await prisma.directory.findFirst({
          where: { type: 'INTERNAL', isDefault: true },
        });

        if (!localDir) {
          throw new Error('Default directory not found');
        }

        // Get system settings (timezone, token TTL, SMTP)
        const instanceSettings = await prisma.instanceSettings.findUnique({
          where: { id: 'INSTANCE' },
          select: {
            defaultTimezone: true,
            passwordTokenTTLHours: true,
            smtpEnabled: true,
          },
        });
        const defaultTimezone = instanceSettings?.defaultTimezone || 'UTC';
        const tokenTTLHours = instanceSettings?.passwordTokenTTLHours || 48;

        // Create user without password (will need activation)
        const user = await prisma.user.create({
          data: {
            email: request.email,
            fullName: request.fullName,
            timezone: defaultTimezone,
            password: null,
            emailVerified: false,
            globalRole: role === 'SYSTEM_ADMIN' ? 'SYSTEM_ADMIN' : role === 'ADMIN' ? 'ADMIN' : 'USER',
          },
        });

        // Create directory account
        await prisma.userDirectoryAccount.create({
          data: {
            userId: user.id,
            directoryId: localDir.id,
            username: request.email,
            isActive: true,
          },
        });

        // Create activation token and send email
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

        // Send activation email if SMTP is enabled
        if (instanceSettings?.smtpEnabled) {
          const { sendActivationEmail } = await import('../services/email.js');
          await sendActivationEmail(request.email, token, tokenTTLHours);
        }
      } catch (userError) {
        console.error('Failed to create user account:', userError);
        // Update request to note the error
        await prisma.accessRequest.update({
          where: { id },
          data: {
            notes: `${notes || ''}\n[ERROR] Failed to create user account: ${userError}`.trim(),
          },
        });
        return res.status(500).json({ success: false, message: 'Request approved but failed to create user account' });
      }
    }

    // Send decision email to requester
    try {
      await sendAccessRequestDecision(
        request.email,
        request.fullName || request.email,
        status === 'APPROVED' ? 'approved' : 'denied',
        notes
      );
    } catch (emailError) {
      console.error('Failed to send decision email:', emailError);
      // Don't fail if email fails
    }

    res.json({
      success: true,
      message: `Access request ${status === 'APPROVED' ? 'approved' : 'denied'}`,
      request: updatedRequest,
    });
  } catch (error) {
    console.error('Update access request error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Delete access request (System Admin only)
router.delete('/admin/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const request = await prisma.accessRequest.findUnique({
      where: { id },
    });

    if (!request) {
      return res.status(404).json({ success: false, message: 'Access request not found' });
    }

    await prisma.accessRequest.delete({
      where: { id },
    });

    res.json({ success: true, message: 'Access request deleted' });
  } catch (error) {
    console.error('Delete access request error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

export default router;

