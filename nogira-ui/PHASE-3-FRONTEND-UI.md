# Phase 3: Frontend UI Updates for Flow Version System

## Status: Pending Phase 2 Completion
**Prerequisites**: Phase 2 (Backend API) must be complete

---

## Files to Update

### 1. `src/pages/ActivityFlows.tsx` (Flow List)

#### Changes Needed:

**Table Columns:**
```
OLD: Name | Description | Version | Status | Created | Updated | Actions
NEW: Name | Description | Latest Version | Draft Status | Updated | Actions
```

**Latest Version Column:**
- Display: "v3" (clickable)
- Click → opens version history modal
- Color: green if published, gray if never published (v0 only)

**Draft Status Column:**
- "Has draft" badge (yellow) if currentDraftVersionId exists
- "—" if no draft

**Version History Modal:**
```
Title: "Version History: Software Delivery Workflow"

Table:
| Version | Status | Published Date | Published By | Actions |
|---------|--------|----------------|--------------|---------|
| v3      | Published | 2025-10-15 | Frank Lapa | View |
| v2      | Published | 2025-10-14 | Frank Lapa | View |
| v1      | Published | 2025-10-13 | Frank Lapa | View |
| Draft   | Draft | Last edited: 2025-10-15 by Frank Lapa | Edit |

Buttons: Close
```

---

### 2. `src/pages/FlowEditor.tsx` (Already Partially Updated)

#### Additional Changes:

**Toolbar - Version Display:**
```
OLD: v{flow.version} • {flow.isDraft ? 'Draft' : 'Published'}
NEW: Draft (will become v{n+1} on publish)
```

**Add Reset Draft Button:**
- Location: Next to Save Draft
- Label: "Reset Draft"
- Icon: RotateCcw
- Disabled: if no unsaved changes
- Click → Confirmation modal

**Reset Draft Modal:**
```
Title: "Reset Draft?"
Message: "Copy v3 (latest published) to draft? This will discard all current draft changes."
Buttons: Cancel | Reset Draft (red)
```

**On Success:**
- Reload flow data
- Show toast: "✅ Draft reset to v3"
- setHasUnsavedChanges(false)

**View Version Button:**
- Location: Next to flow name
- Icon: History
- Click → Version history modal (same as flow list)

---

### 3. `src/pages/FlowSchemeBuilder.tsx` (Type → Flow Mapping)

#### Changes Needed:

**Flow Selector Dropdown:**
```
OLD: "Bug Flow v4"
NEW: "Bug Flow (v4 - latest)"
     "Bug Flow (v3)"
     "Bug Flow (v2)"
     "Bug Flow (v1)"
```

**Display Logic:**
- Show all published versions (v1+)
- Default select: latest published
- Don't show v0 draft

---

### 4. `src/pages/WorkspaceSettings.tsx` (Workspace Configuration)

#### Changes Needed:

**Activity Flow Schema Section:**

**Current Display:**
```
Activity Flow Schema: DEFAULT: Software Development
```

**New Display:**
```
Activity Flow Schema: DEFAULT: Software Development

Assigned Workflows:
- Bug → Bug Flow (v3 - latest) ⚠️ v4 available
- Story → Story Flow (v2 - pinned)
- Task → Task Flow (v1 - latest)
```

**Version Selector per Type:**
- Dropdown: "Latest (v4)" | "Pin to v3" | "Pin to v2" | "Pin to v1"
- Badge: "⚠️ New version available" if pinned < latest
- Save updates `pinnedVersionNumber` in assignment

---

### 5. `src/components/CreateActivityModal.tsx` (Activity Creation)

#### Changes Needed:

**No changes required** - uses workspace's flow schema, which resolves to correct version at runtime

---

## New Components to Create

### 1. `src/components/VersionHistoryModal.tsx`

**Props:**
```typescript
{
  flowId: string;
  flowName: string;
  isOpen: boolean;
  onClose: () => void;
  onViewVersion: (versionNumber: number) => void;
}
```

**Features:**
- Fetches versions from `/api/activity-flows/:flowId/versions`
- Displays table with version, status, date, publisher
- "View" button opens read-only flow viewer
- "Edit" button (for draft) navigates to editor

---

### 2. `src/pages/FlowVersionViewer.tsx` (Read-only)

**Route:** `/settings/activity-flows/:flowId/versions/:versionNumber`

**Features:**
- Read-only React Flow canvas
- Shows nodes and transitions from specific version
- No editing, no palette
- Back button to version history

---

## API Integration Changes

### Fetch Flow for Editing:
```typescript
// OLD:
const response = await fetch(`${base}/api/activity-flows/${id}`);
const data = await response.json();
// data.nodes, data.transitions

// NEW:
const response = await fetch(`${base}/api/activity-flows/${id}`);
const data = await response.json();
// data.draftVersion.nodes, data.draftVersion.transitions
// OR data.versions[0].nodes if structured differently
```

### Save Draft:
```typescript
// Same PATCH endpoint, but backend saves to v0
await fetch(`${base}/api/activity-flows/${id}`, {
  method: 'PATCH',
  body: JSON.stringify({
    name: flow.name,
    nodes: [...],
    transitions: [...]
  })
});
```

### Publish:
```typescript
// Same POST endpoint, backend creates v(n+1)
const response = await fetch(`${base}/api/activity-flows/${id}/publish`, {
  method: 'POST'
});
const { version, publishedAt } = await response.json();
// Show success modal with version number
```

---

## UI/UX Improvements

### Flow List Table:
- Add version badge colors: green (published), yellow (draft only)
- Add tooltip on version: "Click to view history"
- Add draft indicator icon

### Flow Editor:
- Show "Draft" prominently (not v0)
- Show "will become v4" to indicate next version
- Reset button only when unsaved changes exist
- Version history accessible from editor

### Workspace Settings:
- Version dropdown with "Latest" default
- Pin icon next to pinned versions
- Warning badge for outdated pins
- One-click upgrade: "Upgrade to v4"

---

## Testing Checklist (Phase 3)

- [ ] Flow list shows correct version info
- [ ] Version history modal displays all versions
- [ ] Can view old versions (read-only)
- [ ] Flow editor loads v0 draft correctly
- [ ] Save Draft updates v0
- [ ] Publish creates v(n+1) and shows success
- [ ] Reset Draft copies latest → v0
- [ ] Workspace settings shows version selector
- [ ] Can pin to specific version
- [ ] Warning shows when newer version available
- [ ] Can upgrade pinned version

---

## Estimated Effort

- **Flow List**: 2-3 hours (table + version modal)
- **Flow Editor**: 1-2 hours (already mostly done, add reset button)
- **Version Viewer**: 2-3 hours (new read-only component)
- **Workspace Settings**: 3-4 hours (version selector + upgrade logic)
- **Testing**: 2-3 hours

**Total**: ~10-15 hours for complete frontend implementation

