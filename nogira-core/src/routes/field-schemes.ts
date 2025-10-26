import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, requireSystemAdmin } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

// GET /api/field-schemes - List all field schemes
router.get('/', async (req, res) => {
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

// GET /api/field-schemes/:id - Get single scheme with fields
router.get('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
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

// POST /api/field-schemes - Create field scheme
router.post('/', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const scheme = await prisma.fieldScheme.create({
      data: {
        name,
        description,
      },
    });

    res.status(201).json(scheme);
  } catch (error: any) {
    console.error('Failed to create field scheme:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Field scheme with this name already exists' });
    } else {
      res.status(500).json({ error: 'Failed to create field scheme' });
    }
  }
});

// PUT /api/field-schemes/:id - Update scheme metadata
router.put('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    const existing = await prisma.fieldScheme.findUnique({
      where: { id },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Field scheme not found' });
    }

    const scheme = await prisma.fieldScheme.update({
      where: { id },
      data: {
        name: name || existing.name,
        description: description !== undefined ? description : existing.description,
      },
    });

    res.json(scheme);
  } catch (error: any) {
    console.error('Failed to update field scheme:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Field scheme with this name already exists' });
    } else {
      res.status(500).json({ error: 'Failed to update field scheme' });
    }
  }
});

// PUT /api/field-schemes/:id/fields - Replace scheme fields
router.put('/:id/fields', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { fields } = req.body; // Array of { fieldId, required, hidden, orderIndex }

    if (!Array.isArray(fields)) {
      return res.status(400).json({ error: 'Fields array is required' });
    }

    // Get all system fields
    const systemFields = await prisma.fieldDefinition.findMany({
      where: { isSystem: true },
    });

    // Ensure all system fields are included
    const systemFieldIds = systemFields.map(f => f.id);
    const providedFieldIds = fields.map((f: any) => f.fieldId);
    const missingSystemFields = systemFieldIds.filter(id => !providedFieldIds.includes(id));

    if (missingSystemFields.length > 0) {
      return res.status(400).json({ 
        error: 'All system fields must be included in the scheme',
      });
    }

    // Update scheme fields in transaction
    const scheme = await prisma.$transaction(async (tx: any) => {
      // Delete old field assignments
      await tx.fieldSchemeField.deleteMany({
        where: { fieldSchemeId: id },
      });

      // Create new assignments
      await tx.fieldSchemeField.createMany({
        data: fields.map((f: any) => ({
          fieldSchemeId: id,
          fieldId: f.fieldId,
          required: f.required || false,
          hidden: f.hidden || false,
          orderIndex: f.orderIndex || 0,
        })),
      });

      // Return updated scheme
      return tx.fieldScheme.findUnique({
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

    res.json(scheme);
  } catch (error) {
    console.error('Failed to update scheme fields:', error);
    res.status(500).json({ error: 'Failed to update scheme fields' });
  }
});

// DELETE /api/field-schemes/:id - Delete scheme
router.delete('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const scheme = await prisma.fieldScheme.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            screenSchemes: true,
          },
        },
      },
    });

    if (!scheme) {
      return res.status(404).json({ error: 'Field scheme not found' });
    }

    const isUsed = scheme._count.screenSchemes > 0;

    if (isUsed) {
      return res.status(400).json({
        error: `Cannot delete field scheme. It is used in ${scheme._count.screenSchemes} screen scheme(s).`,
      });
    }

    await prisma.fieldScheme.delete({
      where: { id },
    });

    res.status(204).send();
  } catch (error) {
    console.error('Failed to delete field scheme:', error);
    res.status(500).json({ error: 'Failed to delete field scheme' });
  }
});

export default router;

