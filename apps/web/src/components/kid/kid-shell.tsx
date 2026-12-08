"use client";

import { ParentGate } from "@/components/auth/parent-gate";
import { ArrowLeftIcon } from "@/components/icons";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useI18n } from "@/i18n/client";
import { Button } from "@linooks/ui/components";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

/** Child routes stay inside the library. Adult navigation is behind the visible demo gate. */
export function KidShell({
  children,
  path,
  libraryLink = true,
}: { children: ReactNode; path: string; libraryLink?: boolean }) {
  const { t, locale } = useI18n();
  return (
    <div className="lk-page">
      <header className="border-b border-white/15 bg-ln-sky-top/80">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Image
              src="/li-nooks-logo-white.png"
              alt="Li-Nooks"
              width={701}
              height={191}
              priority
              className="h-auto w-32 sm:w-40"
            />
            <span className="rounded-pill bg-ln-gold px-3 py-1 text-xs font-black text-ln-navy-dark">
              {t("kidFlow.demo")}
            </span>
          </div>
          <LanguageSwitcher
            locale={locale}
            path={path}
            label={t("common.language")}
            compact
            className="[&_a]:inline-flex [&_a]:min-h-touch [&_a]:min-w-touch [&_a]:items-center [&_a]:justify-center"
          />
        </div>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pb-4 sm:px-6">
          {libraryLink ? (
            <Link
              href="/kid/home"
              className="inline-flex min-h-touch items-center gap-2 font-extrabold"
            >
              <ArrowLeftIcon className="h-5 w-5" />
              {t("kidFlow.backLibrary")}
            </Link>
          ) : (
            <p className="max-w-xl text-sm text-white/85">{t("kidFlow.demoNotice")}</p>
          )}
          <ParentGate label={t("kidFlow.forAdults")} className="text-sm" variant="white">
            <p className="mb-5 text-sm font-bold">{t("kidFlow.adultDemo")}</p>
            <Button asChild variant="navy" className="w-full whitespace-normal text-center">
              <Link href="/kid">{t("kidFlow.leave")}</Link>
            </Button>
          </ParentGate>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 pb-12 pt-6 sm:px-6 sm:pt-8">
        {children}
      </main>
    </div>
  );
}
