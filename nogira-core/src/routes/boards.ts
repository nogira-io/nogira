import { Router } from 'express';
import prisma from '../prisma.js';
import { authenticateToken, requireWorkspaceAdminOrSystemAdmin } from '../middleware/auth.js';

const router = Router();

// Helper function to get all statuses from all workflows used in workspace
async function getWorkspaceStatuses(workspaceId: string): Promise<string[]> {
  // Get workspace
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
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
  });

  if (!workspace || !workspace.activityFlowSchema) {
    return [];
  }

  // Collect all unique status IDs from all flows
  const statusIds = new Set<string>();
  for (const assignment of workspace.activityFlowSchema.assignments) {
    if (assignment.flow.latestPublishedVersionId) {
      const flowVersion = await prisma.activityFlowVersion.findUnique({
        where: { id: assignment.flow.latestPublishedVersionId },
        include: {
          nodes: {
            include: {
              status: true,
            },
          },
        },
      });
      
      if (flowVersion) {
        for (const node of flowVersion.nodes) {
          if (node.statusId) {
            statusIds.add(node.statusId);
          }
        }
      }
    }
  }

  return Array.from(statusIds);
}

// Helper function to create default Kanban columns
async function createDefaultKanbanColumns(boardId: string, workspaceId: string): Promise<void> {
  // Get all statuses from workspace workflows
  const statusIds = await getWorkspaceStatuses(workspaceId);
  
  if (statusIds.length === 0) {
    return; // No statuses available
  }

  // Get status details to categorize them
  const statuses = await prisma.activityStatus.findMany({
    where: { id: { in: statusIds } },
  });

  // Categorize statuses
  const todoStatus = statuses.find(s => s.key === 'TODO');
  const blueStatuses = statuses.filter(s => s.category === 'IN_PROGRESS').map(s => s.id);
  const grayStatuses = statuses.filter(s => s.category === 'TODO' && s.key !== 'TODO').map(s => s.id);
  const greenStatuses = statuses.filter(s => s.category === 'DONE').map(s => s.id);

  const columns = [];

  // To Do column
  if (todoStatus) {
    columns.push({
      boardId,
      name: 'To Do',
      orderIndex: 0,
      statusMapping: [todoStatus.id],
      wipLimit: null,
      maxLimit: null,
    });
  }

  // In Progress column
  if (blueStatuses.length > 0) {
    columns.push({
      boardId,
      name: 'In Progress',
      orderIndex: 1,
      statusMapping: blueStatuses,
      wipLimit: null,
      maxLimit: null,
    });
  }

  // On Hold column
  if (grayStatuses.length > 0) {
    columns.push({
      boardId,
      name: 'On Hold',
      orderIndex: 2,
      statusMapping: grayStatuses,
      wipLimit: null,
      maxLimit: null,
    });
  }

  // Done column
  if (greenStatuses.length > 0) {
    columns.push({
      boardId,
      name: 'Done',
      color: '#D5E8D4', // Green background
      orderIndex: 3,
      statusMapping: greenStatuses,
      wipLimit: null,
      maxLimit: null,
    });
  }

  // Create columns
  if (columns.length > 0) {
    await prisma.boardColumn.createMany({
      data: columns,
    });
  }
}

// GET /api/boards - List boards for workspace
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { workspaceId } = req.query;

    if (!workspaceId || typeof workspaceId !== 'string') {
      return res.status(400).json({ error: 'workspaceId is required' });
    }

    const boards = await prisma.board.findMany({
      where: {
        workspaceId,
        archived: false,
      },
      include: {
        columns: {
          orderBy: { orderIndex: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(boards);
  } catch (error: any) {
    console.error('Get boards error:', error);
    res.status(500).json({ error: 'Failed to fetch boards' });
  }
});

// GET /api/boards/:id - Get board with columns
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const board = await prisma.board.findUnique({
      where: { id },
      include: {
        columns: {
          orderBy: { orderIndex: 'asc' },
        },
      },
    });

    if (!board) {
      return res.status(404).json({ error: 'Board not found' });
    }

    res.json(board);
  } catch (error: any) {
    console.error('Get board error:', error);
    res.status(500).json({ error: 'Failed to fetch board' });
  }
});

// POST /api/boards - Create board (Workspace Admin or System Admin only)
router.post('/', authenticateToken, requireWorkspaceAdminOrSystemAdmin(), async (req, res) => {
  try {
    const { name, type, workspaceId } = req.body;

    if (!name || !type || !workspaceId) {
      return res.status(400).json({ error: 'name, type, and workspaceId are required' });
    }

    // Validate workspace exists
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
    });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found' });
    }

    // Create board
    const board = await prisma.board.create({
      data: {
        name,
        type,
        workspaceId,
        configuration: {},
      },
    });

    // Create default columns if Kanban
    if (type === 'KANBAN') {
      await createDefaultKanbanColumns(board.id, workspaceId);
    }

    // Fetch board with columns
    const boardWithColumns = await prisma.board.findUnique({
      where: { id: board.id },
      include: {
        columns: {
          orderBy: { orderIndex: 'asc' },
        },
      },
    });

    res.status(201).json(boardWithColumns);
  } catch (error: any) {
    console.error('Create board error:', error);
    res.status(500).json({ error: 'Failed to create board' });
  }
});

// PATCH /api/boards/:id - Update board (Workspace Admin or System Admin only)
router.patch('/:id', authenticateToken, requireWorkspaceAdminOrSystemAdmin(), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, configuration } = req.body;

    const board = await prisma.board.findUnique({
      where: { id },
    });

    if (!board) {
      return res.status(404).json({ error: 'Board not found' });
    }

    const updatedBoard = await prisma.board.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(configuration && { configuration }),
      },
    });

    res.json(updatedBoard);
  } catch (error: any) {
    console.error('Update board error:', error);
    res.status(500).json({ error: 'Failed to update board' });
  }
});

// DELETE /api/boards/:id - Archive board (Workspace Admin or System Admin only)
router.delete('/:id', authenticateToken, requireWorkspaceAdminOrSystemAdmin(), async (req, res) => {
  try {
    const { id } = req.params;

    const board = await prisma.board.findUnique({
      where: { id },
    });

    if (!board) {
      return res.status(404).json({ error: 'Board not found' });
    }

    await prisma.board.update({
      where: { id },
      data: { archived: true },
    });

    res.json({ success: true });
  } catch (error: any) {
    console.error('Archive board error:', error);
    res.status(500).json({ error: 'Failed to archive board' });
  }
});

// ========== Column Management ==========

// GET /api/boards/:id/columns - Get all columns for board
router.get('/:id/columns', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const columns = await prisma.boardColumn.findMany({
      where: { boardId: id },
      orderBy: { orderIndex: 'asc' },
    });

    res.json(columns);
  } catch (error: any) {
    console.error('Get columns error:', error);
    res.status(500).json({ error: 'Failed to fetch columns' });
  }
});

// POST /api/boards/:id/columns - Create column (Workspace Admin or System Admin only)
router.post('/:id/columns', authenticateToken, requireWorkspaceAdminOrSystemAdmin(), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, statusMapping, wipLimit, maxLimit, orderIndex } = req.body;

    if (!name || !Array.isArray(statusMapping) || orderIndex === undefined) {
      return res.status(400).json({ error: 'name, statusMapping, and orderIndex are required' });
    }

    const column = await prisma.boardColumn.create({
      data: {
        boardId: id,
        name,
        statusMapping,
        wipLimit: wipLimit || null,
        maxLimit: maxLimit || null,
        orderIndex,
      },
    });

    res.status(201).json(column);
  } catch (error: any) {
    console.error('Create column error:', error);
    res.status(500).json({ error: 'Failed to create column' });
  }
});

// PATCH /api/boards/:id/columns/:columnId - Update column (Workspace Admin or System Admin only)
router.patch('/:id/columns/:columnId', authenticateToken, requireWorkspaceAdminOrSystemAdmin(), async (req, res) => {
  try {
    const { id, columnId } = req.params;
    const { name, statusMapping, wipLimit, maxLimit, color } = req.body;

    const column = await prisma.boardColumn.findUnique({
      where: { id: columnId },
    });

    if (!column || column.boardId !== id) {
      return res.status(404).json({ error: 'Column not found' });
    }

    const updatedColumn = await prisma.boardColumn.update({
      where: { id: columnId },
      data: {
        ...(name && { name }),
        ...(statusMapping && { statusMapping }),
        ...(wipLimit !== undefined && { wipLimit: wipLimit || null }),
        ...(maxLimit !== undefined && { maxLimit: maxLimit || null }),
        ...(color !== undefined && { color: color || null }),
      },
    });

    res.json(updatedColumn);
  } catch (error: any) {
    console.error('Update column error:', error);
    res.status(500).json({ error: 'Failed to update column' });
  }
});

// DELETE /api/boards/:id/columns/:columnId - Delete column (Workspace Admin or System Admin only)
router.delete('/:id/columns/:columnId', authenticateToken, requireWorkspaceAdminOrSystemAdmin(), async (req, res) => {
  try {
    const { id, columnId } = req.params;

    const column = await prisma.boardColumn.findUnique({
      where: { id: columnId },
    });

    if (!column || column.boardId !== id) {
      return res.status(404).json({ error: 'Column not found' });
    }

    await prisma.boardColumn.delete({
      where: { id: columnId },
    });

    res.json({ success: true });
  } catch (error: any) {
    console.error('Delete column error:', error);
    res.status(500).json({ error: 'Failed to delete column' });
  }
});

// PATCH /api/boards/:id/columns/reorder - Reorder columns (Workspace Admin or System Admin only)
router.patch('/:id/columns/reorder', authenticateToken, requireWorkspaceAdminOrSystemAdmin(), async (req, res) => {
  try {
    const { id } = req.params;
    const { columnIds } = req.body;

    if (!Array.isArray(columnIds)) {
      return res.status(400).json({ error: 'columnIds must be an array' });
    }

    await prisma.$transaction(
      columnIds.map((columnId: string, index: number) =>
        prisma.boardColumn.update({
          where: { id: columnId },
          data: { orderIndex: index },
        })
      )
    );

    res.json({ success: true });
  } catch (error: any) {
    console.error('Reorder columns error:', error);
    res.status(500).json({ error: 'Failed to reorder columns' });
  }
});

// POST /api/boards/:id/share - Share board with user via email
router.post('/:id/share', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    // Get board
    const board = await prisma.board.findUnique({
      where: { id },
      include: {
        workspace: true,
      },
    });

    if (!board) {
      return res.status(404).json({ error: 'Board not found' });
    }

    // Get user to share with
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Generate board URL (frontend URL + workspace + board)
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3003';
    const boardUrl = `${frontendUrl}/workspaces/${board.workspaceId}/boards/${board.id}`;

    // Send email notification
    const { sendEmail } = await import('../services/email.js');
    const emailSent = await sendEmail({
      to: user.email,
      subject: `${(req as any).user.email} shared a Kanban board with you`,
      text: `${(req as any).user.email} shared the board "${board.name}" with you.\n\nView board: ${boardUrl}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #111827;">Board Shared</h2>
          <p style="color: #344054; font-size: 14px;">
            ${(req as any).user.email} shared the board <strong>"${board.name}"</strong> with you.
          </p>
          <p style="color: #344054; font-size: 14px;">
            <a href="${boardUrl}" style="color: #3B82F6; text-decoration: none;">View Board →</a>
          </p>
          <p style="color: #667085; font-size: 12px; margin-top: 24px;">
            This board is in the workspace: ${board.workspace.name}
          </p>
        </div>
      `,
    });

    if (!emailSent) {
      return res.status(500).json({ error: 'Failed to send email notification' });
    }

    res.json({ success: true, message: 'Board shared successfully' });
  } catch (error: any) {
    console.error('Share board error:', error);
    res.status(500).json({ error: 'Failed to share board' });
  }
});

export default router;
