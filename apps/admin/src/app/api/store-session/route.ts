import {
  STORE_ACCESS_COOKIE,
  STORE_REFRESH_COOKIE,
  apiFailure,
  applyStoreCookies,
  authenticateStore,
  clearStoreCookies,
  parseUpstreamError,
  safeProxyFailure,
  sameOrigin,
  storeApiEnabled,
  storeRequestJson,
  storeSessionUser,
  upstream,
} from "@/lib/store-proxy";
import { LoginRequest, LoginResponse } from "@linooks/contracts";
import { type NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  if (!storeApiEnabled()) return apiFailure("NOT_FOUND", 404);
  try {
    return await storeSessionUser(request);
  } catch (error) {
    return safeProxyFailure(error);
  }
}
export async function POST(request: NextRequest) {
  if (!storeApiEnabled()) return apiFailure("NOT_FOUND", 404);
  if (!sameOrigin(request)) return apiFailure("FORBIDDEN", 403);
  try {
    const input = LoginRequest.safeParse(await storeRequestJson(request));
    if (!input.success) return apiFailure("VALIDATION_ERROR", 400);
    const result = await upstream("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input.data),
    });
    if (!result.ok) return parseUpstreamError(result);
    const session = LoginResponse.parse(await result.json());
    if (session.user.role !== "admin" || !session.accessToken || !session.refreshToken) {
      if (session.refreshToken)
        await upstream("/auth/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${session.accessToken}` },
        }).catch(() => undefined);
      return clearStoreCookies(apiFailure("FORBIDDEN", 403), request);
    }
    return applyStoreCookies(
      NextResponse.json(session.user, { headers: { "Cache-Control": "no-store" } }),
      request,
      session,
    );
  } catch (error) {
    return safeProxyFailure(error);
  }
}
export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request)) return apiFailure("FORBIDDEN", 403);
  try {
    if (
      request.cookies.get(STORE_ACCESS_COOKIE)?.value ||
      request.cookies.get(STORE_REFRESH_COOKIE)?.value
    ) {
      const auth = await authenticateStore(request);
      const result = await upstream("/auth/logout", {
        method: "POST",
        headers: { Authorization: `Bearer ${auth.access}` },
      });
      if (!result.ok && result.status !== 401)
        return clearStoreCookies(await parseUpstreamError(result), request);
    }
    return clearStoreCookies(
      new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } }),
      request,
    );
  } catch (error) {
    return clearStoreCookies(safeProxyFailure(error), request);
  }
}
