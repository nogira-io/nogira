# DEFAULT: Task Workflow

**Description:** Simple task management workflow with To Do, In Progress, and Done states

**Type:** Task Management  
**Complexity:** Simple (4 nodes, 7 transitions)  
**Use Case:** Basic task tracking with forward and backward transitions

---

## Nodes

| # | Status     | Status Key   | Position       | Label | Description                               |
|---|------------|--------------|----------------|-------|-------------------------------------------|
| 1 | START      | null         | (135, -150)    | -     | Start                                     |
| 2 | To Do      | TODO         | (300, 15)      | -     | Work that has not been started yet        |
| 3 | In Progress| IN_PROGRESS  | (300, 360)     | -     | Work that is actively being performed     |
| 4 | Done       | DONE         | (660, 195)     | -     | Work that has been completed              |

---

## Transitions

| # | From        | To          | Label      | From Port      | To Port       |
|---|-------------|-------------|------------|----------------|---------------|
| 1 | START       | To Do       | To Do      | BOTTOM_CENTER  | LEFT_CENTER   |
| 2 | To Do       | In Progress | In Progress| BOTTOM_RIGHT   | TOP_RIGHT     |
| 3 | In Progress | To Do       | To Do      | TOP_LEFT       | BOTTOM_LEFT   |
| 4 | In Progress | Done        | Done       | RIGHT_TOP      | BOTTOM_LEFT   |
| 5 | Done        | In Progress | In Progress| BOTTOM_RIGHT   | RIGHT_BOTTOM  |
| 6 | To Do       | Done        | Done       | RIGHT_BOTTOM   | TOP_LEFT      |
| 7 | Done        | To Do       | To Do      | TOP_RIGHT      | RIGHT_TOP     |

---

## Flow Paths

### Primary Forward Path
```
START → To Do → In Progress → Done
```

### Secondary Path (Direct Complete)
```
START → To Do → Done
```

### Backward Transitions
- **In Progress → To Do** (revert to planning)
- **Done → In Progress** (reopen for more work)
- **Done → To Do** (full restart)

---

## Port Usage Summary

### START Node
- **BOTTOM_CENTER** → To Do (single entry point)

### To Do Node
- **LEFT_CENTER** ← START (entry)
- **BOTTOM_RIGHT** → In Progress (start work)
- **RIGHT_BOTTOM** → Done (skip to complete)
- **BOTTOM_LEFT** ← In Progress (back from work)
- **RIGHT_TOP** ← Done (full reopen)

### In Progress Node
- **TOP_RIGHT** ← To Do (from planning)
- **TOP_LEFT** → To Do (back to planning)
- **RIGHT_TOP** → Done (complete work)
- **RIGHT_BOTTOM** ← Done (reopen)

### Done Node
- **BOTTOM_LEFT** ← In Progress (from work)
- **TOP_LEFT** ← To Do (direct from planning)
- **BOTTOM_RIGHT** → In Progress (reopen for work)
- **TOP_RIGHT** → To Do (full restart)

---

## Visual Layout (ASCII)

```
                 START (135,-150)
                    |
              (BOTTOM_CENTER)
                    ↓
           To Do (300,15) ←─────────┐
              ↓    ↑   ↘           ↗
    (BOTTOM_RIGHT)|   (RIGHT_BOTTOM to DONE)
              ↓    |       ↘       ↗
              ↓    |(TOP_LEFT)     (TOP_LEFT)
              ↓    |           ↘ ↗
        In Progress (300,360)  Done (660,195)
              ↓ ↑                ↑ ↓
              └─┘         ┌──────┘ │
          (TOP_LEFT to TODO) (BOTTOM_RIGHT to IN_PROGRESS)
                └──────────────┘
            (In Progress ↔ Done)
```

---

## Notes

- **Bidirectional workflow**: All main states can transition to each other
- **Multiple paths**: Users can skip In Progress and go directly from To Do to Done
- **Flexible reopening**: Done tasks can be reopened to either To Do or In Progress
- **No one-way constraints**: Unlike some workflows, this allows full flexibility in movement
- **Common use case**: Suitable for simple task lists, checklists, or to-do items

