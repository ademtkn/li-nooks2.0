import { ReportRequest, ReportResult } from "@linooks/contracts";
import { BadRequestException } from "@nestjs/common";
import { emptyReport, reportCsv, reportPeriod } from "./reports.rules";

const request = (period: ReportRequest["period"]) =>
  ReportRequest.parse({ period, metrics: ["books_read", "active_kids"] });
describe("report periods and safe aggregate CSV", () => {
  const now = new Date("2026-12-11T13:14:15.000Z");
  it.each([
    ["today", "2026-12-11T00:00:00.000Z"],
    ["week", "2026-12-07T00:00:00.000Z"],
    ["month", "2026-12-01T00:00:00.000Z"],
  ] as const)("bounds %s in UTC", (preset, from) => {
    expect(reportPeriod(request({ preset }), now)).toEqual({ from, to: now.toISOString() });
  });
  it("normalizes offset dates without using the host timezone", () => {
    expect(
      reportPeriod(
        request({
          preset: "custom",
          from: "2026-12-10T06:00:00+06:00",
          to: "2026-12-11T06:00:00+06:00",
        }),
      ),
    ).toEqual({ from: "2026-12-10T00:00:00.000Z", to: "2026-12-11T00:00:00.000Z" });
  });
  it.each([
    { preset: "custom" },
    { preset: "custom", from: "2026-12-10T00:00:00Z" },
    { preset: "custom", from: "2026-12-11T00:00:00Z", to: "2026-12-10T00:00:00Z" },
    { preset: "custom", from: "2024-01-01T00:00:00Z", to: "2026-01-01T00:00:00Z" },
  ] as ReportRequest["period"][])(
    "rejects an incomplete, reversed or excessive period",
    (period) => {
      expect(() => reportPeriod(request(period))).toThrow(BadRequestException);
    },
  );
  it("rejects IDs which cannot fit PostgreSQL identifiers", () => {
    expect(() => reportPeriod({ ...request({ preset: "today" }), classId: 2_147_483_648 })).toThrow(
      BadRequestException,
    );
  });
  it("returns real zero totals for an empty authorized scope", () => {
    const input = request({ preset: "today" });
    expect(emptyReport(input, reportPeriod(input, now))).toMatchObject({
      rows: [],
      totals: { books_read: 0, active_kids: 0 },
    });
  });
  it("CSV preserves metric order, quotes cells and neutralizes spreadsheet formulas", () => {
    const report = ReportResult.parse({
      title: "Synthetic",
      period: { from: "2026-12-11", to: "2026-12-11" },
      rows: [{ label: ' =HYPERLINK("test")', values: { books_read: 2, active_kids: 1 } }],
      totals: { books_read: 2, active_kids: 1 },
    });
    expect(reportCsv(report, ["active_kids", "books_read"])).toBe(
      '\uFEFF"label","active_kids","books_read"\r\n"\' =HYPERLINK(""test"")","1","2"\r\n"total","1","2"',
    );
  });
});
