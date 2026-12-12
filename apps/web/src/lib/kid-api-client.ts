import {
  ApiError,
  BookDetail,
  BookListQuery,
  BookPage,
  BookSummary,
  CompleteLogRequest,
  HomePayload,
  Id,
  KidPinRequest,
  KidProfile,
  KidReadingStats,
  type Locale,
  LoginRequest,
  LoginResponse,
  OpenLogRequest,
  ProgressRequest,
  QuizAttemptResult,
  QuizQuestionsPayload,
  ReadingLog,
  SubmitQuizAttemptRequest,
  listResponse,
} from "@linooks/contracts";
import type { output as ZodOutput, ZodTypeAny } from "zod";
import { API_BASE_URL } from "./kid-api-config";

export class KidApiError extends Error {
  constructor(
    public readonly code: ApiError["error"]["code"],
    public readonly kind: "api" | "offline" | "response" | "context" = "api",
  ) {
    super(code);
  }
}
export type KidApiSnapshot = {
  revision: number;
  expired: boolean;
  status: "signed-out" | "choose-kid" | "ready";
  userName: string | null;
  kids: KidProfile[];
  kid: KidProfile | null;
};
export const EMPTY_KID_SESSION: KidApiSnapshot = {
  revision: 0,
  expired: false,
  status: "signed-out",
  userName: null,
  kids: [],
  kid: null,
};
const completionReward = QuizAttemptResult.pick({
  pointsEarned: true,
  coinsEarned: true,
  newBadges: true,
});
export type ReadingReward = ReturnType<typeof completionReward.parse>;

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH";
  body?: unknown;
  child?: boolean;
  anonymous?: boolean;
  empty?: boolean;
  idempotencyKey?: string;
};

/** One browser-tab session, no storage, cookies, credentials in URLs, or server-global identity. */
export function createKidApiClient({
  baseUrl,
  fetcher = fetch,
}: { baseUrl: string; fetcher?: typeof fetch }) {
  let login: LoginResponse | null = null;
  let snapshot: KidApiSnapshot = { ...EMPTY_KID_SESSION };
  const listeners = new Set<() => void>();
  const logs = new Map<string, Promise<number>>();
  const resolvedLogs = new Map<number, { key: string; operation: Promise<number> }>();
  function emit(patch: Partial<KidApiSnapshot>) {
    snapshot = { ...snapshot, ...patch, revision: snapshot.revision + 1 };
    for (const listener of listeners) listener();
  }
  function clear(reason: "expired" | null = null) {
    login = null;
    logs.clear();
    resolvedLogs.clear();
    emit({
      status: "signed-out",
      userName: null,
      kids: [],
      kid: null,
      expired: reason === "expired",
    });
  }
  function contextKey() {
    return `${snapshot.revision}:${snapshot.kid?.id ?? "none"}`;
  }
  async function request(
    path: string,
    locale: Locale,
    options: RequestOptions = {},
  ): Promise<unknown> {
    if (!options.anonymous && !login) throw new KidApiError("UNAUTHENTICATED");
    if (options.child && (!snapshot.kid || snapshot.status !== "ready"))
      throw new KidApiError("FORBIDDEN");
    const revision = snapshot.revision;
    const headers: Record<string, string> = {
      "Accept-Language": locale,
      Accept: "application/json",
    };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    if (!options.anonymous && login) headers.Authorization = `Bearer ${login.accessToken}`;
    if (options.child && snapshot.kid) headers["X-Kid-Id"] = String(snapshot.kid.id);
    if (options.idempotencyKey) headers["Idempotency-Key"] = options.idempotencyKey;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);
    let response: Response;
    try {
      response = await fetcher(`${baseUrl.replace(/\/$/, "")}${path}`, {
        method: options.method ?? "GET",
        headers,
        ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
        credentials: "omit",
        cache: "no-store",
        redirect: "error",
        referrerPolicy: "no-referrer",
        signal: controller.signal,
      });
    } catch {
      throw new KidApiError("INTERNAL", "offline");
    } finally {
      clearTimeout(timeout);
    }
    if (revision !== snapshot.revision) throw new KidApiError("UNAUTHENTICATED", "context");
    if (!response.ok) {
      let data: unknown;
      try {
        data = await response.json();
      } catch {
        data = null;
      }
      const error = ApiError.safeParse(data);
      const code =
        response.status === 401
          ? "UNAUTHENTICATED"
          : error.success
            ? error.data.error.code
            : "INTERNAL";
      if (revision !== snapshot.revision) throw new KidApiError("UNAUTHENTICATED", "context");
      if (response.status === 401 && !options.anonymous) clear("expired");
      throw new KidApiError(code);
    }
    if (options.empty || response.status === 204) return undefined;
    let data: unknown;
    try {
      data = await response.json();
    } catch {
      throw new KidApiError("INTERNAL", "response");
    }
    if (revision !== snapshot.revision) throw new KidApiError("UNAUTHENTICATED", "context");
    return data;
  }
  async function parsed<S extends ZodTypeAny>(
    schema: S,
    path: string,
    locale: Locale,
    options?: RequestOptions,
  ): Promise<ZodOutput<S>> {
    const data = await request(path, locale, options);
    const result = schema.safeParse(data);
    if (!result.success) throw new KidApiError("INTERNAL", "response");
    return result.data;
  }
  const client = {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    getServerSnapshot: () => EMPTY_KID_SESSION,
    async acceptSession(input: LoginResponse, locale: Locale) {
      const parsed = LoginResponse.parse(input);
      if (parsed.user.role !== "parent") throw new KidApiError("FORBIDDEN");
      clear();
      login = parsed;
      emit({ status: "choose-kid", userName: parsed.user.name, kids: [], kid: null });
      // The authenticated parent can retry a failed child-list request from the profile gate.
      try {
        await client.loadKids(locale);
      } catch {
        /* Preserve the verified parent session. */
      }
    },
    async signIn(input: LoginRequest, locale: Locale) {
      clear();
      const value = await parsed(LoginResponse, "/auth/login", locale, {
        method: "POST",
        body: LoginRequest.parse(input),
        anonymous: true,
      });
      if (value.user.role !== "parent") throw new KidApiError("FORBIDDEN");
      login = value;
      emit({ status: "choose-kid", userName: value.user.name, kids: [], kid: null });
      return client.loadKids(locale);
    },
    async loadKids(locale: Locale) {
      const result = await parsed(listResponse(KidProfile), "/kids?perPage=100", locale);
      emit({ kids: result.data, status: "choose-kid", kid: null });
      return result.data;
    },
    async unlock(kidId: number, pin: string, locale: Locale) {
      const child = snapshot.kids.find((kid) => kid.id === kidId);
      if (!child) throw new KidApiError("FORBIDDEN");
      await request("/auth/kid", locale, {
        method: "POST",
        body: KidPinRequest.parse({ kidId, pin }),
        empty: true,
      });
      logs.clear();
      resolvedLogs.clear();
      emit({ kid: child, status: "ready" });
    },
    chooseAnotherKid() {
      logs.clear();
      resolvedLogs.clear();
      emit({ status: login ? "choose-kid" : "signed-out", kid: null });
    },
    async signOut(locale: Locale) {
      const endingLogin = login;
      try {
        if (endingLogin) await request("/auth/logout", locale, { method: "POST", empty: true });
      } finally {
        // A delayed logout may revoke its old server session, never a new local login.
        if (login === endingLogin) clear();
      }
    },
    clear,
    book(id: number, locale: Locale) {
      return parsed(BookDetail, `/books/${Id.parse(id)}`, locale);
    },
    home(locale: Locale) {
      return parsed(HomePayload, "/home", locale, { child: true });
    },
    books(input: unknown, locale: Locale) {
      const query = BookListQuery.parse(input);
      const params = new URLSearchParams(
        Object.entries(query).flatMap(([key, value]) =>
          value === undefined ? [] : [[key, String(value)]],
        ),
      );
      return parsed(listResponse(BookSummary), `/books?${params}`, locale);
    },
    /** Parent-role endpoints scoped by the chosen child's id (docs/02 `/kids/{kidId}/…`). */
    logs(locale: Locale) {
      const kid = snapshot.kid;
      if (!kid || snapshot.status !== "ready") return Promise.reject(new KidApiError("FORBIDDEN"));
      return parsed(listResponse(ReadingLog), `/kids/${Id.parse(kid.id)}/logs?perPage=100`, locale);
    },
    stats(locale: Locale) {
      const kid = snapshot.kid;
      if (!kid || snapshot.status !== "ready") return Promise.reject(new KidApiError("FORBIDDEN"));
      return parsed(KidReadingStats, `/kids/${Id.parse(kid.id)}/stats`, locale);
    },
    async pages(id: number, locale: Locale) {
      const data = await request(`/books/${Id.parse(id)}/pages`, locale, { child: true });
      const result = BookPage.array().safeParse(
        data && typeof data === "object" && "pages" in data ? data.pages : undefined,
      );
      if (!result.success || result.data.some((page, index) => page.position !== index + 1))
        throw new KidApiError("INTERNAL", "response");
      return result.data;
    },
    quiz(id: number, locale: Locale) {
      return parsed(QuizQuestionsPayload, `/books/${Id.parse(id)}/quiz`, locale, { child: true });
    },
    readingTransport() {
      const scope = contextKey();
      const guard = () => {
        if (scope !== contextKey() || snapshot.status !== "ready")
          throw new KidApiError("UNAUTHENTICATED", "context");
      };
      return {
        openReading: async (bookId: number, locale: Locale): Promise<number> => {
          guard();
          return client.openReading(bookId, locale);
        },
        progress: async (
          logId: number,
          input: ProgressRequest,
          locale: Locale,
        ): Promise<unknown> => {
          guard();
          return client.progress(logId, input, locale);
        },
        complete: async (
          logId: number,
          input: CompleteLogRequest,
          locale: Locale,
        ): Promise<ReadingReward> => {
          guard();
          return client.complete(logId, input, locale);
        },
      };
    },
    openReading(bookId: number, locale: Locale) {
      if (!snapshot.kid || snapshot.status !== "ready")
        return Promise.reject(new KidApiError("UNAUTHENTICATED"));
      const key = `${contextKey()}:${Id.parse(bookId)}`;
      const existing = logs.get(key);
      if (existing) return existing;
      const kidId = snapshot.kid.id;
      const operation = (async () => {
        // A response lost after POST can be recovered on explicit retry using the parent's own history.
        const history = await parsed(
          listResponse(ReadingLog),
          `/kids/${kidId}/logs?perPage=100`,
          locale,
        );
        const unfinished = history.data.find(
          (log) => log.bookId === bookId && !log.completed && log.mode === "read",
        );
        if (unfinished) return unfinished.id;
        const data = await request("/logs/open", locale, {
          method: "POST",
          body: OpenLogRequest.parse({ kidId, bookId, mode: "read", source: "web" }),
          child: true,
        });
        const id = Id.safeParse(
          data && typeof data === "object" && "logId" in data ? data.logId : undefined,
        );
        if (!id.success) throw new KidApiError("INTERNAL", "response");
        return id.data;
      })();
      logs.set(key, operation);
      operation.then(
        (logId) => {
          if (logs.get(key) === operation) resolvedLogs.set(logId, { key, operation });
        },
        () => {
          if (logs.get(key) === operation) logs.delete(key);
        },
      );
      return operation;
    },
    progress(logId: number, input: ProgressRequest, locale: Locale) {
      return request(`/logs/${Id.parse(logId)}/progress`, locale, {
        method: "PATCH",
        body: ProgressRequest.parse(input),
        child: true,
        empty: true,
      });
    },
    async complete(logId: number, input: CompleteLogRequest, locale: Locale) {
      const reward = await parsed(completionReward, `/logs/${Id.parse(logId)}/complete`, locale, {
        method: "POST",
        body: CompleteLogRequest.parse(input),
        child: true,
      });
      const cached = resolvedLogs.get(logId);
      if (cached && logs.get(cached.key) === cached.operation) logs.delete(cached.key);
      resolvedLogs.delete(logId);
      return reward;
    },
    submitQuiz(input: SubmitQuizAttemptRequest, locale: Locale, idempotencyKey: string) {
      return parsed(QuizAttemptResult, "/quiz-attempts", locale, {
        method: "POST",
        body: SubmitQuizAttemptRequest.parse(input),
        child: true,
        idempotencyKey,
      });
    },
  };
  return client;
}

// This instance is mutated only by client-side user events; server rendering sees the empty snapshot.
export const kidApi = createKidApiClient({ baseUrl: API_BASE_URL });
