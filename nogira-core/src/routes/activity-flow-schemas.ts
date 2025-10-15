import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, requireSystemAdmin } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

// GET /api/activity-flow-schemas - List all flow schemas
router.get('/', async (req, res) => {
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
        _count: {
          select: {
            workspaces: true,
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

// GET /api/activity-flow-schemas/:id - Get single flow schema with full details
router.get('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const schema = await prisma.activityFlowSchema.findUnique({
      where: { id },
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
                currentDraftVersionId: true,
                updatedAt: true,
              },
            },
          },
          orderBy: {
            activityType: {
              name: 'asc',
            },
          },
        },
      },
    });

    if (!schema) {
      return res.status(404).json({ error: 'Flow schema not found' });
    }

    res.json(schema);
  } catch (error) {
    console.error('Failed to fetch flow schema:', error);
    res.status(500).json({ error: 'Failed to fetch flow schema' });
  }
});

// POST /api/activity-flow-schemas - Create new flow schema
router.post('/', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { name, activityTypeSchemeId, assignments } = req.body;

    if (!name || !activityTypeSchemeId || !assignments || !Array.isArray(assignments)) {
      return res.status(400).json({ error: 'Invalid request body' });
    }

    // Validate that all assignments have required fields
    for (const assignment of assignments) {
      if (!assignment.activityTypeId || !assignment.flowId) {
        return res.status(400).json({ error: 'Each assignment must have activityTypeId and flowId' });
      }
    }

    // Create schema with assignments in a transaction
    const schema = await prisma.activityFlowSchema.create({
      data: {
        name,
        activityTypeSchemeId,
        assignments: {
          create: assignments.map((a: any) => ({
            activityTypeId: a.activityTypeId,
            flowId: a.flowId,
          })),
        },
      },
      include: {
        activityTypeScheme: {
          select: {
            id: true,
            name: true,
          },
        },
        assignments: {
          include: {
            activityType: true,
            flow: true,
          },
        },
      },
    });

    res.status(201).json(schema);
  } catch (error: any) {
    console.error('Failed to create flow schema:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Flow schema with this name already exists' });
    } else {
      res.status(500).json({ error: 'Failed to create flow schema' });
    }
  }
});

// PATCH /api/activity-flow-schemas/:id - Update flow schema
router.patch('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, activityTypeSchemeId, assignments } = req.body;

    // Check if schema exists
    const existing = await prisma.activityFlowSchema.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Flow schema not found' });
    }

    // Update schema and assignments in a transaction
    const schema = await prisma.$transaction(async (tx: any) => {
      // Delete old assignments
      await tx.activityFlowAssignment.deleteMany({
        where: { flowSchemaId: id },
      });

      // Update schema with new assignments
      return tx.activityFlowSchema.update({
        where: { id },
        data: {
          name: name || existing.name,
          activityTypeSchemeId: activityTypeSchemeId || existing.activityTypeSchemeId,
          assignments: {
            create: assignments?.map((a: any) => ({
              activityTypeId: a.activityTypeId,
              flowId: a.flowId,
            })) || [],
          },
        },
        include: {
          activityTypeScheme: {
            select: {
              id: true,
              name: true,
            },
          },
          assignments: {
            include: {
              activityType: true,
              flow: true,
            },
          },
        },
      });
    });

    res.json(schema);
  } catch (error: any) {
    console.error('Failed to update flow schema:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Flow schema with this name already exists' });
    } else {
      res.status(500).json({ error: 'Failed to update flow schema' });
    }
  }
});

// POST /api/activity-flow-schemas/:id/clone - Clone flow schema
router.post('/:id/clone', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Fetch original schema with assignments
    const original = await prisma.activityFlowSchema.findUnique({
      where: { id },
      include: {
        assignments: true,
      },
    });

    if (!original) {
      return res.status(404).json({ error: 'Flow schema not found' });
    }

    // Create cloned schema with "(copy)" suffix
    const clonedName = `${original.name} (copy)`;

    const cloned = await prisma.activityFlowSchema.create({
      data: {
        name: clonedName,
        activityTypeSchemeId: original.activityTypeSchemeId,
        assignments: {
          create: original.assignments.map((a: any) => ({
            activityTypeId: a.activityTypeId,
            flowId: a.flowId,
          })),
        },
      },
      include: {
        activityTypeScheme: {
          select: {
            id: true,
            name: true,
          },
        },
        assignments: {
          include: {
            activityType: true,
            flow: true,
          },
        },
      },
    });

    res.status(201).json(cloned);
  } catch (error: any) {
    console.error('Failed to clone flow schema:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'A flow schema with this name already exists' });
    } else {
      res.status(500).json({ error: 'Failed to clone flow schema' });
    }
  }
});

// DELETE /api/activity-flow-schemas/:id - Delete flow schema
router.delete('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if schema is in use by any workspace
    const schema = await prisma.activityFlowSchema.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            workspaces: true,
          },
        },
      },
    });

    if (!schema) {
      return res.status(404).json({ error: 'Flow schema not found' });
    }

    if (schema._count.workspaces > 0) {
      return res.status(400).json({
        error: `Cannot delete flow schema. It is used by ${schema._count.workspaces} workspace(s).`,
      });
    }

    // Delete schema (assignments will cascade)
    await prisma.activityFlowSchema.delete({
      where: { id },
    });

    res.status(204).send();
  } catch (error) {
    console.error('Failed to delete flow schema:', error);
    res.status(500).json({ error: 'Failed to delete flow schema' });
  }
});

export default router;

