import { AdminStoreListSchema, parseAdminStoreItem, parseStoreItemWrite } from "@/lib/store-items";
import {
  type StoreProxyAuth,
  apiFailure,
  applyStoreCookies,
  authenticateStore,
  finishStoreResponse,
  parseUpstreamError,
  safeProxyFailure,
  sameOrigin,
  storeApiEnabled,
  storeRequestJson,
  upstream,
} from "@/lib/store-proxy";
import { Pagination } from "@linooks/contracts";
import { type NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  if (!storeApiEnabled()) return apiFailure("NOT_FOUND", 404);
  let auth: StoreProxyAuth | undefined;
  try {
    const query = Pagination.safeParse({
      page: request.nextUrl.searchParams.get("page") ?? 1,
      perPage: request.nextUrl.searchParams.get("perPage") ?? 100,
    });
    if (!query.success) return apiFailure("VALIDATION_ERROR", 400);
    auth = await authenticateStore(request);
    const result = await upstream(
      `/admin/store-items?${new URLSearchParams({ page: String(query.data.page), perPage: String(query.data.perPage) })}`,
      {
        headers: { Authorization: `Bearer ${auth.access}` },
      },
    );
    if (!result.ok) return finishStoreResponse(await parseUpstreamError(result), request, auth);
    const data = AdminStoreListSchema.parse(await result.json());
    data.data.forEach(parseAdminStoreItem);
    const response = NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
    return auth.renewed ? applyStoreCookies(response, request, auth.renewed) : response;
  } catch (error) {
    return finishStoreResponse(safeProxyFailure(error), request, auth);
  }
}
export async function POST(request: NextRequest) {
  if (!storeApiEnabled()) return apiFailure("NOT_FOUND", 404);
  if (!sameOrigin(request)) return apiFailure("FORBIDDEN", 403);
  let auth: StoreProxyAuth | undefined;
  try {
    const input = parseStoreItemWrite(await storeRequestJson(request));
    auth = await authenticateStore(request);
    const result = await upstream("/admin/store-items", {
      method: "POST",
      headers: { Authorization: `Bearer ${auth.access}`, "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!result.ok) return finishStoreResponse(await parseUpstreamError(result), request, auth);
    const row = parseAdminStoreItem(await result.json());
    const response = NextResponse.json(row, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
    return auth.renewed ? applyStoreCookies(response, request, auth.renewed) : response;
  } catch (error) {
    return finishStoreResponse(safeProxyFailure(error), request, auth);
  }
}
