"use client";

import { useQuery } from "@tanstack/react-query";

/** Mock-backed query. `initialDataUpdatedAt` is fixed so server and client markup match. */
export function useMockQuery<T>(
  queryKey: readonly unknown[],
  queryFn: () => Promise<T>,
  initialData: T,
): T {
  const query = useQuery({
    queryKey,
    queryFn,
    initialData,
    initialDataUpdatedAt: 1,
    staleTime: 60_000,
  });
  return query.data ?? initialData;
}
