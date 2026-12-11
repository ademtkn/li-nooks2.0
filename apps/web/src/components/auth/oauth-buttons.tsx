"use client";
import { useI18n } from "@/i18n/client";
import { OAuthClientError, beginOAuth } from "@/lib/oauth-client";
import { oauthText } from "@/lib/oauth-copy";
import type { OAuthProvider } from "@linooks/contracts";
import { Button } from "@linooks/ui/components";
import { useState } from "react";

export function OAuthButtons({ next = "/kid" }: { next?: string }) {
  const { t, locale } = useI18n();
  const [pending, setPending] = useState<OAuthProvider | null>(null);
  const [error, setError] = useState<OAuthClientError["kind"] | null>(null);
  async function start(provider: OAuthProvider) {
    if (pending) return;
    setPending(provider);
    setError(null);
    try {
      window.location.assign(await beginOAuth(provider, locale, next));
    } catch (caught) {
      setError(caught instanceof OAuthClientError ? caught.kind : "failed");
      setPending(null);
    }
  }
  return (
    <div className="space-y-3">
      <p className="text-sm font-bold">{oauthText(locale, "lead")}</p>
      {(["google", "apple"] as const).map((provider) => (
        <Button
          key={provider}
          variant={provider === "google" ? "white" : "navy"}
          className="w-full whitespace-normal"
          disabled={pending !== null}
          onClick={() => {
            void start(provider);
          }}
        >
          {pending === provider
            ? oauthText(locale, "waiting")
            : t(provider === "google" ? "auth.google" : "auth.apple")}
        </Button>
      ))}
      {error && (
        <p role="alert" className="text-sm font-bold text-[var(--lk-danger)]">
          {oauthText(locale, error)}
        </p>
      )}
    </div>
  );
}
