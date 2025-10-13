import { Router } from 'express';
import prisma from '../prisma.js';
import { authenticateToken, requireSystemAdmin } from '../middleware/auth.js';

const router = Router();

// Get all activity flows
router.get('/', async (req, res) => {
  try {
    const flows = await prisma.activityFlow.findMany({
      include: {
        _count: {
          select: {
            nodes: true,
            transitions: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    
    res.json(flows);
  } catch (error) {
    console.error('Get flows error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Get flow by ID with full graph
router.get('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    const flow = await prisma.activityFlow.findUnique({
      where: { id },
      include: {
        nodes: {
          include: {
            status: true,
          },
          orderBy: { createdAt: 'asc' },
        },
        transitions: {
          include: {
            fromNode: { include: { status: true } },
            toNode: { include: { status: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!flow) {
      return res.status(404).json({ success: false, message: 'Flow not found' });
    }
    
    res.json(flow);
  } catch (error) {
    console.error('Get flow error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Create activity flow
router.post('/', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { name, description } = req.body as {
      name?: string;
      description?: string;
    };

    if (!name) {
      return res.status(400).json({ success: false, message: 'Name is required' });
    }

    // Find the default "To Do" status
    const todoStatus = await prisma.activityStatus.findUnique({
      where: { key: 'TODO' },
    });

    if (!todoStatus) {
      return res.status(400).json({ success: false, message: 'Default "To Do" status not found. Please seed statuses first.' });
    }

    // Create flow with Start node and To Do node
    const flow = await prisma.activityFlow.create({
      data: {
        name,
        description: description || '',
        nodes: {
          create: [
            {
              // Start node (black circle)
              statusId: null,
              isInitial: true,
              description: 'Start',
              posX: 100,
              posY: 100,
            },
            {
              // To Do status node
              statusId: todoStatus.id,
              isInitial: false,
              description: todoStatus.defaultDescription,
              posX: 300,
              posY: 100,
            },
          ],
        },
      },
      include: {
        nodes: {
          include: {
            status: true,
          },
        },
      },
    });

    // Create transition: Start → To Do
    const startNode = flow.nodes.find((n: any) => n.isInitial);
    const todoNode = flow.nodes.find((n: any) => n.statusId === todoStatus.id);

    if (startNode && todoNode) {
      await prisma.activityFlowTransition.create({
        data: {
          flowId: flow.id,
          fromNodeId: startNode.id,
          fromPort: 'RIGHT_CENTER',
          toNodeId: todoNode.id,
          toPort: 'LEFT_CENTER',
          label: '',
          style: 'DASHED',
        },
      });
    }

    // Fetch complete flow
    const completeFlow = await prisma.activityFlow.findUnique({
      where: { id: flow.id },
      include: {
        nodes: {
          include: { status: true },
        },
        transitions: true,
      },
    });

    res.json(completeFlow);
  } catch (error) {
    console.error('Create flow error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Update activity flow (auto-save draft)
router.patch('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, definitionJson, nodes, transitions } = req.body as {
      name?: string;
      description?: string;
      definitionJson?: any;
      nodes?: any[];
      transitions?: any[];
    };

    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (definitionJson !== undefined) updateData.definitionJson = definitionJson;

    // Update flow metadata
    const flow = await prisma.activityFlow.update({
      where: { id },
      data: updateData,
    });

    // Handle nodes and transitions updates
    if (nodes !== undefined && transitions !== undefined) {
      // Get existing nodes and transitions
      const existingNodes = await prisma.activityFlowNode.findMany({ where: { flowId: id } });
      const existingTransitions = await prisma.activityFlowTransition.findMany({ where: { flowId: id } });

      // Delete removed nodes (will cascade delete transitions)
      const nodeIdsToKeep = nodes.map((n: any) => n.id);
      const nodesToDelete = existingNodes.filter((n: any) => !nodeIdsToKeep.includes(n.id));
      for (const node of nodesToDelete) {
        await prisma.activityFlowNode.delete({ where: { id: node.id } });
      }

      // Upsert nodes
      for (const node of nodes) {
        await prisma.activityFlowNode.upsert({
          where: { id: node.id },
          create: {
            id: node.id,
            flowId: id,
            statusId: node.statusId,
            isInitial: node.isInitial || false,
            label: node.label || '',
            description: node.description || '',
            posX: node.posX || 0,
            posY: node.posY || 0,
          },
          update: {
            label: node.label || '',
            description: node.description || '',
            posX: node.posX || 0,
            posY: node.posY || 0,
          },
        });
      }

      // Delete removed transitions
      const transitionIdsToKeep = transitions.map((t: any) => t.id);
      const transitionsToDelete = existingTransitions.filter((t: any) => !transitionIdsToKeep.includes(t.id));
      for (const transition of transitionsToDelete) {
        await prisma.activityFlowTransition.delete({ where: { id: transition.id } });
      }

      // Upsert transitions
      for (const transition of transitions) {
        await prisma.activityFlowTransition.upsert({
          where: { id: transition.id },
          create: {
            id: transition.id,
            flowId: id,
            fromNodeId: transition.fromNodeId,
            fromPort: transition.fromPort as any,
            toNodeId: transition.toNodeId,
            toPort: transition.toPort as any,
            label: transition.label || '',
            style: transition.style as any || 'DASHED',
          },
          update: {
            label: transition.label || '',
          },
        });
      }
    }

    res.json(flow);
  } catch (error) {
    console.error('Update flow error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Publish flow
router.post('/:id/publish', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Validate flow has at least one initial node
    const initialNodeCount = await prisma.activityFlowNode.count({
      where: { flowId: id, isInitial: true },
    });

    if (initialNodeCount !== 1) {
      return res.status(400).json({
        success: false,
        message: 'Flow must have exactly one initial node to publish',
      });
    }

    // Publish: set isDraft=false, increment version
    const currentFlow = await prisma.activityFlow.findUnique({
      where: { id },
    });

    if (!currentFlow) {
      return res.status(404).json({ success: false, message: 'Flow not found' });
    }

    const flow = await prisma.activityFlow.update({
      where: { id },
      data: {
        isDraft: false,
        version: currentFlow.version + 1,
      },
    });

    res.json(flow);
  } catch (error) {
    console.error('Publish flow error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Delete activity flow
router.delete('/:id', authenticateToken, requireSystemAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if flow is assigned to any workspace via flow schema
    const usageCount = await prisma.activityFlowAssignment.count({
      where: { flowId: id },
    });

    if (usageCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete flow: it is assigned to ${usageCount} activity type(s) in flow schemes`,
      });
    }

    // Delete flow (cascade will delete nodes and transitions)
    await prisma.activityFlow.delete({
      where: { id },
    });

    res.json({ success: true, message: 'Flow deleted successfully' });
  } catch (error) {
    console.error('Delete flow error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

export default router;

