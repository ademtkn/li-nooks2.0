import { ApiError, type Locale } from "@linooks/contracts";
export type TransportContext = {
  epoch: number;
  locale: Locale;
  accessToken: string | null;
  kidId: number | null;
  verified: boolean;
};
export class MobileApiError extends Error {
  constructor(
    public readonly code: ApiError["error"]["code"],
    public readonly kind: "api" | "offline" | "response" | "context" = "api",
  ) {
    super(code);
  }
}
type Schema<T> = { parse: (value: unknown) => T };
type RequestOptions = {
  method?: "GET" | "POST" | "PATCH";
  body?: unknown;
  anonymous?: boolean;
  child?: boolean;
  empty?: boolean;
  attemptKey?: string;
};
/** No stored credentials, no shared cache, no fallback to sample records. */
export function createMobileTransport({
  baseUrl,
  context,
  expire,
  rejectChild,
  fetcher = fetch,
}: {
  baseUrl: string;
  context: () => TransportContext;
  expire: () => void;
  rejectChild?: () => void;
  fetcher?: typeof fetch;
}) {
  return async function request<T>(
    schema: Schema<T>,
    path: string,
    options: RequestOptions = {},
  ): Promise<T> {
    if (!path.startsWith("/") || path.startsWith("//") || /[\r\n\\]/.test(path))
      throw new MobileApiError("VALIDATION_ERROR");
    const before = context();
    if (!options.anonymous && !before.accessToken) throw new MobileApiError("UNAUTHENTICATED");
    if (options.child && (!before.kidId || !before.verified)) throw new MobileApiError("FORBIDDEN");
    const headers: Record<string, string> = {
      Accept: "application/json",
      "Accept-Language": before.locale,
    };
    if (!options.anonymous && before.accessToken)
      headers.Authorization = `Bearer ${before.accessToken}`;
    if (options.child) headers["X-Kid-Id"] = String(before.kidId);
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    if (options.attemptKey) headers["Idempotency-Key"] = options.attemptKey;
    let response: Response;
    try {
      response = await fetcher(`${baseUrl.replace(/\/$/, "")}${path}`, {
        method: options.method ?? "GET",
        headers,
        ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
        cache: "no-store",
        credentials: "omit",
        redirect: "error",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      if (before.epoch !== context().epoch) throw new MobileApiError("UNAUTHENTICATED", "context");
      throw new MobileApiError("INTERNAL", "offline");
    }
    if (before.epoch !== context().epoch) throw new MobileApiError("UNAUTHENTICATED", "context");
    if (!response.ok) {
      const error = ApiError.safeParse(await response.json().catch(() => null));
      if (before.epoch !== context().epoch) throw new MobileApiError("UNAUTHENTICATED", "context");
      if (response.status === 401 && !options.anonymous) expire();
      else if (response.status === 403 && options.child) rejectChild?.();
      throw new MobileApiError(
        response.status === 401
          ? "UNAUTHENTICATED"
          : error.success
            ? error.data.error.code
            : "INTERNAL",
      );
    }
    if (options.empty || response.status === 204) return undefined as T;
    const value = await response.json().catch(() => {
      if (before.epoch !== context().epoch) throw new MobileApiError("UNAUTHENTICATED", "context");
      throw new MobileApiError("INTERNAL", "response");
    });
    if (before.epoch !== context().epoch) throw new MobileApiError("UNAUTHENTICATED", "context");
    try {
      return schema.parse(value);
    } catch {
      throw new MobileApiError("INTERNAL", "response");
    }
  };
}
let attemptSequence = 0;
/** An idempotency identifier, never an authentication secret. Native runtimes may lack Web Crypto. */
export function createAttemptKey() {
  const bytes = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
    const sequence = ++attemptSequence;
    for (let i = 0; i < 4; i++) bytes[12 + i] ^= (sequence >>> (i * 8)) & 255;
  }
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const s = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}
