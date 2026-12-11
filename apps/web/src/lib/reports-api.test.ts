import assert from "node:assert/strict";
import { test } from "node:test";
import { createReportsApi, reportInput } from "./reports-api";

const input = {
  preset: "month" as const,
  from: "2026-12-01",
  to: "2026-12-11",
  groupBy: "day" as const,
  classId: "",
};
test("API report requests infer the real authenticated scope instead of passing mock school/class IDs", () => {
  const request = reportInput(input);
  assert.equal(request.classId, undefined);
  assert.equal(request.schoolId, undefined);
  assert.equal(request.metrics.length, 7);
  assert.equal(reportInput({ ...input, classId: "42" }).classId, 42);
  for (const classId of ["1e2", "-1", "3.4", "2147483648"])
    assert.throws(() => reportInput({ ...input, classId }));
});
test("custom report dates remain UTC and reject reversed or excessively long periods", () => {
  const request = reportInput({ ...input, preset: "custom" });
  assert.equal(request.period.from, "2026-12-01T00:00:00.000Z");
  assert.equal(request.period.to, "2026-12-11T23:59:59.999Z");
  assert.throws(() => reportInput({ ...input, preset: "custom", from: "2026-12-12" }));
  assert.throws(() => reportInput({ ...input, preset: "custom", from: "2023-01-01" }));
});
test("the class selector reads paginated contract DTOs and never invents enrollment counts", async () => {
  const calls: string[] = [];
  const client = createReportsApi(async (path) => {
    calls.push(path);
    const page = path.includes("page=2") ? 2 : 1;
    return {
      data: [
        {
          id: page,
          name: `Synthetic Class ${page}`,
          code: `CLS${page}`,
          grade: null,
          teacherId: 7,
          schoolId: 8,
          languageId: 1,
          kidCount: page === 1 ? 0 : 3,
          status: "active",
        },
      ],
      meta: { page, perPage: 100, total: 101, totalPages: 2 },
    };
  });
  const rows = await client.classes("en");
  assert.deepEqual(
    rows.map((row) => [row.id, row.kidCount]),
    [
      [1, 0],
      [2, 3],
    ],
  );
  assert.deepEqual(calls, ["/classes?page=1&perPage=100", "/classes?page=2&perPage=100"]);
  const broken = createReportsApi(async () => ({
    data: [],
    meta: { page: 1, perPage: 100, total: 100001, totalPages: 1001 },
  }));
  await assert.rejects(broken.classes("en"));
});
test("reports use contract-bound real API calls and preserve API failures without mock fallback", async () => {
  const calls: { path: string; options: unknown; locale: string }[] = [];
  const job = {
    jobId: "synthetic",
    status: "queued",
    downloadUrl: null,
    createdAt: "2026-12-11T00:00:00Z",
  };
  const client = createReportsApi(async (path, locale, options) => {
    calls.push({ path, options, locale });
    if (path === "/reports")
      return {
        title: "Reading report",
        period: { from: "2026-12-01", to: "2026-12-11" },
        rows: [],
        totals: { books_read: 0 },
      };
    return job;
  });
  assert.deepEqual((await client.generate(reportInput(input), "ru")).rows, []);
  assert.equal((await client.export(reportInput(input), "ky")).status, "queued");
  assert.equal((await client.status("a/b", "en")).jobId, "synthetic");
  assert.deepEqual(
    calls.map((call) => [call.path, call.locale]),
    [
      ["/reports", "ru"],
      ["/reports/export", "ky"],
      ["/reports/exports/a%2Fb", "en"],
    ],
  );
  const unavailable = createReportsApi(async () => {
    throw new Error("Synthetic API offline");
  });
  await assert.rejects(unavailable.generate(reportInput(input), "en"), /Synthetic API offline/);
  const malformed = createReportsApi(async () => ({ rows: [] }));
  await assert.rejects(malformed.generate(reportInput(input), "en"));
});
