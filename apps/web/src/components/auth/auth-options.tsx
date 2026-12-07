"use client";

import { useI18n } from "@/i18n/client";
import { EmailRegisterRequest } from "@linooks/contracts";
import { Button } from "@linooks/ui/components";
import { type FormEvent, useState } from "react";
import { Field } from "./field";

type Errors = Partial<Record<"fullName" | "email" | "password", string>>;

/** Yetişkin giriş/kayıt seçenekleri (docs/02): Google · Apple · E-posta. */
export function AuthOptions() {
  const { t, locale } = useI18n();
  const [emailOpen, setEmailOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const notConnected = () => setNotice(t("auth.notConnected"));

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = EmailRegisterRequest.safeParse({
      fullName: String(data.get("fullName") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      password: String(data.get("password") ?? ""),
      locale,
    });
    if (!parsed.success) {
      const invalid = parsed.error.flatten().fieldErrors;
      setNotice("");
      setErrors({
        fullName: invalid.fullName && t("login.error.name"),
        email: invalid.email && t("login.error.email"),
        password: invalid.password && t("login.error.password"),
      });
      return;
    }
    setErrors({});
    notConnected();
  }

  return (
    <div className="space-y-4">
      <Button variant="white" className="w-full whitespace-normal" onClick={notConnected}>
        {t("auth.google")}
      </Button>
      <Button variant="navy" className="w-full whitespace-normal" onClick={notConnected}>
        {t("auth.apple")}
      </Button>
      <Button
        variant="gold"
        className="w-full whitespace-normal"
        aria-expanded={emailOpen}
        onClick={() => setEmailOpen((value) => !value)}
      >
        {t("auth.email")}
      </Button>
      {emailOpen && (
        <form method="post" onSubmit={onSubmit} noValidate className="space-y-3 pt-2">
          <Field
            name="fullName"
            label={t("auth.fullName")}
            autoComplete="name"
            error={errors.fullName}
          />
          <Field
            name="email"
            type="email"
            label={t("auth.emailLabel")}
            autoComplete="email"
            error={errors.email}
          />
          <Field
            name="password"
            type="password"
            label={t("w528")}
            autoComplete="new-password"
            error={errors.password}
          />
          <Button type="submit" variant="navy" className="w-full">
            {t("auth.create")}
          </Button>
        </form>
      )}
      <output className="block text-center text-sm font-bold text-ln-navy">{notice}</output>
    </div>
  );
}
