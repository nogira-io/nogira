import { Router } from 'express';
import prisma from '../prisma.js';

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

    // Create workspace
    const workspace = await prisma.workspace.create({
      data: {
        name,
        slug: key,
        type: (type as any) || 'DEVELOPMENT',
        parentId: parentId || null,
        rootId,
        path,
      },
    });

    // TODO: Create workspace membership for creator as ADMIN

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

export default router;


