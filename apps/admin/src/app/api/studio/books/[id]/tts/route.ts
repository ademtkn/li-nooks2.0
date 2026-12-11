import { studioApiProxy } from "@/lib/studio-api-proxy";
import type { NextRequest } from "next/server";
export const POST = (request: NextRequest, context: { params: Promise<{ id: string }> }) =>
  studioApiProxy(request, context, "enqueue");
