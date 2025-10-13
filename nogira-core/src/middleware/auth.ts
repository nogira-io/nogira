import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// JWT Authentication Middleware
export const authenticateToken = async (req: any, res: any, next: any) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ 
        success: false,
        error: 'Access token required' 
      });
    }

    // Verify JWT token (must match login secret)
    const secret = process.env.JWT_SECRET || 'dev-secret';
    
    try {
      const decoded = jwt.verify(token, secret) as any;
      
      // Look up user in database to ensure they still exist
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: {
          id: true,
          email: true,
          globalRole: true,
          emailVerified: true,
          fullName: true,
        },
      });

      if (!user) {
        return res.status(403).json({ 
          success: false,
          error: 'User not found' 
        });
      }

      // Attach user to request object
      req.user = {
        userId: user.id,
        email: user.email,
        globalRole: user.globalRole,
        emailVerified: user.emailVerified,
        fullName: user.fullName,
      };

      next();
    } catch (err: any) {
      console.log('❌ JWT verification failed:', err.message);
      return res.status(403).json({ 
        success: false,
        error: 'Invalid or expired token' 
      });
    }

  } catch (error) {
    console.error('❌ Authentication error:', error);
    res.status(500).json({
      success: false,
      error: 'Authentication failed'
    });
  }
};

// Require System Admin Role
export const requireSystemAdmin = (req: any, res: any, next: any) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required'
    });
  }

  if (req.user.globalRole !== 'SYSTEM_ADMIN') {
    return res.status(403).json({
      success: false,
      error: 'System Administrator access required'
    });
  }

  next();
};

// Require Workspace Access (for future - not implementing full logic yet)
export const requireWorkspaceAccess = (accessLevel: 'read' | 'write') => {
  return async (req: any, res: any, next: any) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
    }

    // System Admin has god mode (access to everything)
    if (req.user.globalRole === 'SYSTEM_ADMIN') {
      return next();
    }

    // For now, allow all authenticated users
    // TODO: Check WorkspaceMembership when implementing granular permissions
    next();
  };
};

