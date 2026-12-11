import { studioApiProxy } from "@/lib/studio-api-proxy";
import type { NextRequest } from "next/server";
export const GET = (
  request: NextRequest,
  context: { params: Promise<{ id: string; jobId: string }> },
) => studioApiProxy(request, context, "status");
