# DEFAULT: Software Delivery Workflow

## Metadata
- **Name**: DEFAULT: Software Delivery Workflow
- **Description**: Minimal, flexible flow supporting both Kanban and Scrum
- **Version**: 1
- **Status**: Published (isDraft: false)
- **Flow ID**: f89d6a4a-d58e-4e76-9b67-445318234e99

## Nodes (7 total)

| Status Key | Status Name | Position | Label | isInitial | Description |
|------------|-------------|----------|-------|-----------|-------------|
| `START` | Start | (150, 60) | - | ✓ | Start |
| `TODO` | To Do | (300, 200) | - | - | Work that has not been started yet |
| `REOPENED` | Reopened | (-120, 390) | - | - | Item was previously closed and has been reopened |
| `IN_PROGRESS` | In Progress | (300, 390) | - | - | Work that is actively being performed |
| `ON_HOLD` | On Hold | (690, 390) | - | - | Item is temporarily paused or blocked |
| `IN_REVIEW` | In Review | (285, 570) | - | - | Item is under review or awaiting approval |
| `DONE` | Done | (315, 765) | - | - | Work that has been completed |

## Transitions (11 total)

| From | To | Label | From Port | To Port | Style |
|------|------|-------|-----------|---------|-------|
| `START` | `TODO` | *(no label)* | BOTTOM_CENTER | LEFT_CENTER | DASHED |
| `TODO` | `IN_PROGRESS` | Start work | BOTTOM_CENTER | TOP_CENTER | DASHED |
| `IN_PROGRESS` | `ON_HOLD` | Pause | RIGHT_BOTTOM | LEFT_BOTTOM | DASHED |
| `ON_HOLD` | `IN_PROGRESS` | Resume | LEFT_TOP | RIGHT_TOP | DASHED |
| `ON_HOLD` | `DONE` | Close on hold | BOTTOM_CENTER | RIGHT_CENTER | DASHED |
| `IN_REVIEW` | `DONE` | Approve | BOTTOM_CENTER | TOP_CENTER | DASHED |
| `IN_PROGRESS` | `IN_REVIEW` | Submit for review | BOTTOM_CENTER | TOP_CENTER | DASHED |
| `REOPENED` | `IN_PROGRESS` | Resume work | RIGHT_TOP | LEFT_TOP | DASHED |
| `DONE` | `REOPENED` | Reopen | LEFT_CENTER | BOTTOM_CENTER | DASHED |
| `IN_REVIEW` | `IN_PROGRESS` | Request changes | TOP_LEFT | BOTTOM_LEFT | DASHED |
| `IN_PROGRESS` | `TODO` | Return to backlog | TOP_LEFT | BOTTOM_LEFT | DASHED |

## Flow Paths

### Main Path (Linear)
```
START → TODO → IN_PROGRESS → IN_REVIEW → DONE
```

### Pause/Resume Loop
- **Pause**: `IN_PROGRESS → ON_HOLD`
- **Resume**: `ON_HOLD → IN_PROGRESS`
- **Close on Hold**: `ON_HOLD → DONE` (close without resuming)

### Review Loop
- **Submit**: `IN_PROGRESS → IN_REVIEW`
- **Approve**: `IN_REVIEW → DONE`
- **Request Changes**: `IN_REVIEW → IN_PROGRESS` (rework)

### Reopen Cycle
- **Reopen**: `DONE → REOPENED`
- **Resume Work**: `REOPENED → IN_PROGRESS`

### Backlog Return
- **Return to Backlog**: `IN_PROGRESS → TODO` (deprioritize)

### Port Usage Summary
- **Main vertical flow**: BOTTOM_CENTER → TOP_CENTER (To Do → In Progress → In Review → Done)
- **Horizontal progression**: RIGHT_CENTER → LEFT_CENTER (Start → To Do)
- **Pause/Resume loop**: RIGHT_BOTTOM ↔ LEFT_BOTTOM, LEFT_TOP ↔ RIGHT_TOP (bidirectional)
- **Reopen cycle**: LEFT_CENTER → BOTTOM_CENTER, RIGHT_TOP → LEFT_TOP
- **Reverse paths**: TOP_LEFT → BOTTOM_LEFT (review rework, backlog return)

## Visual Layout

```
                [START]
                   ↓
                [To Do]
                   ↓
[Reopened] ← [In Progress] ↔ [On Hold]
                   ↓              ↓
              [In Review]    [Done (skip)]
                   ↓
                [Done]
```

## Notes
- Most flexible workflow with 7 nodes and 11 transitions
- Designed for Agile/Scrum teams (supports Kanban and Scrum)
- Reopened status positioned at negative X (-120) to the far left
- Includes "Return to Backlog" path for deprioritizing work
- "Close on Hold" allows closing items without resuming work
- All transitions have labels except Start → To Do
- Positions match seed file exactly (150, 60) for Start
- Vertical center line at X=300 for To Do, In Progress
- All transitions use custom port assignments for clean visual flow

