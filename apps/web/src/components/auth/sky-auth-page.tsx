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

export function SkyAuthPage({
  locale,
  path,
  children,
}: { locale: Locale; path: string; children: ReactNode }) {
  const t = getTranslator(locale);
  return (
    <div className="lk-page v2-auth-page">
      <SeoLinks locale={locale} path={path} />
      <Sky />
      <header className="v2-auth-header">
        <Button asChild variant="white" size="sm">
          <Link href="/">
            <ArrowLeftIcon className="h-4 w-4" />
            {t("w533")}
          </Link>
        </Button>
        <LanguageSwitcher locale={locale} path={path} label={t("common.language")} compact />
      </header>
      <main id="main" className="v2-auth-layout">
        <section className="v2-auth-story">
          <p className="v2-eyebrow">{t("design.auth.eyebrow")}</p>
          <h2>{t("design.auth.title")}</h2>
          <p>{t("design.auth.body")}</p>
          <Mascot
            as={Image}
            pose={path === "/kid" ? "wave" : "tablet"}
            width={450}
            sizes="320px"
            priority
            className="v2-auth-owl"
          />
        </section>
        <Card className="ln-light v2-auth-card">{children}</Card>
      </main>
    </div>
  );
}
