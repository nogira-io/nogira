# Phase 2: Backend API Updates for Flow Version System

## Status: Ready to Implement
**Prerequisites**: Phase 1 (Schema + Migration) ✅ Complete

---

## Files to Update

### 1. `src/routes/activity-flows.ts` (Primary)

#### Current Errors to Fix:
- Line 14: `nodes` in `_count` → change to version-based count
- Line 37: `nodes` include → change to load from v0 or latest published
- Line 90: `nodes` in create → create v0 version with nodes
- Line 112: `nodes` include → load from version
- Lines 121-122: `flow.nodes` → access via version
- Line 142: `nodes` include → load from version
- Lines 279-280: `isDraft`, `flow.version` → use version system

#### Endpoints to Modify:

**GET /api/activity-flows** (List all flows)
```typescript
// Return:
{
  id, name, description,
  latestPublishedVersionNumber,
  hasDraft: currentDraftVersionId !== null,
  _count: { versions, assignments },
  updatedAt
}
```

**GET /api/activity-flows/:id** (Get flow for editing)
```typescript
// Logic:
1. Fetch flow with currentDraftVersionId
2. Load v0 draft (nodes, transitions)
3. Return: flow + v0 data
4. If ?version=N query param, load vN instead (read-only)
```

**POST /api/activity-flows** (Create new flow)
```typescript
// Logic:
1. Create ActivityFlow
2. Create ActivityFlowVersion (versionNumber=0, status='DRAFT')
3. Create Start node in v0 with default "To Do" node
4. Create transition Start → To Do
5. Set currentDraftVersionId
6. Return flow + v0.id
```

**PATCH /api/activity-flows/:id** (Save draft)
```typescript
// Logic:
1. Get currentDraftVersionId (v0)
2. Delete existing nodes/transitions in v0
3. Create new nodes/transitions in v0
4. Update flow.name if changed
5. Update lastEditedByUserId (from req.user)
6. Return success
```

**POST /api/activity-flows/:id/publish** (Publish v0 → v(n+1))
```typescript
// Logic:
1. Get currentDraftVersionId (v0)
2. Validate:
   - Start has ≥1 outgoing
   - All non-Start nodes have ≥1 incoming
3. Calculate n = latestPublishedVersionNumber + 1
4. Create ActivityFlowVersion (versionNumber=n, status='PUBLISHED')
5. Clone v0 nodes → vN nodes
6. Clone v0 transitions → vN transitions
7. Update flow:
   - latestPublishedVersionNumber = n
   - latestPublishedVersionId = vN.id
8. Set publishedByUserId (from req.user)
9. v0 remains unchanged for next edit
10. Return { version: n, publishedAt }
```

**DELETE /api/activity-flows/:id** (Delete flow)
```typescript
// Logic:
1. Check assignments (existing logic)
2. Fetch all versions with publishedAt
3. Return error with version list:
   {
     message: "Cannot delete",
     versions: [
       { versionNumber: 3, publishedAt: "2025-10-15", publishedBy: "Frank" },
       { versionNumber: 2, publishedAt: "2025-10-14", publishedBy: "Frank" },
       { versionNumber: 1, publishedAt: "2025-10-13", publishedBy: "Frank" },
       { versionNumber: 0, status: "DRAFT", lastEditedBy: "Frank" }
     ],
     usedBy: [...]
   }
4. If confirmed, cascade delete (Prisma handles versions/nodes/transitions)
```

#### New Endpoints to Add:

**GET /api/activity-flows/:id/versions** (List all versions)
```typescript
// Return:
[
  { versionNumber: 3, status: 'PUBLISHED', publishedAt, publishedBy: { id, fullName } },
  { versionNumber: 2, status: 'PUBLISHED', publishedAt, publishedBy: { id, fullName } },
  { versionNumber: 1, status: 'PUBLISHED', publishedAt, publishedBy: { id, fullName } },
  { versionNumber: 0, status: 'DRAFT', updatedAt, lastEditedBy: { id, fullName } }
]
```

**POST /api/activity-flows/:id/reset-draft** (Copy latest published → v0)
```typescript
// Logic:
1. Get latestPublishedVersionId
2. Load vN nodes and transitions
3. Delete v0 nodes and transitions
4. Clone vN → v0
5. Return success
```

---

### 2. `src/routes/activity-statuses.ts`

#### Current Errors:
- Lines 130, 139-143: `flow.version` → change to `latestPublishedVersionNumber`
- Line 139: `node.flow` → need to join through version

#### Fix:
```typescript
// In GET /api/activity-statuses/:id/usage
const flowNodes = await prisma.activityFlowNodeVersion.findMany({
  where: { statusId: id },
  include: {
    flowVersion: {
      include: {
        flow: {
          select: { id: true, name: true, latestPublishedVersionNumber: true }
        }
      }
    }
  }
});

// Map to unique flows
const flows = flowNodes.map(node => ({
  id: node.flowVersion.flow.id,
  name: node.flowVersion.flow.name,
  version: node.flowVersion.flow.latestPublishedVersionNumber
}));
```

---

### 3. `src/routes/activity-flow-schemas.ts`

#### Current Errors:
- Lines 34, 86: `version` select → change to `latestPublishedVersionNumber`

#### Fix:
```typescript
// In flow selects, change:
flow: {
  select: {
    id: true,
    name: true,
    latestPublishedVersionNumber: true  // was: version
  }
}
```

---

### 4. `src/routes/workspaces.ts`

#### Current Errors:
- Line 339: `version` select → `latestPublishedVersionNumber`
- Lines 360-364: Missing includes for screenScheme, activityFlowSchema

#### Fix:
```typescript
// Add includes in workspace query
include: {
  screenScheme: {
    include: {
      activityTypeScheme: true,
      fieldScheme: true
    }
  },
  activityFlowSchema: {
    include: {
      activityTypeScheme: true,
      assignments: {
        include: {
          activityType: true,
          flow: {
            select: {
              id: true,
              name: true,
              latestPublishedVersionNumber: true
            }
          }
        }
      }
    }
  },
  _count: {
    select: { activities: true }
  }
}
```

---

### 5. `src/seed-activity-flows.ts`

#### Current Errors:
- Line 136: `version` in create → remove, use version system

#### Complete Rewrite Needed:
```typescript
export async function seedActivityFlows() {
  for (const flowDef of defaultFlows) {
    // Check if flow exists
    const existing = await prisma.activityFlow.findFirst({
      where: { name: flowDef.name }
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
      }
    });

    // 2. Create v1 PUBLISHED
    const v1 = await prisma.activityFlowVersion.create({
      data: {
        flowId: flow.id,
        versionNumber: 1,
        status: 'PUBLISHED',
        publishedAt: new Date(),
      }
    });

    // 3. Create nodes in v1
    const nodeIdMap = new Map();
    for (const nodeDef of flowDef.nodes) {
      const statusId = nodeDef.statusKey
        ? (await prisma.activityStatus.findUnique({ where: { key: nodeDef.statusKey } }))?.id
        : null;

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
        }
      });

      nodeIdMap.set(nodeDef.statusKey, node.id);
    }

    // 4. Create transitions in v1
    for (const transDef of flowDef.transitions) {
      const fromNodeId = nodeIdMap.get(transDef.fromStatusKey);
      const toNodeId = nodeIdMap.get(transDef.toStatusKey);

      if (fromNodeId && toNodeId) {
        await prisma.activityFlowTransitionVersion.create({
          data: {
            flowVersionId: v1.id,
            fromNodeId,
            toNodeId,
            fromPort: (transDef.fromPort || 'RIGHT_CENTER') as any,
            toPort: (transDef.toPort || 'LEFT_CENTER') as any,
            label: transDef.label || '',
            style: 'DASHED',
          }
        });
      }
    }

    // 5. Create v0 DRAFT (clone of v1)
    const v0 = await prisma.activityFlowVersion.create({
      data: {
        flowId: flow.id,
        versionNumber: 0,
        status: 'DRAFT',
      }
    });

    // Clone nodes to v0
    const v0NodeIdMap = new Map();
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
        }
      });

      v0NodeIdMap.set(nodeDef.statusKey, node.id);
    }

    // Clone transitions to v0
    for (const transDef of flowDef.transitions) {
      const fromNodeId = v0NodeIdMap.get(transDef.fromStatusKey);
      const toNodeId = v0NodeIdMap.get(transDef.toStatusKey);

      if (fromNodeId && toNodeId) {
        await prisma.activityFlowTransitionVersion.create({
          data: {
            flowVersionId: v0.id,
            fromNodeId,
            toNodeId,
            fromPort: (transDef.fromPort || 'RIGHT_CENTER') as any,
            toPort: (transDef.toPort || 'LEFT_CENTER') as any,
            label: transDef.label || '',
            style: 'DASHED',
          }
        });
      }
    }

    // 6. Update flow pointers
    await prisma.activityFlow.update({
      where: { id: flow.id },
      data: {
        latestPublishedVersionNumber: 1,
        latestPublishedVersionId: v1.id,
        currentDraftVersionId: v0.id,
      }
    });

    console.log(`  ✓ Created ${flowDef.name}: v1 published + v0 draft`);
  }
}
```

---

## Implementation Order

1. ✅ Schema updated (Phase 1)
2. ⏳ Fix `src/seed-activity-flows.ts` (creates v0 + v1)
3. ⏳ Fix `src/routes/activity-flows.ts` (all endpoints)
4. ⏳ Fix `src/routes/activity-statuses.ts` (usage endpoint)
5. ⏳ Fix `src/routes/activity-flow-schemas.ts` (version references)
6. ⏳ Fix `src/routes/workspaces.ts` (includes)
7. ⏳ Test with fresh bootstrap
8. ⏳ Phase 3: Frontend updates

---

## Testing Strategy

### Step 1: Fix Compilation
- Update all 5 files above
- Run `npm run build` until no errors

### Step 2: Test Bootstrap
- Delete InstanceSettings
- Restart core
- Verify 4 default flows created with v0 + v1

### Step 3: Test CRUD
- Create new flow via API → should create v0
- Save draft → should update v0
- Publish → should create v1, keep v0
- Edit again → should update v0
- Publish → should create v2

### Step 4: Test Validation
- Try publish with no Start transitions → should fail
- Try publish with orphaned node → should fail
- Fix issues, publish → should succeed

---

## Next Session Checklist

- [ ] Update seed file (create v0 + v1)
- [ ] Update activity-flows.ts (all endpoints)
- [ ] Update activity-statuses.ts (usage query)
- [ ] Update activity-flow-schemas.ts (version refs)
- [ ] Update workspaces.ts (includes)
- [ ] Test bootstrap with new seeds
- [ ] Test API endpoints manually
- [ ] Prepare Phase 3 (Frontend) plan

