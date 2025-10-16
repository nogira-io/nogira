import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../prisma.js';

const router = Router();

// Middleware to authenticate JWT token
function authenticateToken(req: any, res: any, next: any) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ success: false, message: 'No token provided' });
  }

  try {
    const secret = process.env.JWT_SECRET || 'dev-secret';
    const decoded = jwt.verify(token, secret) as any;
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ success: false, message: 'Invalid token' });
  }
}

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
      (acc: any) => acc.directory.type === 'INTERNAL' && acc.directory.isActive
    );

    if (!internalAccount || !user.password) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    // Verify password
    const passwordValid = await bcrypt.compare(password, user.password);
    if (!passwordValid) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    // Generate JWT with 48h expiry
    const secret = process.env.JWT_SECRET || 'dev-secret';
    const token = jwt.sign(
      { userId: user.id, email: user.email, globalRole: user.globalRole },
      secret,
      { expiresIn: '48h' }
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

// Get current user profile
router.get('/me', authenticateToken, async (req: any, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        timezone: true,
        emailVerified: true,
        globalRole: true,
        createdAt: true,
        updatedAt: true,
        directoryAccounts: {
          include: {
            directory: {
              select: {
                type: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Get directory type (INTERNAL or LDAP)
    const directoryType = user.directoryAccounts[0]?.directory?.type || 'INTERNAL';

    res.json({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      timezone: user.timezone,
      emailVerified: user.emailVerified,
      globalRole: user.globalRole,
      directoryType,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    });
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Update current user profile
router.patch('/me', authenticateToken, async (req: any, res) => {
  try {
    const { fullName, timezone } = req.body as {
      fullName?: string;
      timezone?: string;
    };

    const updateData: any = {};
    if (fullName !== undefined) updateData.fullName = fullName;
    if (timezone) updateData.timezone = timezone;

    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        fullName: true,
        timezone: true,
        globalRole: true,
      },
    });

    res.json({
      success: true,
      message: 'Profile updated',
      user,
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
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

    // Generate JWT token for auto-login
    const jwtToken = jwt.sign(
      { 
        userId: passwordToken.user.id, 
        email: passwordToken.user.email,
        globalRole: passwordToken.user.globalRole 
      },
      process.env.JWT_SECRET!,
      { expiresIn: '7d' }
    );

    // Return user data and token for auto-login
    res.json({
      success: true,
      message: 'Account activated successfully',
      token: jwtToken,
      user: {
        id: passwordToken.user.id,
        email: passwordToken.user.email,
        fullName: passwordToken.user.fullName,
        globalRole: passwordToken.user.globalRole,
        emailVerified: true,
      },
    });
  } catch (error) {
    console.error('Activate account error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

export default router;


