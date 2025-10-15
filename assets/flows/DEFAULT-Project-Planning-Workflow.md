# DEFAULT: Project & Planning Workflow

## Metadata
- **Name**: DEFAULT: Project & Planning Workflow
- **Description**: Suitable for milestones, actions, or risks with review and closure checkpoints
- **Version**: 1
- **Status**: Published (isDraft: false)
- **Flow ID**: 4670b608-5af6-4764-876c-9e734a9b3352

## Nodes (7 total)

| Status Key | Status Name | Position | Label | isInitial | Description |
|------------|-------------|----------|-------|-----------|-------------|
| `START` | Start | (240, -30) | - | ✓ | Start |
| `TODO` | To Do | (405, 90) | - | - | Work that has not been started yet |
| `IN_PROGRESS` | In Progress | (390, 285) | - | - | Work that is actively being performed |
| `ON_HOLD` | On Hold | (-15, 285) | - | - | Item is temporarily paused or blocked |
| `IN_REVIEW` | In Review | (390, 510) | - | - | Item is under review or awaiting approval |
| `COMPLETED` | Completed | (420, 735) | - | - | Item has been fully completed |
| `CLOSED` | Closed | (765, 735) | - | - | Item has been closed and archived |

## Transitions (9 total)

| From | To | Label | From Port | To Port | Style |
|------|------|-------|-----------|---------|-------|
| `START` | `TODO` | *(no label)* | BOTTOM_CENTER | LEFT_CENTER | DASHED |
| `TODO` | `IN_PROGRESS` | Start work | BOTTOM_CENTER | TOP_CENTER | DASHED |
| `IN_PROGRESS` | `IN_REVIEW` | Submit for review | BOTTOM_CENTER | TOP_CENTER | DASHED |
| `IN_PROGRESS` | `ON_HOLD` | Pause | LEFT_BOTTOM | RIGHT_BOTTOM | DASHED |
| `ON_HOLD` | `IN_PROGRESS` | Resume | RIGHT_TOP | LEFT_TOP | DASHED |
| `IN_REVIEW` | `IN_PROGRESS` | Rework | TOP_LEFT | BOTTOM_LEFT | DASHED |
| `IN_REVIEW` | `COMPLETED` | Approve | BOTTOM_CENTER | TOP_CENTER | DASHED |
| `COMPLETED` | `IN_REVIEW` | Request changes | TOP_LEFT | BOTTOM_LEFT | DASHED |
| `COMPLETED` | `CLOSED` | Archive | RIGHT_CENTER | LEFT_CENTER | DASHED |

## Flow Paths

### Main Path (Linear)
```
START → TODO → IN_PROGRESS → IN_REVIEW → COMPLETED → CLOSED
```

### Bidirectional Loops
- **Pause/Resume**: `IN_PROGRESS ↔ ON_HOLD`
- **Rework**: `IN_REVIEW ↔ IN_PROGRESS`
- **Reopen for Review**: `COMPLETED ↔ IN_REVIEW`

### Port Usage Summary
- **Vertical connections**: BOTTOM_CENTER → TOP_CENTER (main flow)
- **Horizontal connections**: 
  - To left: LEFT_BOTTOM → RIGHT_BOTTOM (In Progress → On Hold)
  - To right: RIGHT_CENTER → LEFT_CENTER (Completed → Closed)
- **Reverse paths**: Use opposite corners (TOP_LEFT ↔ BOTTOM_LEFT, RIGHT_TOP ↔ LEFT_TOP)

## Visual Layout

```
                    [START]
                       ↓
                   [To Do]
                       ↓
[On Hold] ←→ [In Progress]
                       ↓
                 [In Review]
                       ↓
                 [Completed] → [Closed]
```

## Notes
- User has customized positions: Start moved to (240, -30), nodes adjusted for better visual flow
- All transitions have labels except Start → To Do
- All transitions use DASHED style with custom port assignments
- Vertical center line: Start → To Do → In Progress → In Review → Completed
- On Hold positioned at negative X (-15) to far left
- Closed positioned far right (765) for clear separation

