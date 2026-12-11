import { type ReportMetrics, ReportRequest, ReportResult } from "@linooks/contracts";
import { BadRequestException } from "@nestjs/common";

export function reportPeriod(input: ReportRequest, now = new Date()) {
  const request = ReportRequest.parse(input);
  if (
    [request.classId, request.schoolId, request.bookId].some(
      (id) => id !== undefined && (!Number.isSafeInteger(id) || id > 2_147_483_647),
    )
  )
    throw new BadRequestException("Invalid report ID");
  let from: Date;
  let to: Date;
  if (request.period.from || request.period.to || request.period.preset === "custom") {
    if (!request.period.from || !request.period.to)
      throw new BadRequestException("Both dates are required");
    from = new Date(request.period.from);
    to = new Date(request.period.to);
  } else {
    to = new Date(now);
    from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    if (request.period.preset === "week")
      from.setUTCDate(from.getUTCDate() - ((from.getUTCDay() + 6) % 7));
    if (request.period.preset === "month") from.setUTCDate(1);
  }
  if (
    !Number.isFinite(from.getTime()) ||
    !Number.isFinite(to.getTime()) ||
    from > to ||
    to.getTime() - from.getTime() > 366 * 86_400_000
  )
    throw new BadRequestException("Invalid report period (maximum 366 days)");
  return { from: from.toISOString(), to: to.toISOString() };
}

export function emptyReport(request: ReportRequest, period: { from: string; to: string }) {
  return ReportResult.parse({
    title: "Reading report",
    period,
    rows: [],
    totals: Object.fromEntries(request.metrics.map((metric) => [metric, 0])),
  });
}

/** CSV contains aggregates only. Escape formula prefixes even if future labels become textual. */
export function reportCsv(result: ReportResult, metrics: ReportMetrics[]) {
  const report = ReportResult.parse(result);
  const cell = (value: string | number) => {
    let text = String(value);
    if (/^\s*[=+@-]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  const rows = [
    ["label", ...metrics],
    ...report.rows.map((row) => [row.label, ...metrics.map((key) => row.values[key] ?? 0)]),
    ["total", ...metrics.map((key) => report.totals[key] ?? 0)],
  ];
  return `\uFEFF${rows.map((row) => row.map(cell).join(",")).join("\r\n")}`;
}
