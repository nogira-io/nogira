# Quick start

For product overview and positioning, see the [repository README](../README.md).

## What you get

A **single-node evaluation** stack:

- PostgreSQL 14 (bundled, internal network only)
- Nogy Core (API, port **4000**)
- Nogy UI (port **3000**)
- Worker (email delivery and notification jobs; container `ng-worker`)
- Nogy MCP (AI clients, port **3100**)

## Docker images

Nogy runtime images are on [Docker Hub — nogylabs](https://hub.docker.com/u/nogylabs):

| Image | Used by this installer |
|-------|-------------------------|
| [nogylabs/nogy-core](https://hub.docker.com/r/nogylabs/nogy-core) | Yes |
| [nogylabs/nogy-ui](https://hub.docker.com/r/nogylabs/nogy-ui) | Yes |
| [nogylabs/nogy-worker](https://hub.docker.com/r/nogylabs/nogy-worker) | Yes |
| [nogylabs/nogy-mcp](https://hub.docker.com/r/nogylabs/nogy-mcp) | Yes |
| [nogylabs/nogy-apps](https://hub.docker.com/r/nogylabs/nogy-apps) | No (other topologies) |

`docker compose pull` downloads the pinned tags from `docker-compose.yml`.

## Install

1. Install Docker and Docker Compose v2.
2. Clone this repository and enter the directory.
3. Copy `.env.example` to `.env`.
4. Set `POSTGRES_PASSWORD` and `JWT_SECRET` in `.env` (Postgres user `nogy_u`, database `nogy_db`; core and worker share that login).
5. Run:

   ```bash
   docker compose up -d
   ```

6. Open **http://localhost:3000**.
7. Complete the setup wizard to create the first administrator account.

First startup may take one to two minutes while the database initializes and migrations apply.

## Ports

| Service | URL |
|---------|-----|
| UI | http://localhost:3000 |
| API | http://localhost:4000 |
| MCP | http://localhost:3100/mcp |

## Reset (wipe all local data)

```bash
docker compose down -v
docker compose up -d
```

You will need to run the setup wizard again.

## Next steps

- [deployment.md](deployment.md) — upgrades, volumes, PostgreSQL notes
- [time-tracking.md](time-tracking.md) — Time & Estimate, Log Time, My Time, Working Calendar
- [mcp.md](mcp.md) — connect Cursor/AI clients via MCP
- [event-challenges.md](event-challenges.md) — run a live event challenge (admin)
- [faq.md](faq.md) — editions and open core
