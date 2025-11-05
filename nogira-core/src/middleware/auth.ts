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

// Require Admin or System Admin
export const requireAdminOrSystemAdmin = (req: any, res: any, next: any) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required'
    });
  }

  if (req.user.globalRole !== 'SYSTEM_ADMIN' && req.user.globalRole !== 'ADMIN') {
    return res.status(403).json({
      success: false,
      error: 'Administrator access required'
    });
  }

  next();
};

// Require Admin read-only or System Admin write access
export const requireAdminReadOnlyOrSystemAdmin = (req: any, res: any, next: any) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required'
    });
  }

  if (req.user.globalRole !== 'SYSTEM_ADMIN' && req.user.globalRole !== 'ADMIN') {
    return res.status(403).json({
      success: false,
      error: 'Administrator access required'
    });
  }

  // Attach read-only flag for ADMIN role
  req.isReadOnly = req.user.globalRole === 'ADMIN';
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

// Require Workspace Admin or System Admin for board operations
export const requireWorkspaceAdminOrSystemAdmin = () => {
  return async (req: any, res: any, next: any) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
    }

    // System Admin has full access
    if (req.user.globalRole === 'SYSTEM_ADMIN') {
      return next();
    }

    // ADMIN role has full access to all workspaces
    if (req.user.globalRole === 'ADMIN') {
      return next();
    }

    // Check workspace membership for WORKSPACE_ADMIN
    const workspaceId = req.body?.workspaceId || req.query?.workspaceId || req.params?.workspaceId;
    
    if (!workspaceId) {
      // If no workspaceId, check from board lookup (for board detail/update/delete)
      if (req.params?.id) {
        const board = await prisma.board.findUnique({
          where: { id: req.params.id },
          select: { workspaceId: true },
        });
        if (board) {
          const membership = await prisma.workspaceMembership.findFirst({
            where: {
              workspaceId: board.workspaceId,
              userId: req.user.userId,
              role: 'ADMIN',
            },
          });
          if (membership) {
            return next();
          }
        }
      }
      return res.status(403).json({
        success: false,
        error: 'Workspace administrator access required'
      });
    }

    const membership = await prisma.workspaceMembership.findFirst({
      where: {
        workspaceId,
        userId: req.user.userId,
        role: 'ADMIN',
      },
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        error: 'Workspace administrator access required'
      });
    }

    next();
  };
};

