# CLAUDE.md

This file provides guidance to AI coding assistants (Claude, ChatGPT, etc.) when working with
code in the NoGira repositories.

## Project Overview

NoGira is an on‑premise activity management platform written in TypeScript, organized as a
single repository with multiple apps:

- `nogira/nogira-core`: Node.js backend (Express + Prisma) with PostgreSQL
- `nogira/nogira-ui`: React + TypeScript (Vite) frontend
- `nogira/nogira-marketplace`: static service for future extensions
- Related repo:
  - `nogira-handbook`: CI/CD helpers, docker-compose and scripts

Authentication uses JWT; database is PostgreSQL via Prisma. Frontend uses React Flow and
@dnd-kit for complex editors.

## General Guidelines

- Use npm (not pnpm/yarn)
- Prefer the helper script `./nogira-handbook/cicd-nogira.sh` for local build/run
- Keep secrets out of code; use environment variables (.env or docker env)
- Conventional commits (e.g., `feat:`, `fix:`, `chore:`)
- Use Mermaid in MD files when visualizing flows/schemas
- Keep ESM import rules: emitted JS uses explicit `.js` extensions for local imports
- Frontend API requests must send `Authorization: Bearer <token>`

## Essential Commands

### Build/Run via helper script (recommended)

- Core (backend):
```bash
./nogira-handbook/cicd-nogira.sh --application core --env local --deploy
```
- UI (frontend):
```bash
./nogira-handbook/cicd-nogira.sh --application ui --env local --deploy
```
- Marketplace:
```bash
./nogira-handbook/cicd-nogira.sh --application marketplace --env local --deploy
```

Flags: `--no-cache` forces clean builds. Script loads env from `nogira-handbook/.env.development`.

### Develop locally (direct)

- Backend:
```bash
cd nogira/nogira-core
npm install
npm run build && npm start
```
- Frontend:
```bash
cd nogira/nogira-ui
npm install
npm run dev
```

### Docker Compose

See `nogira-handbook/docker-compose.yml` for services and ports (UI 3003, Core 4003).

## Architecture Overview

- Backend: Express routes under `nogira-core/src/routes`, Prisma schema in `prisma/schema.prisma`
- Auth: JWT (48h), middleware `authenticateToken`, admin guard `requireSystemAdmin`
- Email: Nodemailer, activation flow
- Activity model: Types, Schemes (levels), Statuses, Flows (React Flow), Fields/Screens/Screen Schemes
- Frontend: React Router, React Query, React Flow, @dnd-kit drag/drop
- UI token handling: token in localStorage, global fetch interceptor attaches `Authorization`

## TypeScript & Code Quality

- Avoid `any`; prefer explicit types and narrowings
- Keep functions small with early returns
- Do not add try/catch unless you handle the error meaningfully
- On the server, ensure returned JSON shapes match UI expectations
- Maintain `.js` extensions in compiled import paths (ESM compliance)

## Error Handling

- Backend: return consistent `{ success, message | error }` objects and proper status codes (400/401/403/404/500)
- Frontend: redirect on 401 to `/login`, on 403 to `/forbidden`; avoid rendering partial data on auth errors

## Frontend Development

- Styling uses simple inline styles + minimal reset (no Tailwind)
- Dynamic icons via lucide-react string names
- Complex editors:
  - React Flow: custom nodes (StartNode/StatusNode), dashed edges with arrows
  - @dnd-kit: sortable lists and level‑based hierarchy
- Route guards: `PrivateRoute` (auth) and `AdminRoute` (system admin)

## Testing

- No formal test suite yet (WIP). For now:
  - Smoke test flows after changes
  - Validate critical endpoints manually with curl/Postman

## Common Development Tasks

- Add an API: implement in `nogira-core/src/routes`, register in `src/server.ts`, update context YAML, and wire UI
- Update schema: edit `prisma/schema.prisma`, run `prisma db push` via helper script
- Add a page: create under `nogira-ui/src/pages`, add route in `App.tsx`, connect to API with `fetch` + auth

## Git & Branching

- Private/POC stage: direct commits are OK; use branches for risky work
- Public stage: PRs into `develop`, protected `main`, release tags

## Security Notes

- Do not commit secrets (JWT, SMTP, DB credentials)
- JWT secret must be set via environment in non‑dev environments
- Respect 401/403 behaviors in UI and keep the interceptor logic intact

Contact: legal@nogira.co.uk for conduct/security matters
