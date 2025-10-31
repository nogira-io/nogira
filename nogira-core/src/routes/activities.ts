import { Router } from 'express';
import prisma from '../prisma.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// Jira-style rank generation helpers
function generateJiraRank(sequence: number): string {
  // Format: "0|i00001:", "0|i00002:", etc.
  const padded = String(sequence).padStart(5, '0');
  return `0|i${padded}:`;
}

function getHighestRank(ranks: string[]): string {
  if (ranks.length === 0) return generateJiraRank(1);
  
  // Extract numeric part from Jira ranks and find max
  const numericValues = ranks
    .filter(r => r && r.startsWith('0|i'))
    .map(r => {
      // Handle both "0|i00001:" and "0|i00001.5:" formats
      const match = r.match(/0\|i(\d+)(?:\.\d+)?:/);
      return match ? parseInt(match[1], 10) : 0;
    });
  
  if (numericValues.length === 0) return generateJiraRank(1);
  
  const maxSequence = Math.max(...numericValues);
  return generateJiraRank(maxSequence + 1);
}

function calculateRankBetween(beforeRank: string | null, afterRank: string | null): string {
  // If no before rank, use sequence 1
  if (!beforeRank) {
    if (!afterRank) return generateJiraRank(1);
    // Extract sequence from after rank and subtract 1
    const match = afterRank.match(/0\|i(\d+)(?:\.\d+)?:/);
    if (match) {
      const seq = parseInt(match[1], 10);
      return seq > 1 ? generateJiraRank(seq - 1) : generateJiraRank(1);
    }
    return generateJiraRank(1);
  }
  
  // If no after rank, increment before rank by a gap (for future insertions)
  if (!afterRank) {
    const match = beforeRank.match(/0\|i(\d+)(?:\.\d+)?:/);
    if (match) {
      const seq = parseInt(match[1], 10);
      // Increment by 100 to leave room for future insertions
      return generateJiraRank(seq + 100);
    }
    return generateJiraRank(101);
  }
  
  // Extract sequences from both ranks
  const beforeMatch = beforeRank.match(/0\|i(\d+)(?:\.\d+)?:/);
  const afterMatch = afterRank.match(/0\|i(\d+)(?:\.\d+)?:/);
  
  if (!beforeMatch || !afterMatch) {
    // Fallback: generate new rank
    return generateJiraRank(1);
  }
  
  const beforeSeq = parseInt(beforeMatch[1], 10);
  const afterSeq = parseInt(afterMatch[1], 10);
  
  // If there's space between them, use midpoint
  if (afterSeq > beforeSeq + 1) {
    const midSeq = Math.floor((beforeSeq + afterSeq) / 2);
    return generateJiraRank(midSeq);
  }
  
  // If ranks are consecutive, we need to add decimal precision
  // Format: "0|i00001.5:" for insertion between "0|i00001:" and "0|i00002:"
  const midDecimal = (beforeSeq + afterSeq) / 2;
  if (midDecimal !== Math.floor(midDecimal)) {
    // Has decimal part
    const wholePart = Math.floor(midDecimal);
    const decimalPart = midDecimal - wholePart;
    return `0|i${String(wholePart).padStart(5, '0')}.${String(decimalPart).replace('0.', '')}:`;
  }
  
  // Fallback: increment before rank
  return generateJiraRank(beforeSeq + 1);
}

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

    // Get highest rank for this workspace (to place new activity at the end)
    const existingActivities = await prisma.activity.findMany({
      where: { workspaceId },
      select: { rank: true },
      orderBy: { rank: 'desc' },
      take: 1,
    });

    const existingRanks = existingActivities.map(a => a.rank).filter(r => r !== null) as string[];
    const newRank = getHighestRank(existingRanks);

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
        rank: newRank,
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

// PATCH /api/activities/reorder-bulk - Bulk reorder activities
// MUST come before /:identifier routes to avoid route matching conflicts
router.patch('/reorder-bulk', authenticateToken, async (req, res) => {
  try {
    const { activityIds, workspaceId } = req.body;

    if (!Array.isArray(activityIds)) {
      return res.status(400).json({ error: 'activityIds must be an array' });
    }

    if (!workspaceId) {
      return res.status(400).json({ error: 'workspaceId is required' });
    }

    if (activityIds.length === 0) {
      return res.json({ success: true });
    }

    // Get all activities in workspace ordered by rank
    const allActivities = await prisma.activity.findMany({
      where: { workspaceId },
      select: { id: true, rank: true },
      orderBy: [
        { rank: 'asc' },
        { createdAt: 'desc' },
      ],
    });

    // Create sets for quick lookup
    const reorderedSet = new Set(activityIds);
    const isFullReorder = activityIds.length === allActivities.length;

    if (isFullReorder) {
      // Full reorder: all activities are being reordered
      // Calculate ranks sequentially starting from 1 with gaps
      const updates: Array<{ id: string; rank: string }> = [];
      for (let i = 0; i < activityIds.length; i++) {
        const activityId = activityIds[i];
        const beforeRank = i > 0 ? updates[i - 1].rank : null;
        const afterRank = null; // Last item gets highest rank
        const newRank = i === 0 
          ? generateJiraRank(1)
          : calculateRankBetween(beforeRank, afterRank);
        updates.push({ id: activityId, rank: newRank });
      }

      // Update all activities
      await prisma.$transaction(
        updates.map(({ id, rank }) =>
          prisma.activity.update({
            where: { id },
            data: { rank },
          })
        )
      );
    } else {
      // Partial reorder: only some activities are being reordered (page-level)
      // Calculate ranks sequentially for reordered activities, maintaining their relative order
      const updates: Array<{ id: string; rank: string }> = [];
      
      // Get the highest existing rank to start after it
      const existingRanks = allActivities
        .map(a => a.rank)
        .filter((r): r is string => r !== null);
      
      const startRank = existingRanks.length > 0
        ? getHighestRank(existingRanks)
        : generateJiraRank(1);
      
      for (let i = 0; i < activityIds.length; i++) {
        const activityId = activityIds[i];
        const beforeRank = i > 0 ? updates[i - 1].rank : null;
        const afterRank = null; // Sequential ranks
        const newRank = i === 0 
          ? startRank
          : calculateRankBetween(beforeRank, afterRank);
        updates.push({ id: activityId, rank: newRank });
      }

      // Update only the reordered activities
      await prisma.$transaction(
        updates.map(({ id, rank }) =>
          prisma.activity.update({
            where: { id },
            data: { rank },
          })
        )
      );
    }

    res.json({ success: true });
  } catch (error: any) {
    console.error('Bulk reorder activities error:', error);
    res.status(500).json({ error: 'Failed to bulk reorder activities' });
  }
});

// GET /api/activities/:id/valid-transitions - Get valid next statuses from current status (based on workflow)
// IMPORTANT: This route MUST be defined before /:identifier route
router.get('/:id/valid-transitions', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const activity = await prisma.activity.findUnique({
      where: { id },
      include: {
        workspace: {
          include: {
            activityFlowSchema: {
              include: {
                assignments: {
                  include: {
                    flow: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!activity) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    if (!activity.workspace.activityFlowSchema) {
      return res.json({ validStatuses: [] });
    }

    // Find assignment for this activity type
    const assignment = activity.workspace.activityFlowSchema.assignments.find(
      a => a.activityTypeId === activity.activityTypeId
    );

    if (!assignment || !assignment.flow.latestPublishedVersionId) {
      return res.json({ validStatuses: [] });
    }

    // Get latest published version
    const flowVersion = await prisma.activityFlowVersion.findUnique({
      where: { id: assignment.flow.latestPublishedVersionId },
      include: {
        nodes: {
          include: {
            status: true,
          },
        },
        transitions: {
          include: {
            fromNode: {
              include: {
                status: true,
              },
            },
            toNode: {
              include: {
                status: true,
              },
            },
          },
        },
      },
    });

    if (!flowVersion) {
      return res.json({ validStatuses: [] });
    }

    // Find current status node
    const currentStatusNode = flowVersion.nodes.find(
      node => node.statusId === activity.currentStatusId
    );

    if (!currentStatusNode) {
      return res.json({ validStatuses: [] });
    }

    // Get all transitions from current node
    const transitions = flowVersion.transitions.filter(
      t => t.fromNodeId === currentStatusNode.id
    );

    // Extract unique target status IDs
    const validStatusIds = new Set<string>();
    for (const transition of transitions) {
      if (transition.toNode.statusId) {
        validStatusIds.add(transition.toNode.statusId);
      }
    }

    // Get status details
    const statuses = await prisma.activityStatus.findMany({
      where: { id: { in: Array.from(validStatusIds) } },
    });

    res.json({ validStatuses: statuses });
  } catch (error: any) {
    console.error('Get valid transitions error:', error);
    res.status(500).json({ error: 'Failed to fetch valid transitions' });
  }
});

// PATCH /api/activities/:id/move-to-status - Move activity to new status (validates workflow transitions)
// IMPORTANT: This route MUST be defined before /:identifier route
router.patch('/:id/move-to-status', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { statusId } = req.body;

    if (!statusId) {
      return res.status(400).json({ error: 'statusId is required' });
    }

    const activity = await prisma.activity.findUnique({
      where: { id },
      include: {
        workspace: {
          include: {
            activityFlowSchema: {
              include: {
                assignments: {
                  include: {
                    flow: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!activity) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    // Validate transition exists in workflow
    if (activity.workspace.activityFlowSchema) {
      const assignment = activity.workspace.activityFlowSchema.assignments.find(
        a => a.activityTypeId === activity.activityTypeId
      );

      if (assignment && assignment.flow.latestPublishedVersionId) {
        // Get latest published version
        const flowVersion = await prisma.activityFlowVersion.findUnique({
          where: { id: assignment.flow.latestPublishedVersionId },
          include: {
            nodes: {
              include: {
                status: true,
              },
            },
            transitions: {
              include: {
                fromNode: {
                  include: {
                    status: true,
                  },
                },
                toNode: {
                  include: {
                    status: true,
                  },
                },
              },
            },
          },
        });

        if (flowVersion) {
          // Find current status node
          const currentStatusNode = flowVersion.nodes.find(
            node => node.statusId === activity.currentStatusId
          );

          if (currentStatusNode) {
            // Check if transition exists from current to target
            const hasValidTransition = flowVersion.transitions.some(
              t => t.fromNodeId === currentStatusNode.id && 
                   t.toNode.statusId === statusId
            );

            if (!hasValidTransition) {
              return res.status(400).json({ 
                error: 'Invalid status transition: no workflow transition exists from current status to target status' 
              });
            }
          }
        }
      }
    }

    // Update activity status
    await prisma.activity.update({
      where: { id },
      data: { currentStatusId: statusId },
    });

    res.json({ success: true });
  } catch (error: any) {
    console.error('Move activity to status error:', error);
    res.status(500).json({ error: 'Failed to move activity to new status' });
  }
});

// GET /api/activities/:identifier - Get full activity details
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

// PATCH /api/activities/:id/reorder - Update activity rank for drag-and-drop ordering
router.patch('/:id/reorder', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { rank } = req.body;

    if (!rank && rank !== null) {
      return res.status(400).json({ error: 'rank is required' });
    }

    const activity = await prisma.activity.findUnique({
      where: { id },
    });

    if (!activity) {
      return res.status(404).json({ error: 'Activity not found' });
    }

    await prisma.activity.update({
      where: { id },
      data: { rank: rank || null },
    });

    res.json({ success: true });
  } catch (error: any) {
    console.error('Reorder activity error:', error);
    res.status(500).json({ error: 'Failed to reorder activity' });
  }
});

export default router;

