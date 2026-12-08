import type { Locale } from "@/i18n/config";
import { type MessageKey, getTranslator } from "@/i18n/dictionary";
import { cn } from "@linooks/ui/components";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { LanguageSwitcher } from "../language-switcher";

/** Öğretmen ve kurum panellerinin ortak açık temalı kabuğu. */
export function PanelShell({
  locale,
  path,
  nav,
  logoutHref,
  children,
}: {
  locale: Locale;
  path: string;
  /** `href` olmayan öğeler henüz yapılmadı; "Yakında" olarak işaretlenir. */
  nav: { label: MessageKey; href?: string }[];
  logoutHref: string;
  children: ReactNode;
}) {
  const t = getTranslator(locale);
  return (
    <div className="ln-light min-h-screen bg-ln-tint text-ln-navy-dark">
      <header className="border-b border-ln-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-6">
            <Image
              src="/li-nooks-logo.png"
              alt="Linooks"
              priority
              width={701}
              height={191}
              className="h-9 w-auto"
            />
            <nav
              aria-label={t("panels.navigation")}
              className="flex flex-wrap gap-1 text-sm font-extrabold"
            >
              {nav.map((item) =>
                item.href ? (
                  <Link
                    key={item.label}
                    href={item.href}
                    aria-current={item.href === path ? "page" : undefined}
                    className={cn(
                      "rounded-pill px-3 py-2",
                      item.href === path && "bg-ln-navy text-white",
                    )}
                  >
                    {t(item.label)}
                  </Link>
                ) : (
                  <span key={item.label} className="px-3 py-2 text-slate-600">
                    {t(item.label)} <small>({t("common.soon")})</small>
                  </span>
                ),
              )}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-pill bg-ln-gold-soft px-3 py-1 text-xs font-extrabold">
              {t("common.demo")}
            </span>
            <LanguageSwitcher
              locale={locale}
              path={path}
              label={t("common.language")}
              tone="light"
              compact
            />
            <Link href={logoutHref} className="text-sm font-extrabold underline">
              {t("panels.backToSignIn")}
            </Link>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <p className="mb-6 rounded-card border border-ln-line bg-white px-4 py-3 text-sm font-bold text-ln-navy/80">
          {t("panels.demoNote")}
        </p>
        {children}
      </main>
    </div>
  );
}
