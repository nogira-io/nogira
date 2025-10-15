# Activity Flow Version System Migration

## Overview
Migrate from single-version flows (ActivityFlow with isDraft flag) to multi-version system (ActivityFlow + ActivityFlowVersion with v0 draft bucket).

## Schema Changes

### New Models Added:
1. **ActivityFlowVersion** - Version container (v0 = draft, v1+ = published)
2. **ActivityFlowNodeVersion** - Nodes per version
3. **ActivityFlowTransitionVersion** - Transitions per version

### Modified Models:
1. **ActivityFlow** - Removed version/isDraft, added version pointers
2. **ActivityFlowAssignment** - Added pinnedVersionNumber
3. **User** - Added publishedFlows and editedFlows relations

### Old Models (to be removed after migration):
1. **ActivityFlowNode** - Replaced by ActivityFlowNodeVersion
2. **ActivityFlowTransition** - Replaced by ActivityFlowTransitionVersion

## Migration Strategy

### For Each Existing ActivityFlow:

#### Case 1: isDraft = true (unpublished draft)
```
1. Create ActivityFlowVersion:
   - versionNumber = 0
   - status = 'DRAFT'
   - Copy definitionJson
2. Copy nodes → ActivityFlowNodeVersion (flowVersionId = v0.id)
3. Copy transitions → ActivityFlowTransitionVersion (flowVersionId = v0.id)
4. Update ActivityFlow:
   - currentDraftVersionId = v0.id
   - latestPublishedVersionNumber = 0 (never published)
   - latestPublishedVersionId = null
```

#### Case 2: isDraft = false (published)
```
1. Create ActivityFlowVersion (published):
   - versionNumber = <existing version number>
   - status = 'PUBLISHED'
   - publishedAt = flow.updatedAt (best guess)
   - Copy definitionJson
2. Copy nodes → ActivityFlowNodeVersion (flowVersionId = vN.id)
3. Copy transitions → ActivityFlowTransitionVersion (flowVersionId = vN.id)
4. Create ActivityFlowVersion (draft):
   - versionNumber = 0
   - status = 'DRAFT'
   - Clone nodes/transitions from vN (or leave empty)
5. Update ActivityFlow:
   - latestPublishedVersionNumber = <existing version>
   - latestPublishedVersionId = vN.id
   - currentDraftVersionId = v0.id
```

### Cleanup:
```
1. Drop old tables:
   - ActivityFlowNode
   - ActivityFlowTransition
2. Remove columns from ActivityFlow:
   - version
   - isDraft
   - definitionJson (moved to versions)
```

## Migration Script Location

**File**: `nogira/nogira-core/src/migrate-flow-versions.ts`

**Run**: `docker exec nogira-core node dist/migrate-flow-versions.js`

## Rollback Plan

**Backup before migration:**
```sql
-- Backup tables
CREATE TABLE ActivityFlow_backup AS SELECT * FROM "ActivityFlow";
CREATE TABLE ActivityFlowNode_backup AS SELECT * FROM "ActivityFlowNode";
CREATE TABLE ActivityFlowTransition_backup AS SELECT * FROM "ActivityFlowTransition";
```

**Restore if needed:**
```sql
-- Drop new tables
DROP TABLE "ActivityFlowTransitionVersion";
DROP TABLE "ActivityFlowNodeVersion";
DROP TABLE "ActivityFlowVersion";

-- Restore old schema (revert Prisma schema first)
-- Then restore data from backups
```

## Testing Checklist

- [ ] Existing draft flows (isDraft=true) become v0
- [ ] Existing published flows (isDraft=false) become vN + v0
- [ ] All nodes copied correctly
- [ ] All transitions copied correctly
- [ ] Flow assignments still work
- [ ] Can edit v0 draft
- [ ] Can publish v0 → creates v(n+1)
- [ ] Workspace settings show correct versions
- [ ] Delete flow shows all versions

## Post-Migration Verification

```sql
-- Check all flows have v0 draft
SELECT f.name, 
       f."latestPublishedVersionNumber",
       (SELECT COUNT(*) FROM "ActivityFlowVersion" WHERE "flowId" = f.id AND "versionNumber" = 0) as has_draft,
       (SELECT COUNT(*) FROM "ActivityFlowVersion" WHERE "flowId" = f.id AND "versionNumber" > 0) as published_count
FROM "ActivityFlow" f;

-- Should show: all flows have has_draft = 1
```

## Next Steps (Phase 2 & 3)

### Phase 2: Backend API Updates
- Modify all flow endpoints to work with versions
- Add version history endpoint
- Add reset draft endpoint
- Update publish logic to clone v0 → v(n+1)

### Phase 3: Frontend UI Updates
- Update FlowEditor to work with versions
- Add version selector/history modal
- Add Reset Draft button
- Update workspace settings with version pinning
- Update flow list table with version info

