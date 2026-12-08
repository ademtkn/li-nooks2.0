import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (name: string): Record<string, string> =>
  JSON.parse(readFileSync(new URL(`../../locales/${name}.json`, import.meta.url), "utf8"));

test("all three dictionaries retain the 1013 legacy keys and screen metadata", () => {
  const dictionaries = [read("en"), read("ru"), read("ky")];
  const metadata = read("meta");
  const keys = Object.keys(dictionaries[0]).sort();
  for (const dictionary of dictionaries) {
    assert.deepEqual(Object.keys(dictionary).sort(), keys);
    for (let number = 1; number <= 1013; number += 1) assert.ok(`w${number}` in dictionary);
    for (const key of keys) assert.ok(metadata[key], `${key}: screen metadata is required`);
  }
});

test("translation placeholders are identical across languages", () => {
  const dictionaries = [read("en"), read("ru"), read("ky")];
  const placeholders = (value: string) =>
    [...value.matchAll(/\{([^{}]+)\}/g)].map((match) => match[1]).sort();
  for (const key of Object.keys(dictionaries[0])) {
    const expected = placeholders(dictionaries[0][key]);
    for (const dictionary of dictionaries)
      assert.deepEqual(placeholders(dictionary[key]), expected, key);
  }
});
