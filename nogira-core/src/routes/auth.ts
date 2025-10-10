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

export default router;


