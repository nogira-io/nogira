import { Router } from 'express';
import prisma from '../prisma.js';
import { authenticateToken } from '../middleware/auth.js';
import { getWorkspaceTemplate } from '../config/workspace-templates.js';
import { cloneWorkspaceSchemes } from '../services/cloning.js';

const router = Router();

// Get all workspaces (for now, return all - TODO: filter by user membership)
router.get('/', async (req, res) => {
  try {
    // TODO: Extract userId from JWT token in Authorization header
    // For now, return all workspaces
    const workspaces = await prisma.workspace.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        type: true,
        parentId: true,
        path: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });
    
    res.json(workspaces);
  } catch (error) {
    console.error('Get workspaces error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Create new workspace
router.post('/', async (req, res) => {
  try {
    const { name, key, type, description, parentId } = req.body as {
      name?: string;
      key?: string;
      type?: string;
      description?: string;
      parentId?: string;
    };

    if (!name || !key) {
      return res.status(400).json({ success: false, message: 'Name and key are required' });
    }

    // Validate key format
    if (!/^[A-Z0-9]{1,12}$/.test(key)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Key must be uppercase letters/numbers only, max 12 characters' 
      });
    }

    // Check if slug (key) already exists
    const existing = await prisma.workspace.findUnique({
      where: { slug: key },
    });

    if (existing) {
      return res.status(409).json({ success: false, message: 'Workspace key already exists' });
    }

    // Calculate path and rootId
    let path = `/${key.toLowerCase()}`;
    let rootId: string | null = null;

    if (parentId) {
      const parent = await prisma.workspace.findUnique({ where: { id: parentId } });
      if (!parent) {
        return res.status(404).json({ success: false, message: 'Parent workspace not found' });
      }
      path = `${parent.path}/${key.toLowerCase()}`;
      rootId = parent.rootId || parent.id;
    }

    const workspaceType = (type as any) || 'DEVELOPMENT';

    // Create workspace
    const workspace = await prisma.workspace.create({
      data: {
        name,
        slug: key,
        type: workspaceType,
        parentId: parentId || null,
        rootId,
        path,
      },
    });

    // TODO: Create workspace membership for creator as ADMIN

    // Check if this workspace type has a template
    const template = getWorkspaceTemplate(workspaceType);
    let clonedSchemes = null;

    if (template) {
      try {
        console.log(`🔄 Workspace type ${workspaceType} has a template, starting cloning...`);
        clonedSchemes = await cloneWorkspaceSchemes(workspace.id, workspaceType, key);
        
        // Update workspace with cloned scheme IDs
        await prisma.workspace.update({
          where: { id: workspace.id },
          data: {
            activityTypeSchemeId: clonedSchemes.activityTypeSchemeId,
            screenSchemeId: clonedSchemes.screenSchemeId,
            activityFlowSchemaId: clonedSchemes.flowSchemaId,
          },
        });
        
        console.log(`✅ Workspace ${key} configured with cloned schemes`);
      } catch (error) {
        console.error('⚠️  Failed to clone schemes for workspace:', error);
        // Continue with workspace creation even if cloning fails
        // The workspace will need manual configuration via wizard
      }
    } else {
      console.log(`ℹ️  Workspace type ${workspaceType} has no template, user must configure manually`);
    }

    res.status(201).json({
      success: true,
      message: 'Workspace created',
      workspace: {
        id: workspace.id,
        name: workspace.name,
        slug: workspace.slug,
        type: workspace.type,
        path: workspace.path,
      },
      hasTemplate: !!template,
      schemesCloned: clonedSchemes !== null,
    });
  } catch (error) {
    console.error('Create workspace error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Get workspace by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const workspace = await prisma.workspace.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        slug: true,
        type: true,
        parentId: true,
        path: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    
    if (!workspace) {
      return res.status(404).json({ success: false, message: 'Workspace not found' });
    }
    
    res.json(workspace);
  } catch (error) {
    console.error('Get workspace error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Update workspace
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, key, type, description } = req.body as {
      name?: string;
      key?: string;
      type?: string;
      description?: string;
    };

    const updateData: any = {};
    
    if (name) updateData.name = name;
    if (key) updateData.slug = key;
    if (type) updateData.type = type as any;
    // TODO: Add description field to schema if needed

    const workspace = await prisma.workspace.update({
      where: { id },
      data: updateData,
    });

    res.json({
      success: true,
      message: 'Workspace updated successfully',
      workspace,
    });
  } catch (error) {
    console.error('Update workspace error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Delete workspace
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if workspace has children
    const children = await prisma.workspace.count({
      where: { parentId: id },
    });

    if (children > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot delete workspace with child workspaces' 
      });
    }

    await prisma.workspace.delete({
      where: { id },
    });

    res.json({
      success: true,
      message: 'Workspace deleted successfully',
    });
  } catch (error) {
    console.error('Delete workspace error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Get available screen schemes for workspace
router.get('/:id/screen-schemes', async (req, res) => {
  try {
    const { id } = req.params;

    // Verify workspace exists
    const workspace = await prisma.workspace.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    // Return all screen schemes (any can be selected)
    const screenSchemes = await prisma.screenScheme.findMany({
      select: {
        id: true,
        name: true,
        description: true,
        activityTypeSchemeId: true,
        fieldSchemeId: true,
        activityTypeScheme: {
          select: {
            id: true,
            name: true,
          },
        },
        fieldScheme: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    res.json(screenSchemes);
  } catch (error) {
    console.error('Get screen schemes error:', error);
    res.status(500).json({ error: 'Failed to fetch screen schemes' });
  }
});

// Get workspace schemes configuration (current schemes with details)
router.get('/:id/schemes', async (req, res) => {
  try {
    const { id } = req.params;

    const workspace = await prisma.workspace.findUnique({
      where: { id },
      include: {
        screenScheme: {
          include: {
            activityTypeScheme: {
              include: {
                levels: {
                  include: {
                    assignments: {
                      include: {
                        type: {
                          select: {
                            id: true,
                            key: true,
                            name: true,
                            icon: true,
                            color: true,
                          },
                        },
                      },
                      orderBy: { orderIndex: 'asc' },
                    },
                  },
                  orderBy: { level: 'asc' },
                },
              },
            },
            fieldScheme: {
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
                screen: {
                  select: {
                    id: true,
                    name: true,
                    screenType: true,
                  },
                },
              },
            },
          },
        },
        activityFlowSchema: {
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
                  },
                },
              },
            },
          },
        },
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

    res.json({
      screenScheme: workspace.screenScheme,
      activityTypeScheme: workspace.screenScheme?.activityTypeScheme || null,
      fieldScheme: workspace.screenScheme?.fieldScheme || null,
      activityFlowSchema: workspace.activityFlowSchema,
      hasActivities: workspace._count.activities > 0,
    });
  } catch (error) {
    console.error('Get workspace schemes error:', error);
    res.status(500).json({ error: 'Failed to fetch workspace schemes' });
  }
});

// Update workspace schemes configuration
router.put('/:id/schemes', async (req, res) => {
  try {
    const { id } = req.params;
    const { screenSchemeId, activityFlowSchemaId, activityTypeSchemeId, fieldSchemeId } = req.body;

    console.log('PUT /api/workspaces/:id/schemes - Request body:', req.body);
    
    if (!screenSchemeId) {
      console.error('screenSchemeId is missing in request body');
      return res.status(400).json({ error: 'screenSchemeId is required' });
    }

    // Check if workspace has activities
    const activityCount = await prisma.activity.count({
      where: { workspaceId: id },
    });

    if (activityCount > 0) {
      return res.status(400).json({ 
        error: 'Cannot change schemes for workspace with existing activities. Coming soon.' 
      });
    }

    // Fetch the selected screen scheme to get its activityTypeSchemeId
    const screenScheme = await prisma.screenScheme.findUnique({
      where: { id: screenSchemeId },
      select: { 
        id: true,
        activityTypeSchemeId: true,
      },
    });

    if (!screenScheme) {
      return res.status(404).json({ error: 'Screen scheme not found' });
    }

    // If activityFlowSchemaId provided, validate it
    if (activityFlowSchemaId) {
      const flowSchema = await prisma.activityFlowSchema.findUnique({
        where: { id: activityFlowSchemaId },
        select: { id: true },
      });

      if (!flowSchema) {
        return res.status(404).json({ error: 'Activity flow schema not found' });
      }
    }

    // Update workspace with new schemes
    const workspace = await prisma.workspace.update({
      where: { id },
      data: {
        screenSchemeId,
        activityTypeSchemeId: screenScheme.activityTypeSchemeId,
        activityFlowSchemaId: activityFlowSchemaId || null,
      },
      include: {
        screenScheme: {
          select: {
            id: true,
            name: true,
          },
        },
        activityTypeScheme: {
          select: {
            id: true,
            name: true,
          },
        },
        activityFlowSchema: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    res.json({
      success: true,
      workspace,
    });
  } catch (error) {
    console.error('Update workspace schemes error:', error);
    res.status(500).json({ error: 'Failed to update workspace schemes' });
  }
});

// Get activities for a workspace (paginated) - all authenticated users
router.get('/:id/activities', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = '20', offset = '0' } = req.query;

    const activities = await prisma.activity.findMany({
      where: { workspaceId: id },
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
      },
      orderBy: [
        { rank: 'asc' },
        { createdAt: 'desc' },
      ],
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
    });

    const total = await prisma.activity.count({
      where: { workspaceId: id },
    });

    res.json({
      activities,
      total,
      limit: parseInt(limit as string),
      offset: parseInt(offset as string),
    });
  } catch (error) {
    console.error('Get activities error:', error);
    res.status(500).json({ error: 'Failed to fetch activities' });
  }
});

// Get available activity types for workspace
router.get('/:id/activity-type-options', async (req, res) => {
  try {
    const { id } = req.params;

    const workspace = await prisma.workspace.findUnique({
      where: { id },
      select: {
        activityTypeSchemeId: true,
        activityTypeScheme: {
          include: {
            levels: {
              include: {
                assignments: {
                  include: {
                    type: {
                      select: {
                        id: true,
                        key: true,
                        name: true,
                        icon: true,
                        color: true,
                        description: true,
                      },
                    },
                  },
                  orderBy: { orderIndex: 'asc' },
                },
              },
              orderBy: { level: 'asc' },
            },
          },
        },
      },
    });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    if (!workspace.activityTypeSchemeId) {
      return res.status(400).json({ error: 'Workspace does not have an Activity Type Scheme configured' });
    }

    // Flatten all types from all levels
    const types = workspace.activityTypeScheme?.levels.flatMap(level =>
      level.assignments.map(a => a.type)
    ) || [];

    res.json(types);
  } catch (error) {
    console.error('Get activity type options error:', error);
    res.status(500).json({ error: 'Failed to fetch activity type options' });
  }
});

// Get screen fields for a specific activity type in workspace
router.get('/:id/screens/for-type/:activityTypeId', async (req, res) => {
  try {
    const { id, activityTypeId } = req.params;

    const workspace = await prisma.workspace.findUnique({
      where: { id },
      select: {
        screenSchemeId: true,
        screenScheme: {
          include: {
            assignments: {
              where: {
                activityTypeId,
              },
              include: {
                screen: {
                  include: {
                    fields: {
                      include: {
                        field: {
                          include: {
                            options: {
                              orderBy: { orderIndex: 'asc' },
                            },
                          },
                        },
                      },
                      orderBy: { orderIndex: 'asc' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    if (!workspace.screenSchemeId) {
      return res.status(400).json({ error: 'Workspace does not have a Screen Scheme configured' });
    }

    const assignment = workspace.screenScheme?.assignments[0];
    if (!assignment) {
      return res.status(404).json({ error: 'No screen configured for this activity type' });
    }

    res.json({
      screenId: assignment.screen.id,
      screenName: assignment.screen.name,
      fields: assignment.screen.fields,
    });
  } catch (error) {
    console.error('Get screen for type error:', error);
    res.status(500).json({ error: 'Failed to fetch screen fields' });
  }
});

// Get workspace preferences
router.get('/:id/preferences', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const preferences = await prisma.workspacePreference.findMany({
      where: { workspaceId: id },
      select: {
        preferenceType: true,
        preferenceValue: true,
      },
    });

    const result: any = {};
    preferences.forEach((pref) => {
      result[pref.preferenceType] = pref.preferenceValue;
    });

    res.json(result);
  } catch (error) {
    console.error('Get workspace preferences error:', error);
    res.status(500).json({ error: 'Failed to fetch workspace preferences' });
  }
});

// Update workspace preferences
router.patch('/:id/preferences', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { preferenceType, preferenceValue } = req.body;

    if (!preferenceType) {
      return res.status(400).json({ error: 'preferenceType is required' });
    }

    const preference = await prisma.workspacePreference.upsert({
      where: {
        workspaceId_preferenceType: {
          workspaceId: id,
          preferenceType,
        },
      },
      update: {
        preferenceValue,
      },
      create: {
        workspaceId: id,
        preferenceType,
        preferenceValue,
      },
    });

    res.json(preference);
  } catch (error) {
    console.error('Update workspace preferences error:', error);
    res.status(500).json({ error: 'Failed to update workspace preferences' });
  }
});

// Get workspace field scheme (for field customization)
router.get('/:id/field-scheme', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const workspace = await prisma.workspace.findUnique({
      where: { id },
      select: {
        screenScheme: {
          select: {
            fieldScheme: {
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
              },
            },
          },
        },
      },
    });

    if (!workspace?.screenScheme?.fieldScheme) {
      return res.status(404).json({ error: 'Field scheme not found for this workspace' });
    }

    const fields = workspace.screenScheme.fieldScheme.fields.map((sf: any) => ({
      id: sf.field.id,
      key: sf.field.key,
      name: sf.field.name,
      type: sf.field.type,
      isSystem: sf.field.isSystem,
    }));

    res.json({ fields });
  } catch (error) {
    console.error('Get field scheme error:', error);
    res.status(500).json({ error: 'Failed to fetch field scheme' });
  }
});

// Export activities to CSV
router.get('/:id/activities/export', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { format = 'csv', all = 'false' } = req.query;

    if (format !== 'csv') {
      return res.status(400).json({ error: 'Only CSV format is supported' });
    }

    // Get all activities or paginated based on 'all' parameter
    const where: any = { workspaceId: id };
    const activities = await prisma.activity.findMany({
      where,
      include: {
        activityType: {
          select: {
            key: true,
            name: true,
          },
        },
        currentStatus: {
          select: {
            key: true,
            name: true,
          },
        },
        reporter: {
          select: {
            email: true,
            fullName: true,
          },
        },
        assignee: {
          select: {
            email: true,
            fullName: true,
          },
        },
      },
      orderBy: [
        { rank: 'asc' },
        { createdAt: 'desc' },
      ],
      ...(all === 'false' ? { take: 50 } : {}),
    });

    // Generate CSV
    const headers = ['Key', 'Summary', 'Type', 'Status', 'Reporter', 'Assignee', 'Updated'];
    const rows = activities.map((activity) => [
      activity.key,
      activity.summary,
      activity.activityType.name,
      activity.currentStatus.name,
      activity.reporter.fullName || activity.reporter.email,
      activity.assignee ? (activity.assignee.fullName || activity.assignee.email) : 'Unassigned',
      activity.updatedAt.toISOString(),
    ]);

    const csv = [
      headers.join(','),
      ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="activities-${id}.csv"`);
    res.send(csv);
  } catch (error) {
    console.error('Export activities error:', error);
    res.status(500).json({ error: 'Failed to export activities' });
  }
});

// GET /api/workspaces/:workspaceId/boards - Get all boards for a workspace
router.get('/:workspaceId/boards', authenticateToken, async (req, res) => {
  try {
    const { workspaceId } = req.params;

    const boards = await prisma.board.findMany({
      where: {
        workspaceId,
        archived: false,
      },
      select: {
        id: true,
        name: true,
        type: true,
        workspaceId: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(boards);
  } catch (error: any) {
    console.error('Get workspace boards error:', error);
    res.status(500).json({ error: 'Failed to fetch boards' });
  }
});

// GET /api/workspaces/:workspaceId/workflow-statuses - Get all unique statuses from workflows
router.get('/:workspaceId/workflow-statuses', authenticateToken, async (req, res) => {
  try {
    const { workspaceId } = req.params;

    // Load assigned flows for this workspace's flow schema
    const schema = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: {
        activityFlowSchema: {
          select: {
            assignments: {
              select: {
                flow: {
                  select: {
                    id: true,
                    latestPublishedVersionId: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!schema?.activityFlowSchema) {
      return res.json([]);
    }

    // Union of statuses across latest published version of each assigned flow
    const statusIdSet = new Set<string>();
    const flows = schema.activityFlowSchema.assignments.map((a) => a.flow).filter(Boolean) as Array<{ id: string; latestPublishedVersionId: string | null }>;

    for (const flow of flows) {
      const versionId = flow.latestPublishedVersionId;
      if (!versionId) continue;
      const version = await prisma.activityFlowVersion.findUnique({
        where: { id: versionId },
        select: {
          nodes: {
            select: { statusId: true },
          },
        },
      });
      if (!version) continue;
      for (const node of version.nodes) {
        if (node.statusId) statusIdSet.add(node.statusId);
      }
    }

    const uniqueStatusIds = Array.from(statusIdSet);
    if (uniqueStatusIds.length === 0) return res.json([]);

    const statuses = await prisma.activityStatus.findMany({
      where: { id: { in: uniqueStatusIds } },
      select: {
        id: true,
        key: true,
        name: true,
        color: true,
        category: true,
      },
      orderBy: { name: 'asc' },
    });

    // Ensure uniqueness by id (defensive) and return
    const seen = new Set<string>();
    const unique = statuses.filter((s) => (seen.has(s.id) ? false : (seen.add(s.id), true)));
    res.json(unique);
  } catch (error: any) {
    console.error('Get workflow statuses error:', error);
    res.status(500).json({ error: 'Failed to fetch workflow statuses' });
  }
});

export default router;


