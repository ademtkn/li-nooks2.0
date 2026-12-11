"use client";

import { KidApiCacheBoundary } from "@/components/kid/api-session";
import { WorkspaceProvider } from "@/components/workspace/provider";
import { I18nProvider } from "@/i18n/client";
import type { Locale } from "@/i18n/config";
import type { ClientKey } from "@/i18n/dictionary";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

export function Providers({
  locale,
  messages,
  children,
}: {
  locale: Locale;
  messages: Record<ClientKey, string>;
  children: ReactNode;
}) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: 1 } } }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider locale={locale} messages={messages}>
        <KidApiCacheBoundary>
          <WorkspaceProvider>{children}</WorkspaceProvider>
        </KidApiCacheBoundary>
      </I18nProvider>
    </QueryClientProvider>
  );
}
