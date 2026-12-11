"use client";
import { useI18n } from "@/i18n/client";
import { adultApi } from "@/lib/adult-api-client";
import { kidApi } from "@/lib/kid-api-client";
import { OAuthClientError, finishOAuth } from "@/lib/oauth-client";
import { oauthText } from "@/lib/oauth-copy";
import { Button, Card } from "@linooks/ui/components";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export function OAuthCallback() {
  const { locale } = useI18n();
  const router = useRouter();
  const started = useRef(false);
  const [error, setError] = useState<OAuthClientError["kind"] | null>(null);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const href = window.location.href;
    // Remove all provider fragments before any request, rendering or navigation.
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    void finishOAuth(href)
      .then(async ({ session, target }) => {
        adultApi.acceptSession(session);
        if (session.user.role === "parent") await kidApi.acceptSession(session, locale);
        const destination =
          session.user.role === "teacher"
            ? "/dashboard"
            : session.user.role === "deputy"
              ? "/deputy-dashboard"
              : target;
        router.replace(destination);
      })
      .catch((caught) => setError(caught instanceof OAuthClientError ? caught.kind : "failed"));
  }, [locale, router]);
  return (
    <main className="lk-page grid min-h-screen place-items-center p-6">
      <Card className="w-full max-w-lg space-y-5 p-8">
        <h1 className="text-2xl font-extrabold">{oauthText(locale, error ?? "completing")}</h1>
        {error ? (
          <Button asChild>
            <Link href={`/login?lang=${locale}`}>{oauthText(locale, "back")}</Link>
          </Button>
        ) : (
          <output aria-live="polite">{oauthText(locale, "waiting")}</output>
        )}
      </Card>
    </main>
  );
}
