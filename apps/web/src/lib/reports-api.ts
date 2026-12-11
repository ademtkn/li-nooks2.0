import {
  ClassRoom,
  ExportJob,
  type Locale,
  ReportRequest,
  ReportResult,
  listResponse,
} from "@linooks/contracts";

export type ReportsTransport = (
  path: string,
  locale: Locale,
  options?: { method?: "GET" | "POST" | "PATCH"; body?: unknown },
) => Promise<unknown>;
export function createReportsApi(transport: ReportsTransport) {
  return {
    async classes(locale: Locale) {
      const schema = listResponse(ClassRoom);
      const first = schema.parse(await transport("/classes?page=1&perPage=100", locale));
      if (
        first.meta.page !== 1 ||
        !Number.isSafeInteger(first.meta.totalPages) ||
        first.meta.totalPages > 100
      )
        throw new Error("Invalid class list");
      const rows = [...first.data];
      for (let page = 2; page <= first.meta.totalPages; page++) {
        const result = schema.parse(await transport(`/classes?page=${page}&perPage=100`, locale));
        if (result.meta.page !== page) throw new Error("Invalid class page");
        rows.push(...result.data);
      }
      return [...new Map(rows.map((row) => [row.id, row])).values()];
    },
    async generate(input: unknown, locale: Locale) {
      const request = ReportRequest.parse(input);
      return ReportResult.parse(
        await transport("/reports", locale, { method: "POST", body: request }),
      );
    },
    async export(input: unknown, locale: Locale) {
      const request = ReportRequest.parse(input);
      return ExportJob.parse(
        await transport("/reports/export", locale, { method: "POST", body: request }),
      );
    },
    async status(id: string, locale: Locale) {
      return ExportJob.parse(await transport(`/reports/exports/${encodeURIComponent(id)}`, locale));
    },
  };
}

/** UI-only builder; the shared request remains the source of validation. */
export function reportInput(input: {
  preset: "today" | "week" | "month" | "custom";
  from: string;
  to: string;
  groupBy: "day" | "week" | "month";
  classId: string;
}) {
  const request = ReportRequest.parse({
    period: {
      preset: input.preset,
      ...(input.preset === "custom"
        ? { from: `${input.from}T00:00:00.000Z`, to: `${input.to}T23:59:59.999Z` }
        : {}),
    },
    groupBy: input.groupBy,
    metrics: [
      "books_read",
      "listen_minutes",
      "pages_read",
      "quizzes_taken",
      "avg_quiz_score",
      "coins_earned",
      "active_kids",
    ],
    ...(input.classId.trim() ? { classId: Number(input.classId) } : {}),
  });
  if (
    input.classId.trim() &&
    (!/^\d+$/.test(input.classId.trim()) ||
      !Number.isSafeInteger(request.classId) ||
      (request.classId ?? 0) > 2_147_483_647)
  )
    throw new Error("Invalid class ID");
  if (
    request.period.from &&
    request.period.to &&
    (request.period.from > request.period.to ||
      new Date(request.period.to).getTime() - new Date(request.period.from).getTime() >
        366 * 86_400_000)
  )
    throw new Error("Invalid report period");
  return request;
}
