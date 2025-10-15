# Activity Flow Version System - Complete Implementation Plan

## Overview

Implement multi-version system for Activity Flows with v0 permanent draft bucket and v1+ published versions.

---

## ✅ Phase 1: Schema + Migration (COMPLETED)

### What Was Done:

1. **Prisma Schema Updated** (`nogira/nogira-core/prisma/schema.prisma`)
   - ✅ Added `ActivityFlowVersion` model
   - ✅ Added `ActivityFlowNodeVersion` model  
   - ✅ Added `ActivityFlowTransitionVersion` model
   - ✅ Modified `ActivityFlow` (added version pointers)
   - ✅ Modified `ActivityFlowAssignment` (added pinnedVersionNumber)
   - ✅ Added User relations (publishedFlows, editedFlows)

2. **Database Schema Pushed**
   - ✅ New tables created in PostgreSQL
   - ✅ Old columns dropped (version, isDraft)
   - ⚠️ Existing data lost (expected in POC)

3. **Documentation Created**
   - ✅ `nogira/nogira-core/MIGRATION-FLOW-VERSIONS.md` - Migration strategy
   - ✅ `nogira/nogira-core/src/migrate-flow-versions.ts` - Migration script
   - ✅ `nogira/nogira-core/prisma/m_activity_flow.mmd` - Updated ERD

### Key Design Decisions:

**Version Numbering:**
- v0 = Permanent draft bucket (never shown as "v0" to users, display as "Draft")
- v1+ = Published versions
- Publishing clones v0 → v(n+1), v0 remains for next edit

**User Tracking:**
- `publishedByUserId` on published versions
- `lastEditedByUserId` on v0 draft

**Workspace Pinning:**
- `pinnedVersionNumber` in assignments (null = latest, N = pin to vN)

---

## ⏳ Phase 2: Backend API Updates (NEXT SESSION)

### Files to Update:

1. **`src/seed-activity-flows.ts`** - Create v0 + v1 for defaults
2. **`src/routes/activity-flows.ts`** - All CRUD endpoints
3. **`src/routes/activity-statuses.ts`** - Usage endpoint
4. **`src/routes/activity-flow-schemas.ts`** - Version references
5. **`src/routes/workspaces.ts`** - Includes and version resolution

### New Endpoints to Add:

- `GET /api/activity-flows/:id/versions` - List all versions
- `POST /api/activity-flows/:id/reset-draft` - Copy latest published → v0

### Key Changes:

**Create Flow:**
- Create ActivityFlow
- Create v0 DRAFT with Start node
- Set currentDraftVersionId

**Save Draft:**
- Update v0 nodes/transitions
- Update lastEditedByUserId

**Publish:**
- Validate (Start has outgoing, no orphans)
- Clone v0 → v(n+1) PUBLISHED
- Update latestPublishedVersionNumber, latestPublishedVersionId
- Set publishedByUserId
- Keep v0 unchanged

**Delete Flow:**
- Check assignments
- Return all versions with dates/publishers
- Cascade delete all versions

**Detailed implementation guide:** `nogira/nogira-core/PHASE-2-BACKEND-API.md`

---

## ⏳ Phase 3: Frontend UI Updates (FUTURE SESSION)

### Files to Update:

1. **`src/pages/ActivityFlows.tsx`** - Flow list with version info
2. **`src/pages/FlowEditor.tsx`** - Add Reset Draft button, update version display
3. **`src/pages/FlowSchemeBuilder.tsx`** - Show version in flow selector
4. **`src/pages/WorkspaceSettings.tsx`** - Version pinning dropdown

### New Components to Create:

1. **`src/components/VersionHistoryModal.tsx`** - List all versions
2. **`src/pages/FlowVersionViewer.tsx`** - Read-only version viewer

### Key Features:

**Flow List:**
- Latest Version column (v3, clickable)
- Draft Status badge
- Version history modal

**Flow Editor:**
- Display "Draft (will become v4 on publish)"
- Reset Draft button (copy latest → v0)
- Version history access

**Workspace Settings:**
- Version dropdown per flow
- "Latest (v4)" or "Pin to v3"
- "⚠️ New version available" badge
- One-click upgrade

**Detailed implementation guide:** `nogira/nogira-ui/PHASE-3-FRONTEND-UI.md`

---

## Current Status Summary

### ✅ Completed:
- Prisma schema redesigned
- Database tables created
- Migration script prepared
- ERD updated
- Implementation docs created

### ⚠️ Broken (Expected):
- Backend API (compilation errors)
- Frontend UI (will break after backend changes)
- Seed files (need rewrite)

### 📋 Next Steps:

1. **Start Phase 2** (Backend API)
   - Fix compilation errors
   - Update all 5 backend files
   - Test with fresh bootstrap

2. **Then Phase 3** (Frontend UI)
   - Update 4 pages
   - Create 2 new components
   - Test end-to-end

---

## Quick Reference

### Version States:
- **v0**: Draft bucket (permanent, editable)
- **v1+**: Published versions (immutable, read-only)

### User Actions:
- **Create** → v0 draft
- **Save Draft** → Update v0
- **Publish** → Clone v0 → v(n+1), keep v0
- **Reset Draft** → Copy v(n) → v0
- **View History** → See all v1, v2, v3...

### Workspace Behavior:
- **Default**: Use latest published (auto-upgrade)
- **Pinned**: Use specific version (manual upgrade)
- **Warning**: Show badge when newer version available

---

## Files Created/Modified (Phase 1)

### Modified:
- `nogira/nogira-core/prisma/schema.prisma` - Schema redesign
- `nogira/nogira-ui/src/pages/FlowEditor.tsx` - Save/Publish buttons, modals

### Created:
- `nogira/nogira-core/MIGRATION-FLOW-VERSIONS.md` - Migration guide
- `nogira/nogira-core/PHASE-2-BACKEND-API.md` - Backend implementation plan
- `nogira/nogira-ui/PHASE-3-FRONTEND-UI.md` - Frontend implementation plan
- `nogira/nogira-core/src/migrate-flow-versions.ts` - Migration script
- `FLOW-VERSION-SYSTEM-IMPLEMENTATION.md` - This master doc

---

## Success Criteria

### Phase 2 Complete When:
- [ ] All backend files compile without errors
- [ ] Fresh bootstrap creates 4 flows with v0 + v1
- [ ] Can create flow → v0 draft
- [ ] Can save draft → updates v0
- [ ] Can publish → creates v1, keeps v0
- [ ] Can publish again → creates v2, keeps v0
- [ ] Validation prevents invalid publishes

### Phase 3 Complete When:
- [ ] Flow list shows version info
- [ ] Can view version history
- [ ] Can view old versions (read-only)
- [ ] Flow editor works with v0
- [ ] Reset draft works
- [ ] Workspace settings has version selector
- [ ] Can pin to specific version
- [ ] Upgrade warnings show correctly

### Full System Complete When:
- [ ] All tests pass
- [ ] Documentation updated
- [ ] Context files updated
- [ ] Deployed to dev environment
- [ ] User acceptance testing complete

---

**Current Session: 290K tokens used**
**Recommendation: Start Phase 2 in fresh session with this doc as reference**

