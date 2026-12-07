import type { Locale } from "@/i18n/config";
import { getTranslator } from "@/i18n/dictionary";
import { Button } from "@linooks/ui/components";
import Image from "next/image";
import Link from "next/link";
import { LanguageSwitcher } from "./language-switcher";

export function SiteHeader({ locale, path }: { locale: Locale; path: string }) {
  const t = getTranslator(locale);
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-ln-sky-top/70 backdrop-blur-md">
      <div className="mx-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2.5 sm:px-6 lg:px-8 xl:max-w-[1200px]">
        <Link href="/">
          <Image
            src="/li-nooks-logo-white.png"
            alt="Linooks"
            width={701}
            height={191}
            priority
            className="h-8 w-auto sm:h-11"
          />
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher locale={locale} path={path} label={t("common.language")} />
          <Button asChild variant="sky" size="sm" className="lk-hide-xs">
            <Link href="/login">{t("w1003")}</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
