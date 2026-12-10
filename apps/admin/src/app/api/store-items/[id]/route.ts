import { parseAdminStoreItem, parseStoreItemWrite } from "@/lib/store-items";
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
import { Id } from "@linooks/contracts";
import { type NextRequest, NextResponse } from "next/server";

type Context = { params: Promise<{ id: string }> };
async function mutate(request: NextRequest, context: Context, method: "PATCH" | "DELETE") {
  if (!storeApiEnabled()) return apiFailure("NOT_FOUND", 404);
  if (!sameOrigin(request)) return apiFailure("FORBIDDEN", 403);
  let auth: StoreProxyAuth | undefined;
  try {
    const raw = (await context.params).id;
    const id = Id.safeParse(/^\d+$/.test(raw) ? Number(raw) : null);
    if (!id.success) return apiFailure("VALIDATION_ERROR", 400);
    const input =
      method === "PATCH" ? parseStoreItemWrite(await storeRequestJson(request)) : undefined;
    auth = await authenticateStore(request);
    const result = await upstream(`/admin/store-items/${id.data}`, {
      method,
      headers: {
        Authorization: `Bearer ${auth.access}`,
        ...(input ? { "Content-Type": "application/json" } : {}),
      },
      ...(input ? { body: JSON.stringify(input) } : {}),
    });
    if (!result.ok) return finishStoreResponse(await parseUpstreamError(result), request, auth);
    const response =
      method === "DELETE"
        ? new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } })
        : NextResponse.json(parseAdminStoreItem(await result.json()), {
            headers: { "Cache-Control": "no-store" },
          });
    return auth.renewed ? applyStoreCookies(response, request, auth.renewed) : response;
  } catch (error) {
    return finishStoreResponse(safeProxyFailure(error), request, auth);
  }
}
export const PATCH = (request: NextRequest, context: Context) => mutate(request, context, "PATCH");
export const DELETE = (request: NextRequest, context: Context) =>
  mutate(request, context, "DELETE");
