import assert from "node:assert/strict";
import test from "node:test";
import { kidApiCopies } from "./kid-api-copy";
test("connected-library and two-door copy covers all three languages with identical placeholders", () => {
  const keys = Object.keys(kidApiCopies.en).sort();
  for (const copy of Object.values(kidApiCopies)) {
    assert.deepEqual(Object.keys(copy).sort(), keys);
    for (const key of keys) {
      const typed = key as keyof typeof kidApiCopies.en;
      assert.ok(copy[typed].trim());
      assert.deepEqual(
        [...copy[typed].matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort(),
        [...kidApiCopies.en[typed].matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort(),
        key,
      );
    }
  }
});
