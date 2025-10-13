import { Router } from 'express';
import prisma from '../prisma.js';
import { authenticateToken, requireSystemAdmin } from '../middleware/auth.js';

const router = Router();

// Get all schemes (System Admin only)
router.get('/', authenticateToken, requireSystemAdmin, async (req, res) => {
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

// Get scheme by ID with full hierarchy
router.get('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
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

// Create scheme
router.post('/', authenticateToken, requireSystemAdmin, async (req, res) => {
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

// Update scheme
router.patch('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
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

// Update scheme levels and assignments
router.put('/:id/levels', authenticateToken, requireSystemAdmin, async (req, res) => {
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

// Delete scheme
router.delete('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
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

