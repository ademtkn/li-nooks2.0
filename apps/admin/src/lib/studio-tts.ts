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
export function studioTtsErrorMessage(error: unknown) {
  const code = error instanceof StoreRequestError ? error.code : "INTERNAL";
  return {
    VALIDATION_ERROR: "Kitap numarası ve dil alanlarını kontrol edin.",
    UNAUTHENTICATED: "API oturumu sona erdi. Yönetici hesabıyla yeniden bağlanın.",
    FORBIDDEN: "Bu işlem için API yönetici yetkisi gerekiyor. Yeniden bağlanın.",
    NOT_FOUND: "API kitabı veya ses işi bulunamadı. Kitap numarasını kontrol edin.",
    CONFLICT:
      "Ses işi başlatılamadı. Taslak durumunu, sayfa metinlerini ve stub ayarını kontrol edin.",
    RATE_LIMITED: "Çok fazla istek gönderildi. Biraz sonra durumu yenileyin.",
    INTERNAL: "Ses işlemi doğrulanamadı. Güncel API durumunu yeniden sorgulayın.",
    OFFLINE: "API bağlantısı kurulamadı. Bağlantı döndüğünde durumu yenileyin.",
  }[code];
}
export function studioAudioDuration(milliseconds: number | null) {
  return milliseconds !== null && Number.isFinite(milliseconds) && milliseconds >= 0
    ? `${(milliseconds / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 2 })} sn`
    : null;
}
export function createStudioTtsApi(
  fetcher: typeof fetch = fetch,
  options: { onAuthenticationRequired?: () => void } = {},
) {
  const enqueues = new Map<string, Promise<ExportJob>>();
  const refreshes = new Map<string, Promise<{ job: ExportJob; pages: BookPage[] | null }>>();
  function singleFlight<T>(pending: Map<string, Promise<T>>, key: string, load: () => Promise<T>) {
    const existing = pending.get(key);
    if (existing) return existing;
    const operation = Promise.resolve()
      .then(load)
      .then(
        (result) => {
          pending.delete(key);
          return result;
        },
        (error: unknown) => {
          pending.delete(key);
          throw error;
        },
      );
    pending.set(key, operation);
    return operation;
  }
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
  const pages = async (id: number) =>
    StudioApiPagesSchema.parse(await request(`${base(id)}/pages`)).pages;
  const status = async (id: number, jobId: string) =>
    ExportJob.parse(await request(`${base(id)}/tts/${encodeURIComponent(Uuid.parse(jobId))}`));
  return {
    async book(id: number) {
      return StudioApiBookSchema.parse(await request(base(id)));
    },
    pages,
    async enqueue(id: number, language: unknown) {
      const path = `${base(id)}/tts`;
      const body = JSON.stringify(StudioTtsRequest.parse({ language }));
      return singleFlight(enqueues, `${path}:${body}`, async () =>
        ExportJob.parse(
          await request(path, {
            method: "POST",
            body,
          }),
        ),
      );
    },
    status,
    async refresh(id: number, jobId: string) {
      const key = `${base(id)}/${Uuid.parse(jobId)}`;
      return singleFlight(refreshes, key, async () => {
        const job = await status(id, jobId);
        return { job, pages: job.status === "ready" ? await pages(id) : null };
      });
    },
  };
}
