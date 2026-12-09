import type { Locale } from "@/i18n/config";
import { getTranslator } from "@/i18n/dictionary";
import { Button } from "@linooks/ui/components";
import Image from "next/image";
import Link from "next/link";
import { LanguageSwitcher } from "./language-switcher";

export function SiteHeader({ locale, path }: { locale: Locale; path: string }) {
  const t = getTranslator(locale);
  return (
    <header className="v2-site-header">
      <div className="v2-container v2-header-inner">
        <Link href="/" aria-label="Li-Nooks" className="v2-brand">
          <Image src="/li-nooks-logo-white.png" alt="Li-Nooks" width={701} height={191} priority />
        </Link>
        <nav aria-label={t("design.nav.label")} className="v2-header-nav">
          <Link href="/kid">{t("design.nav.explore")}</Link>
          <Link href="/pricing">{t("footer.pricing")}</Link>
          <Link href="/login-deputy">{t("design.nav.schools")}</Link>
        </nav>
        <div className="v2-header-actions">
          <LanguageSwitcher locale={locale} path={path} label={t("common.language")} />
          <Button asChild variant="gold" size="sm">
            <Link href="/login">
              {t("w1003")}
              <span aria-hidden="true">↗</span>
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
