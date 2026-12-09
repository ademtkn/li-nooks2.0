import { ContentPage } from "@/components/content-page";
import { PricingPlans } from "@/components/panels/pricing-plans";
import { getTranslator } from "@/i18n/dictionary";
import { type LocaleParams, pageMetadata, readLocale } from "@/lib/metadata";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, { title: "meta.pricing.title" });

export default async function PricingPage({ params }: LocaleParams) {
  const locale = await readLocale(params);
  const t = getTranslator(locale);
  return (
    <ContentPage locale={locale} path="/pricing">
      <div className="v2-section-heading mb-12 text-center">
        <p className="v2-eyebrow">{t("design.pricing.eyebrow")}</p>
        <h1 className="text-4xl font-black">{t("pricing.title")}</h1>
        <p className="mt-3 text-white/85">{t("pricing.subtitle")}</p>
        <p className="mt-2 text-sm font-extrabold text-ln-gold">{t("pricing.draft")}</p>
      </div>
      <PricingPlans />
    </ContentPage>
  );
}
