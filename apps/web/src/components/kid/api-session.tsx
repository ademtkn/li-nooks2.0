"use client";

import { useI18n } from "@/i18n/client";
import { KidApiError, kidApi } from "@/lib/kid-api-client";
import { USE_API } from "@/lib/kid-api-config";
import { kidApiText } from "@/lib/kid-api-copy";
import { LoginRequest } from "@linooks/contracts";
import { Button, Card, Input, Select } from "@linooks/ui/components";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { type FormEvent, type ReactNode, useEffect, useState, useSyncExternalStore } from "react";
import { KidShell } from "./kid-shell";

export function useKidApiSession() {
  return useSyncExternalStore(kidApi.subscribe, kidApi.getSnapshot, kidApi.getServerSnapshot);
}
export function KidApiCacheBoundary({ children }: { children: ReactNode }) {
  const session = useKidApiSession();
  const queries = useQueryClient();
  useEffect(() => {
    if (USE_API && session.status !== "ready")
      queries.removeQueries({ predicate: (query) => query.queryKey[0] === "connected" });
  }, [session.status, queries]);
  return children;
}
export function ApiErrorNotice({ error, retry }: { error: unknown; retry?: () => void }) {
  const { locale } = useI18n();
  const key =
    error instanceof KidApiError
      ? error.kind === "offline"
        ? "offline"
        : error.code === "UNAUTHENTICATED"
          ? "sessionRequired"
          : error.code === "FORBIDDEN"
            ? "forbidden"
            : error.code === "NOT_FOUND"
              ? "notFound"
              : "error"
      : "error";
  return (
    <div role="alert" className="rounded-2xl border border-[var(--lk-danger)] p-5 text-center">
      <p className="font-semibold leading-7">{kidApiText(locale, key)}</p>
      {retry && (
        <Button variant="gold" onClick={retry} className="mt-4">
          {kidApiText(locale, "retry")}
        </Button>
      )}
    </div>
  );
}
export function ApiParentSessionForm({ onReady }: { onReady?: () => void }) {
  const { locale } = useI18n();
  const session = useKidApiSession();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [selected, setSelected] = useState("");
  const text = (key: Parameters<typeof kidApiText>[1]) => kidApiText(locale, key);
  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const result = LoginRequest.safeParse({
      username: String(data.get("username") ?? "").trim(),
      password: String(data.get("password") ?? ""),
    });
    form.reset();
    if (!result.success) {
      setError(new KidApiError("VALIDATION_ERROR"));
      return;
    }
    setPending(true);
    setError(null);
    try {
      await kidApi.signIn(result.data, locale);
    } catch (caught) {
      setError(caught);
    } finally {
      setPending(false);
    }
  }
  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const pin = String(new FormData(form).get("pin") ?? "");
    form.reset();
    setPending(true);
    setError(null);
    try {
      await kidApi.unlock(Number(selected), pin, locale);
      onReady?.();
    } catch (caught) {
      setError(caught);
    } finally {
      setPending(false);
    }
  }
  return (
    <Card data-theme="light" className="mx-auto w-full max-w-xl p-6 sm:p-8">
      {session.expired && (
        <p role="alert" className="mb-4 font-bold">
          {text("sessionRequired")}
        </p>
      )}
      <h1 className="text-2xl font-extrabold">
        {text(session.status === "signed-out" ? "signIn" : "chooseKid")}
      </h1>
      <p className="mt-3 text-sm leading-7 text-[var(--lk-muted)]">{text("signInLead")}</p>
      {session.status === "signed-out" ? (
        <form method="post" onSubmit={signIn} className="mt-6 space-y-4">
          <Input
            label={text("username")}
            name="username"
            required
            autoComplete="username"
            minLength={2}
            maxLength={64}
            defaultValue={process.env.NEXT_PUBLIC_API_DEMO_USERNAME ?? ""}
          />
          <Input
            label={text("password")}
            name="password"
            type="password"
            required
            autoComplete="current-password"
            minLength={8}
            maxLength={128}
          />
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? text("loading") : text("continue")}
          </Button>
        </form>
      ) : (
        <div className="mt-6 space-y-4">
          {session.kids.length ? (
            <form method="post" onSubmit={unlock} className="space-y-4">
              <Select
                label={text("chooseKid")}
                required
                value={selected}
                onChange={(event) => setSelected(event.target.value)}
              >
                <option value="">—</option>
                {session.kids.map((kid) => (
                  <option key={kid.id} value={kid.id}>
                    {kid.name}
                  </option>
                ))}
              </Select>
              <Input
                label={text("pin")}
                name="pin"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                required
                pattern="[0-9]{4}"
                minLength={4}
                maxLength={4}
              />
              <Button type="submit" disabled={pending || !selected} className="w-full">
                {pending ? text("loading") : text("unlock")}
              </Button>
            </form>
          ) : (
            <p className="text-sm">{text("noKids")}</p>
          )}
          <div className="flex flex-wrap gap-3">
            <Button
              disabled={pending}
              variant="outline"
              onClick={async () => {
                setPending(true);
                setError(null);
                try {
                  await kidApi.loadKids(locale);
                } catch (caught) {
                  setError(caught);
                } finally {
                  setPending(false);
                }
              }}
            >
              {text("reloadKids")}
            </Button>
            <Button
              variant="ghost"
              disabled={pending}
              onClick={async () => {
                setPending(true);
                setError(null);
                try {
                  await kidApi.signOut(locale);
                } catch (caught) {
                  setError(caught);
                } finally {
                  setPending(false);
                }
              }}
            >
              {text("signOut")}
            </Button>
          </div>
        </div>
      )}
      {error != null && (
        <div className="mt-5">
          <ApiErrorNotice error={error} />
        </div>
      )}
      <p className="mt-5 text-xs leading-6 text-[var(--lk-muted)]">{text("credentialsHint")}</p>
    </Card>
  );
}
export function ApiSessionGate({ children, path }: { children: ReactNode; path: string }) {
  const session = useKidApiSession();
  if (!USE_API || session.status === "ready") return children;
  return (
    <KidShell path={path} libraryLink={false}>
      <ApiParentSessionForm />
    </KidShell>
  );
}
export function ApiSessionControls() {
  const { locale } = useI18n();
  const session = useKidApiSession();
  if (!USE_API || session.status !== "ready") return null;
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--lk-border)] p-3 text-xs">
      <span className="font-bold">
        {session.kid?.name} · {kidApiText(locale, "apiMode")}
      </span>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => kidApi.chooseAnotherKid()}>
          {kidApiText(locale, "changeKid")}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            void kidApi.signOut(locale).catch(() => {});
          }}
        >
          {kidApiText(locale, "signOut")}
        </Button>
      </div>
    </div>
  );
}
