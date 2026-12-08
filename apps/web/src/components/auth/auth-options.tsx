"use client";

import { useI18n } from "@/i18n/client";
import { validateEmailPreview } from "@/lib/auth-demo";
import type { OAuthProvider } from "@linooks/contracts";
import { Button } from "@linooks/ui/components";
import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Field } from "./field";

type Errors = Partial<Record<"fullName" | "email" | "password", string>>;
type Step = "options" | "email" | "free" | OAuthProvider;

/** Adult signup preview: no identity provider call, account, session or stored credentials. */
export function AuthOptions() {
  const { t, locale } = useI18n();
  const [step, setStep] = useState<Step>("options");
  const [errors, setErrors] = useState<Errors>({});
  const container = useRef<HTMLDivElement>(null);
  const hasMounted = useRef(false);

  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }
    const target = container.current?.querySelector<HTMLElement>(
      step === "email" ? "input" : step === "options" ? "button" : "[data-step-heading]",
    );
    target?.focus();
  }, [step]);

  function back() {
    setErrors({});
    setStep("options");
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const parsed = validateEmailPreview({
      fullName: String(data.get("fullName") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      password: String(data.get("password") ?? ""),
      locale,
    });
    form.reset();
    if (!parsed.success) {
      setErrors({
        fullName: parsed.fields.fullName && t("login.error.name"),
        email: parsed.fields.email && t("login.error.email"),
        password: parsed.fields.password && t("login.error.password"),
      });
      form.querySelector<HTMLInputElement>("input")?.focus();
      return;
    }
    setErrors({});
    setStep("free");
  }

  return (
    <div ref={container} className="space-y-4">
      <p className="text-sm font-bold text-ln-navy/80">{t("auth.demoIntro")}</p>
      {step === "options" && (
        <div className="space-y-3">
          <Button
            variant="white"
            className="w-full whitespace-normal"
            onClick={() => setStep("google")}
          >
            {t("auth.google")}
          </Button>
          <Button
            variant="navy"
            className="w-full whitespace-normal"
            onClick={() => setStep("apple")}
          >
            {t("auth.apple")}
          </Button>
          <Button
            variant="gold"
            className="w-full whitespace-normal"
            onClick={() => setStep("email")}
          >
            {t("auth.emailDemo")}
          </Button>
        </div>
      )}
      {(step === "google" || step === "apple") && (
        <div className="space-y-4 rounded-2xl bg-ln-tint p-4">
          <h3 data-step-heading tabIndex={-1} className="text-xl font-black">
            {t("auth.providerTitle", { provider: step === "google" ? "Google" : "Apple" })}
          </h3>
          <p className="text-sm font-bold">
            {t("auth.providerNotice", { provider: step === "google" ? "Google" : "Apple" })}
          </p>
          <Button variant="gold" className="w-full" onClick={() => setStep("free")}>
            {t("auth.demoContinue")}
          </Button>
        </div>
      )}
      {step === "email" && (
        <form method="post" onSubmit={onSubmit} noValidate className="space-y-3 pt-2">
          <p className="text-sm font-bold text-ln-navy/80">{t("auth.credentialsHint")}</p>
          <Field
            name="fullName"
            label={t("auth.fullName")}
            autoComplete="off"
            maxLength={120}
            error={errors.fullName}
          />
          <Field
            name="email"
            type="email"
            label={t("auth.emailLabel")}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            error={errors.email}
          />
          <Field
            name="password"
            type="password"
            label={t("w528")}
            autoComplete="new-password"
            maxLength={128}
            error={errors.password}
          />
          <Button type="submit" variant="navy" className="w-full">
            {t("auth.registerPreview")}
          </Button>
        </form>
      )}
      {step === "free" && (
        <div className="space-y-4 rounded-2xl bg-ln-tint p-5">
          <h3 data-step-heading tabIndex={-1} className="text-2xl font-black">
            {t("auth.freeReady")}
          </h3>
          <output className="block text-sm font-bold">{t("auth.freeDetails")}</output>
          <Button asChild variant="gold" className="w-full">
            <Link href="/kid/home">{t("auth.startReading")}</Link>
          </Button>
          <Button asChild variant="white" className="w-full">
            <Link href="/pricing">{t("auth.viewPlans")}</Link>
          </Button>
        </div>
      )}
      {step !== "options" && (
        <button
          type="button"
          onClick={back}
          className="min-h-touch w-full px-3 text-sm font-extrabold underline"
        >
          {t("auth.backOptions")}
        </button>
      )}
    </div>
  );
}
