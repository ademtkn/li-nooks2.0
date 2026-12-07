import { SeoLinks } from "@/components/seo-links";
import type { Locale } from "@/i18n/config";
import { getTranslator } from "@/i18n/dictionary";
import { Button, Card, Mascot } from "@linooks/ui/components";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeftIcon } from "../icons";
import { LanguageSwitcher } from "../language-switcher";
import { Sky } from "../sky";

/** Gökyüzü + gözetleyen baykuş + beyaz kart düzeni (/login, /kid). */
export function SkyAuthPage({
  locale,
  path,
  children,
}: {
  locale: Locale;
  path: string;
  children: ReactNode;
}) {
  const t = getTranslator(locale);
  return (
    <div className="lk-page flex flex-col">
      <SeoLinks locale={locale} path={path} />
      <Sky />
      <header className="relative z-10 flex flex-wrap items-start justify-between gap-3 p-4 sm:px-6">
        <Button asChild variant="white" size="sm">
          <Link href="/">
            <ArrowLeftIcon className="h-4 w-4" />
            {t("w533")}
          </Link>
        </Button>
        <LanguageSwitcher locale={locale} path={path} label={t("common.language")} compact />
      </header>
      <main
        id="main"
        className="relative z-10 flex flex-1 items-center justify-center px-4 pb-12 pt-32 sm:pt-36"
      >
        <div className="relative w-full max-w-[32rem]">
          <Mascot
            as={Image}
            pose="peek"
            width={500}
            sizes="224px"
            priority
            className="pointer-events-none absolute -top-[7.6rem] left-1/2 z-20 h-auto w-44 -translate-x-1/2 sm:-top-[9.6rem] sm:w-56"
          />
          <Card>{children}</Card>
        </div>
      </main>
    </div>
  );
}
