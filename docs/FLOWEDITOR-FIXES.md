# FlowEditor UI Fixes - Version Display & Publish Button

**Date:** October 15, 2025  
**Issue:** Version showing as "v" instead of "v1", Publish button always disabled

---

## Problems Identified

### 1. ❌ Version Display Showing "v"
**Root Cause:** FlowEditor was using old `flow.version` field which doesn't exist in new schema.

**Location:** `nogira/nogira-ui/src/pages/FlowEditor.tsx:774`
```typescript
// OLD (broken):
v{flow.version} • {flow.isDraft ? 'Draft' : 'Published'}
```

### 2. ❌ Publish Button Always Disabled
**Root Cause:** Button logic checked `!flow.isDraft` which doesn't exist anymore.

**Location:** `nogira/nogira-ui/src/pages/FlowEditor.tsx:797`
```typescript
// OLD (broken):
disabled={hasUnsavedChanges || !flow.isDraft || saving}
```

### 3. ❌ Type Definition Outdated
**Root Cause:** TypeScript type still used old schema fields.

**Location:** `nogira/nogira-ui/src/pages/FlowEditor.tsx:49-58`
```typescript
// OLD (broken):
type ActivityFlow = {
  version: number;
  isDraft: boolean;
  // ...
}
```

---

## Fixes Applied

### 1. ✅ Updated Type Definition
```typescript
type ActivityFlow = {
  id: string;
  name: string;
  description?: string;
  latestPublishedVersionNumber: number;
  latestPublishedVersionId: string | null;
  currentDraftVersionId: string | null;
  definitionJson?: any;
  nodes?: any[];
  transitions?: any[];
};
```

### 2. ✅ Fixed Version Display
```typescript
<div style={{ fontSize: 12, color: '#667085' }}>
  {flow.latestPublishedVersionNumber === 0 
    ? `Draft (will become v1 on publish)` 
    : `Draft (will become v${flow.latestPublishedVersionNumber + 1} on publish)`}
</div>
```

**Result:**
- New flow (never published): "Draft (will become v1 on publish)"
- Default flows (v1 published): "Draft (will become v2 on publish)"

### 3. ✅ Fixed Publish Button Logic
```typescript
<button 
  onClick={handlePublish}
  disabled={hasUnsavedChanges || saving}
  style={{
    ...publishBtnStyle,
    opacity: (hasUnsavedChanges || saving) ? 0.5 : 1,
    cursor: (hasUnsavedChanges || saving) ? 'not-allowed' : 'pointer',
  }}
>
  <Upload size={16} />
  <span>Publish</span>
</button>
```

**Result:**
- Publish button **enabled** when no unsaved changes
- Publish button **disabled** when unsaved changes exist (must save draft first)
- Removed `!flow.isDraft` check (no longer needed)

---

## Expected Behavior

### For New Workflows (latestPublishedVersionNumber = 0):
1. Create new workflow → shows "Draft (will become v1 on publish)"
2. Make changes → Save Draft button enabled
3. After saving → Publish button enabled
4. Click Publish → Creates v1, shows success modal

### For Default Workflows (latestPublishedVersionNumber = 1):
1. Open workflow → shows "Draft (will become v2 on publish)"
2. Make changes → Save Draft button enabled
3. After saving → Publish button enabled
4. Click Publish → Creates v2, shows success modal

### For Edited Workflows (latestPublishedVersionNumber = 2+):
1. Open workflow → shows "Draft (will become v3 on publish)"
2. Make changes → Save Draft button enabled
3. After saving → Publish button enabled
4. Click Publish → Creates v3, shows success modal

---

## Testing

### ✅ Test 1: Default Workflow
1. Navigate to http://localhost:3003/settings/activity-flows
2. Click "DEFAULT: Software Delivery Workflow"
3. **Expected:** Version shows "Draft (will become v2 on publish)"
4. **Expected:** Publish button is **enabled** (no unsaved changes)

### ✅ Test 2: New Workflow
1. Create new workflow
2. **Expected:** Version shows "Draft (will become v1 on publish)"
3. Make changes, save draft
4. **Expected:** Publish button is **enabled**

### ✅ Test 3: Unsaved Changes
1. Open any workflow
2. Add a new node (don't save)
3. **Expected:** Publish button is **disabled**
4. Click "Save Draft"
5. **Expected:** Publish button is **enabled**

---

## Files Modified

- ✅ `nogira/nogira-ui/src/pages/FlowEditor.tsx`
  - Lines 49-58: Updated `ActivityFlow` type
  - Lines 774-778: Fixed version display
  - Lines 795-806: Fixed publish button logic

---

## Deployment

```bash
./nogira-handbook/cicd-nogira.sh --application ui --env local --deploy
```

**Status:** ✅ Deployed successfully

---

## Next Steps

These fixes are part of **Phase 2 (Backend) completion**. The full **Phase 3 (Frontend)** implementation will add:
- Version history modal
- Version selector in flow list
- Read-only version viewer
- Reset Draft button
- Workspace version pinning

**Reference:** `nogira/nogira-ui/PHASE-3-FRONTEND-UI.md`

