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

// GET /api/activities/:id - Get full activity details
router.get('/:identifier', authenticateToken, async (req, res) => {
  try {
    const { identifier } = req.params;

    // Try to find by ID first, then by key (like Jira)
    let activity = await prisma.activity.findUnique({
      where: { id: identifier },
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
        currentStatus: {
          select: {
            id: true,
            key: true,
            name: true,
            color: true,
            category: true,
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
        workspace: {
          select: {
            id: true,
            activityFlowSchemaId: true,
            screenSchemeId: true,
          },
        },
        fieldValues: {
          include: {
            field: {
              select: {
                id: true,
                name: true,
                key: true,
                type: true,
                isSystem: true,
              },
            },
            multiOptions: {
              select: {
                optionId: true,
              },
            },
            multiUsers: {
              select: {
                userId: true,
              },
            },
          },
        },
      },
    });

    // If not found by ID, try by key (like Jira)
    if (!activity) {
      activity = await prisma.activity.findUnique({
        where: { key: identifier },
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
          currentStatus: {
            select: {
              id: true,
              key: true,
              name: true,
              color: true,
              category: true,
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
          workspace: {
            select: {
              id: true,
              activityFlowSchemaId: true,
              screenSchemeId: true,
            },
          },
          fieldValues: {
            include: {
              field: {
                select: {
                  id: true,
                  name: true,
                  key: true,
                  type: true,
                  isSystem: true,
                },
              },
              multiOptions: {
                select: {
                  optionId: true,
                },
              },
              multiUsers: {
                select: {
                  userId: true,
                },
              },
            },
          },
        },
      });
    }

    if (!activity) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    // Get flow information if workspace has a flow schema
    let flow = null;
    if (activity.workspace.activityFlowSchemaId) {
      const flowSchema = await prisma.activityFlowSchema.findUnique({
        where: { id: activity.workspace.activityFlowSchemaId },
        include: {
          assignments: {
            where: {
              activityTypeId: activity.activityTypeId,
            },
            include: {
              flow: {
                include: {
                  versions: {
                    where: { versionNumber: { not: 0 } },
                    orderBy: { versionNumber: 'desc' },
                    take: 1,
                    include: {
                      nodes: {
                        include: {
                          status: {
                            select: { id: true, name: true, color: true },
                          },
                        },
                      },
                      transitions: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      if (flowSchema?.assignments && flowSchema.assignments.length > 0) {
        const assignment = flowSchema.assignments[0];
        const version = assignment.flow.versions[0];
        if (version) {
          flow = {
            id: assignment.flow.id,
            name: assignment.flow.name,
            currentVersion: version.versionNumber,
            nodes: version.nodes,
            transitions: version.transitions,
          };
        }
      }
    }

    // Get screen fields for this activity type
    let screenFields: any[] = [];
    if (activity.workspace.screenSchemeId) {
      const screenScheme = await prisma.screenScheme.findUnique({
        where: { id: activity.workspace.screenSchemeId },
        include: {
          assignments: {
            where: {
              activityTypeId: activity.activityTypeId,
            },
            include: {
              screen: {
                include: {
                  fields: {
                    include: {
                      field: {
                        include: {
                          options: {
                            select: {
                              id: true,
                              label: true,
                              color: true,
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });

      if (screenScheme?.assignments && screenScheme.assignments.length > 0) {
        const assignment = screenScheme.assignments[0];
        screenFields = assignment.screen.fields.map((sf: any) => ({
          fieldId: sf.field.id,
          fieldName: sf.field.name,
          fieldKey: sf.field.key,
          fieldType: sf.field.type,
          isSystem: sf.field.isSystem,
          required: sf.required,
          settings: sf.field.settings,
          options: sf.field.options || [],
          uiHint: sf.field.uiHint,
        }));
      }
    }

    // Transform field values to include field details and merge with screen fields
    const existingFieldValues = new Map();
    activity.fieldValues.forEach((fv: any) => {
      let value: any = null;
      
      // Handle option-based fields (SELECT, MULTI_SELECT)
      if (fv.multiOptions && fv.multiOptions.length > 0) {
        value = fv.multiOptions.map((ov: any) => ov.optionId);
      }
      // Handle user-based fields
      else if (fv.multiUsers && fv.multiUsers.length > 0) {
        value = fv.multiUsers.map((uv: any) => uv.userId);
      }
      // Handle direct values
      else {
        value = fv.stringValue || fv.textValue || fv.numberValue || fv.boolValue || fv.dateValue || fv.urlValue || null;
      }
      
      existingFieldValues.set(fv.field.id, value);
    });

    const fields = screenFields.map((field) => ({
      fieldId: field.fieldId,
      fieldName: field.fieldName,
      fieldKey: field.fieldKey,
      value: existingFieldValues.get(field.fieldId) || null,
      isEditable: !field.isSystem,
      isSystem: field.isSystem,
      fieldType: field.fieldType,
      required: field.required,
      options: field.options,
      settings: field.settings,
      uiHint: field.uiHint,
    }));

    // Get comments (placeholder for now - empty array)
    const comments: any[] = [];

    const result = {
      id: activity.id,
      key: activity.key,
      summary: activity.summary,
      description: activity.description,
      activityType: activity.activityType,
      currentStatus: activity.currentStatus,
      flow,
      fields,
      comments,
      reporter: activity.reporter,
      assignee: activity.assignee,
      createdAt: activity.createdAt,
      updatedAt: activity.updatedAt,
    };

    res.json(result);
  } catch (error: any) {
    console.error('Get activity error:', error);
    res.status(500).json({ error: 'Failed to fetch activity details' });
  }
});

// PATCH /api/activities/:id - Update activity fields
router.patch('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { summary, description, fieldUpdates } = req.body;

    // Check if activity exists
    const activity = await prisma.activity.findUnique({
      where: { id },
    });

    if (!activity) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    // Update summary and description if provided
    const updateData: any = {};
    if (summary !== undefined) updateData.summary = summary;
    if (description !== undefined) updateData.description = description;

    if (Object.keys(updateData).length > 0) {
      await prisma.activity.update({
        where: { id },
        data: updateData,
      });
    }

    // Update field values if provided
    if (fieldUpdates && typeof fieldUpdates === 'object') {
      for (const [fieldId, value] of Object.entries(fieldUpdates)) {
        // Find the field value for this activity
        const fieldValue = await prisma.activityFieldValue.findFirst({
          where: {
            activityId: id,
            fieldId,
          },
        });

        if (fieldValue) {
          // Update existing field value
          await prisma.activityFieldValue.update({
            where: { id: fieldValue.id },
            data: {
              stringValue: typeof value === 'string' ? value : null,
              numberValue: typeof value === 'number' ? value : null,
              boolValue: typeof value === 'boolean' ? value : null,
            },
          });
        } else {
          // Create new field value
          await prisma.activityFieldValue.create({
            data: {
              activityId: id,
              fieldId,
              stringValue: typeof value === 'string' ? value : null,
              numberValue: typeof value === 'number' ? value : null,
              boolValue: typeof value === 'boolean' ? value : null,
            },
          });
        }
      }
    }

    // Fetch and return updated activity
    const updatedActivity = await prisma.activity.findUnique({
      where: { id },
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

    res.json(updatedActivity);
  } catch (error: any) {
    console.error('Update activity error:', error);
    res.status(500).json({ error: 'Failed to update activity' });
  }
});

export default router;

