import assert from "node:assert/strict";
import { test } from "node:test";
import { mockReaderBook } from "../mocks/reader";
import { readingRoom } from "./reading-room";

test("reading-room filters preserve real demo reader availability", () => {
  const all = readingRoom({ page: 1, perPage: 100 });
  assert.equal(all.data.length, 20);
  for (const book of all.data) {
    assert.equal(book.pageCount, mockReaderBook(book.id)?.pageCount);
    assert.equal(book.hasAudio, false);
  }
  const filtered = readingRoom({ language: "ky", page: 1, perPage: 100 }, "6-8", true);
  assert.ok(filtered.data.length > 0);
  assert.ok(
    filtered.data.every((b) => b.languageCode === "ky" && b.ageRating === "6-8" && b.hasQuiz),
  );
});
test("search and pagination change the catalog without falling back to unrelated stories", () => {
  const found = readingRoom({ q: "cloud", page: 1, perPage: 10 });
  assert.equal(found.data.length, 1);
  assert.equal(found.data[0].id, 1);
  const empty = readingRoom({ q: "no such book", page: 1, perPage: 10 });
  assert.equal(empty.data.length, 0);
  assert.equal(empty.meta.total, 0);
  const one = readingRoom({ page: 1, perPage: 3 });
  const two = readingRoom({ page: 2, perPage: 3 });
  assert.equal(one.meta.total, 20);
  assert.ok(!two.data.some((b) => one.data.some((a) => a.id === b.id)));
});
