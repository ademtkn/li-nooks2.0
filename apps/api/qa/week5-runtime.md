# Week 5 — local API container

From the repository root, with Docker running and the existing `apps/api/.env` configured:

```sh
./apps/api/scripts/dev.sh
curl --fail http://127.0.0.1:3001/api/v1/health
```

The command builds the API and contracts with Node 22 and pnpm 9.15.0, starts PostgreSQL 17,
Redis and the API, applies committed Drizzle migrations, then waits for readiness. It does not
seed accounts or overwrite `.env`. Create `.env` from `.env.example` only on first setup.

To validate a container alongside the host API on port 3001:

```sh
API_PORT=3003 ./apps/api/scripts/dev.sh
curl --fail http://127.0.0.1:3003/api/v1/health
```

`API_PORT` also determines the default signed-media gateway URL. Set `API_MEDIA_BASE_URL`
when the browser uses another local origin. The container listens on 3001 internally;
published ports bind only to `127.0.0.1`.

The development script passes the host UID/GID so the container can share the existing private
`apps/api/.runtime/media` files on macOS/Linux. PostgreSQL and Redis retain their existing
`linooks-dev` named volumes. Starting or rebuilding the API does not recreate those volumes.
The API uses the existing queue namespace from `.env` (`linooks` by default); avoid running
different worker configurations against the same database and queue.

Secrets arrive through Compose's runtime `env_file`; the Dockerfile-specific context allowlist
excludes all `.env*`, `.git`, local tool caches, `node_modules`, media and web/mobile/docs files.
The runtime image contains production dependencies, compiled API and the committed migration
files. It runs as an unprivileged user. Compose deliberately selects development mode for the
local HTTP media gateway and explicit development-only payment/TTS stubs.

`GET /api/v1/health` returns `{ "status": "ok" }` only after a PostgreSQL `select 1` and Redis
`PONG`. Failed or stalled probes return a safe 503 `ApiError`; no connection details are exposed.

To stop only the API while preserving the database, Redis and their data:

```sh
docker compose --env-file apps/api/.env -f apps/api/docker-compose.dev.yml stop api
```

Before moving the container from 3003 to 3001, stop the host API process, then run the first
command again with the desired `API_PORT`. No database or Redis volume removal is needed.

## Verification — 2026-12-11

- The final API sources and committed migrations were rebuilt successfully. Both dependency
  stages used the frozen root lockfile; the production stage used 162 cached packages without
  dependency resolution/downloads.
- Final `./apps/api/scripts/dev.sh` completed migrations and left the API running on port 3001.
  HTTP returned `200 {"status":"ok"}`. Docker reported `healthy`, failing streak 0 and three
  consecutive successful readiness probes. A subsequent HTTP readiness check also passed.
- An existing published book's private cover returned signed HTTP 200 (1849 bytes), while the
  same object without its signed capability returned 403. The response used `Cache-Control:
  no-store`. The existing host media bind remained usable; no replacement public media was created.
- A temporary client on the Li-Nooks Docker network used its own IP and a nonexistent synthetic
  username: ten requests returned 401, then the eleventh returned `429 RATE_LIMITED`, remaining
  quota 0 and `Retry-After: 52`. The database contained exactly ten corresponding
  `auth.login_failed` audit records. The temporary client was automatically removed. No actual
  account password or child data was used, and the main browser IP's quota was unaffected.
- Image verification returned UID 1000 and confirmed no project `.env`, local tooling, API
  source directory, web files, Jest or Biome in the runtime image.
- Existing PostgreSQL and Redis container IDs remained unchanged throughout all builds and
  were healthy at final verification. No database/Redis volumes or other projects were modified.
- Five health unit tests passed, covering successful dependency responses, PostgreSQL/Redis
  failures, invalid PONG and a stalled probe. API typecheck, shell syntax, Node syntax and
  Compose configuration validation passed.

An earlier 3003 preview initially passed, then Docker reported a 30-second health-check start
timeout and host PostgreSQL reported `CONNECT_TIMEOUT`. That preview was stopped. Host database
and Redis URLs were subsequently configured with IPv4 (`127.0.0.1`), and the current API sources
were rebuilt before the successful final checks above. This history is retained rather than
treating the initial preview result as proof of continuous availability.
