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
        className="relative z-10 flex flex-1 items-center justify-center px-4 pb-12 pt-24"
      >
        <div className="relative w-full max-w-[32rem]">
          <Mascot
            as={Image}
            pose="peek"
            width={360}
            sizes="180px"
            priority
            className="pointer-events-none absolute -top-[7.4rem] left-1/2 z-10 h-auto w-44 -translate-x-1/2"
          />
          <Card>{children}</Card>
        </div>
      </main>
    </div>
  );
}
