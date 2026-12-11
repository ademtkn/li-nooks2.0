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

/** Child routes stay inside the library. Adult navigation is behind the visible demo gate. */
export function KidShell({
  children,
  path,
  libraryLink = true,
  adultContent,
}: { children: ReactNode; path: string; libraryLink?: boolean; adultContent?: ReactNode }) {
  const { t, locale } = useI18n();
  return (
    <div data-theme="dark" className="min-h-screen bg-[var(--lk-bg)] text-[var(--lk-text)]">
      <header className="border-b border-[var(--lk-border)] bg-[var(--lk-surface)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <Image
              src="/li-nooks-logo-white.png"
              alt="Li-Nooks"
              width={701}
              height={191}
              priority
              className="h-auto w-28 sm:w-36"
            />
            <span className="rounded-pill border border-[var(--lk-border)] bg-[var(--lk-surface-raised)] px-3 py-1.5 text-[10px] font-bold tracking-wide text-[var(--lk-muted)] sm:text-xs">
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
        {path === "/kid/home" || path === "/kid/explore" || path.startsWith("/kid/book/") ? (
          <nav
            aria-label={t("readingRoom.nav")}
            className="mx-auto flex max-w-7xl gap-3 px-4 pb-4 sm:px-8"
          >
            {[
              { href: "/kid/home", label: "readingRoom.home" as const },
              { href: "/kid/explore", label: "readingRoom.explore" as const },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={path === item.href ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-12 items-center gap-2 rounded-xl border px-5 text-sm font-extrabold",
                  path === item.href
                    ? "border-[var(--lk-highlight)] bg-[var(--lk-highlight)] text-[var(--lk-on-highlight)]"
                    : "border-[var(--lk-border)] text-[var(--lk-text)]",
                )}
              >
                {t(item.label)}
              </Link>
            ))}
          </nav>
        ) : (
          libraryLink && (
            <div className="mx-auto max-w-7xl px-4 pb-4 sm:px-8">
              <Link
                href="/kid/home"
                className="inline-flex min-h-touch items-center gap-2 text-sm font-bold text-[var(--lk-muted)] hover:text-[var(--lk-text)]"
              >
                <ArrowLeftIcon className="h-5 w-5" />
                {t("kidFlow.backLibrary")}
              </Link>
            </div>
          )
        )}
      </header>
      <main id="main" className="mx-auto max-w-7xl px-4 pb-16 pt-7 sm:px-8 sm:pt-10">
        {children}
      </main>
    </div>
  );
}
