![Banner image](https://github.com/user-attachments/assets/58890b38-6514-480d-af70-4a5db8a2289d)

# NoGira – Secure, Self‑Hosted Activity Management

NoGira is a self‑hosted, Jira‑style activity platform for technical teams. It combines
a clean React UI with a robust TypeScript/Express backend and PostgreSQL, offering
hierarchical workspaces, configurable activity types, visual workflows, and flexible
fields/screens – all under your control.

> Status: Private pre‑release (internal). Redistribution or public disclosure is not permitted.

## Key Capabilities

- **Hierarchical Workspaces:** Portfolio → Program → Development
- **Activity Types & Schemes:** Global type catalog + per‑scheme level hierarchy
- **Visual Workflows:** React Flow editor with versioning and publishing
- **Fields & Screens:** System/custom fields, drag‑drop screen builder, mappings
- **Workspace Settings:** Screen scheme, type scheme, flow scheme per workspace
- **Self‑Hostable:** Docker‑friendly, PostgreSQL, Node.js/TypeScript stack

## Quick Start (Docker)

```bash
# From repo root
./nogira-handbook/cicd-nogira.sh --application core --env local --deploy
./nogira-handbook/cicd-nogira.sh --application ui   --env local --deploy
```

Then visit:
- UI: http://localhost:3003
- API: http://localhost:4003

## Repository Layout

- `nogira/nogira-core` – Express + Prisma backend (JWT auth, PostgreSQL)
- `nogira/nogira-ui` – React + Vite frontend (React Flow, @dnd-kit)
- `nogira/nogira-marketplace` – Static service (future)
- Related: `nogira-handbook` – scripts, Docker Compose, CI helpers

## Resources

- Context: `nogira-context` (internal, private)
- Security: See `SECURITY.md`
- Contributing: See `CONTRIBUTING.md`

## License

Private pre‑release. See `LICENSE`.

© 2025 NoGira Ltd • https://nogira.co.uk
