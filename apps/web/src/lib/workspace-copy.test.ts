import assert from "node:assert/strict";
import test from "node:test";
import { workspaceCopy, workspaceText } from "./workspace-copy";
test("workspace copy has complete EN/RU/KY key coverage and stable interpolation", () => {
  const keys = Object.keys(workspaceCopy.en).sort();
  for (const locale of ["en", "ru", "ky"] as const) {
    assert.deepEqual(Object.keys(workspaceCopy[locale]).sort(), keys);
    assert.ok(Object.values(workspaceCopy[locale]).every((value) => value.trim().length > 0));
    assert.ok(workspaceText(locale, "rowCount", { count: 9 }).includes("9"));
  }
});
