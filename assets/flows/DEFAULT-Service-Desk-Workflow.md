# DEFAULT: Service Desk Workflow

## Metadata
- **Name**: DEFAULT: Service Desk Workflow
- **Description**: Customer support and incident management workflow
- **Version**: 1
- **Status**: Published (isDraft: false)
- **Flow ID**: 926fa6f5-f1e2-4b46-ab29-ad2532e919b6

## Nodes (7 total)

| Status Key | Status Name | Position | Label | isInitial | Description |
|------------|-------------|----------|-------|-----------|-------------|
| `START` | Start | (105, 75) | - | ✓ | Start |
| `CANCELLED` | Cancelled | (-45, 435) | - | - | Item has been cancelled and will not be completed |
| `OPEN` | Open | (300, 200) | - | - | Item has been created and is awaiting action |
| `IN_PROGRESS` | In Progress | (330, 435) | - | - | Work that is actively being performed |
| `WAITING_FOR_CUSTOMER` | Waiting for Customer | (720, 435) | - | - | Awaiting response or action from customer |
| `RESOLVED` | Resolved | (420, 645) | - | - | Item has been resolved and is awaiting verification |
| `CLOSED` | Closed | (795, 645) | - | - | Item has been closed and archived |

## Transitions (10 total)

| From | To | Label | From Port | To Port | Style |
|------|------|-------|-----------|---------|-------|
| `START` | `OPEN` | *(no label)* | BOTTOM_CENTER | LEFT_CENTER | DASHED |
| `OPEN` | `IN_PROGRESS` | Start work | BOTTOM_CENTER | TOP_CENTER | DASHED |
| `IN_PROGRESS` | `WAITING_FOR_CUSTOMER` | Wait for customer | RIGHT_BOTTOM | LEFT_BOTTOM | DASHED |
| `WAITING_FOR_CUSTOMER` | `IN_PROGRESS` | Customer responded | LEFT_TOP | RIGHT_TOP | DASHED |
| `IN_PROGRESS` | `RESOLVED` | Resolve | BOTTOM_CENTER | TOP_CENTER | DASHED |
| `RESOLVED` | `CLOSED` | Close | RIGHT_CENTER | LEFT_CENTER | DASHED |
| `OPEN` | `CANCELLED` | Cancel | BOTTOM_LEFT | TOP_RIGHT | DASHED |
| `IN_PROGRESS` | `CANCELLED` | Cancel | LEFT_BOTTOM | RIGHT_BOTTOM | DASHED |
| `CANCELLED` | `OPEN` | Reopen | TOP_CENTER | LEFT_BOTTOM | DASHED |
| `RESOLVED` | `OPEN` | Reopen | TOP_RIGHT | RIGHT_CENTER | DASHED |

## Flow Paths

### Main Path (Linear)
```
START → OPEN → IN_PROGRESS → RESOLVED → CLOSED
```

### Customer Interaction Loop
- **Wait for Customer**: `IN_PROGRESS → WAITING_FOR_CUSTOMER`
- **Customer Responds**: `WAITING_FOR_CUSTOMER → IN_PROGRESS`

### Cancellation Paths
- **Cancel from Open**: `OPEN → CANCELLED`
- **Cancel from In Progress**: `IN_PROGRESS → CANCELLED`
- **Reopen Cancelled**: `CANCELLED → OPEN`

### Reopen Path
- **Reopen Resolved**: `RESOLVED → OPEN` (item needs more work after resolution)

### Port Usage Summary
- **Main vertical flow**: BOTTOM_CENTER → TOP_CENTER (Open → In Progress → Resolved)
- **Horizontal progression**: RIGHT_CENTER → LEFT_CENTER (Start → Open, Resolved → Closed)
- **Customer loop**: RIGHT_BOTTOM ↔ LEFT_BOTTOM, LEFT_TOP ↔ RIGHT_TOP (bidirectional horizontal)
- **Cancel paths**: LEFT_BOTTOM → RIGHT_BOTTOM, BOTTOM_LEFT → TOP_RIGHT (diagonal)
- **Reopen paths**: TOP_CENTER → LEFT_BOTTOM, TOP_RIGHT → RIGHT_CENTER

## Visual Layout

```
              [START]
                 ↓
              [Open] ←──────────────┐
                 ↓                   │
                 ↓                   │
[Cancelled] ← [In Progress] ↔ [Waiting for Customer]
                 ↓
              [Resolved] ──→ [Closed]
                 ↑
                 └─── (reopen)
```

## Notes
- Most complex workflow with 7 nodes and 10 transitions
- Designed for customer support scenarios (incidents, requests, problems)
- Bidirectional loop for customer interaction (Waiting ↔ In Progress)
- Multiple cancellation and reopen paths for flexibility
- Cancelled node positioned at negative X (-45) to the far left
- User has customized positions and added labels to most transitions

