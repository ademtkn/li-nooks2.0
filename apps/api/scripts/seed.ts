import "dotenv/config";
import { LoginRequest, Role } from "@linooks/contracts";
import { argon2id, hash } from "argon2";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { users } from "../src/database/schema";

async function seed(): Promise<void> {
  if (process.env.NODE_ENV === "production")
    throw new Error("Development seed is disabled in production");
  const credentials = LoginRequest.parse({
    username: "synthetic-parent",
    password: process.env.SEED_PASSWORD,
  });
  const role = Role.parse(process.env.SEED_ROLE ?? "parent");
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  const client = postgres(process.env.DATABASE_URL, { max: 1 });
  const db = drizzle(client);
  try {
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.username, credentials.username));
    if (existing && existing.email !== "synthetic@example.invalid")
      throw new Error("Seed username is already in use");
    const passwordHash = await hash(credentials.password, {
      type: argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1,
    });
    await db
      .insert(users)
      .values({
        username: credentials.username,
        email: "synthetic@example.invalid",
        role,
        passwordHash,
        locale: "en",
      })
      .onConflictDoUpdate({
        target: users.username,
        set: { passwordHash, role, status: "active", updatedAt: new Date() },
      });
    process.stdout.write(`Synthetic ${role} account ready: ${credentials.username}\n`);
  } finally {
    await client.end();
  }
}

void seed().catch(() => {
  process.stderr.write(
    "Seed failed; configure DATABASE_URL and SEED_PASSWORD (8–128 characters).\n",
  );
  process.exitCode = 1;
});
