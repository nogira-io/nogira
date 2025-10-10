import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../prisma.js';

const router = Router();

// Login endpoint - authenticates user via INTERNAL directory
router.post('/login', async (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  try {
    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        directoryAccounts: {
          where: { isActive: true },
          include: { directory: true },
        },
      },
    });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    // Find INTERNAL directory account
    const internalAccount = user.directoryAccounts.find(
      (acc) => acc.directory.type === 'INTERNAL' && acc.directory.isActive
    );

    if (!internalAccount || !user.password) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    // Verify password
    const passwordValid = await bcrypt.compare(password, user.password);
    if (!passwordValid) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    // Generate JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email, globalRole: user.globalRole },
      process.env.JWT_SECRET || 'dev-secret',
      { expiresIn: '24h' }
    );

    return res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        globalRole: user.globalRole,
        emailVerified: user.emailVerified,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Register endpoint - placeholder/disabled (users created by SYSTEM_ADMIN)
router.post('/register', async (req, res) => {
  return res.status(403).json({
    success: false,
    message: 'Self-registration is disabled. Contact system administrator.',
  });
});

// Validate activation token
router.get('/validate-token/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const passwordToken = await prisma.passwordToken.findFirst({
      where: {
        token,
        purpose: 'ACCOUNT_ACTIVATION',
        used: false,
        expiresAt: { gte: new Date() },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
          },
        },
      },
    });

    if (!passwordToken) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired activation token',
      });
    }

    res.json({
      success: true,
      email: passwordToken.user.email,
    });
  } catch (error) {
    console.error('Validate token error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Activate account with password
router.post('/activate', async (req, res) => {
  try {
    const { token, password } = req.body as {
      token?: string;
      password?: string;
    };

    if (!token || !password) {
      return res.status(400).json({
        success: false,
        message: 'Token and password are required',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long',
      });
    }

    // Find valid token
    const passwordToken = await prisma.passwordToken.findFirst({
      where: {
        token,
        purpose: 'ACCOUNT_ACTIVATION',
        used: false,
        expiresAt: { gte: new Date() },
      },
      include: {
        user: true,
      },
    });

    if (!passwordToken) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired activation token',
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Update user with password and verify email
    await prisma.user.update({
      where: { id: passwordToken.userId },
      data: {
        password: hashedPassword,
        emailVerified: true,
      },
    });

    // Mark token as used
    await prisma.passwordToken.update({
      where: { id: passwordToken.id },
      data: {
        used: true,
        usedAt: new Date(),
      },
    });

    console.log(`[AUTH] Account activated for user: ${passwordToken.user.email}`);

    res.json({
      success: true,
      message: 'Account activated successfully',
    });
  } catch (error) {
    console.error('Activate account error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

export default router;


