# Nogy X.Y.Z

**Release date:** YYYY-MM-DD

## Screenshots

![Short alt text](../assets/nogy-example.gif)

*One-line caption describing what the animation shows.*

## Added

-

## Changed

-

## Fixed

-

## Upgrade notes

- Bump all `nogylabs/nogy-*` image tags in `docker-compose.yml` to **X.Y.Z** (core, UI, nogy-worker, and nogy-mcp must match).
- Run: `docker compose pull && docker compose up -d`
- No manual SQL for Nogy schema migrations (applied on core startup).
- PostgreSQL remains pinned at `postgres:14` — do not change major version without a PostgreSQL migration procedure ([deployment.md](../deployment.md)).
