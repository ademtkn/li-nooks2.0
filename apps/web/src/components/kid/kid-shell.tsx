"use client";

import { ParentGate } from "@/components/auth/parent-gate";
import { ArrowLeftIcon } from "@/components/icons";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useI18n } from "@/i18n/client";
import { USE_API } from "@/lib/kid-api-config";
import { kidApiText } from "@/lib/kid-api-copy";
import { Button, cn } from "@linooks/ui/components";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { KidNav } from "./kid-nav";
import "./kid.css";

/** Routes that show the bottom bar. Reading and quiz screens stay full-screen. */
const NAV_PATHS = new Set([
  "/kid/home",
  "/kid/explore",
  "/kid/library",
  "/kid/assignments",
  "/kid/profile",
  "/kid/profile/log",
  "/kid/settings",
]);
export const hasKidNav = (path: string) => NAV_PATHS.has(path) || path.startsWith("/kid/book/");

/** Child routes stay inside the library. Adult navigation is behind the visible demo gate. */
export function KidShell({
  children,
  path,
  libraryLink = true,
  adultContent,
}: { children: ReactNode; path: string; libraryLink?: boolean; adultContent?: ReactNode }) {
  const { t, locale } = useI18n();
  const nav = hasKidNav(path);
  return (
    <div data-theme="dark" className="kid-app">
      <header className="kid-header">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <Image
              src="/li-nooks-logo-white.png"
              alt="Li-Nooks"
              width={701}
              height={191}
              priority
              className="h-auto w-28 sm:w-36"
            />
            <span className="rounded-pill border border-[var(--lk-border)] bg-white/10 px-3 py-1.5 text-[10px] font-bold tracking-wide text-[var(--lk-muted)] sm:text-xs">
              {USE_API ? kidApiText(locale, "apiMode") : t("kidFlow.demo")}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <LanguageSwitcher
              locale={locale}
              path={path}
              label={t("common.language")}
              compact
              className="[&_a]:inline-flex [&_a]:min-h-touch [&_a]:min-w-touch [&_a]:items-center [&_a]:justify-center"
            />
            <div data-theme="light">
              <ParentGate
                label={t("kidFlow.forAdults")}
                className="min-h-touch text-xs sm:text-sm"
                variant="white"
              >
                {adultContent ?? (
                  <>
                    <p className="mb-5 text-sm font-bold">{t("kidFlow.adultDemo")}</p>
                    <Button asChild variant="navy" className="w-full whitespace-normal text-center">
                      <Link href="/kid">{t("kidFlow.leave")}</Link>
                    </Button>
                  </>
                )}
              </ParentGate>
            </div>
          </div>
        </div>
        {!nav && libraryLink && (
          <div className="mx-auto max-w-6xl px-4 pb-4 sm:px-8">
            <Link
              href="/kid/home"
              className="inline-flex min-h-touch items-center gap-2 text-sm font-bold text-[var(--lk-muted)] hover:text-[var(--lk-text)]"
            >
              <ArrowLeftIcon className="h-5 w-5" />
              {t("kidFlow.backLibrary")}
            </Link>
          </div>
        )}
      </header>
      <main
        id="main"
        className={cn("mx-auto max-w-6xl px-4 pt-7 sm:px-8 sm:pt-10", nav ? "pb-36" : "pb-16")}
      >
        {children}
      </main>
      {nav && <KidNav path={path} />}
    </div>
  );
}
