import {
  ApiError,
  type AuthUser,
  type Locale,
  LoginRequest,
  LoginResponse,
} from "@linooks/contracts";
import { API_BASE_URL } from "./kid-api-config";

export class AdultApiError extends Error {
  constructor(
    public readonly code: ApiError["error"]["code"],
    public readonly kind: "api" | "offline" | "response" | "context" = "api",
  ) {
    super(code);
  }
}
export type AdultApiSnapshot = { revision: number; user: AuthUser | null; expired: boolean };
const EMPTY: AdultApiSnapshot = { revision: 0, user: null, expired: false };
type Options = { method?: "GET" | "POST" | "PATCH"; body?: unknown; anonymous?: boolean };

/** Tab memory only: no credential is exposed through the React snapshot or browser storage. */
export function createAdultApiClient({
  baseUrl,
  fetcher = fetch,
}: { baseUrl: string; fetcher?: typeof fetch }) {
  let session: LoginResponse | null = null;
  let snapshot = EMPTY;
  const listeners = new Set<() => void>();
  function emit(user: AuthUser | null, expired = false) {
    snapshot = { user, expired, revision: snapshot.revision + 1 };
    for (const listener of listeners) listener();
  }
  function clear(expired = false) {
    session = null;
    emit(null, expired);
  }
  async function request(path: string, locale: Locale, options: Options = {}): Promise<unknown> {
    if (!path.startsWith("/") || path.startsWith("//")) throw new AdultApiError("VALIDATION_ERROR");
    if (!options.anonymous && !session) throw new AdultApiError("UNAUTHENTICATED");
    const revision = snapshot.revision;
    const headers: Record<string, string> = {
      Accept: "application/json",
      "Accept-Language": locale,
    };
    if (session && !options.anonymous) headers.Authorization = `Bearer ${session.accessToken}`;
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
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
      throw new AdultApiError("INTERNAL", "offline");
    }
    if (revision !== snapshot.revision) throw new AdultApiError("UNAUTHENTICATED", "context");
    if (!response.ok) {
      const parsed = ApiError.safeParse(await response.json().catch(() => null));
      if (revision !== snapshot.revision) throw new AdultApiError("UNAUTHENTICATED", "context");
      if (response.status === 401 && !options.anonymous) clear(true);
      throw new AdultApiError(
        response.status === 401
          ? "UNAUTHENTICATED"
          : parsed.success
            ? parsed.data.error.code
            : "INTERNAL",
      );
    }
    if (response.status === 204) return undefined;
    const data = await response.json().catch(() => {
      throw new AdultApiError("INTERNAL", "response");
    });
    if (revision !== snapshot.revision) throw new AdultApiError("UNAUTHENTICATED", "context");
    return data;
  }
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    getServerSnapshot: () => EMPTY,
    acceptSession(input: LoginResponse) {
      session = LoginResponse.parse(input);
      emit(session.user);
    },
    async signIn(input: LoginRequest, locale: Locale) {
      clear();
      const data = await request("/auth/login", locale, {
        method: "POST",
        body: LoginRequest.parse(input),
        anonymous: true,
      });
      const parsed = LoginResponse.safeParse(data);
      if (!parsed.success) throw new AdultApiError("INTERNAL", "response");
      session = parsed.data;
      emit(session.user);
    },
    async signOut(locale: Locale) {
      const previous = session;
      try {
        if (session) await request("/auth/logout", locale, { method: "POST" });
      } finally {
        if (session === previous) clear();
      }
    },
    clear,
    request,
  };
}
export const adultApi = createAdultApiClient({ baseUrl: API_BASE_URL });
