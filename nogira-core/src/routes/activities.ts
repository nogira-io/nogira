import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();
const prisma = new PrismaClient();

// POST /api/activities - Create activity (Authenticated users only)
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      workspaceId,
      activityTypeId,
      summary,
      description,
      assigneeId,
      customFields,
    } = req.body;

    // Validate required fields
    if (!workspaceId || !activityTypeId || !summary) {
      return res.status(400).json({ error: 'workspaceId, activityTypeId, and summary are required' });
    }

    // Get workspace to validate and generate key
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: {
        id: true,
        slug: true,
        screenSchemeId: true,
        activityTypeSchemeId: true,
        _count: {
          select: {
            activities: true,
          },
        },
      },
    });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    if (!workspace.screenSchemeId) {
      return res.status(400).json({ error: 'Workspace must have a Screen Scheme configured before creating activities' });
    }

    // Validate activity type belongs to workspace's type scheme
    if (workspace.activityTypeSchemeId) {
      const typeInScheme = await prisma.activityTypeSchemeAssignment.findFirst({
        where: {
          typeId: activityTypeId,
          schemeLevel: {
            schemeId: workspace.activityTypeSchemeId,
          },
        },
      });

      if (!typeInScheme) {
        return res.status(400).json({ error: 'Activity type not available in this workspace' });
      }
    }

    // Get reporter (current user) from JWT token
    const reporterId = (req as any).user.userId;

    // Get default "To Do" status
    const todoStatus = await prisma.activityStatus.findFirst({
      where: { key: 'TODO' },
    });

    if (!todoStatus) {
      return res.status(500).json({ error: 'Default status not found. Please seed activity statuses.' });
    }

    // Generate activity key: SLUG-SEQ
    const sequence = workspace._count.activities + 1;
    const activityKey = `${workspace.slug}-${sequence}`;

    // Create activity
    const activity = await prisma.activity.create({
      data: {
        key: activityKey,
        workspaceId,
        activityTypeId,
        currentStatusId: todoStatus.id,
        summary,
        description: description || null,
        reporterId,
        assigneeId: assigneeId || null,
      },
      include: {
        activityType: {
          select: {
            key: true,
            name: true,
            icon: true,
            color: true,
          },
        },
        currentStatus: {
          select: {
            key: true,
            name: true,
            color: true,
          },
        },
        reporter: {
          select: {
            id: true,
            email: true,
            fullName: true,
          },
        },
        assignee: {
          select: {
            id: true,
            email: true,
            fullName: true,
          },
        },
      },
    });

    // Create custom field values if provided
    if (customFields && Array.isArray(customFields)) {
      for (const cf of customFields) {
        const { fieldId, stringValue, textValue, numberValue, boolValue, dateValue, dateTimeValue, urlValue, optionId, userId, multiOptionIds, multiUserIds } = cf;

        // Create the base field value
        const fieldValue = await prisma.activityFieldValue.create({
          data: {
            activityId: activity.id,
            fieldId,
            stringValue: stringValue || null,
            textValue: textValue || null,
            numberValue: numberValue != null ? parseFloat(numberValue) : null,
            boolValue: boolValue != null ? boolValue : null,
            dateValue: dateValue || null,
            dateTimeValue: dateTimeValue || null,
            urlValue: urlValue || null,
            optionId: optionId || null,
            userId: userId || null,
          },
        });

        // Handle multi-select options
        if (multiOptionIds && Array.isArray(multiOptionIds)) {
          for (let i = 0; i < multiOptionIds.length; i++) {
            await prisma.activityFieldOptionValue.create({
              data: {
                valueId: fieldValue.id,
                optionId: multiOptionIds[i],
                orderIndex: i,
              },
            });
          }
        }

        // Handle multi-user fields
        if (multiUserIds && Array.isArray(multiUserIds)) {
          for (const uid of multiUserIds) {
            await prisma.activityFieldUserValue.create({
              data: {
                valueId: fieldValue.id,
                userId: uid,
              },
            });
          }
        }
      }
    }

    res.status(201).json({
      success: true,
      activity,
    });
  } catch (error: any) {
    console.error('Create activity error:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Activity key already exists' });
    } else {
      res.status(500).json({ error: 'Failed to create activity' });
    }
  }
});

export default router;

