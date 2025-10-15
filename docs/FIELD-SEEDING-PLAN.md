# Default Field Seeding Plan

**Based on:** User requirements + ChatGPT suggestions  
**Goal:** Comprehensive field coverage for Software, Service Desk, and Generic/Project use cases

---

## Current Field Types & UI Hints

### Field Types (12)
- TEXT, TEXTAREA, MARKDOWN
- NUMBER
- TOGGLE
- DATE, DATETIME
- SINGLE_SELECT, MULTI_SELECT
- USER_SINGLE, USER_MULTI
- URL

### UI Hints (8)
- INPUT, TEXTAREA, MARKDOWN
- DROPDOWN, RADIO, CHECKBOXES
- TAGS, COLOR_TAGS

---

## System Fields (Keep Current 4)

✅ Already seeded:
1. **SUMMARY** - TEXT / INPUT
2. **DESCRIPTION** - TEXTAREA / TEXTAREA (or MARKDOWN?)
3. **REPORTER** - USER_SINGLE / DROPDOWN
4. **ASSIGNEE** - USER_SINGLE / DROPDOWN

❌ NOT fields (core entity properties):
- Status → Activity.currentStatusId
- Activity Type → Activity.activityTypeId
- Workspace → Activity.workspaceId
- Created → Activity.createdAt
- Updated → Activity.updatedAt

---

## Universal Custom Fields (Seed for All)

### Priority (System-like, cannot delete)
- **Key:** PRIORITY
- **Type:** SINGLE_SELECT
- **UI Hint:** DROPDOWN
- **Options:** Highest (red), High (orange), Medium (yellow), Low (blue), Lowest (gray)
- **Default:** Medium
- **isSystem:** true
- **isEditable:** true

### Labels (Tags)
- **Key:** LABELS
- **Type:** MULTI_SELECT
- **UI Hint:** TAGS
- **Options:** (empty, user creates)
- **Purpose:** Free-text categorization
- **isSystem:** true
- **TODO:** Future - implement tag creation UI

### Due Date
- **Key:** DUE_DATE
- **Type:** DATE
- **UI Hint:** DROPDOWN (date picker)
- **isSystem:** true

### Start Date
- **Key:** START_DATE
- **Type:** DATE
- **UI Hint:** DROPDOWN (date picker)
- **isSystem:** true

### Resolution
- **Key:** RESOLUTION
- **Type:** SINGLE_SELECT
- **UI Hint:** DROPDOWN
- **Options:** Fixed, Won't Fix, Duplicate, Cannot Reproduce, Done
- **Default:** Done
- **isSystem:** true

---

## Software Development Fields

### Story Points
- **Key:** STORY_POINTS
- **Type:** NUMBER
- **UI Hint:** INPUT
- **Settings:** { min: 0, max: 100, allowDecimal: false }
- **isSystem:** false

### Sprint
- **Key:** SPRINT
- **Type:** SINGLE_SELECT
- **UI Hint:** DROPDOWN
- **Options:** (empty initially, populated by workspace)
- **isSystem:** false
- **Note:** Future - integrate with sprint management

### Fix Version
- **Key:** FIX_VERSION
- **Type:** MULTI_SELECT
- **UI Hint:** TAGS
- **Options:** v1.0, v1.1, v2.0, Q1 Release, Q2 Release
- **isSystem:** false

### Component
- **Key:** COMPONENT
- **Type:** MULTI_SELECT
- **UI Hint:** CHECKBOXES
- **Options:** Frontend, Backend, API, Database, UI/UX, DevOps, Testing
- **isSystem:** false

### Environment
- **Key:** ENVIRONMENT
- **Type:** SINGLE_SELECT
- **UI Hint:** DROPDOWN
- **Options:** Development, Staging, Production
- **isSystem:** false

### Acceptance Criteria
- **Key:** ACCEPTANCE_CRITERIA
- **Type:** MARKDOWN
- **UI Hint:** MARKDOWN
- **isSystem:** false

---

## Service Desk Fields

### Request Type
- **Key:** REQUEST_TYPE
- **Type:** SINGLE_SELECT
- **UI Hint:** DROPDOWN
- **Options:** Incident, Service Request, Access Request, General Inquiry
- **isSystem:** false

### Impact
- **Key:** IMPACT
- **Type:** SINGLE_SELECT
- **UI Hint:** DROPDOWN
- **Options:** High, Medium, Low
- **Default:** Medium
- **isSystem:** false

### Urgency
- **Key:** URGENCY
- **Type:** SINGLE_SELECT
- **UI Hint:** DROPDOWN
- **Options:** Critical, High, Medium, Low
- **Default:** Medium
- **isSystem:** false

### Affected Service
- **Key:** AFFECTED_SERVICE
- **Type:** SINGLE_SELECT
- **UI Hint:** DROPDOWN
- **Options:** Email, VPN, CRM, Payroll, Network, Hardware
- **isSystem:** false

### Customer
- **Key:** CUSTOMER
- **Type:** USER_SINGLE
- **UI Hint:** DROPDOWN
- **Purpose:** External or internal requester
- **isSystem:** false

### Root Cause
- **Key:** ROOT_CAUSE
- **Type:** TEXTAREA
- **UI Hint:** TEXTAREA
- **isSystem:** false

### SLA Target
- **Key:** SLA_TARGET
- **Type:** DATETIME
- **UI Hint:** DROPDOWN (datetime picker)
- **isSystem:** false
- **Note:** Future - auto-calculate from SLA policy

---

## Generic/Project Fields

### Owner
- **Key:** OWNER
- **Type:** USER_SINGLE
- **UI Hint:** DROPDOWN
- **Purpose:** Accountable project owner
- **isSystem:** false

### Progress
- **Key:** PROGRESS
- **Type:** NUMBER
- **UI Hint:** INPUT
- **Settings:** { min: 0, max: 100, allowDecimal: false, suffix: '%' }
- **isSystem:** false

### Budget
- **Key:** BUDGET
- **Type:** NUMBER
- **UI Hint:** INPUT
- **Settings:** { min: 0, allowDecimal: true, prefix: '£' }
- **isSystem:** false

### Risk Level
- **Key:** RISK_LEVEL
- **Type:** SINGLE_SELECT
- **UI Hint:** DROPDOWN
- **Options:** Low (green), Medium (yellow), High (orange), Critical (red)
- **isSystem:** false

### Dependencies
- **Key:** DEPENDENCIES
- **Type:** TEXTAREA
- **UI Hint:** TEXTAREA
- **Purpose:** Related or blocking activities
- **isSystem:** false
- **Note:** Future - link to actual activities

---

## Total Field Count

### System Fields: 4
- SUMMARY, DESCRIPTION, REPORTER, ASSIGNEE

### Universal Custom Fields: 5
- PRIORITY, LABELS, DUE_DATE, START_DATE, RESOLUTION

### Software Fields: 6
- STORY_POINTS, SPRINT, FIX_VERSION, COMPONENT, ENVIRONMENT, ACCEPTANCE_CRITERIA

### Service Desk Fields: 7
- REQUEST_TYPE, IMPACT, URGENCY, AFFECTED_SERVICE, CUSTOMER, ROOT_CAUSE, SLA_TARGET

### Generic/Project Fields: 5
- OWNER, PROGRESS, BUDGET, RISK_LEVEL, DEPENDENCIES

**Total Custom Fields:** 23 (5 universal + 6 software + 7 service desk + 5 project)  
**Grand Total:** 27 fields (4 system + 23 custom)

---

## Default Field Schemes (5)

### 1. "DEFAULT: Minimal Field Scheme"
**Fields:** System only (4 fields)
- SUMMARY, DESCRIPTION, REPORTER, ASSIGNEE

### 2. "DEFAULT: Software Field Scheme"
**Fields:** System + Universal + Software (15 fields)
- System: SUMMARY, DESCRIPTION, REPORTER, ASSIGNEE
- Universal: PRIORITY, LABELS, DUE_DATE, START_DATE, RESOLUTION
- Software: STORY_POINTS, SPRINT, FIX_VERSION, COMPONENT, ENVIRONMENT, ACCEPTANCE_CRITERIA

### 3. "DEFAULT: Service Desk Field Scheme"
**Fields:** System + Universal + Service Desk (16 fields)
- System: SUMMARY, DESCRIPTION, REPORTER, ASSIGNEE
- Universal: PRIORITY, LABELS, DUE_DATE, START_DATE, RESOLUTION
- Service Desk: REQUEST_TYPE, IMPACT, URGENCY, AFFECTED_SERVICE, CUSTOMER, ROOT_CAUSE, SLA_TARGET

### 4. "DEFAULT: Project Field Scheme"
**Fields:** System + Universal + Project (14 fields)
- System: SUMMARY, DESCRIPTION, REPORTER, ASSIGNEE
- Universal: PRIORITY, LABELS, DUE_DATE, START_DATE, RESOLUTION
- Project: OWNER, PROGRESS, BUDGET, RISK_LEVEL, DEPENDENCIES

### 5. "DEFAULT: Complete Field Scheme"
**Fields:** All 27 fields
- System: 4
- Universal: 5
- Software: 6
- Service Desk: 7
- Project: 5

---

## Performance Consideration (Q4.2)

For 1M+ activities with PostgreSQL + Redis:

**Recommendation:** Field-specific options (current approach)
- Options stored in `FieldOption` table, linked to `FieldDefinition.id`
- Indexed by `fieldId` for fast lookup
- Can be cached in Redis by field key
- Consistent across all workspaces (easier to query/filter)

**Alternative (workspace-specific):**
- Would require `workspaceId` in `FieldOption`
- More complex queries: `WHERE fieldId=X AND workspaceId=Y`
- Harder to aggregate across workspaces
- More storage overhead

**Decision:** Keep current field-specific approach ✅

---

## Implementation Files

### 1. Update `src/seed-system-fields.ts`
- Keep current 4 system fields
- Verify DESCRIPTION uses TEXTAREA (not MARKDOWN)

### 2. Create `src/seed-custom-fields.ts`
- Seed 23 custom fields with options
- All isActive=true by default
- Organized by category (Universal, Software, Service Desk, Project)

### 3. Create `src/seed-field-schemes.ts`
- Create 5 default field schemes
- Map fields to schemes with orderIndex
- Set required/hidden flags appropriately

### 4. Update `src/bootstrap.ts`
- Add seedCustomFields() after seedSystemFields()
- Add seedFieldSchemes() after seedCustomFields()

---

## Next Steps

1. Create seed-custom-fields.ts with all 23 fields
2. Create seed-field-schemes.ts with 5 schemes
3. Update bootstrap.ts to call new seeds
4. Update context files
5. Test with fresh bootstrap

**Ready to implement?**

