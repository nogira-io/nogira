import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, requireSystemAdmin } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

// GET /api/screen-schemes - List all schemes
router.get('/', async (req, res) => {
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

// GET /api/screen-schemes/:id - Get single scheme
router.get('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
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

// POST /api/screen-schemes - Create scheme
router.post('/', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { name, description, activityTypeSchemeId, fieldSchemeId } = req.body;

    if (!name || !activityTypeSchemeId || !fieldSchemeId) {
      return res.status(400).json({ 
        error: 'Name, activityTypeSchemeId, and fieldSchemeId are required',
      });
    }

    const scheme = await prisma.screenScheme.create({
      data: {
        name,
        description,
        activityTypeSchemeId,
        fieldSchemeId,
      },
      include: {
        activityTypeScheme: true,
        fieldScheme: true,
      },
    });

    res.status(201).json(scheme);
  } catch (error: any) {
    console.error('Failed to create screen scheme:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Screen scheme with this name already exists' });
    } else {
      res.status(500).json({ error: 'Failed to create screen scheme' });
    }
  }
});

// PUT /api/screen-schemes/:id - Update scheme metadata
router.put('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, activityTypeSchemeId, fieldSchemeId } = req.body;

    const existing = await prisma.screenScheme.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Screen scheme not found' });
    }

    // If changing schemes, delete assignments
    if ((activityTypeSchemeId && activityTypeSchemeId !== existing.activityTypeSchemeId) ||
        (fieldSchemeId && fieldSchemeId !== existing.fieldSchemeId)) {
      await prisma.screenAssignment.deleteMany({
        where: { screenSchemeId: id },
      });
    }

    const scheme = await prisma.screenScheme.update({
      where: { id },
      data: {
        name: name || existing.name,
        description: description !== undefined ? description : existing.description,
        activityTypeSchemeId: activityTypeSchemeId || existing.activityTypeSchemeId,
        fieldSchemeId: fieldSchemeId || existing.fieldSchemeId,
      },
    });

    res.json(scheme);
  } catch (error: any) {
    console.error('Failed to update screen scheme:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Screen scheme with this name already exists' });
    } else {
      res.status(500).json({ error: 'Failed to update screen scheme' });
    }
  }
});

// PUT /api/screen-schemes/:id/assignments - Update assignments
router.put('/:id/assignments', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { assignments } = req.body; // Array of { activityTypeId, screenId }

    if (!Array.isArray(assignments)) {
      return res.status(400).json({ error: 'Assignments array is required' });
    }

    // Validate all screens are STANDARD type
    const screenIds = assignments.map((a: any) => a.screenId);
    const screens = await prisma.screen.findMany({
      where: { id: { in: screenIds } },
    });

    const invalidScreens = screens.filter(s => s.screenType !== 'STANDARD');
    if (invalidScreens.length > 0) {
      return res.status(400).json({
        error: 'Screen schemes can only use STANDARD screens',
      });
    }

    const scheme = await prisma.$transaction(async (tx: any) => {
      // Delete old assignments
      await tx.screenAssignment.deleteMany({
        where: { screenSchemeId: id },
      });

      // Create new assignments
      if (assignments.length > 0) {
        await tx.screenAssignment.createMany({
          data: assignments.map((a: any) => ({
            screenSchemeId: id,
            activityTypeId: a.activityTypeId,
            screenId: a.screenId,
          })),
        });
      }

      // Return updated scheme
      return tx.screenScheme.findUnique({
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
    });

    res.json(scheme);
  } catch (error) {
    console.error('Failed to update assignments:', error);
    res.status(500).json({ error: 'Failed to update assignments' });
  }
});

// GET /api/screen-schemes/:id/available-fields - Get available fields for scheme
router.get('/:id/available-fields', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const scheme = await prisma.screenScheme.findUnique({
      where: { id },
      include: {
        fieldScheme: {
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
                    isEditable: true,
                  },
                },
              },
              orderBy: { orderIndex: 'asc' },
            },
          },
        },
      },
    });

    if (!scheme) {
      return res.status(404).json({ error: 'Screen scheme not found' });
    }

    // Return fields from the scheme's field scheme
    const fields = scheme.fieldScheme.fields.map(f => f.field);
    res.json(fields);
  } catch (error) {
    console.error('Failed to fetch available fields:', error);
    res.status(500).json({ error: 'Failed to fetch available fields' });
  }
});

// DELETE /api/screen-schemes/:id - Delete scheme
router.delete('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const scheme = await prisma.screenScheme.findUnique({
      where: { id },
    });

    if (!scheme) {
      return res.status(404).json({ error: 'Screen scheme not found' });
    }

    // TODO: Check if used by any workspace (when workspace integration is ready)

    await prisma.screenScheme.delete({
      where: { id },
    });

    res.status(204).send();
  } catch (error) {
    console.error('Failed to delete screen scheme:', error);
    res.status(500).json({ error: 'Failed to delete screen scheme' });
  }
});

export default router;

