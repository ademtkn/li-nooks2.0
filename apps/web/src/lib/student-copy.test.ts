import assert from "node:assert/strict";
import test from "node:test";
import { studentCopies, studentText } from "./student-copy";

test("student copy covers EN, RU and KY with identical keys and placeholders", () => {
  const keys = Object.keys(studentCopies.en).sort();
  const holes = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
  for (const [locale, copy] of Object.entries(studentCopies)) {
    assert.deepEqual(Object.keys(copy).sort(), keys, locale);
    for (const key of keys) {
      const typed = key as keyof typeof studentCopies.en;
      assert.ok(copy[typed].trim(), `${locale}.${key}`);
      assert.deepEqual(holes(copy[typed]), holes(studentCopies.en[typed]), `${locale}.${key}`);
    }
  }
});

test("studentText fills placeholders and leaves unknown ones visible", () => {
  assert.equal(studentText("en", "due", { date: "Dec 14" }), "Due Dec 14");
  assert.equal(studentText("ru", "pagesOf", { done: 2, total: 4 }), "2 из 4 стр.");
  assert.equal(studentText("ky", "due"), "Мөөнөтү: {date}");
});
