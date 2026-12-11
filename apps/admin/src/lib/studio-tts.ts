import {
  BookListQuery,
  BookPage,
  BookUpsertRequest,
  ExportJob,
  Id,
  Uuid,
} from "@linooks/contracts";
import { StoreRequestError, readStoreResponse } from "./store-items";

export const StudioApiBookSchema = BookUpsertRequest.extend({
  id: Id,
  language: BookListQuery.shape.language.unwrap(),
});
export const StudioApiPagesSchema = BookPage.pick({}).extend({ pages: BookPage.array() });
export const StudioTtsRequest = BookListQuery.pick({ language: true }).required();
export type StudioApiBook = ReturnType<typeof StudioApiBookSchema.parse>;
export const ttsStatusLabel = {
  queued: "Kuyrukta",
  processing: "İşleniyor",
  ready: "Test tonu hazır",
  failed: "İş başarısız",
} as const;
export function createStudioTtsApi(
  fetcher: typeof fetch = fetch,
  options: { onAuthenticationRequired?: () => void } = {},
) {
  async function request(path: string, init?: RequestInit) {
    try {
      return await readStoreResponse(
        await fetcher(path, {
          ...init,
          credentials: "same-origin",
          cache: "no-store",
          headers: {
            ...(init?.body ? { "Content-Type": "application/json" } : {}),
            ...init?.headers,
          },
        }),
      );
    } catch (error) {
      if (error instanceof StoreRequestError) {
        if (error.code === "UNAUTHENTICATED" || error.code === "FORBIDDEN")
          options.onAuthenticationRequired?.();
        throw error;
      }
      throw new StoreRequestError("OFFLINE");
    }
  }
  const base = (id: number) => `/api/studio/books/${Id.max(2_147_483_647).parse(id)}`;
  return {
    async book(id: number) {
      return StudioApiBookSchema.parse(await request(base(id)));
    },
    async pages(id: number) {
      return StudioApiPagesSchema.parse(await request(`${base(id)}/pages`)).pages;
    },
    async enqueue(id: number, language: unknown) {
      return ExportJob.parse(
        await request(`${base(id)}/tts`, {
          method: "POST",
          body: JSON.stringify(StudioTtsRequest.parse({ language })),
        }),
      );
    },
    async status(id: number, jobId: string) {
      return ExportJob.parse(
        await request(`${base(id)}/tts/${encodeURIComponent(Uuid.parse(jobId))}`),
      );
    },
  };
}
