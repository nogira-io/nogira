import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, requireSystemAdmin } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

// Field Type to UI Hint validation mapping
const VALID_UI_HINTS: Record<string, string[]> = {
  TEXT: ['INPUT', 'EMAIL', 'PHONE'],
  TEXTAREA: ['TEXTAREA', 'CODE'],
  MARKDOWN: ['MARKDOWN', 'RICH_TEXT'],
  NUMBER: ['INPUT', 'SLIDER', 'STEPPER'],
  TOGGLE: ['CHECKBOX', 'TOGGLE', 'YES_NO_BUTTONS'],
  DATE: ['DATE_PICKER', 'CALENDAR'],
  DATETIME: ['DATETIME_PICKER'],
  SINGLE_SELECT: ['DROPDOWN', 'RADIO', 'BUTTON_GROUP'],
  MULTI_SELECT: ['DROPDOWN', 'CHECKBOXES', 'TAGS'],
  USER_SINGLE: ['USER_PICKER', 'DROPDOWN'],
  USER_MULTI: ['USER_PICKER', 'TAGS'],
  URL: ['INPUT', 'LINK_PREVIEW'],
};

function validateTypeHintCombination(type: string, uiHint: string): boolean {
  const validHints = VALID_UI_HINTS[type];
  if (!validHints) {
    return false; // Unknown type
  }
  return validHints.includes(uiHint);
}

// GET /api/fields - List all fields
router.get('/', async (req, res) => {
  try {
    const { type, isSystem, isActive } = req.query;

    const where: any = {};
    if (type) where.type = type;
    if (isSystem !== undefined) where.isSystem = isSystem === 'true';
    // isActive filter via settings JSON (later if needed)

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

// GET /api/fields/:id - Get single field
router.get('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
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

// POST /api/fields - Create field
router.post('/', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { name, key, type, uiHint, settings } = req.body;

    if (!name || !type || !uiHint) {
      return res.status(400).json({ error: 'Name, type, and uiHint are required' });
    }

    // Validate type and uiHint combination
    if (!validateTypeHintCombination(type, uiHint)) {
      return res.status(400).json({ 
        error: `Invalid UI Hint '${uiHint}' for Field Type '${type}'. Valid options: ${VALID_UI_HINTS[type]?.join(', ') || 'none'}` 
      });
    }

    // Auto-generate key from name if not provided
    let fieldKey = key;
    if (!fieldKey) {
      const sanitized = name.toUpperCase().replace(/[^A-Z0-9]/g, '_');
      fieldKey = `CF_${sanitized}`;
    }

    // Validate CF_ prefix for custom fields
    if (!fieldKey.startsWith('CF_') && !fieldKey.startsWith('CUSTOM_')) {
      return res.status(400).json({ error: 'Custom field keys must start with CF_' });
    }

    const field = await prisma.fieldDefinition.create({
      data: {
        key: fieldKey,
        name,
        type,
        uiHint,
        settings: settings || {},
        isSystem: false,
        isEditable: true,
      },
      include: {
        options: true,
      },
    });

    res.status(201).json(field);
  } catch (error: any) {
    console.error('Failed to create field:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Field with this key already exists' });
    } else {
      res.status(500).json({ error: 'Failed to create field' });
    }
  }
});

// PUT /api/fields/:id - Update field
router.put('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, key, type, uiHint, settings } = req.body;

    const existing = await prisma.fieldDefinition.findUnique({
      where: { id },
      include: {
        _count: {
          select: { values: true },
        },
      },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Field not found' });
    }

    // System fields: can't edit key or type
    if (existing.isSystem) {
      return res.status(400).json({ error: 'System fields cannot be modified' });
    }

    // Custom fields: can edit suffix but must keep CF_ prefix
    let updatedKey = existing.key;
    if (key && key !== existing.key) {
      if (!key.startsWith('CF_')) {
        return res.status(400).json({ error: 'Custom field keys must start with CF_' });
      }
      updatedKey = key;
    }

    // If field is used, can't change type
    if (type && type !== existing.type && existing._count.values > 0) {
      return res.status(400).json({ error: 'Cannot change type of field that is already used' });
    }

    // Validate type and uiHint combination
    const finalType = type || existing.type;
    const finalUiHint = uiHint || existing.uiHint;
    if (!validateTypeHintCombination(finalType, finalUiHint)) {
      return res.status(400).json({ 
        error: `Invalid UI Hint '${finalUiHint}' for Field Type '${finalType}'. Valid options: ${VALID_UI_HINTS[finalType]?.join(', ') || 'none'}` 
      });
    }

    const field = await prisma.fieldDefinition.update({
      where: { id },
      data: {
        name: name || existing.name,
        key: updatedKey,
        type: type || existing.type,
        uiHint: uiHint || existing.uiHint,
        settings: settings !== undefined ? settings : existing.settings,
      },
      include: {
        options: true,
      },
    });

    res.json(field);
  } catch (error: any) {
    console.error('Failed to update field:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Field with this key already exists' });
    } else {
      res.status(500).json({ error: 'Failed to update field' });
    }
  }
});

// DELETE /api/fields/:id - Delete or deactivate field
router.delete('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const field = await prisma.fieldDefinition.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            values: true,
            schemeFields: true,
            screenFields: true,
          },
        },
      },
    });

    if (!field) {
      return res.status(404).json({ error: 'Field not found' });
    }

    if (field.isSystem) {
      return res.status(400).json({ error: 'System fields cannot be deleted' });
    }

    // Check if field is used
    const isUsed = field._count.values > 0 || 
                   field._count.schemeFields > 0 || 
                   field._count.screenFields > 0;

    if (isUsed) {
      return res.status(400).json({ 
        error: `Cannot delete field. It is used in ${field._count.values} activities, ${field._count.schemeFields} field schemes, and ${field._count.screenFields} screens.`,
      });
    }

    // Delete field (and cascade delete options)
    await prisma.fieldDefinition.delete({
      where: { id },
    });

    res.status(204).send();
  } catch (error) {
    console.error('Failed to delete field:', error);
    res.status(500).json({ error: 'Failed to delete field' });
  }
});

// PATCH /api/fields/:id/deactivate - Deactivate field
router.patch('/:id/deactivate', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const field = await prisma.fieldDefinition.findUnique({
      where: { id },
    });

    if (!field) {
      return res.status(404).json({ error: 'Field not found' });
    }

    if (field.isSystem) {
      return res.status(400).json({ error: 'System fields cannot be deactivated' });
    }

    // Set isActive=false in settings
    const currentSettings = (field.settings as any) || {};
    const updated = await prisma.fieldDefinition.update({
      where: { id },
      data: {
        settings: { ...currentSettings, isActive: false },
      },
    });

    res.json(updated);
  } catch (error) {
    console.error('Failed to deactivate field:', error);
    res.status(500).json({ error: 'Failed to deactivate field' });
  }
});

// PATCH /api/fields/:id/activate - Activate field
router.patch('/:id/activate', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const field = await prisma.fieldDefinition.findUnique({
      where: { id },
    });

    if (!field) {
      return res.status(404).json({ error: 'Field not found' });
    }

    // Set isActive=true in settings
    const currentSettings = (field.settings as any) || {};
    const updated = await prisma.fieldDefinition.update({
      where: { id },
      data: {
        settings: { ...currentSettings, isActive: true },
      },
    });

    res.json(updated);
  } catch (error) {
    console.error('Failed to activate field:', error);
    res.status(500).json({ error: 'Failed to activate field' });
  }
});

export default router;

