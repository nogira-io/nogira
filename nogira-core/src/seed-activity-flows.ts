import prisma from './prisma.js';

type FlowDefinition = {
  name: string;
  description: string;
  nodes: Array<{
    statusKey: string | null; // null for Start node
    posX: number;
    posY: number;
    label?: string;
  }>;
  transitions: Array<{
    fromStatusKey: string | null;
    toStatusKey: string;
    label?: string;
    fromPort?: string;
    toPort?: string;
  }>;
};

const defaultFlows: FlowDefinition[] = [
  {
    name: 'DEFAULT: Software Delivery Workflow',
    description: 'Minimal, flexible flow supporting both Kanban and Scrum',
    nodes: [
      { statusKey: null, posX: 150, posY: 60 }, // Start
      { statusKey: 'TODO', posX: 300, posY: 200 },
      { statusKey: 'IN_PROGRESS', posX: 300, posY: 390 },
      { statusKey: 'ON_HOLD', posX: 690, posY: 390 },
      { statusKey: 'REOPENED', posX: -120, posY: 390 },
      { statusKey: 'IN_REVIEW', posX: 285, posY: 570 },
      { statusKey: 'DONE', posX: 315, posY: 765 },
    ],
    transitions: [
      { fromStatusKey: null, toStatusKey: 'TODO', fromPort: 'BOTTOM_CENTER', toPort: 'LEFT_CENTER' },
      { fromStatusKey: 'TODO', toStatusKey: 'IN_PROGRESS', label: 'Start work', fromPort: 'BOTTOM_CENTER', toPort: 'TOP_CENTER' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'ON_HOLD', label: 'Pause', fromPort: 'RIGHT_BOTTOM', toPort: 'LEFT_BOTTOM' },
      { fromStatusKey: 'ON_HOLD', toStatusKey: 'IN_PROGRESS', label: 'Resume', fromPort: 'LEFT_TOP', toPort: 'RIGHT_TOP' },
      { fromStatusKey: 'ON_HOLD', toStatusKey: 'DONE', label: 'Close on hold', fromPort: 'BOTTOM_CENTER', toPort: 'RIGHT_CENTER' },
      { fromStatusKey: 'IN_REVIEW', toStatusKey: 'DONE', label: 'Approve', fromPort: 'BOTTOM_CENTER', toPort: 'TOP_CENTER' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'IN_REVIEW', label: 'Submit for review', fromPort: 'BOTTOM_CENTER', toPort: 'TOP_CENTER' },
      { fromStatusKey: 'REOPENED', toStatusKey: 'IN_PROGRESS', label: 'Resume work', fromPort: 'RIGHT_TOP', toPort: 'LEFT_TOP' },
      { fromStatusKey: 'DONE', toStatusKey: 'REOPENED', label: 'Reopen', fromPort: 'LEFT_CENTER', toPort: 'BOTTOM_CENTER' },
      { fromStatusKey: 'IN_REVIEW', toStatusKey: 'IN_PROGRESS', label: 'Request changes', fromPort: 'TOP_LEFT', toPort: 'BOTTOM_LEFT' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'TODO', label: 'Return to backlog', fromPort: 'TOP_LEFT', toPort: 'BOTTOM_LEFT' },
    ],
  },
  {
    name: 'DEFAULT: Service Desk Workflow',
    description: 'Customer support and incident management workflow',
    nodes: [
      { statusKey: null, posX: 105, posY: 75 }, // Start
      { statusKey: 'OPEN', posX: 300, posY: 200 },
      { statusKey: 'IN_PROGRESS', posX: 330, posY: 435 },
      { statusKey: 'WAITING_FOR_CUSTOMER', posX: 720, posY: 435 },
      { statusKey: 'CANCELLED', posX: -45, posY: 435 },
      { statusKey: 'RESOLVED', posX: 420, posY: 645 },
      { statusKey: 'CLOSED', posX: 795, posY: 645 },
    ],
    transitions: [
      { fromStatusKey: null, toStatusKey: 'OPEN', fromPort: 'BOTTOM_CENTER', toPort: 'LEFT_CENTER' },
      { fromStatusKey: 'OPEN', toStatusKey: 'IN_PROGRESS', label: 'Start work', fromPort: 'BOTTOM_CENTER', toPort: 'TOP_CENTER' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'WAITING_FOR_CUSTOMER', label: 'Wait for customer', fromPort: 'RIGHT_BOTTOM', toPort: 'LEFT_BOTTOM' },
      { fromStatusKey: 'WAITING_FOR_CUSTOMER', toStatusKey: 'IN_PROGRESS', label: 'Customer responded', fromPort: 'LEFT_TOP', toPort: 'RIGHT_TOP' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'RESOLVED', label: 'Resolve', fromPort: 'BOTTOM_CENTER', toPort: 'TOP_CENTER' },
      { fromStatusKey: 'RESOLVED', toStatusKey: 'CLOSED', label: 'Close', fromPort: 'RIGHT_CENTER', toPort: 'LEFT_CENTER' },
      { fromStatusKey: 'OPEN', toStatusKey: 'CANCELLED', label: 'Cancel', fromPort: 'BOTTOM_LEFT', toPort: 'TOP_RIGHT' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'CANCELLED', label: 'Cancel', fromPort: 'LEFT_BOTTOM', toPort: 'RIGHT_BOTTOM' },
      { fromStatusKey: 'CANCELLED', toStatusKey: 'OPEN', label: 'Reopen', fromPort: 'TOP_CENTER', toPort: 'LEFT_BOTTOM' },
      { fromStatusKey: 'RESOLVED', toStatusKey: 'OPEN', label: 'Reopen', fromPort: 'TOP_RIGHT', toPort: 'RIGHT_CENTER' },
    ],
  },
  {
    name: 'DEFAULT: Project & Planning Workflow',
    description: 'Suitable for milestones, actions, or risks with review and closure checkpoints',
    nodes: [
      { statusKey: null, posX: 240, posY: -30 }, // Start
      { statusKey: 'TODO', posX: 405, posY: 90 }, // To Do
      { statusKey: 'IN_PROGRESS', posX: 390, posY: 285 }, // In Progress
      { statusKey: 'ON_HOLD', posX: -15, posY: 285 }, // On Hold
      { statusKey: 'IN_REVIEW', posX: 390, posY: 510 }, // In Review
      { statusKey: 'COMPLETED', posX: 420, posY: 735 }, // Completed
      { statusKey: 'CLOSED', posX: 765, posY: 735 }, // Closed
    ],
    transitions: [
      { fromStatusKey: null, toStatusKey: 'TODO', fromPort: 'BOTTOM_CENTER', toPort: 'LEFT_CENTER' },
      { fromStatusKey: 'TODO', toStatusKey: 'IN_PROGRESS', label: 'Start work', fromPort: 'BOTTOM_CENTER', toPort: 'TOP_CENTER' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'ON_HOLD', label: 'Pause', fromPort: 'LEFT_BOTTOM', toPort: 'RIGHT_BOTTOM' },
      { fromStatusKey: 'ON_HOLD', toStatusKey: 'IN_PROGRESS', label: 'Resume', fromPort: 'RIGHT_TOP', toPort: 'LEFT_TOP' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'IN_REVIEW', label: 'Submit for review', fromPort: 'BOTTOM_CENTER', toPort: 'TOP_CENTER' },
      { fromStatusKey: 'IN_REVIEW', toStatusKey: 'IN_PROGRESS', label: 'Rework', fromPort: 'TOP_LEFT', toPort: 'BOTTOM_LEFT' },
      { fromStatusKey: 'IN_REVIEW', toStatusKey: 'COMPLETED', label: 'Approve', fromPort: 'BOTTOM_CENTER', toPort: 'TOP_CENTER' },
      { fromStatusKey: 'COMPLETED', toStatusKey: 'IN_REVIEW', label: 'Request changes', fromPort: 'TOP_LEFT', toPort: 'BOTTOM_LEFT' },
      { fromStatusKey: 'COMPLETED', toStatusKey: 'CLOSED', label: 'Archive', fromPort: 'RIGHT_CENTER', toPort: 'LEFT_CENTER' },
    ],
  },
  {
    name: 'DEFAULT: Simplified Universal Workflow',
    description: 'Minimal three-state workflow for any activity type',
    nodes: [
      { statusKey: null, posX: 120, posY: 45 }, // Start
      { statusKey: 'OPEN', posX: 270, posY: 195 },
      { statusKey: 'IN_PROGRESS', posX: 300, posY: 435 },
      { statusKey: 'DONE', posX: 705, posY: 435 },
    ],
    transitions: [
      { fromStatusKey: null, toStatusKey: 'OPEN', fromPort: 'BOTTOM_CENTER', toPort: 'LEFT_CENTER' },
      { fromStatusKey: 'OPEN', toStatusKey: 'IN_PROGRESS', label: 'Start work', fromPort: 'BOTTOM_CENTER', toPort: 'TOP_CENTER' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'DONE', label: 'Complete', fromPort: 'RIGHT_CENTER', toPort: 'LEFT_CENTER' },
      { fromStatusKey: 'OPEN', toStatusKey: 'DONE', label: 'Cancel', fromPort: 'RIGHT_TOP', toPort: 'TOP_RIGHT' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'OPEN', label: 'Return to queue', fromPort: 'TOP_LEFT', toPort: 'BOTTOM_LEFT' },
      { fromStatusKey: 'DONE', toStatusKey: 'OPEN', label: 'Reopen', fromPort: 'TOP_LEFT', toPort: 'RIGHT_BOTTOM' },
    ],
  },
  {
    name: 'DEFAULT: Task Workflow',
    description: 'Simple task management workflow with To Do, In Progress, and Done states',
    nodes: [
      { statusKey: null, posX: 135, posY: -150 }, // Start
      { statusKey: 'TODO', posX: 300, posY: 15 },
      { statusKey: 'IN_PROGRESS', posX: 300, posY: 360 },
      { statusKey: 'DONE', posX: 660, posY: 195 },
    ],
    transitions: [
      { fromStatusKey: null, toStatusKey: 'TODO', label: 'To Do', fromPort: 'BOTTOM_CENTER', toPort: 'LEFT_CENTER' },
      { fromStatusKey: 'TODO', toStatusKey: 'IN_PROGRESS', label: 'In Progress', fromPort: 'BOTTOM_RIGHT', toPort: 'TOP_RIGHT' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'TODO', label: 'To Do', fromPort: 'TOP_LEFT', toPort: 'BOTTOM_LEFT' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'DONE', label: 'Done', fromPort: 'RIGHT_TOP', toPort: 'BOTTOM_LEFT' },
      { fromStatusKey: 'DONE', toStatusKey: 'IN_PROGRESS', label: 'In Progress', fromPort: 'BOTTOM_RIGHT', toPort: 'RIGHT_BOTTOM' },
      { fromStatusKey: 'TODO', toStatusKey: 'DONE', label: 'Done', fromPort: 'RIGHT_BOTTOM', toPort: 'TOP_LEFT' },
      { fromStatusKey: 'DONE', toStatusKey: 'TODO', label: 'To Do', fromPort: 'TOP_RIGHT', toPort: 'RIGHT_TOP' },
    ],
  },
];

export async function seedActivityFlows() {
  console.log('🌱 Seeding default activity flows...');

  for (const flowDef of defaultFlows) {
    // Check if flow already exists
    const existing = await prisma.activityFlow.findFirst({
      where: { name: flowDef.name },
    });

    if (existing) {
      console.log(`  → Flow already exists: ${flowDef.name}`);
      continue;
    }

    // 1. Create flow
    const flow = await prisma.activityFlow.create({
      data: {
        name: flowDef.name,
        description: flowDef.description,
      },
    });

    // 2. Create v1 PUBLISHED version
    const v1 = await prisma.activityFlowVersion.create({
      data: {
        flowId: flow.id,
        versionNumber: 1,
        status: 'PUBLISHED',
        publishedAt: new Date(),
      },
    });

    // 3. Create nodes in v1 and build lookup
    const v1NodeIdMap = new Map<string | null, string>();

    for (const nodeDef of flowDef.nodes) {
      const statusId = nodeDef.statusKey
        ? (await prisma.activityStatus.findUnique({ where: { key: nodeDef.statusKey } }))?.id
        : null;

      if (nodeDef.statusKey && !statusId) {
        console.warn(`  ⚠️  Status ${nodeDef.statusKey} not found, skipping node`);
        continue;
      }

      const node = await prisma.activityFlowNodeVersion.create({
        data: {
          flowVersionId: v1.id,
          statusId,
          isInitial: nodeDef.statusKey === null,
          label: nodeDef.label || '',
          description: statusId
            ? (await prisma.activityStatus.findUnique({ where: { id: statusId } }))?.defaultDescription || ''
            : 'Start',
          posX: nodeDef.posX,
          posY: nodeDef.posY,
        },
      });

      v1NodeIdMap.set(nodeDef.statusKey, node.id);
    }

    // 4. Create transitions in v1
    for (const transDef of flowDef.transitions) {
      const fromNodeId = v1NodeIdMap.get(transDef.fromStatusKey);
      const toNodeId = v1NodeIdMap.get(transDef.toStatusKey);

      if (!fromNodeId || !toNodeId) {
        console.warn(`  ⚠️  Transition ${transDef.fromStatusKey} → ${transDef.toStatusKey} missing nodes, skipping`);
        continue;
      }

      await prisma.activityFlowTransitionVersion.create({
        data: {
          flowVersionId: v1.id,
          fromNodeId,
          toNodeId,
          fromPort: (transDef.fromPort || 'RIGHT_CENTER') as any,
          toPort: (transDef.toPort || 'LEFT_CENTER') as any,
          label: transDef.label || '',
          style: 'DASHED',
        },
      });
    }

    // 5. Create v0 DRAFT (clone of v1)
    const v0 = await prisma.activityFlowVersion.create({
      data: {
        flowId: flow.id,
        versionNumber: 0,
        status: 'DRAFT',
      },
    });

    // Clone nodes to v0
    const v0NodeIdMap = new Map<string | null, string>();

    for (const nodeDef of flowDef.nodes) {
      const statusId = nodeDef.statusKey
        ? (await prisma.activityStatus.findUnique({ where: { key: nodeDef.statusKey } }))?.id
        : null;

      const node = await prisma.activityFlowNodeVersion.create({
        data: {
          flowVersionId: v0.id,
          statusId,
          isInitial: nodeDef.statusKey === null,
          label: nodeDef.label || '',
          description: statusId
            ? (await prisma.activityStatus.findUnique({ where: { id: statusId } }))?.defaultDescription || ''
            : 'Start',
          posX: nodeDef.posX,
          posY: nodeDef.posY,
        },
      });

      v0NodeIdMap.set(nodeDef.statusKey, node.id);
    }

    // Clone transitions to v0
    for (const transDef of flowDef.transitions) {
      const fromNodeId = v0NodeIdMap.get(transDef.fromStatusKey);
      const toNodeId = v0NodeIdMap.get(transDef.toStatusKey);

      if (!fromNodeId || !toNodeId) {
        continue;
      }

      await prisma.activityFlowTransitionVersion.create({
        data: {
          flowVersionId: v0.id,
          fromNodeId,
          toNodeId,
          fromPort: (transDef.fromPort || 'RIGHT_CENTER') as any,
          toPort: (transDef.toPort || 'LEFT_CENTER') as any,
          label: transDef.label || '',
          style: 'DASHED',
        },
      });
    }

    // 6. Update flow pointers
    await prisma.activityFlow.update({
      where: { id: flow.id },
      data: {
        latestPublishedVersionNumber: 1,
        latestPublishedVersionId: v1.id,
        currentDraftVersionId: v0.id,
      },
    });

    console.log(`  ✓ Created flow: ${flowDef.name} (v1 published + v0 draft, ${flowDef.nodes.length} nodes, ${flowDef.transitions.length} transitions)`);
  }

  console.log('✅ Activity flows seeded');
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedActivityFlows()
    .then(() => {
      console.log('✅ Seed completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Seed failed:', error);
      process.exit(1);
    });
}

