import { createHash } from "node:crypto";
import {
  ApiError,
  AuthUser,
  LoginResponse,
  RefreshRequest,
  SessionResponse,
} from "@linooks/contracts";
import { type NextRequest, NextResponse } from "next/server";
import { StoreRequestError } from "./store-items";

export const STORE_ACCESS_COOKIE = "ln_admin_store_access";
export const STORE_REFRESH_COOKIE = "ln_admin_store_refresh";
const API_BASE = (
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:3001/api/v1"
).replace(/\/$/, "");
const noStore = { "Cache-Control": "no-store" };
export const storeApiEnabled = () => process.env.NEXT_PUBLIC_USE_MOCKS === "false";
export function apiFailure(
  code:
    | "VALIDATION_ERROR"
    | "UNAUTHENTICATED"
    | "FORBIDDEN"
    | "NOT_FOUND"
    | "CONFLICT"
    | "RATE_LIMITED"
    | "INTERNAL",
  status: number,
) {
  return NextResponse.json(
    ApiError.parse({
      error: {
        code,
        message: code === "INTERNAL" ? "Store service unavailable" : "Store request rejected",
      },
    }),
    { status, headers: noStore },
  );
}
export function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  try {
    return Boolean(
      origin &&
        host &&
        new URL(origin).host === host &&
        new URL(origin).protocol === request.nextUrl.protocol,
    );
  } catch {
    return false;
  }
}
export async function upstream(path: string, init?: RequestInit) {
  return fetch(`${API_BASE}${path}`, {
    ...init,
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
}
export function applyStoreCookies(
  response: NextResponse,
  request: NextRequest,
  session: LoginResponse,
) {
  const options = {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: request.nextUrl.protocol === "https:",
    path: "/api",
  };
  response.cookies.set(STORE_ACCESS_COOKIE, session.accessToken, { ...options, maxAge: 15 * 60 });
  response.cookies.set(STORE_REFRESH_COOKIE, session.refreshToken, {
    ...options,
    maxAge: 7 * 24 * 60 * 60,
  });
  return response;
}
export function clearStoreCookies(response: NextResponse, request: NextRequest) {
  const options = {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: request.nextUrl.protocol === "https:",
    path: "/api",
    maxAge: 0,
  };
  response.cookies.set(STORE_ACCESS_COOKIE, "", options);
  response.cookies.set(STORE_REFRESH_COOKIE, "", options);
  return response;
}
export type StoreProxyAuth = { access: string; renewed: LoginResponse | null };
export function finishStoreResponse(
  response: NextResponse,
  request: NextRequest,
  auth?: StoreProxyAuth,
) {
  return auth?.renewed ? applyStoreCookies(response, request, auth.renewed) : response;
}
type RefreshFlight = { promise: Promise<LoginResponse>; expiresAt: number };
const REFRESH_GRACE_MS = 2_000;
const MAX_REFRESH_FLIGHTS = 256;
// Single-process coordination only. Keys are SHA-256 digests, never raw credentials.
const refreshFlights = new Map<string, RefreshFlight>();
async function requestStoreRefresh(refreshToken: string): Promise<LoginResponse> {
  const response = await upstream("/auth/refresh", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(RefreshRequest.parse({ refreshToken })),
  });
  if (!response.ok) throw new StoreRequestError("UNAUTHENTICATED", 401);
  const session = LoginResponse.parse(await response.json());
  if (session.user.role !== "admin" || !session.accessToken || !session.refreshToken)
    throw new StoreRequestError("FORBIDDEN", 403);
  return session;
}
function coalescedStoreRefresh(refreshToken: string): Promise<LoginResponse> {
  const now = Date.now();
  for (const [key, flight] of refreshFlights) {
    if (flight.expiresAt <= now) refreshFlights.delete(key);
  }
  const key = createHash("sha256").update(refreshToken).digest("hex");
  const existing = refreshFlights.get(key);
  if (existing) return existing.promise;
  if (refreshFlights.size >= MAX_REFRESH_FLIGHTS) {
    const ready = [...refreshFlights].find(([, flight]) => Number.isFinite(flight.expiresAt));
    if (ready) refreshFlights.delete(ready[0]);
    else return Promise.reject(new StoreRequestError("RATE_LIMITED", 429));
  }
  const flight: RefreshFlight = {
    promise: requestStoreRefresh(refreshToken),
    expiresAt: Number.POSITIVE_INFINITY,
  };
  flight.promise = flight.promise.then(
    (session) => {
      flight.expiresAt = Date.now() + REFRESH_GRACE_MS;
      return session;
    },
    (error: unknown) => {
      if (refreshFlights.get(key) === flight) refreshFlights.delete(key);
      throw error;
    },
  );
  refreshFlights.set(key, flight);
  return flight.promise;
}

export async function authenticateStore(request: NextRequest): Promise<StoreProxyAuth> {
  const access = request.cookies.get(STORE_ACCESS_COOKIE)?.value;
  if (access) {
    const check = await upstream("/auth/me", { headers: { Authorization: `Bearer ${access}` } });
    if (check.ok) {
      const session = SessionResponse.parse(await check.json());
      if (session.user.role !== "admin") throw new StoreRequestError("FORBIDDEN", 403);
      return { access, renewed: null };
    }
    if (check.status !== 401)
      throw new StoreRequestError(
        check.status === 403 ? "FORBIDDEN" : "INTERNAL",
        check.status === 403 ? 403 : 502,
      );
  }
  const refreshToken = request.cookies.get(STORE_REFRESH_COOKIE)?.value;
  if (!refreshToken) throw new StoreRequestError("UNAUTHENTICATED", 401);
  const session = await coalescedStoreRefresh(refreshToken);
  return { access: session.accessToken, renewed: session };
}
export async function parseUpstreamError(response: Response) {
  const parsed = ApiError.safeParse(await response.json().catch(() => null));
  if (parsed.success)
    return NextResponse.json(parsed.data, { status: response.status, headers: noStore });
  return apiFailure(
    response.status === 401
      ? "UNAUTHENTICATED"
      : response.status === 403
        ? "FORBIDDEN"
        : "INTERNAL",
    response.status === 401 ? 401 : response.status === 403 ? 403 : 502,
  );
}
export function safeProxyFailure(error: unknown) {
  if (error instanceof StoreRequestError)
    return apiFailure(error.code === "OFFLINE" ? "INTERNAL" : error.code, error.status || 502);
  return apiFailure("INTERNAL", 502);
}
export async function storeSessionUser(request: NextRequest) {
  const auth = await authenticateStore(request);
  try {
    const result = await upstream("/auth/me", {
      headers: { Authorization: `Bearer ${auth.access}` },
    });
    if (!result.ok) return finishStoreResponse(await parseUpstreamError(result), request, auth);
    const session = SessionResponse.parse(await result.json());
    const user = AuthUser.parse(session.user);
    if (user.role !== "admin")
      return finishStoreResponse(apiFailure("FORBIDDEN", 403), request, auth);
    return finishStoreResponse(NextResponse.json(session, { headers: noStore }), request, auth);
  } catch (error) {
    // Rotation has already revoked the previous refresh token. Retain its replacement even
    // when the subsequent session read fails; failures before rotation still set no cookies.
    return finishStoreResponse(safeProxyFailure(error), request, auth);
  }
}

export async function storeRequestJson(request: NextRequest) {
  try {
    return await request.json();
  } catch {
    throw new StoreRequestError("VALIDATION_ERROR", 400);
  }
}
