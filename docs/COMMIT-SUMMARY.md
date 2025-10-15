# Activity Flow Version System - Commit Summary

## Database Schema

- Added ActivityFlowVersion model with versionNumber, status, publishedAt, publishedByUserId, lastEditedByUserId
- Added ActivityFlowNodeVersion model to store nodes per version instead of per flow
- Added ActivityFlowTransitionVersion model to store transitions per version instead of per flow
- Modified ActivityFlow to include latestPublishedVersionNumber, latestPublishedVersionId, currentDraftVersionId
- Modified ActivityFlowAssignment to include pinnedVersionNumber for workspace version pinning
- Removed version and isDraft fields from ActivityFlow model
- Removed nodes and transitions direct relations from ActivityFlow model
- Added publishedFlows and editedFlows relations to User model

## Version Control Logic

- Implemented v0 permanent draft bucket system where v0 is always editable
- Publishing creates new immutable version v1, v2, v3 by cloning v0 content
- After publishing, v0 remains unchanged and ready for next set of edits
- Each workspace can pin to specific version or use latest published automatically

## Seed Files

- Updated seed-activity-flows.ts to create both v1 PUBLISHED and v0 DRAFT for each default flow
- Added custom node positions for all 4 default workflows based on markdown templates
- Added transition labels and custom port assignments for better visual layout
- Modified seed to create Start node with proper transitions in both v0 and v1
- Updated DEFAULT: Software Delivery Workflow with 7 nodes and custom positioning
- Updated DEFAULT: Service Desk Workflow with 7 nodes and custom positioning
- Updated DEFAULT: Project & Planning Workflow with 7 nodes and custom positioning
- Updated DEFAULT: Simplified Universal Workflow with 4 nodes and custom positioning

## Backend API Endpoints

- Rewrote GET /api/activity-flows to return latestPublishedVersionNumber and hasDraft flag
- Implemented hasDraft calculation by comparing v0 draft content with latest published version
- Updated GET /api/activity-flows/:id to load v0 draft by default or specific version with query param
- Modified POST /api/activity-flows to create v0 DRAFT with Start and To Do nodes
- Rewrote PATCH /api/activity-flows/:id to save changes to v0 draft only
- Implemented POST /api/activity-flows/:id/publish to clone v0 to new published version
- Added publish validation to check Start node has outgoing transitions and no orphaned nodes
- Added GET /api/activity-flows/:id/versions to list all versions with metadata
- Added POST /api/activity-flows/:id/reset-draft to copy latest published back to v0
- Updated DELETE /api/activity-flows/:id to show all versions and usage before deletion
- Fixed activity-statuses.ts usage endpoint to query ActivityFlowNodeVersion instead of ActivityFlowNode
- Updated activity-flow-schemas.ts to use latestPublishedVersionNumber instead of version
- Updated workspaces.ts to use latestPublishedVersionNumber and currentDraftVersionId fields
- Added activityTypeScheme include to activityFlowSchema query in workspaces endpoint

## Frontend UI Updates

- Updated ActivityFlow type in ActivityFlows.tsx to use latestPublishedVersionNumber, currentDraftVersionId, hasDraft
- Changed version column to display v1, v2, v3 or Not published instead of just v
- Updated Draft Status column to show Has draft or Published based on hasDraft flag
- Changed table headers to Latest Version and Draft Status for clarity
- Updated ActivityFlow type in FlowEditor.tsx to match new schema fields
- Modified version display to show Draft (will become v2 on publish) instead of v1 Draft
- Fixed Publish button logic to enable when no unsaved changes instead of checking isDraft
- Removed isDraft check that was preventing publish button from being enabled
- Updated Save Draft to update v0 version with lastEditedByUserId

## Workflow Templates

- Created DEFAULT: Software Delivery Workflow with positions Start(150,60), To Do(300,200), In Progress(300,390), On Hold(690,390), Reopened(-120,390), In Review(285,570), Done(315,765)
- Created DEFAULT: Service Desk Workflow with positions Start(105,75), Open(300,200), In Progress(330,435), Waiting for Customer(720,435), Cancelled(-45,435), Resolved(420,645), Closed(795,645)
- Created DEFAULT: Project & Planning Workflow with positions Start(240,-30), To Do(405,90), In Progress(390,285), On Hold(-15,285), In Review(390,510), Completed(420,735), Closed(765,735)
- Created DEFAULT: Simplified Universal Workflow with positions Start(120,45), Open(270,195), In Progress(300,435), Done(705,435)
- Added transition labels like Reopen, Resolve, Complete, Start Progress, etc
- Configured custom ports like BOTTOM_CENTER, LEFT_CENTER, RIGHT_CENTER, TOP_LEFT for visual flow
- Documented all 4 workflows in markdown files under nogira/assets/flows/

## Documentation

- Created PHASE-2-BACKEND-API.md with detailed implementation guide for all endpoints
- Created PHASE-3-FRONTEND-UI.md with planned UI enhancements for version history and pinning
- Created FLOW-VERSION-SYSTEM-IMPLEMENTATION.md with complete architecture overview
- Created PHASE-2-COMPLETE.md with testing results and verification steps
- Created FLOWEDITOR-FIXES.md documenting UI bug fixes for version display
- Created MIGRATION-FLOW-VERSIONS.md with migration strategy documentation
- Deleted migrate-flow-versions.ts as fresh bootstrap approach used for POC

## Breaking Changes

- Removed ActivityFlow.version field, use latestPublishedVersionNumber instead
- Removed ActivityFlow.isDraft field, check currentDraftVersionId !== null instead
- Removed ActivityFlow.nodes relation, load from ActivityFlowNodeVersion by version
- Removed ActivityFlow.transitions relation, load from ActivityFlowTransitionVersion by version
- Changed _count to track versions and assignments instead of nodes and transitions

