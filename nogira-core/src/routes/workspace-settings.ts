import { Router } from 'express';
import prisma from '../prisma.js';
import { authenticateToken, requireSystemAdmin, requireAdminOrSystemAdmin } from '../middleware/auth.js';

const router = Router();

// All routes require authentication but NOT admin access

// Activity Schemes
// GET /api/workspace-settings/activity-schemes - List all schemes (public read)
router.get('/activity-schemes', authenticateToken, async (req, res) => {
  try {
    const schemes = await prisma.activityTypeScheme.findMany({
      include: {
        levels: {
          include: {
            assignments: {
              include: {
                type: true,
              },
              orderBy: { orderIndex: 'asc' },
            },
          },
          orderBy: { level: 'asc' },
        },
        _count: {
          select: { workspaces: true },
        },
      },
      orderBy: { name: 'asc' },
    });
    
    res.json(schemes);
  } catch (error) {
    console.error('Get schemes error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// GET /api/workspace-settings/activity-schemes/:id - Get scheme details (public read)
router.get('/activity-schemes/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const scheme = await prisma.activityTypeScheme.findUnique({
      where: { id },
      include: {
        levels: {
          include: {
            assignments: {
              include: {
                type: true,
              },
              orderBy: { orderIndex: 'asc' },
            },
          },
          orderBy: { level: 'asc' },
        },
      },
    });

    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }
    
    res.json(scheme);
  } catch (error) {
    console.error('Get scheme error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Screen Schemes
// GET /api/workspace-settings/screen-schemes - List all schemes (public read)
router.get('/screen-schemes', authenticateToken, async (req, res) => {
  try {
    const schemes = await prisma.screenScheme.findMany({
      include: {
        activityTypeScheme: {
          select: {
            id: true,
            name: true,
          },
        },
        fieldScheme: {
          select: {
            id: true,
            name: true,
          },
        },
        assignments: {
          include: {
            activityType: {
              select: {
                id: true,
                key: true,
                name: true,
                icon: true,
                color: true,
              },
            },
            screen: {
              select: {
                id: true,
                name: true,
                screenType: true,
              },
            },
          },
        },
        _count: {
          select: {
            Workspace: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.json(schemes);
  } catch (error) {
    console.error('Failed to fetch screen schemes:', error);
    res.status(500).json({ error: 'Failed to fetch screen schemes' });
  }
});

// GET /api/workspace-settings/screen-schemes/:id - Get scheme details (public read)
router.get('/screen-schemes/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const scheme = await prisma.screenScheme.findUnique({
      where: { id },
      include: {
        activityTypeScheme: true,
        fieldScheme: true,
        assignments: {
          include: {
            activityType: true,
            screen: {
              include: {
                fields: {
                  include: {
                    field: true,
                  },
                  orderBy: { orderIndex: 'asc' },
                },
              },
            },
          },
        },
      },
    });

    if (!scheme) {
      return res.status(404).json({ error: 'Screen scheme not found' });
    }

    res.json(scheme);
  } catch (error) {
    console.error('Failed to fetch screen scheme:', error);
    res.status(500).json({ error: 'Failed to fetch screen scheme' });
  }
});

// Field Schemes
// GET /api/workspace-settings/field-schemes - List all schemes (public read)
router.get('/field-schemes', authenticateToken, async (req, res) => {
  try {
    const schemes = await prisma.fieldScheme.findMany({
      include: {
        fields: {
          include: {
            field: {
              select: {
                id: true,
                key: true,
                name: true,
                type: true,
                isSystem: true,
              },
            },
          },
          orderBy: { orderIndex: 'asc' },
        },
        _count: {
          select: {
            screenSchemes: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.json(schemes);
  } catch (error) {
    console.error('Failed to fetch field schemes:', error);
    res.status(500).json({ error: 'Failed to fetch field schemes' });
  }
});

// GET /api/workspace-settings/field-schemes/:id - Get scheme details (public read)
router.get('/field-schemes/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const scheme = await prisma.fieldScheme.findUnique({
      where: { id },
      include: {
        fields: {
          include: {
            field: true,
          },
          orderBy: { orderIndex: 'asc' },
        },
      },
    });

    if (!scheme) {
      return res.status(404).json({ error: 'Field scheme not found' });
    }

    res.json(scheme);
  } catch (error) {
    console.error('Failed to fetch field scheme:', error);
    res.status(500).json({ error: 'Failed to fetch field scheme' });
  }
});

// Activity Flow Schemas
// GET /api/workspace-settings/activity-flow-schemas - List all schemas (public read)
router.get('/activity-flow-schemas', authenticateToken, async (req, res) => {
  try {
    const schemas = await prisma.activityFlowSchema.findMany({
      include: {
        activityTypeScheme: {
          select: {
            id: true,
            name: true,
          },
        },
        assignments: {
          include: {
            activityType: {
              select: {
                id: true,
                key: true,
                name: true,
                icon: true,
                color: true,
              },
            },
            flow: {
              select: {
                id: true,
                name: true,
                latestPublishedVersionNumber: true,
              },
            },
          },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    res.json(schemas);
  } catch (error) {
    console.error('Failed to fetch flow schemas:', error);
    res.status(500).json({ error: 'Failed to fetch flow schemas' });
  }
});

// Fields
// GET /api/workspace-settings/fields - List all fields (public read)
router.get('/fields', authenticateToken, async (req, res) => {
  try {
    const { type, isSystem, isActive } = req.query;

    const where: any = {};
    if (type) where.type = type;
    if (isSystem !== undefined) where.isSystem = isSystem === 'true';

    const fields = await prisma.fieldDefinition.findMany({
      where,
      include: {
        options: {
          orderBy: { orderIndex: 'asc' },
        },
        _count: {
          select: {
            values: true,
          },
        },
      },
      orderBy: [
        { isSystem: 'desc' }, // System fields first
        { name: 'asc' },
      ],
    });

    res.json(fields);
  } catch (error) {
    console.error('Failed to fetch fields:', error);
    res.status(500).json({ error: 'Failed to fetch fields' });
  }
});

// GET /api/workspace-settings/fields/:id - Get field details (public read)
router.get('/fields/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const field = await prisma.fieldDefinition.findUnique({
      where: { id },
      include: {
        options: {
          orderBy: { orderIndex: 'asc' },
        },
      },
    });

    if (!field) {
      return res.status(404).json({ error: 'Field not found' });
    }

    res.json(field);
  } catch (error) {
    console.error('Failed to fetch field:', error);
    res.status(500).json({ error: 'Failed to fetch field' });
  }
});

// Screens
// GET /api/workspace-settings/screens - List all screens (public read)
router.get('/screens', authenticateToken, async (req, res) => {
  try {
    const { screenType } = req.query;

    const where: any = {};
    if (screenType) where.screenType = screenType;

    const screens = await prisma.screen.findMany({
      where,
      include: {
        fields: {
          include: {
            field: true,
          },
          orderBy: { orderIndex: 'asc' },
        },
        _count: {
          select: {
            assignments: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    res.json(screens);
  } catch (error) {
    console.error('Failed to fetch screens:', error);
    res.status(500).json({ error: 'Failed to fetch screens' });
  }
});

// GET /api/workspace-settings/screens/:id - Get screen details (public read)
router.get('/screens/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const screen = await prisma.screen.findUnique({
      where: { id },
      include: {
        fields: {
          include: {
            field: true,
          },
          orderBy: { orderIndex: 'asc' },
        },
      },
    });

    if (!screen) {
      return res.status(404).json({ error: 'Screen not found' });
    }

    res.json(screen);
  } catch (error) {
    console.error('Failed to fetch screen:', error);
    res.status(500).json({ error: 'Failed to fetch screen' });
  }
});

// Activity Statuses
// GET /api/workspace-settings/activity-statuses - List all statuses (public read)
router.get('/activity-statuses', authenticateToken, async (req, res) => {
  try {
    const statuses = await prisma.activityStatus.findMany({
      orderBy: { createdAt: 'asc' },
    });
    
    res.json(statuses);
  } catch (error) {
    console.error('Get statuses error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// ===========================================
// WRITE OPERATIONS (Admin Only)
// ===========================================

// Activity Schemes - Write Operations
// POST /api/workspace-settings/activity-schemes - Create activity scheme (admin only)
router.post('/activity-schemes', authenticateToken, requireAdminOrSystemAdmin, async (req, res) => {
  try {
    const { name, description, maxLevels, isDefault } = req.body as {
      name?: string;
      description?: string;
      maxLevels?: number;
      isDefault?: boolean;
    };

    if (!name) {
      return res.status(400).json({ success: false, message: 'Name is required' });
    }

    const levels = maxLevels && maxLevels >= 1 && maxLevels <= 5 ? maxLevels : 4;

    const scheme = await prisma.activityTypeScheme.create({
      data: {
        name,
        description: description || null,
        maxLevels: levels,
        isDefault: isDefault || false,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Scheme created',
      scheme,
    });
  } catch (error) {
    console.error('Create scheme error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PATCH /api/workspace-settings/activity-schemes/:id - Update activity scheme (admin only)
router.patch('/activity-schemes/:id', authenticateToken, requireAdminOrSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, maxLevels, isDefault } = req.body;

    const updateData: any = {};
    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (maxLevels !== undefined) {
      const levels = maxLevels >= 1 && maxLevels <= 5 ? maxLevels : 4;
      updateData.maxLevels = levels;
    }
    if (isDefault !== undefined) updateData.isDefault = isDefault;

    const scheme = await prisma.activityTypeScheme.update({
      where: { id },
      data: updateData,
    });

    res.json({
      success: true,
      message: 'Scheme updated',
      scheme,
    });
  } catch (error) {
    console.error('Update scheme error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// PUT /api/workspace-settings/activity-schemes/:id/levels - Update scheme levels (admin only)
router.put('/activity-schemes/:id/levels', authenticateToken, requireAdminOrSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { levels } = req.body as {
      levels?: Array<{
        level: number;
        typeIds: string[];
      }>;
    };

    if (!levels) {
      return res.status(400).json({ success: false, message: 'Levels array is required' });
    }

    // Delete existing levels and assignments for this scheme
    await prisma.activityTypeSchemeLevel.deleteMany({
      where: { schemeId: id },
    });

    // Create new levels and assignments
    for (const levelData of levels) {
      // Create level
      const schemeLevel = await prisma.activityTypeSchemeLevel.create({
        data: {
          schemeId: id,
          level: levelData.level,
        },
      });

      // Create assignments for this level
      for (let i = 0; i < levelData.typeIds.length; i++) {
        await prisma.activityTypeSchemeAssignment.create({
          data: {
            schemeLevelId: schemeLevel.id,
            typeId: levelData.typeIds[i],
            orderIndex: i,
          },
        });
      }
    }

    res.json({
      success: true,
      message: 'Scheme levels updated',
    });
  } catch (error) {
    console.error('Update scheme levels error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// DELETE /api/workspace-settings/activity-schemes/:id - Delete activity scheme (admin only)
router.delete('/activity-schemes/:id', authenticateToken, requireAdminOrSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if scheme is assigned to any workspaces
    const workspaceCount = await prisma.workspace.count({
      where: { activityTypeSchemeId: id },
    });

    if (workspaceCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete scheme - it's assigned to ${workspaceCount} workspace(s)`,
      });
    }

    await prisma.activityTypeScheme.delete({
      where: { id },
    });

    res.json({
      success: true,
      message: 'Scheme deleted',
    });
  } catch (error) {
    console.error('Delete scheme error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

export default router;

