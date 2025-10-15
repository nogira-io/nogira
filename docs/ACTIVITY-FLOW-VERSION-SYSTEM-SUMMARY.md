# Activity Flow Version System - Implementation Summary

**Date:** October 15, 2025  
**Status:** ✅ Complete (Phase 2 - Backend + UI Fixes)

---

## Overview

Implemented a comprehensive multi-version system for Activity Flows with a permanent v0 draft bucket and v1+ published versions. This allows users to edit flows without affecting the published version, and publish changes as new versions.

---

## Key Concepts

### Version Structure
- **v0 (Draft)**: Permanent editable bucket for all changes
- **v1, v2, v3...**: Immutable published versions
- **Publishing**: Clones v0 → v(n+1), v0 remains for next edit

### Workflow
1. **Create Flow** → Creates v0 draft with Start + To Do nodes
2. **Edit & Save** → Updates v0 draft
3. **Publish** → Clones v0 to v1 (or v2, v3...), v0 stays unchanged
4. **Edit Again** → Modifies v0, publish creates next version
5. **Reset Draft** → Copies latest published → v0 (discards changes)

---

## Database Schema Changes

### New Models
```prisma
ActivityFlowVersion {
  versionNumber: Int        // 0 = DRAFT, 1+ = PUBLISHED
  status: String            // 'DRAFT' | 'PUBLISHED'
  publishedAt: DateTime?
  publishedByUserId: String?
  lastEditedByUserId: String?
}

ActivityFlowNodeVersion {
  flowVersionId: String     // Links to version, not flow
  statusId: String?
  posX, posY: Float
  label, description: String
}

ActivityFlowTransitionVersion {
  flowVersionId: String
  fromNodeId, toNodeId: String
  fromPort, toPort: FlowPort
  label: String
}
```

### Modified Models
```prisma
ActivityFlow {
  // REMOVED: version, isDraft, nodes, transitions
  
  // ADDED:
  latestPublishedVersionNumber: Int  // 0 = never published
  latestPublishedVersionId: String?
  currentDraftVersionId: String?
}

ActivityFlowAssignment {
  // ADDED:
  pinnedVersionNumber: Int?  // null = use latest, N = pin to vN
}
```

---

## Backend API Changes

### Updated Endpoints

#### `GET /api/activity-flows` (List)
**Returns:**
```json
{
  "id": "...",
  "name": "DEFAULT: Software Delivery Workflow",
  "latestPublishedVersionNumber": 1,
  "currentDraftVersionId": "...",
  "hasDraft": false,  // true if v0 differs from latest published
  "_count": {
    "versions": 2,
    "assignments": 0
  }
}
```

**hasDraft Logic:**
- Compares v0 nodes/transitions with latest published version
- `true` if counts differ or content differs (excluding IDs)
- `false` if identical
- Always `true` if never published

#### `GET /api/activity-flows/:id` (Get for editing)
**Query Params:**
- Default: Loads v0 draft
- `?version=N`: Loads specific published version (read-only)

**Returns:**
```json
{
  "id": "...",
  "name": "...",
  "latestPublishedVersionNumber": 1,
  "nodes": [...],        // from v0 or specified version
  "transitions": [...]   // from v0 or specified version
}
```

#### `POST /api/activity-flows` (Create)
**Creates:**
1. ActivityFlow
2. ActivityFlowVersion (v0 DRAFT)
3. Start node + To Do node in v0
4. Transition: Start → To Do
5. Sets `currentDraftVersionId`

#### `PATCH /api/activity-flows/:id` (Save draft)
**Updates:**
1. Deletes all v0 nodes/transitions
2. Creates new nodes/transitions in v0
3. Updates `lastEditedByUserId`
4. Flow name if changed

#### `POST /api/activity-flows/:id/publish` (Publish)
**Validation:**
- Start node must have ≥1 outgoing transition
- All non-Start nodes must have ≥1 incoming transition

**Process:**
1. Calculate n = latestPublishedVersionNumber + 1
2. Create ActivityFlowVersion (vN PUBLISHED)
3. Clone v0 nodes → vN nodes
4. Clone v0 transitions → vN transitions
5. Update flow: latestPublishedVersionNumber = n
6. Set publishedByUserId
7. **v0 remains unchanged** for next edit

**Returns:**
```json
{
  "success": true,
  "version": 2,
  "publishedAt": "2025-10-15T12:00:00Z"
}
```

#### `DELETE /api/activity-flows/:id` (Delete)
**Returns:**
- Error if flow is assigned to workspaces
- Lists all versions with metadata
- Shows usage in workspace schemes

### New Endpoints

#### `GET /api/activity-flows/:id/versions` (List versions)
**Returns:**
```json
[
  {
    "versionNumber": 3,
    "status": "PUBLISHED",
    "publishedAt": "2025-10-15T12:00:00Z",
    "publishedBy": { "id": "...", "fullName": "Frank Lapa" }
  },
  {
    "versionNumber": 0,
    "status": "DRAFT",
    "updatedAt": "2025-10-15T13:00:00Z",
    "lastEditedBy": { "id": "...", "fullName": "Frank Lapa" }
  }
]
```

#### `POST /api/activity-flows/:id/reset-draft` (Reset draft)
**Process:**
1. Loads latest published version nodes/transitions
2. Deletes v0 nodes/transitions
3. Clones latest published → v0
4. Discards all unsaved changes

---

## Frontend UI Changes

### Updated Components

#### `src/pages/ActivityFlows.tsx` (Flow List)
**Changes:**
- Type updated: `latestPublishedVersionNumber`, `hasDraft`
- Version column: Shows "v1", "v2" or "Not published"
- Draft Status column: Shows "Has draft" or "Published"
- Headers: "Latest Version" and "Draft Status"

**Display:**
```
| Name                  | Latest Version | Draft Status |
|-----------------------|----------------|--------------|
| Software Delivery     | v1             | Published    |
| New Workflow          | Not published  | Has draft    |
| Service Desk (edited) | v2             | Has draft    |
```

#### `src/pages/FlowEditor.tsx` (Flow Editor)
**Changes:**
- Type updated: `latestPublishedVersionNumber`, `currentDraftVersionId`
- Version display: "Draft (will become v2 on publish)"
- Publish button: Enabled when no unsaved changes (removed `isDraft` check)
- Save Draft: Updates v0
- Publish: Creates v(n+1), shows success modal

**Toolbar:**
```
[← Back] [Flow Name ✏️]              [Save Draft] [Publish] [Hide Palette]
         Draft (will become v2 on publish)
```

**Button Logic:**
- **Save Draft**: Disabled if no changes, enabled if changes exist
- **Publish**: Disabled if unsaved changes, enabled after saving

---

## Seed Changes

### `src/seed-activity-flows.ts`
**Process:**
1. Create ActivityFlow
2. Create v1 PUBLISHED with all nodes/transitions
3. Create v0 DRAFT (clone of v1)
4. Update flow pointers

**Result:**
- 4 default flows created
- Each has v1 PUBLISHED + v0 DRAFT
- v0 = v1 initially (no draft changes)

---

## Files Modified

### Backend (Core)
- ✅ `prisma/schema.prisma` - Schema redesign
- ✅ `src/routes/activity-flows.ts` - Complete rewrite (all endpoints)
- ✅ `src/routes/activity-statuses.ts` - Usage endpoint (version refs)
- ✅ `src/routes/activity-flow-schemas.ts` - Version references
- ✅ `src/routes/workspaces.ts` - Includes and version fields
- ✅ `src/seed-activity-flows.ts` - Create v0 + v1

### Frontend (UI)
- ✅ `src/pages/ActivityFlows.tsx` - List page (version display)
- ✅ `src/pages/FlowEditor.tsx` - Editor (type, version display, publish logic)

### Documentation
- ✅ `nogira-core/PHASE-2-BACKEND-API.md` - Implementation guide
- ✅ `nogira-ui/PHASE-3-FRONTEND-UI.md` - Future UI enhancements
- ✅ `PHASE-2-COMPLETE.md` - Completion summary
- ✅ `FLOW-VERSION-SYSTEM-IMPLEMENTATION.md` - Master plan
- ✅ `FLOWEDITOR-FIXES.md` - UI bug fixes

---

## Testing Results

### ✅ Backend API
```bash
GET /api/activity-flows
# Returns all flows with correct hasDraft flag
# Default flows: hasDraft = false (v0 = v1)
# Edited flows: hasDraft = true (v0 ≠ latest)
```

### ✅ Frontend UI
- Flow list shows correct version numbers (v1, v2, etc.)
- Draft status accurately reflects unpublished changes
- Flow editor displays "Draft (will become vX on publish)"
- Publish button enabled/disabled correctly
- Save Draft → Publish workflow works end-to-end

### ✅ Bootstrap
- Fresh instance creates 4 flows with v0 + v1
- All default flows show "Published" (no draft changes)

---

## Breaking Changes

### Removed Fields
- ❌ `ActivityFlow.version` → use `latestPublishedVersionNumber`
- ❌ `ActivityFlow.isDraft` → check `currentDraftVersionId !== null`
- ❌ `ActivityFlow.nodes` → load from `ActivityFlowNodeVersion`
- ❌ `ActivityFlow.transitions` → load from `ActivityFlowTransitionVersion`

### Migration Strategy
- **POC**: Delete InstanceSettings, fresh bootstrap
- **Production**: Run migration script to convert existing flows

---

## Next Steps (Phase 3 - Future)

### Planned Features
1. **Version History Modal** - View all versions with dates/publishers
2. **Version Viewer** - Read-only view of published versions
3. **Workspace Version Pinning** - Pin workspace to specific flow version
4. **Version Comparison** - Diff between versions
5. **Reset Draft Button** - In editor toolbar

### Reference
- `nogira-ui/PHASE-3-FRONTEND-UI.md`

---

## Performance Considerations

### Current Implementation
- `hasDraft` calculation: O(n) queries per flow in list
- Compares all nodes/transitions for each flow
- Acceptable for POC with <100 flows

### Future Optimization
- Add `lastModifiedAt` to versions
- Compare timestamps instead of content
- Cache `hasDraft` flag in ActivityFlow table
- Update flag on save/publish

---

## Deployment

### Commands
```bash
# Build and deploy all services
./nogira-handbook/cicd-nogira.sh --application all --env local --deploy

# Build and deploy core only
./nogira-handbook/cicd-nogira.sh --application core --env local --deploy

# Build and deploy UI only
./nogira-handbook/cicd-nogira.sh --application ui --env local --deploy
```

### Verification
```bash
# Check API response
curl http://localhost:4003/api/activity-flows | jq '.[] | {name, version: .latestPublishedVersionNumber, hasDraft}'

# Check UI
open http://localhost:3003/settings/activity-flows
```

---

## Commit Messages

### Phase 1 (Schema)
```
feat(core): implement Activity Flow version system schema

- Add ActivityFlowVersion, ActivityFlowNodeVersion, ActivityFlowTransitionVersion
- Update ActivityFlow with version pointers
- Add pinnedVersionNumber to ActivityFlowAssignment
- Remove old version/isDraft fields

BREAKING CHANGE: ActivityFlow.version → latestPublishedVersionNumber
```

### Phase 2 (Backend)
```
feat(core): implement Activity Flow version API endpoints

- Rewrite all activity-flows endpoints for version support
- Add GET /versions and POST /reset-draft endpoints
- Update seed to create v0 + v1 for default flows
- Fix activity-statuses, activity-flow-schemas, workspaces routes
- Add publish validation (Start node, orphan detection)
- Implement hasDraft comparison logic (content-based)

All tests passing. Bootstrap creates 4 flows with v0+v1 correctly.
```

### Phase 2.5 (UI Fixes)
```
fix(ui): update Activity Flow UI for version system

- Update ActivityFlows list: show version numbers and draft status
- Update FlowEditor: display version info and fix publish button
- Remove references to old version/isDraft fields
- Fix hasDraft display logic

Closes: version showing as "v", publish button always disabled
```

---

## Success Metrics

✅ **All 4 default flows created with v0 + v1**  
✅ **Version display working in list and editor**  
✅ **Draft status accurately reflects unpublished changes**  
✅ **Publish workflow: Save Draft → Publish → Creates new version**  
✅ **Backend API returns correct hasDraft flag**  
✅ **No compilation errors**  
✅ **Fresh bootstrap works correctly**

---

**Implementation Complete!** 🎉  
Ready for Phase 3: Advanced UI features (version history, pinning, comparison)

