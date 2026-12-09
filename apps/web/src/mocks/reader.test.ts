import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { BookDetail, BookPage, HomePayload } from "@linooks/contracts";
import { mockBooks } from "./data";
import { mockReaderBook, mockReaderHome, mockReaderPages } from "./reader";

const origin = "https://demo.li-nooks.invalid";

test("demo shelf, details and reader pages share IDs and page counts", () => {
  const home = HomePayload.parse(mockReaderHome({ popular: "Popular", new: "New" }));
  for (const summary of home.sections.flatMap((section) => section.books)) {
    const book = BookDetail.parse(mockReaderBook(summary.id));
    assert.equal(book.title, summary.title);
    assert.equal(book.pageCount, summary.pageCount);
    assert.equal(book.readMinutes, summary.readMinutes);
  }
  for (const summary of mockBooks) {
    const book = BookDetail.parse(mockReaderBook(summary.id));
    const pages = BookPage.array().parse(mockReaderPages(book.id, origin));
    assert.equal(book.pageCount, 4);
    assert.equal(book.pageCount, pages.length);
    assert.deepEqual(
      pages.map((page) => page.position),
      [1, 2, 3, 4],
    );
    assert.equal(book.hasAudio, false);
    assert.equal(book.hasQuiz, summary.hasQuiz);
    assert.equal(book.quiz !== null, book.hasQuiz);
    for (const page of pages) {
      const url = new URL(page.imageUrl);
      assert.equal(url.origin, origin);
      assert.ok(page.text && page.text.length > 20);
      assert.equal(page.audioUrl, null);
      assert.equal(page.highlightMarks, null);
      const asset = new URL(`../../public${url.pathname}`, import.meta.url);
      assert.ok(existsSync(fileURLToPath(asset)), `Missing demo illustration ${url.pathname}`);
    }
  }
});

test("unknown and invalid book IDs never fall back to another story", () => {
  for (const id of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 999_999]) {
    assert.equal(mockReaderBook(id), null);
    assert.equal(mockReaderPages(id, origin), null);
  }
});

test("each story language contains its own text and all three descriptions", () => {
  const byLanguage = new Map<string, string>();
  for (const summary of mockBooks) {
    const book = BookDetail.parse(mockReaderBook(summary.id));
    for (const locale of ["en", "ru", "ky"] as const) assert.ok(book.description?.[locale]);
    const pages = mockReaderPages(book.id, origin);
    assert.ok(pages?.[0]?.text);
    byLanguage.set(book.languageCode, pages[0].text);
  }
  assert.equal(byLanguage.size, 3);
  assert.equal(new Set(byLanguage.values()).size, 3);
});
