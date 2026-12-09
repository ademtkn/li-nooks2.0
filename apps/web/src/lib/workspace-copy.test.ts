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

test("school parity copy preserves interpolation for contacts, enrollment and assignment progress", () => {
  const placeholders = (value: string) =>
    [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
  for (const locale of ["en", "ru", "ky"] as const) {
    for (const key of Object.keys(workspaceCopy.en) as (keyof typeof workspaceCopy.en)[]) {
      assert.deepEqual(
        placeholders(workspaceCopy[locale][key]),
        placeholders(workspaceCopy.en[key]),
        `${locale}: ${key}`,
      );
    }
    assert.ok(workspaceText(locale, "logoAlt", { name: "Demo School" }).includes("Demo School"));
    assert.ok(workspaceText(locale, "totalEnrollment", { count: 12 }).includes("12"));
    const progress = workspaceText(locale, "assignmentProgress", { done: 3, total: 8 });
    assert.ok(progress.includes("3") && progress.includes("8"));
  }
});
