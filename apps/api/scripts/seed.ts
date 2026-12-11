import "dotenv/config";
import { resolve } from "node:path";
import { LoginRequest, Role } from "@linooks/contracts";
import { argon2id, hash } from "argon2";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { users } from "../src/database/schema";
import { seedContent } from "./seed-content";
import { seedWeek4 } from "./seed-week4";
import { seedWeek5 } from "./seed-week5";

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
    const [seededParent] = await db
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
      })
      .returning();
    if (process.env.SEED_ADMIN_PASSWORD) {
      const adminCredentials = LoginRequest.parse({
        username: "synthetic-admin",
        password: process.env.SEED_ADMIN_PASSWORD,
      });
      const [existingAdmin] = await db
        .select()
        .from(users)
        .where(eq(users.username, adminCredentials.username));
      if (existingAdmin && existingAdmin.email !== "synthetic-admin@example.invalid")
        throw new Error("Seed admin username already in use");
      const adminHash = await hash(adminCredentials.password, {
        type: argon2id,
        memoryCost: 65536,
        timeCost: 3,
        parallelism: 1,
      });
      await db
        .insert(users)
        .values({
          username: adminCredentials.username,
          email: "synthetic-admin@example.invalid",
          role: "admin",
          locale: "en",
          passwordHash: adminHash,
        })
        .onConflictDoUpdate({
          target: users.username,
          set: { passwordHash: adminHash, role: "admin", status: "active", updatedAt: new Date() },
        });
    }
    if (role === "parent") {
      const content = await seedContent(db, {
        parentId: seededParent.id,
        kidPin: process.env.SEED_KID_PIN ?? "",
        mediaDirectory: process.env.MEDIA_DIRECTORY,
      });
      await seedWeek4(
        db,
        seededParent.id,
        content.bookIds,
        process.env.MEDIA_DIRECTORY ?? resolve(__dirname, "../.runtime/media"),
      );
      const week5 = await seedWeek5(db, {
        parentId: seededParent.id,
        password: credentials.password,
        mediaDirectory: process.env.MEDIA_DIRECTORY,
      });
      process.stdout.write(
        `Week 5 synthetic school/class/TTS fixtures ready (${week5.schoolId}/${week5.classId}/${week5.ttsBookId}).\n`,
      );
      process.stdout.write(
        `Synthetic books/pages ready (${content.bookIds.length} books, ${content.kidIds.length} kids).\n`,
      );
    }
    process.stdout.write(`Synthetic ${role} account ready: ${credentials.username}\n`);
  } finally {
    await client.end();
  }
}

void seed().catch(() => {
  process.stderr.write(
    "Seed failed; configure DATABASE_URL, SEED_PASSWORD (8–128 characters) and parent SEED_KID_PIN (4 digits).\n",
  );
  process.exitCode = 1;
});
