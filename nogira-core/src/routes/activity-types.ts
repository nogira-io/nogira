import { Router } from 'express';
import prisma from '../prisma.js';
import { authenticateToken, requireAdminOrSystemAdmin } from '../middleware/auth.js';

const router = Router();

// Get all activity types (Admin or System Admin only)
router.get('/', authenticateToken, requireAdminOrSystemAdmin, async (req, res) => {
  try {
    const types = await prisma.activityType.findMany({
      orderBy: { name: 'asc' },
    });
    
    res.json(types);
  } catch (error) {
    console.error('Get activity types error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Create activity type
router.post('/', authenticateToken, requireAdminOrSystemAdmin, async (req, res) => {
  try {
    const { key, name, description, icon, color } = req.body as {
      key?: string;
      name?: string;
      description?: string;
      icon?: string;
      color?: string;
    };

    if (!key || !name) {
      return res.status(400).json({ success: false, message: 'Key and name are required' });
    }

    // Validate key format (uppercase, letters, numbers, underscores only)
    if (!/^[A-Z0-9_]+$/.test(key)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Key must be uppercase letters, numbers, and underscores only' 
      });
    }

    // Check for duplicate
    const existing = await prisma.activityType.findUnique({
      where: { key },
    });

    if (existing) {
      return res.status(409).json({ success: false, message: 'Activity type with this key already exists' });
    }

    const activityType = await prisma.activityType.create({
      data: {
        key,
        name,
        description: description || null,
        icon: icon || null,
        color: color || null,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Activity type created',
      activityType,
    });
  } catch (error) {
    console.error('Create activity type error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Update activity type
router.patch('/:id', authenticateToken, requireAdminOrSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, icon, color } = req.body;

    const updateData: any = {};
    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (icon !== undefined) updateData.icon = icon;
    if (color !== undefined) updateData.color = color;

    const activityType = await prisma.activityType.update({
      where: { id },
      data: updateData,
    });

    res.json({
      success: true,
      message: 'Activity type updated',
      activityType,
    });
  } catch (error) {
    console.error('Update activity type error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Delete activity type
router.delete('/:id', authenticateToken, requireAdminOrSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if it's used in any schemes
    const usageCount = await prisma.activityTypeSchemeAssignment.count({
      where: { typeId: id },
    });

    if (usageCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete activity type - it's used in ${usageCount} scheme assignment(s)`,
      });
    }

    await prisma.activityType.delete({
      where: { id },
    });

    res.json({
      success: true,
      message: 'Activity type deleted',
    });
  } catch (error) {
    console.error('Delete activity type error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

export default router;

