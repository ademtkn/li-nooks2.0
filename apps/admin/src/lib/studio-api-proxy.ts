import { ExportJob, Id, Uuid } from "@linooks/contracts";
import { type NextRequest, NextResponse } from "next/server";
import {
  type StoreProxyAuth,
  apiFailure,
  authenticateStore,
  finishStoreResponse,
  parseUpstreamError,
  safeProxyFailure,
  sameOrigin,
  storeApiEnabled,
  storeRequestJson,
  upstream,
} from "./store-proxy";
import { StudioApiBookSchema, StudioApiPagesSchema, StudioTtsRequest } from "./studio-tts";

type Context = { params: Promise<{ id: string; jobId?: string }> };
export async function studioApiProxy(
  request: NextRequest,
  context: Context,
  action: "book" | "pages" | "enqueue" | "status",
) {
  if (!storeApiEnabled()) return apiFailure("NOT_FOUND", 404);
  if (action === "enqueue" && !sameOrigin(request)) return apiFailure("FORBIDDEN", 403);
  let auth: StoreProxyAuth | undefined;
  try {
    const params = await context.params;
    const id = Id.max(2_147_483_647).safeParse(/^\d+$/.test(params.id) ? Number(params.id) : null);
    if (!id.success) return apiFailure("VALIDATION_ERROR", 400);
    const jobId = action === "status" ? Uuid.safeParse(params.jobId) : null;
    if (jobId && !jobId.success) return apiFailure("VALIDATION_ERROR", 400);
    const input =
      action === "enqueue" ? StudioTtsRequest.safeParse(await storeRequestJson(request)) : null;
    if (input && !input.success) return apiFailure("VALIDATION_ERROR", 400);
    auth = await authenticateStore(request);
    const tail =
      action === "pages"
        ? "/pages"
        : action === "enqueue"
          ? "/pages/tts"
          : action === "status" && jobId?.success
            ? `/pages/tts/${jobId.data}`
            : "";
    const response = await upstream(`/admin/books/${id.data}${tail}`, {
      method: action === "enqueue" ? "POST" : "GET",
      headers: {
        Authorization: `Bearer ${auth.access}`,
        ...(input?.success ? { "Content-Type": "application/json" } : {}),
      },
      ...(input?.success ? { body: JSON.stringify(input.data) } : {}),
    });
    if (!response.ok) return finishStoreResponse(await parseUpstreamError(response), request, auth);
    const data = await response.json();
    const parsed =
      action === "book"
        ? StudioApiBookSchema.parse(data)
        : action === "pages"
          ? StudioApiPagesSchema.parse(data)
          : ExportJob.parse(data);
    return finishStoreResponse(
      NextResponse.json(parsed, {
        status: action === "enqueue" ? 202 : 200,
        headers: { "Cache-Control": "no-store" },
      }),
      request,
      auth,
    );
  } catch (error) {
    return finishStoreResponse(safeProxyFailure(error), request, auth);
  }
}
