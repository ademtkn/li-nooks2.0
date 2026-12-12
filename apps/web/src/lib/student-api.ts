import { mockBooks } from "@/mocks/data";
import { demoSummary } from "@/mocks/reader";
import { mockKidAssignments, mockKidLogs, mockKidStats } from "@/mocks/student";
import {
  Assignment,
  BookSummary,
  KidReadingStats,
  type Locale,
  ReadingLog,
  listResponse,
} from "@linooks/contracts";
import { kidApi } from "./kid-api-client";
import { USE_API } from "./kid-api-config";

/**
 * Mode-switched adapters for the student screens. In connected mode nothing is invented: a screen
 * whose endpoint the API does not serve yet gets `null` and shows an honest "not connected" state.
 */
export const studentApi = {
  /** `GET /kids/{kidId}/logs` (parent session + chosen child). */
  async logs(locale: Locale, now = new Date()): Promise<ReadingLog[]> {
    if (USE_API) return (await kidApi.logs(locale)).data;
    return listResponse(ReadingLog).parse(mockKidLogs(now)).data;
  },
  /** `GET /kids/{kidId}/stats`. */
  async stats(locale: Locale, now = new Date()): Promise<KidReadingStats> {
    if (USE_API) return kidApi.stats(locale);
    return KidReadingStats.parse(mockKidStats(now));
  },
  /** `GET /books`: titles and covers for the favorite list. */
  async books(locale: Locale): Promise<BookSummary[]> {
    if (USE_API) return (await kidApi.books({ perPage: 100 }, locale)).data;
    return BookSummary.array().parse(mockBooks.map(demoSummary));
  },
  /** `GET /assignments`; the API has no assignments module yet, so connected mode returns null. */
  async assignments(now = new Date()): Promise<Assignment[] | null> {
    if (USE_API) return null;
    return listResponse(Assignment).parse(mockKidAssignments(now)).data;
  },
};
