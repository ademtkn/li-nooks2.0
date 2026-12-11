require("dotenv/config");
const { randomBytes } = require("node:crypto");
const { spawn } = require("node:child_process");
const postgres = require("postgres");
const Redis = require("ioredis");

function timeoutMs(name, fallback, maximum) {
  const value = process.env[name] === undefined ? fallback : Number(process.env[name]);
  if (!Number.isSafeInteger(value) || value < 1_000 || value > maximum)
    throw new Error(`Invalid integration timeout setting: ${name}`);
  return value;
}

/** Cancellation is explicit; every race removes its own timers and signal listeners. */
async function bounded(operation, milliseconds, label, signal, cancel = () => {}) {
  let timer;
  let abort;
  try {
    return await Promise.race([
      operation,
      new Promise((_, reject) => {
        const stop = () => {
          try {
            cancel();
          } catch {
            /* Cleanup still proceeds after a failed cancellation. */
          }
          reject(new Error(label));
        };
        timer = setTimeout(stop, milliseconds);
        abort = stop;
        signal?.addEventListener("abort", abort, { once: true });
        if (signal?.aborted) stop();
      }),
    ]);
  } finally {
    clearTimeout(timer);
    if (abort) signal?.removeEventListener("abort", abort);
  }
}

function signalChild(child, signal) {
  if (!child.pid) return;
  try {
    // pnpm launches descendants; a separate group contains only this test run's tree.
    if (process.platform === "win32") child.kill(signal);
    else process.kill(-child.pid, signal);
  } catch (error) {
    if (error.code !== "ESRCH") throw new Error("Isolated child termination failed");
  }
}

async function runChild(args, env, milliseconds, label, signal) {
  if (signal.aborted) throw new Error("Integration interrupted");
  const child = spawn("pnpm", args, {
    env,
    stdio: "inherit",
    detached: process.platform !== "win32",
  });
  const exited = new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", (code) => resolve(code ?? 1));
  });
  try {
    return await bounded(exited, milliseconds, label, signal);
  } catch (error) {
    try {
      signalChild(child, "SIGTERM");
      await bounded(exited, 5_000, "Child did not stop").catch(() => undefined);
      // Also stop descendants when their pnpm parent exited first.
      signalChild(child, "SIGKILL");
    } catch {
      process.stderr.write(
        `Cleanup deferred for isolated ${label} child ${child.pid ?? "unstarted"}.\n`,
      );
    } finally {
      child.unref();
    }
    throw error;
  }
}

/** Real services, isolated database and queue namespace; the development API stays running. */
async function main() {
  if (!process.env.DATABASE_URL || !process.env.REDIS_URL || process.env.NODE_ENV === "production")
    throw new Error("Integration tests require a configured non-production environment");
  const queryTimeout = timeoutMs("INTEGRATION_PG_TIMEOUT_MS", 15_000, 60_000);
  const migrationTimeout = timeoutMs("INTEGRATION_MIGRATION_TIMEOUT_MS", 120_000, 600_000);
  const testTimeout = timeoutMs("INTEGRATION_TEST_TIMEOUT_MS", 300_000, 1_800_000);
  const tag = randomBytes(8).toString("hex");
  const database = `linooks_test_${tag}`;
  const prefix = `linooks-test-${tag}`;
  const postgresOptions = {
    max: 1,
    connect_timeout: 5,
    connection: {
      statement_timeout: queryTimeout,
      lock_timeout: 5_000,
      application_name: prefix,
    },
    onnotice: () => {},
  };
  const admin = postgres(process.env.DATABASE_URL, postgresOptions);
  const url = new URL(process.env.DATABASE_URL);
  url.pathname = `/${database}`;
  const redisUrl = new URL(process.env.REDIS_URL);
  redisUrl.pathname = "/15";
  const env = {
    ...process.env,
    NODE_ENV: "test",
    DATABASE_URL: url.href,
    REDIS_URL: redisUrl.href,
    JOB_QUEUE_PREFIX: prefix,
  };
  const controller = new AbortController();
  let interrupted;
  const onSignal = (signal) => {
    if (interrupted) return;
    interrupted = signal;
    controller.abort();
  };
  const onInterrupt = () => onSignal("SIGINT");
  const onTerminate = () => onSignal("SIGTERM");
  process.on("SIGINT", onInterrupt);
  process.on("SIGTERM", onTerminate);
  let databaseMayExist = false;
  let result = 1;
  let phase = "PostgreSQL preparation";
  try {
    // CREATE may commit just before cancellation, so even an uncertain result is cleaned up.
    databaseMayExist = true;
    const create = admin.unsafe(`CREATE DATABASE "${database}"`);
    await bounded(
      create,
      queryTimeout,
      "PostgreSQL preparation timed out",
      controller.signal,
      () => {
        void admin.end({ timeout: 0 }).catch(() => undefined);
      },
    );
    phase = "migration";
    const migration = await runChild(
      ["exec", "drizzle-kit", "migrate"],
      env,
      migrationTimeout,
      "migration",
      controller.signal,
    );
    if (migration !== 0) throw new Error("Isolated test migration failed");
    phase = "test execution";
    result = await runChild(
      [
        "exec",
        "jest",
        "--config",
        "jest.integration.config.cjs",
        "--runInBand",
        ...process.argv.slice(2),
      ],
      env,
      testTimeout,
      "test execution",
      controller.signal,
    );
  } catch {
    if (!interrupted) process.stderr.write(`Isolated integration ${phase} failed or timed out.\n`);
    result = interrupted === "SIGINT" ? 130 : interrupted === "SIGTERM" ? 143 : 1;
  } finally {
    // Cleanup ignores the run's abort signal, with separate finite limits for each resource.
    await bounded(admin.end({ timeout: 1 }), 2_000, "Admin connection shutdown timed out").catch(
      () => undefined,
    );
    const cleanup = await Promise.allSettled([
      (async () => {
        const redis = new Redis(redisUrl.href, {
          lazyConnect: true,
          maxRetriesPerRequest: 1,
          connectTimeout: 3_000,
          commandTimeout: 2_000,
          enableOfflineQueue: false,
          retryStrategy: () => null,
        });
        redis.on("error", () => {});
        try {
          await bounded(
            (async () => {
              await redis.connect();
              let cursor = "0";
              do {
                const next = await redis.scan(cursor, "MATCH", `${prefix}:*`, "COUNT", 100);
                cursor = next[0];
                const own = next[1].filter((key) => key.startsWith(`${prefix}:`));
                if (own.length) await redis.del(...own);
              } while (cursor !== "0");
            })(),
            10_000,
            "Redis cleanup timed out",
          );
        } finally {
          redis.disconnect();
        }
      })(),
      (async () => {
        if (!databaseMayExist) return;
        const cleanupDb = postgres(process.env.DATABASE_URL, {
          ...postgresOptions,
          connection: { ...postgresOptions.connection, application_name: `${prefix}-cleanup` },
        });
        try {
          await bounded(
            (async () => {
              // A timed-out CREATE may still be running on the server. Stop only this run's
              // tagged admin backend and wait for its rollback before checking the database.
              await cleanupDb.unsafe(
                "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE application_name = $1",
                [prefix],
              );
              while (
                (
                  await cleanupDb.unsafe(
                    "SELECT pid FROM pg_stat_activity WHERE application_name = $1",
                    [prefix],
                  )
                ).length
              )
                await new Promise((done) => setTimeout(done, 50));
              await cleanupDb.unsafe(`DROP DATABASE IF EXISTS "${database}" WITH (FORCE)`);
            })(),
            queryTimeout,
            "Database cleanup timed out",
            undefined,
            () => {
              void cleanupDb.end({ timeout: 0 }).catch(() => undefined);
            },
          );
        } finally {
          await bounded(
            cleanupDb.end({ timeout: 1 }),
            2_000,
            "Cleanup connection shutdown timed out",
          );
        }
      })(),
    ]);
    if (cleanup[0].status === "rejected")
      process.stderr.write(`Cleanup deferred for isolated Redis namespace ${prefix}:*.\n`);
    if (cleanup[1].status === "rejected")
      process.stderr.write(`Cleanup deferred for isolated PostgreSQL database ${database}.\n`);
    if (result === 0 && cleanup.some((entry) => entry.status === "rejected")) result = 1;
    if (interrupted) result = interrupted === "SIGINT" ? 130 : 143;
    process.removeListener("SIGINT", onInterrupt);
    process.removeListener("SIGTERM", onTerminate);
  }
  process.exitCode = result;
}

main().catch(() => {
  process.stderr.write(
    "Isolated integration runner failed; verify its non-production configuration.\n",
  );
  process.exitCode = 1;
});
