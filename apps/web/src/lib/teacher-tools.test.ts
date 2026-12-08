import assert from "node:assert/strict";
import test from "node:test";
import { teacherCopies } from "../components/workspace/teacher-copy";
import { mockBooks } from "../mocks/data";
import { parseTeacherImport, prepareTeacherAssignment, teacherBookMatches } from "./teacher-tools";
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
  }
});
