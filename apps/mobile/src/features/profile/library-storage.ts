import { Id, Uuid } from "@linooks/contracts";

export type LibraryScope = { userId: string; kidId: number };
export type KeyValueStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};
export function libraryScopeKey(scope: LibraryScope): string {
  return `linooks:library:v1:${Uuid.parse(scope.userId)}:${Id.parse(scope.kidId)}`;
}
/** Persist IDs only. Signed URLs, credentials and book/profile payloads never enter this store. */
export function createLibraryStorage(storage: KeyValueStorage) {
  const pending = new Map<string, Promise<void>>();
  async function read(key: string): Promise<number[]> {
    const raw = await storage.getItem(key);
    if (raw === null) return [];
    const value: unknown = JSON.parse(raw);
    if (
      !value ||
      typeof value !== "object" ||
      !("version" in value) ||
      value.version !== 1 ||
      !("ids" in value) ||
      !Array.isArray(value.ids) ||
      value.ids.length > 10000
    )
      throw new Error("Invalid favorite storage");
    return [...new Set(value.ids.map((id) => Id.parse(id)))];
  }
  return {
    async load(scope: LibraryScope): Promise<number[]> {
      const key = libraryScopeKey(scope);
      await pending.get(key);
      return read(key);
    },
    toggle(scope: LibraryScope, input: number): Promise<number[]> {
      const id = Id.parse(input);
      const key = libraryScopeKey(scope);
      const previous = pending.get(key) ?? Promise.resolve();
      const result = previous
        .catch(() => undefined)
        .then(async () => {
          const ids = await read(key);
          const next = ids.includes(id) ? ids.filter((value) => value !== id) : [id, ...ids];
          if (next.length > 10000) throw new Error("Favorite limit reached");
          await storage.setItem(key, JSON.stringify({ version: 1, ids: next }));
          return next;
        });
      const settled = result.then(
        () => undefined,
        () => undefined,
      );
      pending.set(key, settled);
      void settled.then(() => {
        if (pending.get(key) === settled) pending.delete(key);
      });
      return result;
    },
  };
}
