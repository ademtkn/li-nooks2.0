import { siteConfig } from "@/config/site";
import type { Locale } from "@/i18n/config";
import { type MessageKey, getTranslator } from "@/i18n/dictionary";
import { Card } from "@linooks/ui/components";
import { ContentPage } from "./content-page";

/** İskelet: bağlayıcı metin uydurulmaz, hukuk incelemesinden sonra doldurulur. */
export function LegalPage({
  locale,
  path,
  title,
  sections,
}: {
  locale: Locale;
  path: string;
  title: MessageKey;
  sections: MessageKey[];
}) {
  const t = getTranslator(locale);
  return (
    <ContentPage locale={locale} path={path}>
      <Card className="ln-light v2-legal mx-auto max-w-3xl p-6 sm:p-10">
        <article className="space-y-6">
          <p className="v2-eyebrow">{t("design.legal.eyebrow")}</p>
          <h1 className="text-3xl font-black">{t(title)}</h1>
          <p className="rounded-card bg-ln-gold-soft p-4 font-extrabold">{t("legal.draft")}</p>
          {sections.map((section) => (
            <section key={section}>
              <h2 className="text-xl font-black">{t(section)}</h2>
              <p>{t("legal.pending")}</p>
            </section>
          ))}
          <p className="font-bold">{t("legal.contact", { email: siteConfig.contactEmail })}</p>
        </article>
      </Card>
    </ContentPage>
  );
}
