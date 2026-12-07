"use client";

import { useI18n } from "@/i18n/client";
import { Button } from "@linooks/ui/components";
import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";

/** Yükleniyor / hata / veri durumlarını tek yerde işler. */
export function QueryState<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}) {
  const { t } = useI18n();
  if (query.isPending) {
    return <output className="block py-16 text-center font-bold">{t("w39")}</output>;
  }
  if (query.isError) {
    return (
      <div role="alert" className="flex flex-col items-center gap-4 py-16 font-bold">
        <p>{t("common.error")}</p>
        <Button variant="navy" onClick={() => query.refetch()}>
          {t("common.retry")}
        </Button>
      </div>
    );
  }
  return <>{children(query.data)}</>;
}
