import { randomUUID } from "node:crypto";
import { copyFile, rm } from "node:fs/promises";
import { resolve } from "node:path";
import {
  ApiError,
  Assignment,
  BadgeAward,
  KidProfile,
  LoginResponse,
  StoreItem,
  listResponse,
} from "@linooks/contracts";
import { BadRequestException, ForbiddenException } from "@nestjs/common";
import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { and, eq, inArray, sql } from "drizzle-orm";
import type { InjectOptions } from "fastify";
import { DatabaseService } from "../src/database/database.service";
import {
  assignmentKids,
  assignments,
  badgeAwards,
  badges,
  bookPages,
  books,
  classKids,
  classes,
  kids,
  schools,
  storeItems,
  teacherProfiles,
} from "../src/database/schema";
import { QueueService } from "../src/infrastructure/queue.service";
import { KidsRepo } from "../src/modules/kids/kids.repo";
import { MediaService } from "../src/modules/media/media.service";
import { ContentFixture } from "./content-fixture";

describe("Child profile capabilities (real owned badges and free avatar state)", () => {
  let app: NestFastifyApplication;
  let db: DatabaseService;
  let fixture: ContentFixture;
  let parent: LoginResponse;
  let otherParent: LoginResponse;
  let teacher: LoginResponse;
  const children: KidProfile[] = [];
  const badgeIds: number[] = [];
  const schoolIds: number[] = [];
  const classIds: number[] = [];
  const assignmentIds: number[] = [];
  let teacherId: number;
  let assignmentBookId: number;
  let freeId: number;
  let paidId: number;
  const directory = resolve(__dirname, "../.runtime/kid-profile-test", randomUUID());
  const envKeys = ["MEDIA_DIRECTORY", "MEDIA_STORAGE", "RATE_LIMIT_MAX", "RATE_LIMIT_AUTH_MAX"];
  const previous = new Map(envKeys.map((key) => [key, process.env[key]]));
  const request = (options: InjectOptions) =>
    app.inject({ remoteAddress: "198.51.100.238", ...options });
  const auth = (kidId?: number, session = parent) => ({
    authorization: `Bearer ${session.accessToken}`,
    ...(kidId ? { "x-kid-id": String(kidId) } : {}),
  });
  const badgePath = (index: number) => `/api/v1/kids/${children[index].id}/badges`;
  function error(response: Awaited<ReturnType<typeof request>>, status: number, code: string) {
    expect(response.statusCode).toBe(status);
    expect(ApiError.parse(response.json()).error.code).toBe(code);
  }
  beforeAll(async () => {
    process.env.MEDIA_DIRECTORY = directory;
    process.env.MEDIA_STORAGE = "local";
    process.env.RATE_LIMIT_MAX = "1000";
    process.env.RATE_LIMIT_AUTH_MAX = "100";
    const { createApplication } = await import("../src/application");
    app = await createApplication({ logger: false });
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    db = app.get(DatabaseService);
    fixture = new ContentFixture(db, app.get(MediaService));
    await fixture.seed();
    for (const account of ["parentA", "parentB", "teacher"] as const) {
      const response = await request({
        method: "POST",
        url: "/api/v1/auth/login",
        payload: { username: fixture.account(account).username, password: fixture.password },
      });
      expect(response.statusCode).toBe(200);
      const session = LoginResponse.parse(response.json());
      if (account === "parentA") parent = session;
      else if (account === "parentB") otherParent = session;
      else teacher = session;
    }
    for (let index = 0; index < 2; index++) {
      const response = await request({
        method: "POST",
        url: "/api/v1/kids",
        headers: auth(),
        payload: { name: `Synthetic Profile ${index}`, birthYear: 2020, pin: "2468" },
      });
      expect(response.statusCode).toBe(201);
      const kid = KidProfile.parse(response.json());
      children.push(kid);
      fixture.kidIds.push(kid.id);
    }
    const awards = await db.db
      .insert(badges)
      .values(
        [1, 2].map((id) => ({
          title: `Synthetic owned badge ${id}`,
          description: "Synthetic profile award",
          iconKey: fixture.coverKey,
          metric: "fixture",
          targetValue: id,
        })),
      )
      .returning();
    badgeIds.push(...awards.map((row) => row.id));
    fixture.badgeIds.push(...badgeIds);
    await db.db.insert(badgeAwards).values(
      badgeIds.map((badgeId) => ({
        badgeId,
        kidId: children[0].id,
        earnedAt: new Date("2026-12-12T10:00:00Z"),
      })),
    );
    const items = await db.db
      .insert(storeItems)
      .values([
        {
          kind: "avatar",
          name: "Synthetic free profile avatar",
          imageKey: "avatar-free-image1.png",
          price: 0,
        },
        {
          kind: "avatar",
          name: "Synthetic paid profile avatar",
          imageKey: "avatar-paid-bee.png",
          price: 30,
        },
      ])
      .returning();
    fixture.itemIds.push(...items.map((row) => row.id));
    freeId = items[0].id;
    paidId = items[1].id;
    await copyFile(
      resolve(__dirname, "../../../assets/avatars/free/image1.png"),
      resolve(directory, "avatar-free-image1.png"),
    );
    fixture.mediaKeys.add("avatar-free-image1.png");
    const schoolRows = await db.db
      .insert(schools)
      .values(
        ["A", "B"].map((label) => ({
          name: `Synthetic Assignment School ${label} ${fixture.runId}`,
          country: "KG",
          locales: ["en" as const],
        })),
      )
      .returning();
    schoolIds.push(...schoolRows.map((row) => row.id));
    const [profile] = await db.db
      .insert(teacherProfiles)
      .values({
        userId: teacher.user.id,
        schoolId: schoolIds[0],
        name: "Synthetic Assignment Teacher",
      })
      .returning();
    teacherId = profile.id;
    for (let index = 0; index < 2; index++) {
      const [room] = await db.db
        .insert(classes)
        .values({
          schoolId: schoolIds[index],
          teacherId: index === 0 ? teacherId : null,
          name: `Synthetic Assignment Class ${index}`,
          classCode: `${fixture.runId.slice(0, 7)}${index}`,
          languageId: fixture.languageEn,
        })
        .returning();
      classIds.push(room.id);
    }
    await db.db
      .insert(classKids)
      .values(children.map((kid) => ({ kidId: kid.id, classId: classIds[0] })));
    const [book] = await db.db
      .insert(books)
      .values({
        ...{
          title: `${fixture.prefix} Assignment Story`,
          slug: `assignment-${fixture.runId}`,
          languageId: fixture.languageEn,
          levelId: fixture.levelId,
          ageRating: "6-8",
        },
        coverKey: fixture.coverKey,
        pageCount: 1,
        status: "published",
        publishedAt: new Date(),
      })
      .returning();
    assignmentBookId = book.id;
    fixture.bookIds.push(book.id);
    await db.db.insert(bookPages).values({
      bookId: book.id,
      position: 1,
      imageKey: fixture.coverKey,
      text: "Synthetic assigned story page",
    });
    const [draft] = await db.db
      .insert(books)
      .values({
        title: `${fixture.prefix} Private Draft`,
        slug: `assignment-draft-${fixture.runId}`,
        languageId: fixture.languageEn,
        levelId: fixture.levelId,
        ageRating: "6-8",
      })
      .returning();
    fixture.bookIds.push(draft.id);
    const tasks = await db.db
      .insert(assignments)
      .values([
        {
          title: "Synthetic no due date",
          bookId: book.id,
          classId: classIds[0],
          assignedBy: teacher.user.id,
          dueDate: null,
        },
        {
          title: "Synthetic overdue",
          bookId: book.id,
          classId: classIds[0],
          assignedBy: teacher.user.id,
          dueDate: new Date("2020-01-01T00:00:00Z"),
        },
        {
          title: "Synthetic direct target",
          bookId: book.id,
          classId: null,
          assignedBy: teacher.user.id,
          dueDate: new Date("2099-01-01T00:00:00Z"),
        },
        {
          title: "Synthetic foreign class",
          bookId: book.id,
          classId: classIds[1],
          assignedBy: teacher.user.id,
        },
        {
          title: "Synthetic sibling only",
          bookId: book.id,
          classId: classIds[0],
          assignedBy: teacher.user.id,
        },
        {
          title: "Synthetic private draft",
          bookId: draft.id,
          classId: classIds[0],
          assignedBy: teacher.user.id,
        },
      ])
      .returning();
    assignmentIds.push(...tasks.map((row) => row.id));
    await db.db.insert(assignmentKids).values([
      { assignmentId: tasks[0].id, kidId: children[0].id },
      { assignmentId: tasks[0].id, kidId: children[1].id, status: "completed" },
      { assignmentId: tasks[1].id, kidId: children[0].id, status: "in_progress" },
      { assignmentId: tasks[2].id, kidId: children[0].id },
      { assignmentId: tasks[3].id, kidId: children[0].id },
      { assignmentId: tasks[4].id, kidId: children[1].id },
      { assignmentId: tasks[5].id, kidId: children[0].id },
    ]);
  });
  afterAll(async () => {
    try {
      if (fixture) {
        if (fixture.bookIds.length)
          await db.db.delete(assignments).where(inArray(assignments.bookId, fixture.bookIds));
        if (classIds.length) await db.db.delete(classes).where(inArray(classes.id, classIds));
        await db.db
          .delete(teacherProfiles)
          .where(eq(teacherProfiles.userId, fixture.account("teacher").id));
        if (schoolIds.length) await db.db.delete(schools).where(inArray(schools.id, schoolIds));
        await fixture.cleanup(app.get(QueueService));
      }
    } finally {
      await app?.close();
      await rm(directory, { recursive: true, force: true });
      for (const [key, value] of previous) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });
  it("requires authentication, parent ownership and a selected child's PIN proof", async () => {
    error(await request({ method: "GET", url: badgePath(0) }), 401, "UNAUTHENTICATED");
    error(
      await request({ method: "GET", url: badgePath(0), headers: auth(undefined, teacher) }),
      403,
      "FORBIDDEN",
    );
    error(await request({ method: "GET", url: badgePath(0), headers: auth() }), 403, "FORBIDDEN");
    error(
      await request({ method: "GET", url: badgePath(0), headers: auth(children[0].id) }),
      403,
      "FORBIDDEN",
    );
    error(
      await request({
        method: "GET",
        url: badgePath(0),
        headers: auth(children[0].id, otherParent),
      }),
      404,
      "NOT_FOUND",
    );
    for (const child of children)
      expect(
        (
          await request({
            method: "POST",
            url: "/api/v1/auth/kid",
            headers: auth(),
            payload: { kidId: child.id, pin: "2468" },
          })
        ).statusCode,
      ).toBe(204);
    error(
      await request({ method: "GET", url: badgePath(1), headers: auth(children[0].id) }),
      403,
      "FORBIDDEN",
    );
  });
  it("paginates only earned badges, signs icons and never exposes internal rules", async () => {
    const response = await request({
      method: "GET",
      url: `${badgePath(0)}?page=1&perPage=1`,
      headers: auth(children[0].id),
    });
    expect(response.statusCode).toBe(200);
    const result = listResponse(BadgeAward).parse(response.json());
    expect(result.meta).toEqual({ page: 1, perPage: 1, total: 2, totalPages: 2 });
    expect(result.data[0].badge.id).toBe(badgeIds[1]);
    expect(result.data[0].badge.iconUrl).toContain("signature=");
    expect(response.body).not.toMatch(/iconKey|targetValue|metric|kidId|pinHash/);
    const url = new URL(result.data[0].badge.iconUrl);
    expect((await request({ method: "GET", url: url.pathname + url.search })).statusCode).toBe(200);
    error(await request({ method: "GET", url: url.pathname }), 403, "FORBIDDEN");
    const second = listResponse(BadgeAward).parse(
      (
        await request({
          method: "GET",
          url: `${badgePath(0)}?page=2&perPage=1`,
          headers: auth(children[0].id),
        })
      ).json(),
    );
    expect(second.data[0].badge.id).toBe(badgeIds[0]);
    const empty = listResponse(BadgeAward).parse(
      (await request({ method: "GET", url: badgePath(1), headers: auth(children[1].id) })).json(),
    );
    expect(empty.data).toEqual([]);
    expect(empty.meta.total).toBe(0);
    error(
      await request({
        method: "GET",
        url: `${badgePath(0)}?perPage=101`,
        headers: auth(children[0].id),
      }),
      400,
      "VALIDATION_ERROR",
    );
  });
  it("reflects a child's actual free avatar selection without leaking it to a sibling", async () => {
    expect(
      (
        await request({
          method: "PATCH",
          url: `/api/v1/kids/${children[0].id}`,
          headers: auth(),
          payload: { avatarId: freeId },
        })
      ).statusCode,
    ).toBe(204);
    for (const [index, equipped] of [
      [0, true],
      [1, false],
    ] as const) {
      const response = await request({
        method: "GET",
        url: "/api/v1/store/items?perPage=100",
        headers: auth(children[index].id),
      });
      expect(response.statusCode).toBe(200);
      const items = listResponse(StoreItem).parse(response.json()).data;
      expect(items.find((row) => row.id === freeId)).toMatchObject({ owned: true, equipped });
      expect(items.find((row) => row.id === paidId)).toMatchObject({
        owned: false,
        equipped: false,
      });
    }
    error(
      await request({
        method: "PATCH",
        url: `/api/v1/kids/${children[1].id}`,
        headers: auth(),
        payload: { avatarId: paidId },
      }),
      403,
      "FORBIDDEN",
    );
  });
  it("rechecks free/active policy under the avatar row lock before committing stale selections", async () => {
    const repo = app.get(KidsRepo);
    try {
      await db.db.update(storeItems).set({ price: 25 }).where(eq(storeItems.id, freeId));
      await expect(
        repo.update(children[1].id, parent.user.id, { avatarId: freeId }),
      ).rejects.toThrow(ForbiddenException);
      await db.db
        .update(storeItems)
        .set({ price: 0, status: "inactive" })
        .where(eq(storeItems.id, freeId));
      await expect(
        repo.update(children[1].id, parent.user.id, { avatarId: freeId }),
      ).rejects.toThrow(BadRequestException);
      const [row] = await db.db.select().from(kids).where(eq(kids.id, children[1].id));
      expect(row.avatarId).toBeNull();
    } finally {
      await db.db
        .update(storeItems)
        .set({ price: 0, status: "active" })
        .where(eq(storeItems.id, freeId));
    }
  });
  it("returns only actual assignment targets and active class scope, with private signed books", async () => {
    const response = await request({
      method: "GET",
      url: "/api/v1/assignments?perPage=100",
      headers: auth(children[0].id),
    });
    expect(response.statusCode).toBe(200);
    const result = listResponse(Assignment).parse(response.json());
    expect(result.data.map((row) => row.id).sort((a, b) => a - b)).toEqual(
      assignmentIds.slice(0, 3),
    );
    expect(result.meta.total).toBe(3);
    for (const row of result.data) {
      expect(row.kidIds).toEqual([children[0].id]);
      expect(row.progress).toEqual({ completed: 0, total: 1 });
      expect(row.book.id).toBe(assignmentBookId);
      expect(row.book.coverUrl).toContain("signature=");
      expect(row.assignedByName).toBe("Synthetic Assignment Teacher");
    }
    expect(result.data.find((row) => row.id === assignmentIds[0])?.dueDate).toBeNull();
    expect(result.data.find((row) => row.id === assignmentIds[1])?.status).toBe("overdue");
    expect(response.body).not.toMatch(/1970|Invalid Date|pinHash|passwordHash|Private Draft/);
    const sibling = listResponse(Assignment).parse(
      (
        await request({ method: "GET", url: "/api/v1/assignments", headers: auth(children[1].id) })
      ).json(),
    );
    expect(sibling.data.map((row) => row.id).sort((a, b) => a - b)).toEqual([
      assignmentIds[0],
      assignmentIds[4],
    ]);
    expect(sibling.data.find((row) => row.id === assignmentIds[0])?.progress).toEqual({
      completed: 1,
      total: 1,
    });
    const page = listResponse(Assignment).parse(
      (
        await request({
          method: "GET",
          url: "/api/v1/assignments?page=2&perPage=1",
          headers: auth(children[0].id),
        })
      ).json(),
    );
    expect(page.meta).toEqual({ page: 2, perPage: 1, total: 3, totalPages: 3 });
    expect(page.data[0].id).toBe(assignmentIds[1]);
  });
  it("ignores query/body child spoofing and rejects unowned or unverified contexts", async () => {
    const response = await request({
      method: "GET",
      url: `/api/v1/assignments?kidId=${children[1].id}&classId=${classIds[1]}`,
      headers: auth(children[0].id),
    });
    expect(response.statusCode).toBe(200);
    expect(
      listResponse(Assignment)
        .parse(response.json())
        .data.every((row) => row.kidIds?.every((id) => id === children[0].id)),
    ).toBe(true);
    const body = await request({
      method: "GET",
      url: "/api/v1/assignments",
      headers: auth(children[0].id),
      payload: { kidId: children[1].id },
    });
    expect(body.statusCode).toBe(200);
    expect(
      listResponse(Assignment)
        .parse(body.json())
        .data.every((row) => row.kidIds?.every((id) => id === children[0].id)),
    ).toBe(true);
    error(
      await request({ method: "GET", url: "/api/v1/assignments", headers: auth() }),
      403,
      "FORBIDDEN",
    );
    const unverifiedResponse = await request({
      method: "POST",
      url: "/api/v1/kids",
      headers: auth(),
      payload: { name: "Synthetic unverified assignment reader", birthYear: 2020, pin: "2468" },
    });
    expect(unverifiedResponse.statusCode).toBe(201);
    const unverified = KidProfile.parse(unverifiedResponse.json());
    fixture.kidIds.push(unverified.id);
    error(
      await request({ method: "GET", url: "/api/v1/assignments", headers: auth(unverified.id) }),
      403,
      "FORBIDDEN",
    );
    error(
      await request({
        method: "GET",
        url: "/api/v1/assignments",
        headers: auth(children[0].id, otherParent),
      }),
      404,
      "NOT_FOUND",
    );
    error(
      await request({
        method: "GET",
        url: "/api/v1/assignments",
        headers: auth(undefined, teacher),
      }),
      403,
      "FORBIDDEN",
    );
    error(
      await request({
        method: "GET",
        url: "/api/v1/assignments?perPage=101",
        headers: auth(children[0].id),
      }),
      400,
      "VALIDATION_ERROR",
    );
  });
  it("does not turn a class-code hint into enrollment and rejects non-finite due dates", async () => {
    await db.db
      .update(kids)
      .set({ classCode: `${fixture.runId.slice(0, 7)}0` })
      .where(eq(kids.id, children[0].id));
    await db.db
      .update(classKids)
      .set({ status: "inactive" })
      .where(and(eq(classKids.classId, classIds[0]), eq(classKids.kidId, children[0].id)));
    try {
      const result = listResponse(Assignment).parse(
        (
          await request({
            method: "GET",
            url: "/api/v1/assignments",
            headers: auth(children[0].id),
          })
        ).json(),
      );
      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
    } finally {
      await db.db.update(kids).set({ classCode: null }).where(eq(kids.id, children[0].id));
      await db.db
        .update(classKids)
        .set({ status: "active" })
        .where(and(eq(classKids.classId, classIds[0]), eq(classKids.kidId, children[0].id)));
    }
    await expect(
      db.db.execute(
        sql`insert into assignments (title,book_id,class_id,assigned_by,due_date) values ('Synthetic invalid due',${assignmentBookId},${classIds[0]},${teacher.user.id},'infinity'::timestamptz)`,
      ),
    ).rejects.toMatchObject({ code: "23514" });
  });
});
