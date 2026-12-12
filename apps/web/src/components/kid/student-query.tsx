"use client";

import { QueryState } from "@/components/panels/query-state";
import { USE_API } from "@/lib/kid-api-config";
import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ApiErrorNotice } from "./api-session";

/** Loading, error and data in one place; connected-mode errors keep the library-wide notice. */
export function StudentQuery<T>({
  query,
  children,
}: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  if (USE_API && query.isError)
    return (
      <ApiErrorNotice
        error={query.error}
        retry={() => {
          void query.refetch();
        }}
      />
    );
  return <QueryState query={query}>{children}</QueryState>;
}
