import {
  ActiveStatus,
  ApiError,
  BookUpsertRequest,
  Id,
  StoreItem,
  listResponse,
} from "@linooks/contracts";
import { freeAvatarFiles, paidAvatarFiles } from "@linooks/ui";

/** Temporary admin envelope: every field derives from the frozen shared schemas. */
export const AdminStoreItemSchema = StoreItem.pick({}).extend({
  item: StoreItem,
  status: ActiveStatus,
  imageKey: BookUpsertRequest.shape.coverAssetKey.unwrap(),
});
export const AdminStoreListSchema = listResponse(AdminStoreItemSchema);
export const StoreItemWriteSchema = StoreItem.pick({ name: true, kind: true, price: true }).extend({
  status: ActiveStatus,
  imageKey: BookUpsertRequest.shape.coverAssetKey.unwrap(),
});
export type AdminStoreItem = ReturnType<typeof AdminStoreItemSchema.parse>;
export type StoreItemWrite = ReturnType<typeof StoreItemWriteSchema.parse>;
export type AvatarAsset = {
  set: "free" | "paid";
  file: string;
  imageKey: string;
  previewUrl: string;
};
export const avatarAssets: AvatarAsset[] = [
  ...freeAvatarFiles.map((file) => ({ set: "free" as const, file })),
  ...paidAvatarFiles.map((file) => ({ set: "paid" as const, file })),
].map((asset) => ({
  ...asset,
  imageKey: `avatars/${asset.set}/${asset.file}`,
  previewUrl: `/media/avatar?${new URLSearchParams({ set: asset.set, name: asset.file })}`,
}));
export const findAvatarAsset = (key: string) =>
  avatarAssets.find((asset) => asset.imageKey === key);

export class StoreRequestError extends Error {
  constructor(
    public readonly code:
      | "VALIDATION_ERROR"
      | "UNAUTHENTICATED"
      | "FORBIDDEN"
      | "NOT_FOUND"
      | "CONFLICT"
      | "RATE_LIMITED"
      | "INTERNAL"
      | "OFFLINE",
    public readonly status = 0,
  ) {
    super(code);
  }
}
export function parseStoreItemWrite(input: unknown): StoreItemWrite {
  const result = StoreItemWriteSchema.safeParse(input);
  if (!result.success) throw new StoreRequestError("VALIDATION_ERROR", 400);
  const value = { ...result.data, name: result.data.name.trim() };
  if (
    !value.name ||
    value.name.length > 120 ||
    !Number.isSafeInteger(value.price) ||
    value.price > 2147483647 ||
    value.kind !== "avatar" ||
    !findAvatarAsset(value.imageKey)
  )
    throw new StoreRequestError("VALIDATION_ERROR", 400);
  return value;
}
export function parseAdminStoreItem(input: unknown): AdminStoreItem {
  const parsed = AdminStoreItemSchema.safeParse(input);
  if (!parsed.success || !findAvatarAsset(parsed.data.imageKey))
    throw new StoreRequestError("INTERNAL", 502);
  return parsed.data;
}
export function storeErrorMessage(error: unknown) {
  const code = error instanceof StoreRequestError ? error.code : "INTERNAL";
  const messages = {
    VALIDATION_ERROR: "Ad, avatar, tam sayı fiyat ve durum alanlarını kontrol edin.",
    UNAUTHENTICATED: "API oturumu sona erdi. Yönetici hesabıyla yeniden bağlanın.",
    FORBIDDEN: "Bu işlem için API yönetici yetkisi gerekiyor.",
    NOT_FOUND: "Bu mağaza kaydı artık bulunamıyor. Listeyi yenileyin.",
    CONFLICT: "Kayıt başka bir işlemle çakışıyor. Listeyi yenileyin.",
    RATE_LIMITED: "Çok fazla istek gönderildi. Biraz sonra tekrar deneyin.",
    INTERNAL: "Mağaza işlemi tamamlanamadı. Değişiklik onaylanmadı; yeniden deneyin.",
    OFFLINE: "API bağlantısı kurulamadı. Bağlantıyı kontrol edip yeniden deneyin.",
  };
  return messages[code];
}
export async function readStoreResponse(response: Response): Promise<unknown> {
  if (response.ok) return response.status === 204 ? null : response.json();
  const data = await response.json().catch(() => null);
  const error = ApiError.safeParse(data);
  const code = error.success
    ? error.data.error.code
    : response.status === 401
      ? "UNAUTHENTICATED"
      : response.status === 403
        ? "FORBIDDEN"
        : "INTERNAL";
  throw new StoreRequestError(code === "PAYMENT_REQUIRED" ? "FORBIDDEN" : code, response.status);
}
export function createStoreSeed(): AdminStoreItem[] {
  return avatarAssets.map((asset, index) =>
    AdminStoreItemSchema.parse({
      imageKey: asset.imageKey,
      status: "active",
      item: {
        id: index + 1,
        kind: "avatar",
        name: asset.set === "free" ? `Ücretsiz ${index + 1}` : asset.file.replace(/\.png$/i, ""),
        imageUrl: `https://admin.li-nooks.kg${asset.previewUrl}`,
        price: asset.set === "free" ? 0 : 40,
        owned: false,
        equipped: false,
      },
    }),
  );
}
export interface StoreStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export const STORE_STORAGE_KEY = "ln_admin_store_items_v1";
export function createMockStore(storage?: StoreStorage) {
  let rows = createStoreSeed();
  try {
    const raw = storage?.getItem(STORE_STORAGE_KEY);
    if (raw) {
      const parsed = AdminStoreItemSchema.array().safeParse(JSON.parse(raw));
      if (
        parsed.success &&
        parsed.data.every((row) => findAvatarAsset(row.imageKey)) &&
        new Set(parsed.data.map((row) => row.item.id)).size === parsed.data.length
      )
        rows = parsed.data;
    }
  } catch {
    /* Unavailable storage uses the same in-memory CRUD. */
  }
  function persist(next: AdminStoreItem[]) {
    rows = next;
    try {
      storage?.setItem(STORE_STORAGE_KEY, JSON.stringify(rows));
    } catch {
      /* Session state is still usable. */
    }
  }
  return {
    async list() {
      return structuredClone(rows);
    },
    async save(input: unknown, id?: number) {
      const value = parseStoreItemWrite(input);
      if (id !== undefined && !rows.some((row) => row.item.id === Id.parse(id)))
        throw new StoreRequestError("NOT_FOUND", 404);
      const itemId = id ?? Math.max(0, ...rows.map((row) => row.item.id)) + 1;
      const asset = findAvatarAsset(value.imageKey) as AvatarAsset;
      const next = AdminStoreItemSchema.parse({
        status: value.status,
        imageKey: value.imageKey,
        item: {
          id: itemId,
          name: value.name,
          kind: value.kind,
          price: value.price,
          imageUrl: `https://admin.li-nooks.kg${asset.previewUrl}`,
          owned: false,
          equipped: false,
        },
      });
      persist(id ? rows.map((row) => (row.item.id === id ? next : row)) : [...rows, next]);
      return structuredClone(next);
    },
    async archive(id: number) {
      Id.parse(id);
      if (!rows.some((row) => row.item.id === id)) throw new StoreRequestError("NOT_FOUND", 404);
      persist(
        rows.map((row) => (row.item.id === id ? { ...row, status: "inactive" as const } : row)),
      );
    },
  };
}
export type StoreService = ReturnType<typeof createMockStore>;
export function createApiStore(fetcher: typeof fetch = fetch): StoreService {
  async function request(path = "", init?: RequestInit) {
    let response: Response;
    try {
      response = await fetcher(`/api/store-items${path}`, {
        ...init,
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          ...(init?.body ? { "Content-Type": "application/json" } : {}),
          ...init?.headers,
        },
      });
    } catch {
      throw new StoreRequestError("OFFLINE");
    }
    return readStoreResponse(response);
  }
  return {
    async list() {
      const result = AdminStoreListSchema.safeParse(await request());
      if (
        !result.success ||
        !Number.isSafeInteger(result.data.meta.perPage) ||
        result.data.meta.perPage < 1 ||
        result.data.meta.perPage > 100 ||
        result.data.meta.page !== 1 ||
        !Number.isSafeInteger(result.data.meta.totalPages) ||
        result.data.meta.totalPages < 0 ||
        result.data.meta.totalPages > 100
      )
        throw new StoreRequestError("INTERNAL", 502);
      const rows = result.data.data.map(parseAdminStoreItem);
      for (let page = 2; page <= result.data.meta.totalPages; page++) {
        const next = AdminStoreListSchema.safeParse(
          await request(`?page=${page}&perPage=${result.data.meta.perPage}`),
        );
        if (!next.success || next.data.meta.page !== page)
          throw new StoreRequestError("INTERNAL", 502);
        rows.push(...next.data.data.map(parseAdminStoreItem));
      }
      return [...new Map(rows.map((row) => [row.item.id, row])).values()];
    },
    async save(input, id) {
      const body = parseStoreItemWrite(input);
      if (id !== undefined) Id.parse(id);
      return parseAdminStoreItem(
        await request(id === undefined ? "" : `/${id}`, {
          method: id === undefined ? "POST" : "PATCH",
          body: JSON.stringify(body),
        }),
      );
    },
    async archive(id) {
      Id.parse(id);
      await request(`/${id}`, { method: "DELETE" });
    },
  };
}
