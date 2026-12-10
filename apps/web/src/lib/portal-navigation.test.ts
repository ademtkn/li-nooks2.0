import assert from "node:assert/strict";
import { test } from "node:test";
import { legacyPortalPath } from "./portal-navigation";
test("familiar classroom links resolve only to known internal workspaces", () => {
  assert.equal(legacyPortalPath(["roster"]), "/dashboard/students");
  assert.equal(legacyPortalPath(["report", "daily-reading"]), "/dashboard/reading");
  for (const path of [
    ["https:", "evil.example"],
    ["dashboard", "other"],
    ["report", "unknown"],
    [],
  ])
    assert.equal(legacyPortalPath(path), undefined);
});
