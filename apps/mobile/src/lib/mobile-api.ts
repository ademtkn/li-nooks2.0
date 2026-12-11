import {
  Assignment,
  BadgeAward,
  BookDetail,
  BookListQuery,
  BookPage,
  BookSummary,
  Category,
  CompleteLogRequest,
  CreateKidRequest,
  HomePayload,
  Id,
  KidPinRequest,
  KidProfile,
  KidReadingStats,
  LoginRequest,
  LoginResponse,
  OpenLogRequest,
  ProgressRequest,
  QuizAttemptResult,
  QuizQuestionsPayload,
  ReadingLog,
  SearchResult,
  StoreItem,
  SubmitQuizAttemptRequest,
  UpdateKidRequest,
  listResponse,
} from "@linooks/contracts";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "../store/session";
import { MobileApiError, createMobileTransport } from "./api-core";
export { MobileApiError, createAttemptKey } from "./api-core";
const request = createMobileTransport({
  baseUrl: process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001/api/v1",
  context: () => {
    const s = useSession.getState();
    return {
      epoch: s.epoch,
      locale: s.locale,
      accessToken: s.accessToken,
      kidId: s.kid?.id ?? null,
      verified: s.verified,
    };
  },
  expire: () => useSession.getState().reset(),
  rejectChild: () => useSession.getState().setKid(null),
});
const empty = { parse: () => undefined };
const currentKid = () => {
  const s = useSession.getState();
  if (!s.kid || !s.verified) throw new MobileApiError("FORBIDDEN");
  return s.kid.id;
};
async function all<T>(
  schema: Parameters<typeof listResponse>[0],
  path: string,
  child = false,
): Promise<T[]> {
  const epoch = useSession.getState().epoch;
  const check = () => {
    if (useSession.getState().epoch !== epoch)
      throw new MobileApiError("UNAUTHENTICATED", "context");
  };
  const items: T[] = [];
  let page = 1;
  while (page <= 100) {
    check();
    const result = await request(
      listResponse(schema),
      `${path}${path.includes("?") ? "&" : "?"}page=${page}&perPage=100`,
      { child },
    );
    check();
    items.push(...(result.data as T[]));
    if (page >= result.meta.totalPages) return items;
    page++;
  }
  throw new MobileApiError("INTERNAL", "response");
}
export const mobileApi = {
  async login(input: LoginRequest) {
    const s = useSession.getState();
    const classCode = s.classCode;
    s.reset();
    useSession.getState().setClassCode(classCode);
    const result = await request(LoginResponse, "/auth/login", {
      method: "POST",
      anonymous: true,
      body: LoginRequest.parse(input),
    });
    if (result.user.role !== "parent") throw new MobileApiError("FORBIDDEN");
    useSession.getState().setSession(result);
    return result;
  },
  async logout() {
    const epoch = useSession.getState().epoch;
    try {
      await request(empty, "/auth/logout", { method: "POST", empty: true });
    } finally {
      if (epoch === useSession.getState().epoch) useSession.getState().reset();
    }
  },
  async verifyParent(input: LoginRequest) {
    const previous = useSession.getState();
    if (!previous.user) throw new MobileApiError("UNAUTHENTICATED");
    const result = await request(LoginResponse, "/auth/login", {
      method: "POST",
      anonymous: true,
      body: LoginRequest.parse(input),
    });
    const revoke = (token: string) =>
      createMobileTransport({
        baseUrl: process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001/api/v1",
        context: () => ({
          epoch: 0,
          locale: previous.locale,
          accessToken: token,
          kidId: null,
          verified: false,
        }),
        expire: () => undefined,
      })(empty, "/auth/logout", { method: "POST", empty: true }).catch(() => undefined);
    if (result.user.id !== previous.user.id || result.user.role !== "parent") {
      void revoke(result.accessToken);
      throw new MobileApiError("FORBIDDEN");
    }
    if (previous.accessToken) void revoke(previous.accessToken);
    useSession.getState().setSession(result);
    useSession.getState().confirmParent();
  },
  switchProfile() {
    useSession.getState().setKid(null);
  },
  kids: () => all<KidProfile>(KidProfile, "/kids"),
  async unlock(kid: KidProfile, pin: string) {
    const epoch = useSession.getState().epoch;
    await request(empty, "/auth/kid", {
      method: "POST",
      body: KidPinRequest.parse({ kidId: kid.id, pin }),
      empty: true,
    });
    if (useSession.getState().epoch !== epoch)
      throw new MobileApiError("UNAUTHENTICATED", "context");
    useSession.getState().confirmKid(kid);
  },
  createKid: (input: CreateKidRequest) =>
    request(KidProfile, "/kids", { method: "POST", body: CreateKidRequest.parse(input) }),
  async updateKid(input: UpdateKidRequest) {
    const epoch = useSession.getState().epoch;
    const check = () => {
      if (useSession.getState().epoch !== epoch)
        throw new MobileApiError("UNAUTHENTICATED", "context");
    };
    const id = currentKid();
    await request(empty, `/kids/${id}`, {
      method: "PATCH",
      body: UpdateKidRequest.parse(input),
      child: true,
      empty: true,
    });
    check();
    const kids = await mobileApi.kids();
    check();
    const kid = kids.find((k) => k.id === id);
    if (kid) useSession.getState().confirmKid(kid);
    return kid;
  },
  home: () => request(HomePayload, "/home", { child: true }),
  async books(query: Partial<BookListQuery> = {}) {
    const input = BookListQuery.parse(query);
    const params = new URLSearchParams(
      Object.entries(input).flatMap(([k, v]) => (v === undefined ? [] : [[k, String(v)]])),
    );
    return (await request(listResponse(BookSummary), `/books?${params}`)).data;
  },
  book: (id: number) => request(BookDetail, `/books/${Id.parse(id)}`),
  async pages(id: number) {
    return (
      await request(
        BookPage.pick({}).extend({ pages: BookPage.array() }),
        `/books/${Id.parse(id)}/pages`,
        { child: true },
      )
    ).pages;
  },
  categories: () => all<Category>(Category, "/categories"),
  search: (q: string) => request(SearchResult, `/search?${new URLSearchParams({ q })}`),
  logs: () => all<ReadingLog>(ReadingLog, `/kids/${currentKid()}/logs`),
  stats: () => request(KidReadingStats, `/kids/${currentKid()}/stats`),
  badges: () => all<BadgeAward>(BadgeAward, `/kids/${currentKid()}/badges`, true),
  assignments: () => all<Assignment>(Assignment, `/assignments?kidId=${currentKid()}`, true),
  avatars: () => all<StoreItem>(StoreItem, "/store/items", true),
  openLog: (input: OpenLogRequest) =>
    request(BookPage.pick({}).extend({ logId: Id }), "/logs/open", {
      method: "POST",
      body: OpenLogRequest.parse({ ...input, kidId: currentKid() }),
      child: true,
    }),
  progressLog: (id: number, input: ProgressRequest) =>
    request(empty, `/logs/${Id.parse(id)}/progress`, {
      method: "PATCH",
      body: ProgressRequest.parse(input),
      child: true,
      empty: true,
    }),
  completeLog: (id: number, input: CompleteLogRequest) =>
    request(
      QuizAttemptResult.pick({ pointsEarned: true, coinsEarned: true, newBadges: true }),
      `/logs/${Id.parse(id)}/complete`,
      { method: "POST", body: CompleteLogRequest.parse(input), child: true },
    ),
  quiz: (bookId: number) =>
    request(QuizQuestionsPayload, `/books/${Id.parse(bookId)}/quiz`, { child: true }),
  submitQuiz: (input: SubmitQuizAttemptRequest, attemptKey: string) =>
    request(QuizAttemptResult, "/quiz-attempts", {
      method: "POST",
      body: SubmitQuizAttemptRequest.parse(input),
      child: true,
      attemptKey,
    }),
};
export function useMobileQuery<T>(key: string, loader: () => Promise<T>, enabled = true) {
  const epoch = useSession((s) => s.epoch);
  const kidId = useSession((s) => s.kid?.id);
  const locale = useSession((s) => s.locale);
  return useQuery({
    queryKey: ["mobile", epoch, kidId, locale, key],
    queryFn: loader,
    enabled,
    retry: false,
    staleTime: 20000,
    networkMode: "always",
  });
}
