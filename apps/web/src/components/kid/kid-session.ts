"use client";

import { kidApi } from "@/lib/kid-api-client";
import { useSyncExternalStore } from "react";

/** Kept free of UI imports so the shell, navigation and screens can all use it without cycles. */
export function useKidApiSession() {
  return useSyncExternalStore(kidApi.subscribe, kidApi.getSnapshot, kidApi.getServerSnapshot);
}
