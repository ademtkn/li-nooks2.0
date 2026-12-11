#!/bin/sh
set -eu
api_dir=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
if [ ! -f "$api_dir/.env" ]; then
  printf '%s\n' 'Create apps/api/.env from .env.example and configure local secrets first.' >&2
  exit 1
fi
# Keep private host media readable/writable by both the host and the development container.
export API_UID="${API_UID:-$(id -u)}"
export API_GID="${API_GID:-$(id -g)}"
mkdir -p "$api_dir/.runtime/media"
exec docker compose --env-file "$api_dir/.env" -f "$api_dir/docker-compose.dev.yml" up --build --wait
