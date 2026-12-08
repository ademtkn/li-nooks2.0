import assert from "node:assert/strict";
import { test } from "node:test";
import { quizCopy, quizText } from "./quiz-copy";

test("new quiz and workspace copy retains all keys and placeholders in KY, RU and EN", () => {
  const placeholders = (text: string) =>
    [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
  for (const locale of ["en", "ru", "ky"] as const) {
    assert.deepEqual(Object.keys(quizCopy[locale]).sort(), Object.keys(quizCopy.en).sort());
    for (const key of Object.keys(quizCopy.en) as Array<keyof typeof quizCopy.en>)
      assert.deepEqual(placeholders(quizCopy[locale][key]), placeholders(quizCopy.en[key]));
    assert.equal(
      quizText(locale, "questionCount", { current: 1, total: 3 }).includes("{current}"),
      false,
    );
  }
});
