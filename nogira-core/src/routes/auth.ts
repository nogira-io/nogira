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

// Register endpoint - checks selfRegistrationEnabled setting
router.post('/register', async (req, res) => {
  try {
    const { email, password, confirmPassword, fullName } = req.body as { 
      email?: string; 
      password?: string; 
      confirmPassword?: string;
      fullName?: string;
    };

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    if (!fullName || fullName.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Full name is required' });
    }

    if (!confirmPassword) {
      return res.status(400).json({ success: false, message: 'Password confirmation is required' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match' });
    }

    // Validate password requirements
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long' });
    }

    if (!/[a-z]/.test(password)) {
      return res.status(400).json({ success: false, message: 'Password must contain at least one lowercase letter' });
    }

    if (!/[A-Z]/.test(password)) {
      return res.status(400).json({ success: false, message: 'Password must contain at least one uppercase letter' });
    }

    if (!/[0-9]/.test(password)) {
      return res.status(400).json({ success: false, message: 'Password must contain at least one number' });
    }

    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      return res.status(400).json({ success: false, message: 'Password must contain at least one special character' });
    }

    // Check if self-registration is enabled
    const settings = await prisma.instanceSettings.findUnique({
      where: { id: 'INSTANCE' },
      select: { selfRegistrationEnabled: true, defaultTimezone: true },
    });

    if (!settings?.selfRegistrationEnabled) {
      return res.status(403).json({
        success: false,
        message: 'Self-registration is disabled. Please request access instead.',
      });
    }

    // Check if user already exists
    const existing = await prisma.user.findUnique({
      where: { email },
    });

    if (existing) {
      return res.status(409).json({ success: false, message: 'User with this email already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Get default INTERNAL directory
    const localDir = await prisma.directory.findFirst({
      where: { type: 'INTERNAL', isDefault: true },
    });

    if (!localDir) {
      return res.status(500).json({ success: false, message: 'Default directory not found' });
    }

    const defaultTimezone = settings?.defaultTimezone || 'UTC';

    // Create user with emailVerified: false - requires email confirmation
    const user = await prisma.user.create({
      data: {
        email,
        fullName: fullName.trim(),
        timezone: defaultTimezone,
        password: hashedPassword,
        emailVerified: false, // Email must be verified via activation link
        globalRole: 'USER', // Self-registered users always get USER role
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

    // Get token TTL and SMTP settings for activation email
    const emailSettings = await prisma.instanceSettings.findUnique({
      where: { id: 'INSTANCE' },
      select: { passwordTokenTTLHours: true, smtpEnabled: true },
    });

    const tokenTTLHours = emailSettings?.passwordTokenTTLHours || 48;
    const activationToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + tokenTTLHours);

    // Create activation token
    await prisma.passwordToken.create({
      data: {
        userId: user.id,
        token: activationToken,
        purpose: 'ACCOUNT_ACTIVATION',
        expiresAt,
        used: false,
      },
    });

    // Send activation email if SMTP is enabled
    let emailSent = false;
    if (emailSettings?.smtpEnabled) {
      const { sendActivationEmail } = await import('../services/email.js');
      emailSent = await sendActivationEmail(email, activationToken, tokenTTLHours);
      if (emailSent) {
        console.log(`[AUTH] Activation email sent to ${email}`);
      } else {
        console.warn(`[AUTH] Failed to send activation email to ${email}`);
      }
    } else {
      console.log(`[AUTH] SMTP not enabled - activation link: /activate/${activationToken}`);
    }

    console.log(`[AUTH] User self-registered (pending email verification): ${email}`);

    // Return success without token - user must verify email first
    return res.json({
      success: true,
      message: 'Registration successful. Please check your email to confirm your account.',
      emailSent,
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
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
            password: true, // Include password to check if user already has one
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
      hasPassword: !!passwordToken.user.password, // Indicate if user already has a password (self-registered)
    });
  } catch (error) {
    console.error('Validate token error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Activate account with password (for admin-created accounts) or without password (for self-registered accounts)
router.post('/activate', async (req, res) => {
  try {
    const { token, password } = req.body as {
      token?: string;
      password?: string;
    };

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Token is required',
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

    const user = passwordToken.user;
    const updateData: any = { emailVerified: true };

    // If password is provided (admin-created account), hash and set it
    // If password is NOT provided (self-registered account), user already has password
    if (password) {
      if (password.length < 8) {
        return res.status(400).json({
          success: false,
          message: 'Password must be at least 8 characters long',
        });
      }
      
      // Check if user already has a password (self-registered)
      if (user.password) {
        return res.status(400).json({
          success: false,
          message: 'This account already has a password. Please use the activation link directly.',
        });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      updateData.password = hashedPassword;
    } else {
      // Self-registered account - user already has password, just verify email
      if (!user.password) {
        return res.status(400).json({
          success: false,
          message: 'Password is required for account activation',
        });
      }
    }

    // Update user to verify email
    await prisma.user.update({
      where: { id: passwordToken.userId },
      data: updateData,
    });

    // Mark token as used
    await prisma.passwordToken.update({
      where: { id: passwordToken.id },
      data: {
        used: true,
        usedAt: new Date(),
      },
    });

    console.log(`[AUTH] Account activated for user: ${user.email}`);

    // Generate JWT token for auto-login
    const secret = process.env.JWT_SECRET || 'dev-secret';
    const jwtToken = jwt.sign(
      { 
        userId: user.id, 
        email: user.email,
        globalRole: user.globalRole 
      },
      secret,
      { expiresIn: '7d' }
    );

    // Return user data and token for auto-login
    res.json({
      success: true,
      message: 'Account activated successfully',
      token: jwtToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        globalRole: user.globalRole,
        emailVerified: true,
      },
    });
  } catch (error) {
    console.error('Activate account error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Simple rate limiting store (in-memory, resets on server restart)
const resetAttempts = new Map<string, number[]>(); // email -> array of timestamps

function checkRateLimit(email: string): boolean {
  const now = Date.now();
  const oneHourAgo = now - (60 * 60 * 1000);
  
  const attempts = resetAttempts.get(email) || [];
  const recentAttempts = attempts.filter(timestamp => timestamp > oneHourAgo);
  
  if (recentAttempts.length >= 3) {
    return false; // Rate limit exceeded
  }
  
  recentAttempts.push(now);
  resetAttempts.set(email, recentAttempts);
  return true; // Allowed
}

// Forgot password endpoint - request password reset
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body as { email?: string };

    if (!email || !email.trim()) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check rate limit (3 attempts per hour)
    if (!checkRateLimit(normalizedEmail)) {
      return res.status(429).json({
        success: false,
        message: 'Too many password reset requests. Please wait before trying again.',
      });
    }

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    // Always return success to prevent email enumeration
    // But only send email if user exists and SMTP is enabled
    if (!user) {
      console.log(`[AUTH] Password reset requested for non-existent email: ${normalizedEmail}`);
      return res.json({
        success: true,
        message: 'If an account with that email exists, a password reset link has been sent.',
      });
    }

    // Get token TTL and SMTP settings
    const instanceSettings = await prisma.instanceSettings.findUnique({
      where: { id: 'INSTANCE' },
      select: {
        passwordTokenTTLHours: true,
        smtpEnabled: true,
      },
    });

    if (!instanceSettings?.smtpEnabled) {
      console.log(`[AUTH] Password reset requested but SMTP not enabled for: ${normalizedEmail}`);
      return res.status(503).json({
        success: false,
        message: 'Password reset emails are not configured. Please contact your administrator.',
      });
    }

    const tokenTTLHours = instanceSettings.passwordTokenTTLHours || 48;
    const resetToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + tokenTTLHours);

    // Invalidate any existing unused reset tokens for this user
    await prisma.passwordToken.updateMany({
      where: {
        userId: user.id,
        purpose: 'PASSWORD_RESET',
        used: false,
      },
      data: {
        used: true,
        usedAt: new Date(),
      },
    });

    // Create new reset token
    await prisma.passwordToken.create({
      data: {
        userId: user.id,
        token: resetToken,
        purpose: 'PASSWORD_RESET',
        expiresAt,
        used: false,
      },
    });

    // Send password reset email
    const { sendPasswordResetEmail } = await import('../services/email.js');
    const emailSent = await sendPasswordResetEmail(normalizedEmail, resetToken, tokenTTLHours);

    if (emailSent) {
      console.log(`[AUTH] Password reset email sent to ${normalizedEmail}`);
      return res.json({
        success: true,
        message: 'If an account with that email exists, a password reset link has been sent.',
      });
    } else {
      console.warn(`[AUTH] Failed to send password reset email to ${normalizedEmail}`);
      return res.status(500).json({
        success: false,
        message: 'Failed to send password reset email. Please try again later.',
      });
    }
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Validate reset token
router.get('/validate-reset-token/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const passwordToken = await prisma.passwordToken.findFirst({
      where: {
        token,
        purpose: 'PASSWORD_RESET',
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
        message: 'Invalid or expired reset token',
      });
    }

    res.json({
      success: true,
      email: passwordToken.user.email,
    });
  } catch (error) {
    console.error('Validate reset token error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Reset password endpoint
router.post('/reset-password', async (req, res) => {
  try {
    const { token, password, confirmPassword } = req.body as {
      token?: string;
      password?: string;
      confirmPassword?: string;
    };

    if (!token) {
      return res.status(400).json({ success: false, message: 'Token is required' });
    }

    if (!password || !confirmPassword) {
      return res.status(400).json({ success: false, message: 'Password and confirmation are required' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match' });
    }

    // Validate password strength
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long' });
    }

    if (!/[a-z]/.test(password)) {
      return res.status(400).json({ success: false, message: 'Password must contain at least one lowercase letter' });
    }

    if (!/[A-Z]/.test(password)) {
      return res.status(400).json({ success: false, message: 'Password must contain at least one uppercase letter' });
    }

    if (!/[0-9]/.test(password)) {
      return res.status(400).json({ success: false, message: 'Password must contain at least one number' });
    }

    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      return res.status(400).json({ success: false, message: 'Password must contain at least one special character' });
    }

    // Find valid token
    const passwordToken = await prisma.passwordToken.findFirst({
      where: {
        token,
        purpose: 'PASSWORD_RESET',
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
        message: 'Invalid or expired reset token',
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Update user password
    await prisma.user.update({
      where: { id: passwordToken.userId },
      data: {
        password: hashedPassword,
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

    console.log(`[AUTH] Password reset completed for user: ${passwordToken.user.email}`);

    // Generate JWT token for auto-login
    const secret = process.env.JWT_SECRET || 'dev-secret';
    const jwtToken = jwt.sign(
      {
        userId: passwordToken.user.id,
        email: passwordToken.user.email,
        globalRole: passwordToken.user.globalRole,
      },
      secret,
      { expiresIn: '48h' }
    );

    // Return user data and token for auto-login
    res.json({
      success: true,
      message: 'Password reset successful',
      token: jwtToken,
      user: {
        id: passwordToken.user.id,
        email: passwordToken.user.email,
        fullName: passwordToken.user.fullName,
        globalRole: passwordToken.user.globalRole,
        emailVerified: passwordToken.user.emailVerified,
      },
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

export default router;


