import assert from "node:assert/strict";
import test from "node:test";
import { teacherCopies } from "../components/workspace/teacher-copy";
import { teacherHref } from "../components/workspace/teacher-shared";
import { mockBooks } from "../mocks/data";
import {
  parseTeacherImport,
  prepareTeacherAssignment,
  teacherActivityBucket,
  teacherAssignmentStatus,
  teacherBookMatches,
  teacherClassSelection,
  teacherDailySummary,
} from "./teacher-tools";
import { DEMO_NOW, createWorkspaceSeed } from "./workspace-store";
test("class detail paths keep their own class when a conflicting list filter is present", () => {
  assert.equal(teacherClassSelection("classes", 1, 2, 3), 1);
  assert.equal(teacherClassSelection("classes", undefined, 2, 1), 2);
  assert.equal(teacherClassSelection("assignments", 1, 2, 3), 2);
  assert.equal(teacherClassSelection("overview", undefined, undefined, 1), 1);
});
test("student import previews require valid years and reject duplicate identities before mutation", () => {
  assert.equal(parseTeacherImport("Demo Finch, 2001", 1), null);
  assert.equal(parseTeacherImport("Demo Finch, 2018, demo.f, extra", 1), null);
  assert.equal(parseTeacherImport("Demo Finch, 2018, demo.f\nDemo Owl, 2017, DEMO.F", 1), null);
  assert.equal(parseTeacherImport("Demo Finch, 2018\nDemo Finch, 2017", 1), null);
  assert.equal(parseTeacherImport("Demo Finch, 2018, demo.f", 1)?.students[0]?.birthYear, 2018);
  assert.equal(
    parseTeacherImport(Array.from({ length: 101 }, (_, i) => `Demo ${i}, 2018`).join("\n"), 1),
    null,
  );
});
test("assignment preparation rejects missing and out-of-class individual targets", () => {
  const base = { title: "Synthetic reading", bookId: 1 };
  assert.equal(prepareTeacherAssignment(base, [101]), null);
  assert.equal(prepareTeacherAssignment({ ...base, kidIds: [] }, [101]), null);
  assert.equal(prepareTeacherAssignment({ ...base, kidIds: [101, 101] }, [101]), null);
  assert.equal(prepareTeacherAssignment({ ...base, kidIds: [999] }, [101]), null);
  assert.ok(prepareTeacherAssignment({ ...base, kidIds: [101] }, [101]));
  assert.ok(prepareTeacherAssignment({ ...base, classId: 1 }, [101]));
});
test("catalog search combines text with language and level filters", () => {
  const book = mockBooks[0];
  assert.ok(book);
  assert.equal(teacherBookMatches(book, book.title, book.languageCode, book.levelCode), true);
  assert.equal(teacherBookMatches(book, book.title, "ru", book.levelCode), false);
  assert.equal(teacherBookMatches(book, "no matching synthetic title"), false);
});
test("every teacher flow has complete English, Russian and Kyrgyz copy", () => {
  const keys = Object.keys(teacherCopies.en).sort();
  for (const copy of [teacherCopies.ru, teacherCopies.ky]) {
    assert.deepEqual(Object.keys(copy).sort(), keys);
    assert.ok(Object.values(copy).every((value) => value.trim().length > 0));
    for (const key of keys) {
      const typed = key as keyof typeof teacherCopies.en;
      assert.deepEqual(
        [...copy[typed].matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort(),
        [...teacherCopies.en[typed].matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort(),
        typed,
      );
    }
  }
});

test("assignment status shows overdue only for unfinished work and keeps completed work completed", () => {
  const assignment = createWorkspaceSeed().assignments[0];
  assert.ok(assignment);
  assert.equal(
    teacherAssignmentStatus({ ...assignment, dueDate: "2026-12-01T12:00:00Z" }, DEMO_NOW),
    "overdue",
  );
  assert.equal(
    teacherAssignmentStatus(
      { ...assignment, status: "completed", dueDate: "2026-12-01T12:00:00Z" },
      DEMO_NOW,
    ),
    "completed",
  );
  assert.equal(
    teacherAssignmentStatus(
      { ...assignment, progress: { completed: 8, total: 8 }, dueDate: "2026-12-01T12:00:00Z" },
      DEMO_NOW,
    ),
    "completed",
  );
  assert.equal(
    teacherAssignmentStatus({ ...assignment, dueDate: null }, DEMO_NOW),
    assignment.status,
  );
});
test("recent activity buckets use local classroom days and ISO week boundaries", () => {
  const anchor = "2026-12-09T12:00:00Z";
  assert.equal(teacherActivityBucket("2026-12-08T20:00:00Z", anchor), "today");
  assert.equal(teacherActivityBucket("2026-12-07T12:00:00Z", anchor), "earlierThisWeek");
  assert.equal(teacherActivityBucket("2026-12-06T12:00:00Z", anchor), "earlier");
});
test("daily summary counts a reader once while summing today's actual reading sessions", () => {
  const events = [
    { at: "2026-12-08T20:00:00Z", kidId: 1, booksRead: 1, listenMinutes: 5 },
    { at: "2026-12-09T12:00:00Z", kidId: 1, booksRead: 0, listenMinutes: 3 },
    { at: "2026-12-08T12:00:00Z", kidId: 2, booksRead: 1, listenMinutes: 4 },
  ];
  assert.deepEqual(teacherDailySummary(events, "2026-12-09T12:00:00Z"), {
    students: 1,
    books: 1,
    minutes: 8,
  });
});
test("teacher download and settings links retain locale before fragments and query parameters", () => {
  assert.equal(teacherHref("/#download-section", "ru"), "/?lang=ru#download-section");
  assert.equal(
    teacherHref("/dashboard/classes/1?tab=settings", "ky"),
    "/dashboard/classes/1?tab=settings&lang=ky",
  );
});
