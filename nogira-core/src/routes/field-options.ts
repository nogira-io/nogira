import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, requireSystemAdmin } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

// GET /api/fields/:fieldId/options - Get all options for a field
router.get('/:fieldId/options', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { fieldId } = req.params;

    const options = await prisma.fieldOption.findMany({
      where: { fieldId },
      orderBy: { orderIndex: 'asc' },
    });

    res.json(options);
  } catch (error) {
    console.error('Failed to fetch field options:', error);
    res.status(500).json({ error: 'Failed to fetch field options' });
  }
});

// POST /api/fields/:fieldId/options - Create option
router.post('/:fieldId/options', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { fieldId } = req.params;
    const { label, color } = req.body;

    if (!label) {
      return res.status(400).json({ error: 'Label is required' });
    }

    // Auto-generate key from label
    const key = label.toUpperCase().replace(/[^A-Z0-9]/g, '_');

    // Get next orderIndex
    const maxOrder = await prisma.fieldOption.aggregate({
      where: { fieldId },
      _max: { orderIndex: true },
    });
    const nextOrder = (maxOrder._max.orderIndex || -1) + 1;

    const option = await prisma.fieldOption.create({
      data: {
        fieldId,
        key,
        label,
        color,
        orderIndex: nextOrder,
      },
    });

    res.status(201).json(option);
  } catch (error: any) {
    console.error('Failed to create option:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Option with this key already exists for this field' });
    } else {
      res.status(500).json({ error: 'Failed to create option' });
    }
  }
});

// PUT /api/field-options/:optionId - Update option
router.put('/:optionId', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { optionId } = req.params;
    const { label, color } = req.body;

    const existing = await prisma.fieldOption.findUnique({
      where: { id: optionId },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Option not found' });
    }

    const option = await prisma.fieldOption.update({
      where: { id: optionId },
      data: {
        label: label || existing.label,
        color: color !== undefined ? color : existing.color,
      },
    });

    res.json(option);
  } catch (error) {
    console.error('Failed to update option:', error);
    res.status(500).json({ error: 'Failed to update option' });
  }
});

// DELETE /api/field-options/:optionId - Delete option
router.delete('/:optionId', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { optionId } = req.params;

    const option = await prisma.fieldOption.findUnique({
      where: { id: optionId },
      include: {
        _count: {
          select: {
            fieldValues: true,
            multiOptionValues: true,
          },
        },
      },
    });

    if (!option) {
      return res.status(404).json({ error: 'Option not found' });
    }

    const isUsed = option._count.fieldValues > 0 || option._count.multiOptionValues > 0;

    if (isUsed) {
      return res.status(400).json({
        error: `Cannot delete option. It is used in ${option._count.fieldValues + option._count.multiOptionValues} field values.`,
      });
    }

    await prisma.fieldOption.delete({
      where: { id: optionId },
    });

    res.status(204).send();
  } catch (error) {
    console.error('Failed to delete option:', error);
    res.status(500).json({ error: 'Failed to delete option' });
  }
});

// PUT /api/fields/:fieldId/options/reorder - Reorder options
router.put('/:fieldId/options/reorder', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { fieldId } = req.params;
    const { options } = req.body; // Array of { optionId, orderIndex }

    if (!Array.isArray(options)) {
      return res.status(400).json({ error: 'Options array is required' });
    }

    // Update all options in transaction
    await prisma.$transaction(
      options.map((opt: any) =>
        prisma.fieldOption.update({
          where: { id: opt.optionId },
          data: { orderIndex: opt.orderIndex },
        })
      )
    );

    // Return updated options
    const updated = await prisma.fieldOption.findMany({
      where: { fieldId },
      orderBy: { orderIndex: 'asc' },
    });

    res.json(updated);
  } catch (error) {
    console.error('Failed to reorder options:', error);
    res.status(500).json({ error: 'Failed to reorder options' });
  }
});

export default router;

