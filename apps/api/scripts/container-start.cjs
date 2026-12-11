const { resolve } = require("node:path");
const postgres = require("postgres");
const { drizzle } = require("drizzle-orm/postgres-js");
const { migrate } = require("drizzle-orm/postgres-js/migrator");

function connection(key, hostname, port) {
  const value = new URL(process.env[key]);
  value.hostname = hostname;
  value.port = port;
  process.env[key] = value.href;
}

async function start() {
  // URL parsing preserves escaped usernames/passwords from the runtime env_file.
  if (process.env.DATABASE_HOST) connection("DATABASE_URL", process.env.DATABASE_HOST, "5432");
  if (process.env.REDIS_HOST) connection("REDIS_URL", process.env.REDIS_HOST, "6379");
  const client = postgres(process.env.DATABASE_URL, { max: 1, connect_timeout: 5 });
  try {
    // Serialize simultaneous container starts on the same database.
    await client`select pg_advisory_lock(22448, 5)`;
    await migrate(drizzle(client), { migrationsFolder: resolve(__dirname, "../drizzle") });
  } finally {
    await client.end({ timeout: 5 });
  }
  require("../dist/main.js");
}
start().catch(() => {
  process.stderr.write(
    "API container startup failed; verify runtime environment and database availability.\n",
  );
  process.exitCode = 1;
});
