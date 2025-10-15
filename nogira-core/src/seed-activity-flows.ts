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
  }>;
};

const defaultFlows: FlowDefinition[] = [
  {
    name: 'DEFAULT: Software Delivery Workflow',
    description: 'Minimal, flexible flow supporting both Kanban and Scrum',
    nodes: [
      { statusKey: null, posX: 100, posY: 200 }, // Start
      { statusKey: 'TODO', posX: 300, posY: 200 },
      { statusKey: 'IN_PROGRESS', posX: 500, posY: 200 },
      { statusKey: 'IN_REVIEW', posX: 700, posY: 200 },
      { statusKey: 'DONE', posX: 900, posY: 200 },
      { statusKey: 'ON_HOLD', posX: 500, posY: 350 },
      { statusKey: 'REOPENED', posX: 700, posY: 50 },
    ],
    transitions: [
      { fromStatusKey: null, toStatusKey: 'TODO' },
      { fromStatusKey: 'TODO', toStatusKey: 'IN_PROGRESS' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'IN_REVIEW' },
      { fromStatusKey: 'IN_REVIEW', toStatusKey: 'DONE' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'ON_HOLD' },
      { fromStatusKey: 'ON_HOLD', toStatusKey: 'IN_PROGRESS' },
      { fromStatusKey: 'IN_REVIEW', toStatusKey: 'REOPENED' },
      { fromStatusKey: 'REOPENED', toStatusKey: 'IN_PROGRESS' },
    ],
  },
  {
    name: 'DEFAULT: Service Desk Workflow',
    description: 'Customer support and incident management workflow',
    nodes: [
      { statusKey: null, posX: 100, posY: 200 }, // Start
      { statusKey: 'OPEN', posX: 300, posY: 200 },
      { statusKey: 'IN_PROGRESS', posX: 500, posY: 200 },
      { statusKey: 'WAITING_FOR_CUSTOMER', posX: 500, posY: 350 },
      { statusKey: 'RESOLVED', posX: 700, posY: 200 },
      { statusKey: 'CLOSED', posX: 900, posY: 200 },
      { statusKey: 'CANCELLED', posX: 700, posY: 50 },
    ],
    transitions: [
      { fromStatusKey: null, toStatusKey: 'OPEN' },
      { fromStatusKey: 'OPEN', toStatusKey: 'IN_PROGRESS' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'WAITING_FOR_CUSTOMER' },
      { fromStatusKey: 'WAITING_FOR_CUSTOMER', toStatusKey: 'IN_PROGRESS' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'RESOLVED' },
      { fromStatusKey: 'RESOLVED', toStatusKey: 'CLOSED' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'CANCELLED' },
    ],
  },
  {
    name: 'DEFAULT: Project & Planning Workflow',
    description: 'Suitable for milestones, actions, or risks with review and closure checkpoints',
    nodes: [
      { statusKey: null, posX: 100, posY: 200 }, // Start
      { statusKey: 'TODO', posX: 300, posY: 200 },
      { statusKey: 'IN_PROGRESS', posX: 500, posY: 200 },
      { statusKey: 'IN_REVIEW', posX: 700, posY: 200, label: 'Review' },
      { statusKey: 'COMPLETED', posX: 900, posY: 200 },
      { statusKey: 'CLOSED', posX: 1100, posY: 200 },
      { statusKey: 'ON_HOLD', posX: 500, posY: 350 },
    ],
    transitions: [
      { fromStatusKey: null, toStatusKey: 'TODO' },
      { fromStatusKey: 'TODO', toStatusKey: 'IN_PROGRESS' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'IN_REVIEW' },
      { fromStatusKey: 'IN_REVIEW', toStatusKey: 'COMPLETED' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'ON_HOLD' },
      { fromStatusKey: 'ON_HOLD', toStatusKey: 'IN_PROGRESS' },
      { fromStatusKey: 'COMPLETED', toStatusKey: 'CLOSED' },
    ],
  },
  {
    name: 'DEFAULT: Simplified Universal Workflow',
    description: 'Minimal three-state workflow for any activity type',
    nodes: [
      { statusKey: null, posX: 100, posY: 200 }, // Start
      { statusKey: 'OPEN', posX: 300, posY: 200 },
      { statusKey: 'IN_PROGRESS', posX: 500, posY: 200 },
      { statusKey: 'DONE', posX: 700, posY: 200 },
    ],
    transitions: [
      { fromStatusKey: null, toStatusKey: 'OPEN' },
      { fromStatusKey: 'OPEN', toStatusKey: 'IN_PROGRESS' },
      { fromStatusKey: 'IN_PROGRESS', toStatusKey: 'DONE' },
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

    // Create flow
    const flow = await prisma.activityFlow.create({
      data: {
        name: flowDef.name,
        description: flowDef.description,
        version: 1,
        isDraft: false, // Published by default
      },
    });

    // Create nodes and build lookup
    const nodeIdMap = new Map<string | null, string>(); // statusKey -> nodeId

    for (const nodeDef of flowDef.nodes) {
      const statusId = nodeDef.statusKey
        ? (await prisma.activityStatus.findUnique({ where: { key: nodeDef.statusKey } }))?.id
        : null;

      if (nodeDef.statusKey && !statusId) {
        console.warn(`  ⚠️  Status ${nodeDef.statusKey} not found, skipping node`);
        continue;
      }

      const node = await prisma.activityFlowNode.create({
        data: {
          flowId: flow.id,
          statusId,
          isInitial: nodeDef.statusKey === null, // Start node is initial
          label: nodeDef.label || '',
          description: statusId
            ? (await prisma.activityStatus.findUnique({ where: { id: statusId } }))?.defaultDescription || ''
            : 'Start',
          posX: nodeDef.posX,
          posY: nodeDef.posY,
        },
      });

      nodeIdMap.set(nodeDef.statusKey, node.id);
    }

    // Create transitions
    for (const transDef of flowDef.transitions) {
      const fromNodeId = nodeIdMap.get(transDef.fromStatusKey);
      const toNodeId = nodeIdMap.get(transDef.toStatusKey);

      if (!fromNodeId || !toNodeId) {
        console.warn(`  ⚠️  Transition ${transDef.fromStatusKey} → ${transDef.toStatusKey} missing nodes, skipping`);
        continue;
      }

      await prisma.activityFlowTransition.create({
        data: {
          flowId: flow.id,
          fromNodeId,
          fromPort: 'RIGHT_CENTER',
          toNodeId,
          toPort: 'LEFT_CENTER',
          label: transDef.label || '',
          style: 'DASHED',
        },
      });
    }

    console.log(`  ✓ Created flow: ${flowDef.name} (${flowDef.nodes.length} nodes, ${flowDef.transitions.length} transitions)`);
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

