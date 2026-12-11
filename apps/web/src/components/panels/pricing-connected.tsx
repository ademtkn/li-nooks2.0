"use client";
import { useI18n } from "@/i18n/client";
import { AdultApiError, adultApi } from "@/lib/adult-api-client";
import { createPricingApi } from "@/lib/pricing-api";
import { type PricingCopyKey, pricingText } from "@/lib/pricing-copy";
import { LoginRequest, type Plan } from "@linooks/contracts";
import { Badge, Button, Card, Input, Modal } from "@linooks/ui/components";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { type FormEvent, useEffect, useState, useSyncExternalStore } from "react";
const pricingApi = createPricingApi(adultApi);
function PricingError({ error, retry }: { error: unknown; retry?: () => void }) {
  const { locale } = useI18n();
  const key: PricingCopyKey =
    error instanceof AdultApiError
      ? error.kind === "offline"
        ? "offline"
        : error.code === "UNAUTHENTICATED"
          ? "unauthenticated"
          : error.code === "FORBIDDEN"
            ? "forbidden"
            : error.code === "CONFLICT"
              ? "conflict"
              : error.code === "VALIDATION_ERROR"
                ? "invalid"
                : error.code === "NOT_FOUND"
                  ? "codeUnavailable"
                  : "error"
      : "error";
  return (
    <div
      role="alert"
      className="rounded-xl border border-[var(--lk-danger)] p-4 text-sm font-semibold leading-7"
    >
      <p>{pricingText(locale, key)}</p>
      {retry && (
        <Button variant="outline" onClick={retry} className="mt-3">
          {pricingText(locale, "retry")}
        </Button>
      )}
    </div>
  );
}
export function ConnectedPricing() {
  const { locale, t } = useI18n();
  const p = (key: PricingCopyKey, params?: Record<string, string | number>) =>
    pricingText(locale, key, params);
  const session = useSyncExternalStore(
    adultApi.subscribe,
    adultApi.getSnapshot,
    adultApi.getServerSnapshot,
  );
  const supported = session.user?.role === "parent" || session.user?.role === "deputy";
  const queries = useQueryClient();
  const [signInOpen, setSignInOpen] = useState(false);
  const [selected, setSelected] = useState<Plan | null>(null);
  const [checkout, setCheckout] = useState<Awaited<ReturnType<typeof pricingApi.checkout>> | null>(
    null,
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState(false);
  const catalog = useQuery({
    queryKey: ["pricing-public", locale, session.revision],
    queryFn: () => pricingApi.plans(locale),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const account = useQuery({
    queryKey: ["pricing-private", session.revision, session.user?.id, locale],
    enabled: supported,
    queryFn: async () => {
      const [current, options] = await Promise.all([
        pricingApi.current(locale),
        pricingApi.options(locale),
      ]);
      return { current, options };
    },
    retry: false,
    refetchOnWindowFocus: false,
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: Auth revision changes invalidate any open private checkout/redeem UI.
  useEffect(() => {
    setSelected(null);
    setCheckout(null);
    setError(null);
    setNotice(false);
    if (!session.user) queries.removeQueries({ queryKey: ["pricing-private"] });
  }, [session.revision, queries]);
  const visiblePlans =
    supported && account.data ? account.data.options.availablePlans : (catalog.data?.data ?? []);
  const date = (at: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(
      new Date(at),
    );
  async function checkoutPlan() {
    if (!selected || pending) return;
    const revision = session.revision;
    setPending(true);
    setError(null);
    try {
      const value = await pricingApi.checkout(selected.id, locale, window.location.origin);
      if (adultApi.getSnapshot().revision === revision) setCheckout(value);
    } catch (caught) {
      if (adultApi.getSnapshot().revision === revision) setError(caught);
    } finally {
      setPending(false);
    }
  }
  async function redeem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const code = String(new FormData(form).get("code") ?? "");
    form.reset();
    const revision = session.revision;
    setPending(true);
    setError(null);
    setNotice(false);
    try {
      await pricingApi.redeem(code, locale);
      if (adultApi.getSnapshot().revision === revision) {
        setNotice(true);
        await account.refetch();
      }
    } catch (caught) {
      if (adultApi.getSnapshot().revision === revision) setError(caught);
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="space-y-7" data-theme="light">
      <Card className="p-5 sm:p-6">
        <Badge tone="info">{p("connected")}</Badge>
        <p className="mt-3 text-sm font-semibold leading-7">{p("stubNotice")}</p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          {session.user ? (
            <>
              <p className="text-sm">{p("signedIn", { name: session.user.name })}</p>
              <div className="flex flex-wrap gap-3">
                {supported && (
                  <Button
                    variant="outline"
                    disabled={pending || account.isFetching}
                    onClick={() => {
                      void account.refetch();
                    }}
                  >
                    {p("refresh")}
                  </Button>
                )}
                <Button
                  variant="outline"
                  disabled={pending}
                  onClick={() => {
                    void adultApi.signOut(locale).catch(() => {});
                  }}
                >
                  {p("signOut")}
                </Button>
              </div>
            </>
          ) : (
            <Button variant="gold" onClick={() => setSignInOpen(true)}>
              {p("signIn")}
            </Button>
          )}
        </div>
        {session.expired && (
          <p role="alert" className="mt-4 font-bold">
            {p("unauthenticated")}
          </p>
        )}
        {session.user && !supported && (
          <p role="alert" className="mt-4 text-sm">
            {p("unsupported")}
          </p>
        )}
      </Card>
      {supported && account.isPending && (
        <output className="block text-center">{p("loading")}</output>
      )}
      {supported && account.isError && (
        <PricingError
          error={account.error}
          retry={() => {
            void account.refetch();
          }}
        />
      )}
      {supported && account.data?.current && (
        <Card className="p-6">
          <h2 className="text-xl font-bold">
            {p("current")}: {account.data.current.plan.name}
          </h2>
          <div className="mt-3 flex flex-wrap gap-3">
            <Badge tone={account.data.current.status === "active" ? "success" : "info"}>
              {p(account.data.current.status)}
            </Badge>
            <span className="text-sm">
              {account.data.current.expiresAt
                ? p("expires", { date: date(account.data.current.expiresAt) })
                : p("expiresNone")}
            </span>
          </div>
          {!account.data.current.autoRenew && (
            <p className="mt-3 text-sm text-[var(--lk-muted)]">{p("autoRenewOff")}</p>
          )}
        </Card>
      )}
      {catalog.isPending ? (
        <output className="block text-center">{p("loading")}</output>
      ) : catalog.isError ? (
        <PricingError
          error={catalog.error}
          retry={() => {
            void catalog.refetch();
          }}
        />
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <li className="flex">
            <Card className="flex w-full flex-col gap-4 p-6">
              <h2 className="text-2xl font-bold">{p("free")}</h2>
              <p className="font-bold">{t("pricing.priceFree")}</p>
              <p className="flex-1 text-sm leading-7">{p("freeLead")}</p>
              <ul className="space-y-2 text-sm">
                <li>✓ {t("pricing.f.freeBooks")}</li>
                <li>✓ {t("pricing.f.freeAvatars")}</li>
              </ul>
              {supported && account.data?.options.currentPlan === null && (
                <Badge>{p("currentEmpty")}</Badge>
              )}
            </Card>
          </li>
          {visiblePlans.map((plan) => (
            <li className="flex" key={plan.id}>
              <Card className="flex w-full flex-col gap-4 p-6">
                <h2 className="text-2xl font-bold">{plan.name}</h2>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--lk-muted)]">
                    {p("testPrice")}
                  </p>
                  <p className="mt-1 text-xl font-bold">
                    {new Intl.NumberFormat(locale, {
                      style: "currency",
                      currency: plan.currency,
                    }).format(plan.price)}
                  </p>
                  <p className="mt-2 text-sm">{p("duration", { days: plan.durationDays })}</p>
                </div>
                <ul className="flex-1 space-y-3 text-sm leading-6">
                  {plan.features.map((feature) => (
                    <li key={feature}>✓ {feature}</li>
                  ))}
                </ul>
                <Button
                  variant="gold"
                  disabled={
                    pending || (!!session.user && !supported) || (supported && !account.data)
                  }
                  onClick={() => {
                    setError(null);
                    setCheckout(null);
                    if (!session.user) setSignInOpen(true);
                    else setSelected(plan);
                  }}
                >
                  {p("choose")}
                </Button>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {!catalog.isPending && !catalog.isError && !visiblePlans.length && (
        <p className="text-center text-sm">{p("empty")}</p>
      )}
      {supported && (
        <Card className="p-6">
          <h2 className="text-xl font-bold">{p("redeem")}</h2>
          <p className="mt-3 text-sm leading-7 text-[var(--lk-muted)]">{p("redeemLead")}</p>
          <form onSubmit={redeem} className="mt-5 flex flex-wrap items-end gap-3">
            <Input name="code" label={p("code")} required maxLength={64} autoComplete="off" />
            <Button type="submit" disabled={pending}>
              {p("redeem")}
            </Button>
          </form>
          {notice && (
            <output className="mt-4 block text-sm font-semibold">{p("redeemSuccess")}</output>
          )}
          {error != null && !selected && (
            <div className="mt-4">
              <PricingError error={error} />
            </div>
          )}
        </Card>
      )}
      <p className="text-center text-xs leading-6 text-[var(--lk-muted)]">{p("unknownPrice")}</p>
      <Modal
        open={signInOpen}
        onOpenChange={setSignInOpen}
        title={p("signIn")}
        description={p("signInLead")}
        closeLabel={p("close")}
      >
        <PricingLogin onDone={() => setSignInOpen(false)} />
      </Modal>
      <Modal
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelected(null);
            setCheckout(null);
            setError(null);
          }
        }}
        title={checkout ? p("checkoutCreated") : (selected?.name ?? p("choose"))}
        closeLabel={p("close")}
      >
        <p className="text-sm leading-7">{p("stubNotice")}</p>
        {checkout ? (
          <div className="mt-5 space-y-4">
            <output className="block rounded-xl bg-[var(--lk-surface-muted)] p-4 text-sm leading-7">
              {p("checkoutLead")}
            </output>
            <p className="text-sm">{p("expires", { date: date(checkout.expiresAt) })}</p>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  void account.refetch();
                }}
              >
                {p("refresh")}
              </Button>
              <Button asChild variant="gold">
                <Link href={checkout.href}>{p("redirect")}</Link>
              </Button>
            </div>
          </div>
        ) : (
          <Button
            className="mt-5"
            variant="gold"
            disabled={pending}
            onClick={() => {
              void checkoutPlan();
            }}
          >
            {p("createCheckout")}
          </Button>
        )}
        {error != null && (
          <div className="mt-4">
            <PricingError error={error} />
          </div>
        )}
      </Modal>
    </div>
  );
}
function PricingLogin({ onDone }: { onDone: () => void }) {
  const { locale } = useI18n();
  const p = (key: PricingCopyKey) => pricingText(locale, key);
  const [error, setError] = useState<unknown>(null);
  const [pending, setPending] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const input = LoginRequest.safeParse({
      username: String(data.get("username") ?? "").trim(),
      password: String(data.get("password") ?? ""),
    });
    form.reset();
    if (!input.success) {
      setError(new AdultApiError("VALIDATION_ERROR"));
      return;
    }
    setPending(true);
    setError(null);
    try {
      await adultApi.signIn(input.data, locale);
      onDone();
    } catch (caught) {
      setError(caught);
    } finally {
      setPending(false);
    }
  }
  return (
    <form method="post" onSubmit={submit} className="space-y-4">
      <Input
        name="username"
        label={p("username")}
        required
        minLength={2}
        maxLength={64}
        autoComplete="username"
      />
      <Input
        name="password"
        type="password"
        label={p("password")}
        required
        minLength={8}
        maxLength={128}
        autoComplete="current-password"
      />
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? p("loading") : p("continue")}
      </Button>
      {error != null && <PricingError error={error} />}
    </form>
  );
}
