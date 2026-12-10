import assert from "node:assert/strict";
import { test } from "node:test";
import { filterBooks } from "@/mocks/api";
import { librarySeed } from "@/mocks/fixtures";
import { BookDetail } from "@linooks/contracts";
import { formFromBook, toLibraryBook } from "./book-form";
import {
  parseLibrarySnapshot,
  removeLibraryBooks,
  reviveLibraryBook,
  updateLibraryStatus,
  upsertLibraryBook,
} from "./library-state";

const filters = {
  q: "",
  language: "all" as const,
  level: "all",
  status: "all" as const,
  categoryId: "all" as const,
};
test("Studio save updates the same library ID and survives persistence with filters and metadata intact", () => {
  const initial = librarySeed()
    .map(reviveLibraryBook)
    .filter((book) => book !== null);
  const source = initial[0];
  assert.ok(source);
  const form = formFromBook(source);
  form.title = "Synthetic Edited Studio Story";
  form.status = "draft";
  const edited = toLibraryBook(form, source.id, source);
  assert.ok(edited);
  const catalog = upsertLibraryBook(initial, edited);
  assert.equal(catalog.length, initial.length);
  assert.equal(catalog.filter((book) => book.id === source.id).length, 1);
  assert.equal(
    filterBooks({ ...filters, q: "Synthetic Edited Studio Story" }, catalog)[0].id,
    source.id,
  );
  const reloaded = parseLibrarySnapshot(JSON.stringify(catalog));
  assert.ok(reloaded);
  const reopened = reloaded.find((book) => book.id === source.id);
  assert.ok(reopened);
  assert.equal(formFromBook(reopened).title, form.title);
  assert.equal(reopened.status, "draft");
  assert.deepEqual(reopened.categoryIds, edited.categoryIds);
  assert.equal(reopened.languageId, edited.languageId);
  BookDetail.parse(reopened);
});
test("catalog status and deletion remain visible to Studio lookup after a reload", () => {
  const initial = librarySeed()
    .map(reviveLibraryBook)
    .filter((book) => book !== null);
  const stamp = "2026-12-10T12:00:00+06:00";
  const id = initial[0].id;
  const archived = updateLibraryStatus(initial, [id], "archived", stamp);
  const stored = parseLibrarySnapshot(JSON.stringify(archived));
  assert.ok(stored);
  const book = stored.find((row) => row.id === id);
  assert.ok(book);
  assert.equal(formFromBook(book).status, "archived");
  assert.equal(book.updatedAt, stamp);
  assert.equal(
    filterBooks({ ...filters, status: "archived" }, stored).some((row) => row.id === id),
    true,
  );
  const removed = parseLibrarySnapshot(JSON.stringify(removeLibraryBooks(stored, [id])));
  assert.ok(removed);
  assert.equal(
    removed.find((row) => row.id === id),
    undefined,
  );
  assert.deepEqual(parseLibrarySnapshot("[]"), []);
  assert.equal(parseLibrarySnapshot("invalid JSON"), null);
});
