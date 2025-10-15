# DEFAULT: Simplified Universal Workflow

## Metadata
- **Name**: DEFAULT: Simplified Universal Workflow
- **Description**: Minimal three-state workflow for any activity type
- **Version**: 1
- **Status**: Published (isDraft: false)
- **Flow ID**: 283dd5d4-3670-4213-8c36-46c88118450a

## Nodes (4 total)

| Status Key | Status Name | Position | Label | isInitial | Description |
|------------|-------------|----------|-------|-----------|-------------|
| `START` | Start | (120, 45) | - | ✓ | Start |
| `OPEN` | Open | (270, 195) | - | - | Item has been created and is awaiting action |
| `IN_PROGRESS` | In Progress | (300, 435) | - | - | Work that is actively being performed |
| `DONE` | Done | (705, 435) | - | - | Work that has been completed |

## Transitions (6 total)

| From | To | Label | From Port | To Port | Style |
|------|------|-------|-----------|---------|-------|
| `START` | `OPEN` | *(no label)* | BOTTOM_CENTER | LEFT_CENTER | DASHED |
| `OPEN` | `IN_PROGRESS` | Start work | BOTTOM_CENTER | TOP_CENTER | DASHED |
| `IN_PROGRESS` | `DONE` | Complete | RIGHT_CENTER | LEFT_CENTER | DASHED |
| `OPEN` | `DONE` | Cancel | RIGHT_TOP | TOP_RIGHT | DASHED |
| `IN_PROGRESS` | `OPEN` | Return to queue | TOP_LEFT | BOTTOM_LEFT | DASHED |
| `DONE` | `OPEN` | Reopen | TOP_LEFT | RIGHT_BOTTOM | DASHED |

## Flow Paths

### Main Path (Linear)
```
START → OPEN → IN_PROGRESS → DONE
```

### Alternative Paths
- **Quick Close**: `OPEN → DONE` (Cancel without starting work)
- **Back to Open**: `IN_PROGRESS → OPEN` (Return to queue)
- **Reopen**: `DONE → OPEN` (Reactivate completed item)

### Port Usage Summary
- **Main flow**: RIGHT_CENTER → LEFT_CENTER (horizontal progression)
- **Vertical drops**: BOTTOM_CENTER → TOP_CENTER (Open → In Progress)
- **Skip path**: RIGHT_TOP → TOP_RIGHT (Open → Done diagonal)
- **Reverse paths**: TOP_LEFT → BOTTOM_LEFT, TOP_LEFT → RIGHT_BOTTOM

## Visual Layout

```
        [START]
           ↓
        [Open] ─────────────→ [Done]
           ↓                    ↑
           ↓                    │
    [In Progress] ─────────────┘
```

## Notes
- This is the simplest workflow with only 3 statuses (+ Start)
- Includes flexibility: can skip In Progress (Open → Done) or revert at any stage
- All transitions have labels except Start → Open
- Positions show user has customized the layout (not matching seed exactly)
- Note: "Cancell" appears to be a typo (should be "Cancel")

