"use client";

import { useI18n } from "@/i18n/client";
import type { ClientKey } from "@/i18n/dictionary";
import { api } from "@/lib/api";
import { LoginRequest } from "@linooks/contracts";
import { Button } from "@linooks/ui/components";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { EyeIcon, LockIcon, UserIcon } from "../icons";
import { Field } from "./field";

type Variant = "teacher" | "deputy" | "student";

const settings: Record<Variant, { destination: string; username: ClientKey; submit: ClientKey }> = {
  teacher: { destination: "/dashboard", username: "w998", submit: "w1003" },
  deputy: { destination: "/deputy-dashboard", username: "w236", submit: "w530" },
  student: { destination: "/kid/home", username: "w236", submit: "kid.enter" },
};

export function CredentialsForm({ variant }: { variant: Variant }) {
  const { t } = useI18n();
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<{ username?: string; password?: string; form?: string }>({});
  const { destination, username, submit } = settings[variant];
  const plain = variant === "deputy";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = LoginRequest.safeParse({
      username: String(data.get("username") ?? "").trim(),
      password: String(data.get("password") ?? ""),
    });
    if (!parsed.success) {
      const invalid = parsed.error.flatten().fieldErrors;
      setErrors({
        username: invalid.username && t("login.error.username"),
        password: invalid.password && t("login.error.password"),
      });
      return;
    }
    setErrors({});
    setPending(true);
    try {
      if (variant === "student") await api.studentLogin(parsed.data);
      else await api.login(parsed.data, variant);
      router.push(destination);
    } catch {
      setErrors({ form: t("common.error") });
      setPending(false);
    }
  }

  return (
    // method="post": JS yüklenmeden gönderilirse şifre adres çubuğuna düşmesin.
    <form method="post" onSubmit={onSubmit} noValidate className="space-y-4">
      <Field
        plain={plain}
        name="username"
        label={t(username)}
        placeholder={variant === "teacher" ? t("w999") : undefined}
        icon={plain ? undefined : <UserIcon className="h-5 w-5" />}
        autoComplete="username"
        autoCapitalize="none"
        error={errors.username}
      />
      <Field
        plain={plain}
        name="password"
        type={showPassword ? "text" : "password"}
        label={t("w528")}
        placeholder={variant === "teacher" ? t("w1000") : undefined}
        icon={plain ? undefined : <LockIcon className="h-5 w-5" />}
        autoComplete="current-password"
        error={errors.password}
        trailing={
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-full text-slate-600"
            aria-label={showPassword ? t("w1001") : t("w1002")}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((value) => !value)}
          >
            <EyeIcon className="h-5 w-5" />
          </button>
        }
      />
      {errors.form && (
        <p role="alert" className="text-sm font-bold text-red-700">
          {errors.form}
        </p>
      )}
      {plain ? (
        <button
          type="submit"
          disabled={pending}
          className="min-h-touch w-full rounded-lg bg-emerald-700 text-lg font-bold text-white hover:bg-emerald-800 disabled:opacity-65"
        >
          {pending ? t("w529") : t(submit)}
        </button>
      ) : (
        <Button
          type="submit"
          disabled={pending}
          variant={variant === "student" ? "gold" : "navy"}
          size="lg"
          className="w-full"
        >
          {pending ? t("w529") : t(submit)}
        </Button>
      )}
      <p className="text-center text-xs font-bold text-slate-600">{t("login.demo")}</p>
    </form>
  );
}
