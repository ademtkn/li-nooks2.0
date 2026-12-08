"use client";

import { useI18n } from "@/i18n/client";
import type { ClientKey } from "@/i18n/dictionary";
import { Button, cn } from "@linooks/ui/components";
import Image from "next/image";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { AuthOptions } from "./auth-options";
import { CredentialsForm } from "./credentials-form";

type Account = "teacher" | "parent" | "student";

const accounts: { id: Account; label: ClientKey }[] = [
  { id: "teacher", label: "w897" },
  { id: "parent", label: "w992" },
  { id: "student", label: "w239" },
];

export function LoginCard({ footer }: { footer: ReactNode }) {
  const { t } = useI18n();
  const [account, setAccount] = useState<Account>("teacher");

  return (
    <div className="px-6 pb-8 pt-10 text-center sm:px-9">
      <Image
        src="/li-nooks-logo.png"
        alt="Linooks"
        priority
        width={701}
        height={191}
        className="mx-auto mb-5 h-10 w-auto"
      />
      <h1 className="text-3xl font-black tracking-[-0.02em]">{t("w995")}</h1>
      <p className="mt-1 text-sm font-bold text-ln-navy/80">{t("w996")}</p>

      <fieldset className="mt-6 min-w-0">
        <legend className="sr-only">{t("w997")}</legend>
        <div className="grid grid-cols-3 gap-1 rounded-pill bg-ln-tint p-1.5">
          {accounts.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={account === id}
              onClick={() => setAccount(id)}
              className={cn(
                "min-h-touch rounded-xl px-2 font-extrabold",
                account === id ? "bg-ln-navy text-white" : "text-ln-navy hover:bg-white",
              )}
            >
              {t(label)}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-6">
        {account === "teacher" && <CredentialsForm variant="teacher" />}
        {account === "parent" && (
          <div className="space-y-4">
            <h2 className="text-xl font-black">{t("w1004")}</h2>
            <AuthOptions />
          </div>
        )}
        {account === "student" && (
          <div className="space-y-4">
            <h2 className="text-xl font-black">{t("w1005")}</h2>
            <Button asChild variant="gold" size="lg" className="w-full">
              <Link href="/kid">{t("kid.enter")}</Link>
            </Button>
          </div>
        )}
      </div>

      <div className="mt-6 border-t border-ln-line pt-6">
        <p className="mb-3 text-xs font-bold text-ln-navy/80">{t("w1009")}</p>
        {footer}
      </div>
    </div>
  );
}
