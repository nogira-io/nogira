import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, requireSystemAdmin } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

// GET /api/screens - List all screens
router.get('/', async (req, res) => {
  try {
    const { screenType } = req.query;

    const where: any = {};
    if (screenType) where.screenType = screenType;

    const screens = await prisma.screen.findMany({
      where,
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
            assignments: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.json(screens);
  } catch (error) {
    console.error('Failed to fetch screens:', error);
    res.status(500).json({ error: 'Failed to fetch screens' });
  }
});

// GET /api/screens/:id - Get single screen
router.get('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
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

// POST /api/screens - Create screen
router.post('/', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { name, screenType, description } = req.body;

    if (!name || !screenType) {
      return res.status(400).json({ error: 'Name and screenType are required' });
    }

    // Get system fields
    const systemFields = await prisma.fieldDefinition.findMany({
      where: { isSystem: true },
    });

    // Create screen with auto-added system fields for STANDARD type
    const screen = await prisma.screen.create({
      data: {
        name,
        screenType,
        description,
        fields: screenType === 'STANDARD' ? {
          create: systemFields.map((field, index) => ({
            fieldId: field.id,
            orderIndex: index,
            required: field.key === 'SUMMARY', // Summary is always required
            isLocked: true, // System fields locked on STANDARD
          })),
        } : undefined,
      },
      include: {
        fields: {
          include: {
            field: true,
          },
          orderBy: { orderIndex: 'asc' },
        },
      },
    });

    res.status(201).json(screen);
  } catch (error: any) {
    console.error('Failed to create screen:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Screen with this name already exists' });
    } else {
      res.status(500).json({ error: 'Failed to create screen' });
    }
  }
});

// PUT /api/screens/:id - Update screen metadata
router.put('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    const existing = await prisma.screen.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Screen not found' });
    }

    const screen = await prisma.screen.update({
      where: { id },
      data: {
        name: name || existing.name,
        description: description !== undefined ? description : existing.description,
      },
    });

    res.json(screen);
  } catch (error: any) {
    console.error('Failed to update screen:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Screen with this name already exists' });
    } else {
      res.status(500).json({ error: 'Failed to update screen' });
    }
  }
});

// PUT /api/screens/:id/fields - Replace screen fields
router.put('/:id/fields', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { fields } = req.body; // Array of { fieldId, orderIndex, required, isLocked }

    if (!Array.isArray(fields)) {
      return res.status(400).json({ error: 'Fields array is required' });
    }

    const screen = await prisma.screen.findUnique({
      where: { id },
      include: {
        fields: {
          where: { isLocked: true },
        },
      },
    });

    if (!screen) {
      return res.status(404).json({ error: 'Screen not found' });
    }

    // For STANDARD screens, ensure locked fields are included
    if (screen.screenType === 'STANDARD') {
      const lockedFieldIds = screen.fields.map(f => f.fieldId);
      const providedFieldIds = fields.map((f: any) => f.fieldId);
      const missingLockedFields = lockedFieldIds.filter(id => !providedFieldIds.includes(id));

      if (missingLockedFields.length > 0) {
        return res.status(400).json({
          error: 'Locked system fields cannot be removed from STANDARD screens',
        });
      }
    }

    // Update fields in transaction
    const updated = await prisma.$transaction(async (tx: any) => {
      // Delete non-locked fields
      await tx.screenField.deleteMany({
        where: {
          screenId: id,
          isLocked: false,
        },
      });

      // Upsert all fields
      for (const field of fields) {
        await tx.screenField.upsert({
          where: {
            screenId_fieldId: {
              screenId: id,
              fieldId: field.fieldId,
            },
          },
          update: {
            orderIndex: field.orderIndex || 0,
            required: field.required || false,
          },
          create: {
            screenId: id,
            fieldId: field.fieldId,
            orderIndex: field.orderIndex || 0,
            required: field.required || false,
            isLocked: field.isLocked || false,
          },
        });
      }

      return tx.screen.findUnique({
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
    });

    res.json(updated);
  } catch (error) {
    console.error('Failed to update screen fields:', error);
    res.status(500).json({ error: 'Failed to update screen fields' });
  }
});

// DELETE /api/screens/:id - Delete screen
router.delete('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const screen = await prisma.screen.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            assignments: true,
          },
        },
      },
    });

    if (!screen) {
      return res.status(404).json({ error: 'Screen not found' });
    }

    if (screen._count.assignments > 0) {
      return res.status(400).json({
        error: `Cannot delete screen. It is used in ${screen._count.assignments} screen scheme(s).`,
      });
    }

    await prisma.screen.delete({
      where: { id },
    });

    res.status(204).send();
  } catch (error) {
    console.error('Failed to delete screen:', error);
    res.status(500).json({ error: 'Failed to delete screen' });
  }
});

// PUT /api/screens/:id/fields/:fieldId/layout-settings - Update layout settings for a screen field
router.put('/:id/fields/:fieldId/layout-settings', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id, fieldId } = req.params;
    const { creationDefaultValue, creationRequiredTo, creationHideTo, viewHideTo, viewEditableBy } = req.body;

    // Verify screen field exists
    const screenField = await prisma.screenField.findFirst({
      where: {
        screenId: id,
        fieldId: fieldId,
      },
    });

    if (!screenField) {
      return res.status(404).json({ error: 'Screen field not found' });
    }

    // Upsert layout settings
    const layoutSettings = await prisma.screenFieldLayoutSettings.upsert({
      where: { screenFieldId: screenField.id },
      update: {
        creationDefaultValue,
        creationRequiredTo,
        creationHideTo,
        viewHideTo,
        viewEditableBy,
      },
      create: {
        screenFieldId: screenField.id,
        creationDefaultValue,
        creationRequiredTo,
        creationHideTo,
        viewHideTo,
        viewEditableBy,
      },
    });

    res.json(layoutSettings);
  } catch (error) {
    console.error('Failed to update layout settings:', error);
    res.status(500).json({ error: 'Failed to update layout settings' });
  }
});

// GET /api/screens/:id/fields/:fieldId/layout-settings - Get layout settings for a screen field
router.get('/:id/fields/:fieldId/layout-settings', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id, fieldId } = req.params;

    // Find screen field
    const screenField = await prisma.screenField.findFirst({
      where: {
        screenId: id,
        fieldId: fieldId,
      },
      include: {
        layoutSettings: true,
      },
    });

    if (!screenField) {
      return res.status(404).json({ error: 'Screen field not found' });
    }

    res.json(screenField.layoutSettings || {
      creationDefaultValue: null,
      creationRequiredTo: 'None',
      creationHideTo: 'None',
      viewHideTo: 'None',
      viewEditableBy: 'All',
    });
  } catch (error) {
    console.error('Failed to get layout settings:', error);
    res.status(500).json({ error: 'Failed to get layout settings' });
  }
});

export default router;

