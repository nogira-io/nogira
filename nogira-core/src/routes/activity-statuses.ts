import { Router } from 'express';
import prisma from '../prisma.js';
import { authenticateToken, requireSystemAdmin } from '../middleware/auth.js';

const router = Router();

// Get all activity statuses
router.get('/', async (req, res) => {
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

// Create activity status
router.post('/', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { name, category, color, defaultDescription } = req.body as {
      name?: string;
      category?: string;
      color?: string;
      defaultDescription?: string;
    };

    if (!name || !category) {
      return res.status(400).json({ success: false, message: 'Name and category are required' });
    }

    // Validate category
    if (!['TODO', 'IN_PROGRESS', 'DONE'].includes(category)) {
      return res.status(400).json({ success: false, message: 'Invalid category' });
    }

    // Auto-generate key from name
    const key = name.toUpperCase().replace(/[^A-Z0-9]+/g, '_');

    // Check if key already exists
    const existing = await prisma.activityStatus.findUnique({
      where: { key },
    });

    if (existing) {
      return res.status(400).json({ success: false, message: 'Status with this name already exists' });
    }

    // Validate description length
    if (defaultDescription && defaultDescription.length > 1000) {
      return res.status(400).json({ success: false, message: 'Description cannot exceed 1000 characters' });
    }

    const status = await prisma.activityStatus.create({
      data: {
        key,
        name,
        category: category as any,
        color: color || 'gray',
        defaultDescription: defaultDescription || '',
      },
    });

    res.json(status);
  } catch (error) {
    console.error('Create status error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Update activity status
router.patch('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, category, color, defaultDescription } = req.body as {
      name?: string;
      category?: string;
      color?: string;
      defaultDescription?: string;
    };

    // Validate category if provided
    if (category && !['TODO', 'IN_PROGRESS', 'DONE'].includes(category)) {
      return res.status(400).json({ success: false, message: 'Invalid category' });
    }

    // Validate description length
    if (defaultDescription && defaultDescription.length > 1000) {
      return res.status(400).json({ success: false, message: 'Description cannot exceed 1000 characters' });
    }

    const updateData: any = {};
    if (name !== undefined) {
      updateData.name = name;
      // Regenerate key if name changed
      updateData.key = name.toUpperCase().replace(/[^A-Z0-9]+/g, '_');
    }
    if (category !== undefined) updateData.category = category;
    if (color !== undefined) updateData.color = color;
    if (defaultDescription !== undefined) updateData.defaultDescription = defaultDescription;

    const status = await prisma.activityStatus.update({
      where: { id },
      data: updateData,
    });

    res.json(status);
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Get status usage in flows
router.get('/:id/usage', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Find all flows that use this status (check version nodes)
    const flowNodes = await prisma.activityFlowNodeVersion.findMany({
      where: { statusId: id },
      include: {
        flowVersion: {
          include: {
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
    });

    // Get unique flows
    const flowsMap = new Map();
    flowNodes.forEach((node: any) => {
      if (node.flowVersion?.flow && !flowsMap.has(node.flowVersion.flow.id)) {
        flowsMap.set(node.flowVersion.flow.id, {
          id: node.flowVersion.flow.id,
          name: node.flowVersion.flow.name,
          version: node.flowVersion.flow.latestPublishedVersionNumber,
        });
      }
    });

    const flows = Array.from(flowsMap.values());

    res.json({ flows });
  } catch (error) {
    console.error('Get status usage error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Delete activity status
router.delete('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if status is used in any flow nodes
    const usageCount = await prisma.activityFlowNode.count({
      where: { statusId: id },
    });

    if (usageCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete status: it is used in ${usageCount} flow node(s)`,
      });
    }

    await prisma.activityStatus.delete({
      where: { id },
    });

    res.json({ success: true, message: 'Status deleted successfully' });
  } catch (error) {
    console.error('Delete status error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

export default router;

