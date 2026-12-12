# Changelog

Release notes are split by version under [`docs/releases/`](docs/releases/). This file is the index only.

## Releases

**Active installer version:** [0.3.9](docs/releases/0.3.9.md). [0.4.0](docs/releases/0.4.0.md) is **paused**: the Agent Task and MOBA workflow slice is partially implemented; the full MOBA board and agents remain paused.

| Version | Release notes |
|---------|----------------|
| [1.5.1](docs/releases/1.5.1.md) | Patch: `nogy-mention` + dual-read (**NGDEV-682-B2**); residual `nogira` cleanup CSS/storage/markup/worker=core/legal (**NGDEV-682-B4**); clear brand/asset/MCP renames (**NGDEV-525**). No GIF. Sample compose stays on latest. |
| [1.5.0](docs/releases/1.5.0.md) | Minor rebrand cutover: **NOGY_*** env dual-read (**NG-793**), handbook `nogy_*` Ansible/Jenkins library, `nogy-testing` harness scrub (**NGDEV-525**). No GIF. Sample compose stays on latest. |
| [1.1.5](docs/releases/1.1.5.md) | Stacked candidate: VERSION counters (**NG-790**) + inline branding (**NG-792** S1) + UI/MCP public-candidate docs (**NG-792** P2/P4). No GIF. Sample compose stays on latest. |
| [1.1.4](docs/releases/1.1.4.md) | Unified @user / #activity mentions (**NGF-018** / **NG-788**): commit-only notify, REFERENCE edges, QA evidence. No GIF. Sample compose stays on latest. |
| [1.1.3](docs/releases/1.1.3.md) | Hosted shared-RDS Prisma pool budget (**NG-789** / **NGB-120**): weighted per-env `connection_limit` (uat=8/demo=6/dev=4/edu=2) to stop `rds_reserved` exhaustion. No GIF. Sample compose stays on latest. |
| [1.1.2](docs/releases/1.1.2.md) | First catalogue-governed Jenkins QA candidate (**NG-787-P5**): coordinated full-rebuild `qa-promote`, parameterized local QA digests, MCP product-version tools. No GIF. Sample compose stays on latest. |
| [1.1.1](docs/releases/1.1.1.md) | MCP session lifecycle fix: idle session expiry (30 min), 500-session cap with 503 + Retry-After, shared tool registry + catalog cache, 256 MB Node heap cap, graceful SIGTERM/SIGINT shutdown (**NG-786**). No GIF. Sample compose stays on latest. |
| [1.1.0](docs/releases/1.1.0.md) | Optional Google tag (GA4) per frontend deployment + www landing; empty measurement ID = no-op; hosted per-env inject; collect/Realtime stub fix. Dual DEMO+EDU. No GIF. Sample compose stays on latest. |
| [1.0.0](docs/releases/1.0.0.md) | First 1.x — Hub retag of **0.13.12** digests; dual DEMO+EDU promote (dual DEMO+EDU promote via `cicd-release`) (**NG-783-P4**). No GIF. Sample compose stays on latest. |
| [0.13.12](docs/releases/0.13.12.md) | Wiki Move / Change parent parity (**NGF-067** / **NG-781** / **NG-781-P1**); MCP `moveWikiPage` + activity attach/list/delete/replace (**NGF-079** / **NG-782**); worker Prisma `WorkspaceType` OPS/BIZ_DEV/MARKETING sync (**NG-775**). No GIF. Sample compose stays on latest. |
| [0.13.11](docs/releases/0.13.11.md) | MCP custom select fields return option labels with option ids; discovery includes screen and published form fields (**NGF-079** / **NG-780** / **NGDEV-600**). No GIF. Sample compose stays on latest. |
| [0.13.10](docs/releases/0.13.10.md) | Settings hubs + type-scheme remap wizard polish + Schemes/hubs e2e (**NGF-046** / **NGDEV-570** P24–P27). No GIF. Sample compose stays on latest. |
| [0.13.9](docs/releases/0.13.9.md) | Activities roots/expand perf: page-bounded workspace-scoped `treeHasChildren` + Activity list indexes (**NG-779-P7-perf-opt** / **NGF-101**). No GIF. Sample compose stays on latest. |
| [0.13.8](docs/releases/0.13.8.md) | Activity hierarchy: independent Add/Link child + capabilities; same-WS + Portfolio leaf bridge; Activities roots include foreign-parent links; portfolio rollup filters; My Work type icon (**NGF-101** / **NG-779-P6/P7/P7.1** / **NGB-117**). No GIF. Sample compose stays on latest. |
| [0.13.7](docs/releases/0.13.7.md) | NGB-114 close: Layout boards 403 shell crash, portfolio child Owner picker + parent-owner inherits child perms, QA actor/selector/wizard harden. No GIF. Remainders **NGB-116**. Sample compose stays on latest. |
| [0.13.6](docs/releases/0.13.6.md) | Ops / BizDev / Marketing workspace templates + clone-on-create, portfolio child create/link, catalogue + `createWorkspace` MCP (**NGF-045** / **NG-775**); working-calendar unique-race harden. No GIF. Sample compose stays on latest. |
| [0.13.5](docs/releases/0.13.5.md) | MCP time-tracking tools over existing product REST (**NGF-019** / **NGDEV-485**): worklog CRUD + bulk, My Time / summary / pending suggestions (read), estimation-defaults + working-calendar; catalog 50 tools; PAT authz QA. No GIF. Sample compose stays on latest. |
| [0.13.4](docs/releases/0.13.4.md) | Critical/High security remediation (**NGDEV-461** / **NGF-053**): workspace authz + UI capabilities, JWT secret fail-closed, ADMIN/SYSTEM_ADMIN guards + Manage Users `allowedActions`, wiki PDF SSRF harden, multer/sharp/nodemailer/MCP SDK upgrades (**NGDEV-467…471** / NGB-108…112). No GIF. Sample compose stays on latest. |
| [0.13.3](docs/releases/0.13.3.md) | Mobile drawer exclusive selection + filter persistence (**NGDEV-454-PX7** / NGB-113); context-aware in-panel activity navigation + mobile wiki chrome (**NGDEV-462** / NGB-107). No GIF. Sample compose stays on latest. |
| [0.13.2](docs/releases/0.13.2.md) | Unified activity detail overlay under header (Search/My Work/Activities/Kanban/Scrum/Plan); Search table scroll; My Work Quick filters removed (**NGDEV-454** / NGB-106). No GIF. Sample compose stays on latest. |
| [0.13.1](docs/releases/0.13.1.md) | Time UX polish: My Time overlap column width + today primary badge; Worklogs Log Time ActionButton (**NGDEV-404-PX6** / NGF-019). No GIF. Sample compose stays on latest. |
| [0.13.0](docs/releases/0.13.0.md) | Activity time tracking, Log/Edit worklogs, My Time, estimation defaults, mobile sheets (**NGF-019** / NGDEV-397–404). GIF included. Sample compose stays on latest. |
| [0.12.8](docs/releases/0.12.8.md) | Email CTA/header org appearance (NGDEV-369-P6); deleted-user **D** avatar + `Deleted u-XXXXXX` (NGDEV-369-P7 / NGF-051). No GIF. Sample compose stays on latest. |
| [0.12.7](docs/releases/0.12.7.md) | Org appearance on login/register/onboarding via `/appearance/public` + primary tokens; auth aside accents (NGDEV-369 / NGF-093). No GIF. Sample compose stays on latest. |
| [0.12.6](docs/releases/0.12.6.md) | Board Actions Move for N≥1 selected; shared destination workspace/type/status (NGDEV-372-P8 / NGF-079). No GIF. Sample compose stays on latest. |
| [0.12.5](docs/releases/0.12.5.md) | MCP move workspace/type tools + catalog (NGDEV-373); Change Status modal grows for status options (NGDEV-372-P7 / NGF-079). No GIF. Sample compose stays on latest. |
| [0.12.4](docs/releases/0.12.4.md) | Board column select-all; Actions Move + Change Status (typed groups); same-workspace type/status remap keeps key; detail ⋯ menu (NGDEV-372 / NGF-079). No GIF. Sample compose stays on latest. |
| [0.12.3](docs/releases/0.12.3.md) | MCP search via UI engine + fields projection; `renameWikiPage`; public `/mcp.json` + `/tools.json` catalog (NGDEV-362 / NGF-079). No GIF. Sample compose stays on latest. |
| [0.12.2](docs/releases/0.12.2.md) | Wiki shared draft/Publish + exclusive edit lease/handoff (NG-774 P0–P3/P5/P6A); block chrome actions rail (NG-772-P11). Prisma draft/lease migration. No GIF. Sample compose stays on latest. |
| [0.12.1](docs/releases/0.12.1.md) | Wiki external + internal clipboard (NG-772-P8A/P8B), code-block polish (NG-772-P10), floating Copy on blocks. No GIF. Sample compose stays on latest. |
| [0.12.0](docs/releases/0.12.0.md) | Enterprise Wiki modular UI (NGF-100 / NG-772 P0–P5 + P7–P9): Standard/Wide, layout columns, block reorder, modern tables, GIF animation, child-pages depth, caret-only text blocks. GIF placeholder. Sample compose stays on latest. |
| [0.11.4](docs/releases/0.11.4.md) | Activity/wiki rich editors + table insert `columnCount`; Wiki caret/tree expansion/context counts (NG-768/769/770 / NGB-104). No GIF. Sample compose stays on latest. |
| [0.11.3](docs/releases/0.11.3.md) | Access same-role membership fan-out (NG-763); catalogue QA auth harden (NG-766-P1); edit e2e deferred; `cicd-release --non-interactive`. No GIF. Sample compose stays on latest. |
| [0.11.2](docs/releases/0.11.2.md) | Portfolio CUSTOM rollup (NG-762); CUSTOM→Portfolio parent bridge (NG-764 / NGB-102); Activities rollup refresh after parent save (NG-765 / NGB-103); mobile Comment FAB + board RefreshCw + All spaces (NG-726-P20). No GIF. Sample compose stays on latest. |
| [0.11.1](docs/releases/0.11.1.md) | Mobile wiki feed SegmentedTabs + RefreshCw/pull-to-refresh + swipe Edit/Comment/Move/Clone/Archive; Move/Comment ActionButton chrome; workspace key rewrite + CUSTOM parent attach (NG-726-P18–P19 / NG-761 / NGF-082 / NGF-063). No GIF. Sample compose stays on latest. |
| [0.11.0](docs/releases/0.11.0.md) | Products, Services, Components & Versions (NGF-045 / NG-759) plus Create sprint selector (NG-760) and mobile create/move/filter extras (NG-726-P15–P17). GIF placeholder. Sample compose stays on latest. |
| [0.10.2](docs/releases/0.10.2.md) | Wiki Export PDF progress modal (spinner → Download) on desktop + mobile (NG-758 / NGF-079 / NGF-082). No GIF. Sample compose stays on latest. |
| [0.10.1](docs/releases/0.10.1.md) | My Work Kanban card width parity with board Kanban (fixed 280px columns + gap 16) (NG-757-P12 / NGF-098). No GIF. Sample compose stays on latest. |
| [0.10.0](docs/releases/0.10.0.md) | My Work Universal Kanban (NGF-098 / NG-757 P0–P9): five-column desktop Kanban, Customize, Jira-like drag chrome, Scrum SegmentedTabs + Complete Sprint, Metrics unit tabs, saturated board accents, Activities Review activity key. GIF placeholder `nogy-my-work-universal-kanban.gif.gif`. Sample compose stays on latest. |
| [0.9.0](docs/releases/0.9.0.md) | System appearance ModeCards + Custom primary, contrast-safe titles, Account configure-layout (Follow enterprise/Custom), notice modals, theme-aware brand logos, email CID branding; QA look-and-feel e2e (NG-756 P0–P4 + PX–PX11 / NGF-093/094). Desktop Light↔Standard GIF. Sample compose stays on latest. |
| [0.8.12](docs/releases/0.8.12.md) | Home Search: saved-filter columns restore; export uses displayed columns; Created/Resolved; drop Last activity (NG-755 / NGB-101 / NGF-008 / NGF-013). Sample compose stays on latest. No GIF. |
| [0.8.11](docs/releases/0.8.11.md) | Forms Disabled tab re-enable via green/gray toggle; Enable reuses publish API (NG-753 / NGB-100 / NGF-083). Sample compose stays on latest. No GIF. |
| [0.8.10](docs/releases/0.8.10.md) | Wiki open code-split + deep-link fix + shared loading skeletons; Insights/flows/WorkflowModal leave main chunk (NG-748/749/751/752; NGB-097/099). Sample compose stays on latest. No GIF. |
| [0.8.9](docs/releases/0.8.9.md) | Unified Activity FTS + prefix matching (NG-746 / NGB-096); QA-only shared cgroup budget (NG-747). Sample compose stays on latest. No GIF. |
| [0.8.8](docs/releases/0.8.8.md) | Mobile wiki Export to PDF (NG-745); Prisma core pool 15 / timeout 10 (NGB-095 follow-up). Sample compose stays on latest. No GIF. |
| [0.8.7](docs/releases/0.8.7.md) | Board card extra fields ≤3 (NGF-088 / NG-743); Priority sort high→low on boards + searchable Priority column on Search (NG-744 / NGB-094). Sample compose stays on latest. No GIF. |
| [0.8.6](docs/releases/0.8.6.md) | Board cards: compact status + priority name→swatch; list APIs include priorityOption (NG-742 / NGB-093). Sample compose stays on latest. No GIF. |
| [0.8.5](docs/releases/0.8.5.md) | Board data source All/Types/Filter (NGF-087 / NG-739); Search More fields (NG-740); saved-view canonicalUrl for labels/moreFields (NG-741). Sample compose stays on latest. No GIF. |
| [0.8.4](docs/releases/0.8.4.md) | Mobile own-work pin is default-on-entry only; Apply filters preserved on Search/Activities (NGB-092; NG-734-P26). No GIF. Installer compose not bumped this slice. |
| [0.8.3](docs/releases/0.8.3.md) | Mobile own-work pin + wizard-off first-login Search (NGB-088–091; NG-734-P22–P25), outbound jobs SegmentedTabs (NG-734-P19), hosted cleanup + CLC enrollment tooling (P21 / P18–P20 enroll). No GIF. |
| [0.8.2](docs/releases/0.8.2.md) | Settings list chrome + SegmentedTabs, wiki lazy nav/DnD, purge wiki/whiteboard, home counters, CLC load scripts (NGB-072–087; NG-735–738, NG-734-P15/P17). No GIF. |
| [0.8.1](docs/releases/0.8.1.md) | Login right-panel colors aligned with the Nogy onboarding black, white, and green theme. No GIF required. |
| [0.8.0](docs/releases/0.8.0.md) | First-install token + resumable wizard, Core/DB Error 503 states, atomic activity keys, shared authentication UI, and three release GIFs (NGF-011/012/084, NG-734, NGB-066–070). |
| [0.7.3](docs/releases/0.7.3.md) | NGB-065 Move activity to another workspace (mobile + desktop), mobile list total and workspace filter navigate. No screenshot. |
| [0.7.2](docs/releases/0.7.2.md) | NGB-065 Configure Columns shows the stored field value on home search and workspace Activities. No screenshot. |
| [0.7.1](docs/releases/0.7.1.md) | NGB-065 single-select values on the ticket, field-scheme save keeps missing system fields, and Configure Columns lists every field on home search and the workspace field scheme on Activities. No screenshot. |
| [0.7.0](docs/releases/0.7.0.md) | `nogy-worker` replaces the notification worker. Email and notification modes, worker health, and QA password fix (NGF-086, NG-733 P1–P8, NGB-064). GIF reserved. |
| [0.6.1](docs/releases/0.6.1.md) | Activity create checks the workspace permission matrix. A Guest and a non-member receive 403 (NGB-061, NG-730, NGF-027). No screenshot. |
| [0.6.0](docs/releases/0.6.0.md) | NGF-084 Application version on the expanded menu, public form, sign-in pages, email footer, and `/api/health` (NG-730). |
| [0.5.2](docs/releases/0.5.2.md) | NGB-062 Notification jobs page 50 rows, checkbox delete, clear sent and failed, and clear unsent pending events (NG-729). No screenshot. |
| [0.5.1](docs/releases/0.5.1.md) | NGB-061 Standard screen save keeps a custom field such as Company, and includes Parent with the locked system fields. No screenshot. |
| [0.5.0](docs/releases/0.5.0.md) | NGF-083 Enabling Forms (NG-727 P1–P11) and instance application name (NG-728). Sprint mail is delivered, and an unknown notification event no longer blocks the queue. |
| [0.4.0](docs/releases/0.4.0.md) | **Released — MOBA foundation, further development paused** — Agent Task + MOBA workflow seeds, Blocks propagation, stale JWT → login auth fix, MCP parent/children + typed links, MOBA overwrite control, and NG-725 MCP delivery toolkit. Full MOBA board and agents remain paused. |
| [0.3.9](docs/releases/0.3.9.md) | NG-726-P12–P14 mobile challenge integration, activity feed fixes, and replaceable step images (NGF-082). |
| [0.3.8](docs/releases/0.3.8.md) | NG-726 mobile web shell for activities, wiki, and whiteboards (NGF-082) |
| [0.3.7](docs/releases/0.3.7.md) | NG-722 P16–P21 (NGF-067/079): wiki Configure block editor — separator canonicalization, active surface, format toolbar, inter-block boundaries, block-insert split, textarea autosize; NGB-056–059 fixed |
| [0.3.6](docs/releases/0.3.6.md) | NG-722 P14 (NGF-079): wiki Export to PDF from the page header actions menu |
| [0.3.5](docs/releases/0.3.5.md) | NG-722 P13 (NGF-079): ASSIGNABLE_USER assignee scoping, Scrum backlog all-types, /activities expansion + Priority default column; NGB-055 open for rank DnD |
| [0.3.4](docs/releases/0.3.4.md) | NG-722 P11/P12 (NGF-079): date-based dependency warnings and ghost schedule bars for unscheduled Plan rows |
| [0.3.3](docs/releases/0.3.3.md) | NG-722 P8/P10 (NGF-079): Plan Board timeline editing, direct dependency creation, dependency details dropdown, and connector polish |
| [0.3.2](docs/releases/0.3.2.md) | NG-723 (NGF-044/NGF-017): workspace `/plan` excludes archived activities; portfolio plan rollup aligned |
| [0.3.1](docs/releases/0.3.1.md) | NG-722 P4–P7 UI follow-on (NGF-079): nav/wiki shell persistence, create-activity stay-in-context, semantic toasts, wiki tree toast feedback |
| [0.3.0](docs/releases/0.3.0.md) | NGF-079 MCP activity operations foundation (NG-722): safe activity create/update/move/transition/comment/link/archive/restore, workspace context, and idempotent external metadata |
| [0.2.2](docs/releases/0.2.2.md) | NGF-026/067 MCP wiki attachment images (NG-721-P11): upload/list/replace/delete + figure markup sync |
| [0.2.1](docs/releases/0.2.1.md) | NGF-067 wiki layout polish (NG-721-P9): 320px tree, 240px nav, collapsible tree, Escape dismiss, tree menu z-index |
| [0.2.0](docs/releases/0.2.0.md) | NGF-067 Wiki navigation & collaboration (NG-721 P1–P8): sidebar, macros, Change Parent, DnD, MCP reparent |
| [0.1.19](docs/releases/0.1.19.md) | NGF-062 Relationships & traceability (NG-719 P1–P7, NG-720, NGB-054) |
| [0.1.18](docs/releases/0.1.18.md) | NGF-044 Archive elements in workspace (NG-715 P1–P6, NGB-052) |
| [0.1.17](docs/releases/0.1.17.md) | NGF-052 Workspace Whiteboards (NG-714 P1–P7) |
| [0.1.16](docs/releases/0.1.16.md) | NG-713.4 Manage Users full name column and Edit User full name editing |
| [0.1.15](docs/releases/0.1.15.md) | NGF-051 user lifecycle (self-delete, archive/anonymize, Manage Users source column, wizard gate, email reuse fix) |
| [0.1.14](docs/releases/0.1.14.md) | NGF-048 Event Challenge Engine (presenter/attendee flows, PlatformEvent scoring) |
| [0.1.13](docs/releases/0.1.13.md) | NGF-026 MCP (`nogy-mcp`, PAT/Cursor docs) |
| [0.1.12](docs/releases/0.1.12.md) | NGF-046 complete: plan polish, wiki Mermaid, rich activity description, portfolio ↔ development rollup |
| [0.1.11](docs/releases/0.1.11.md) | NGF-046 polish: global FTS search, My Work deeplinks, Scrum parity, onboarding wizard + catalog v5 |
| [0.1.10](docs/releases/0.1.10.md) | Hosted/self-hosted catalogue seeds on core startup; workspace create fails loud on template clone errors |
| [0.1.9](docs/releases/0.1.9.md) | Portfolio workspace templates (SAFe/Waterfall), PHASE rename, simulator portfolioTemplate |
| [0.1.8](docs/releases/0.1.8.md) | Home workspace create, user Development workspace policy, Manage Users delete & edit password |
| [0.1.7](docs/releases/0.1.7.md) | Development workspace edition (environment, sprint, child table) |
| [0.1.6](docs/releases/0.1.6.md) | Activity detail rail, planning dates, priority scheme & defaults |
| [0.1.5](docs/releases/0.1.5.md) | Wiki (workspace pages, markdown, attachments) |
| [0.1.4](docs/releases/0.1.4.md) | Scrum board (sprints, backlog, metrics) |
| [0.1.3](docs/releases/0.1.3.md) | Plan view (timeline, milestones, releases) |
| [0.1.2](docs/releases/0.1.2.md) | Kanban board |
| [0.1.1](docs/releases/0.1.1.md) | Hosted demo instance |
| [0.1.0](docs/releases/0.1.0.md) | Workspace views and self-serve setup |
| [0.0.3](docs/releases/0.0.3.md) | Elemental workspace and basic settings |
| [0.0.2](docs/releases/0.0.2.md) | Platform configuration (types, fields, flows, screens, schemes) |
| [0.0.1](docs/releases/0.0.1.md) | Notification system foundation |
| [0.0.0](docs/releases/0.0.0.md) | Core API and product UI foundation |

**Upgrade:** see [docs/deployment.md](docs/deployment.md). Application schema migrations run automatically on core startup; edit image tags in `docker-compose.yml` together (same semver on core, UI, nogy-worker, and nogy-mcp).
