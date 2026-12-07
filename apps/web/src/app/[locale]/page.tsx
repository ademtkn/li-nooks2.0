import { Comparison } from "@/components/home/comparison";
import { DownloadSection } from "@/components/home/download-section";
import { Hero } from "@/components/home/hero";
import { Library } from "@/components/home/library";
import { LegacyHashLocale } from "@/components/legacy-hash-locale";
import { SeoLinks } from "@/components/seo-links";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Sky } from "@/components/sky";
import { getTranslator } from "@/i18n/dictionary";
import { type LocaleParams, pageMetadata, readLocale } from "@/lib/metadata";
import { mockBooks } from "@/mocks/data";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, { title: "meta.home.title" });

export default async function HomePage({ params }: LocaleParams) {
  const locale = await readLocale(params);
  const t = getTranslator(locale);
  return (
    <div className="lk-page">
      <LegacyHashLocale locale={locale} />
      <SeoLinks locale={locale} path="/" />
      <Sky />
      <SiteHeader locale={locale} path="/" />
      <main id="main" className="relative z-10">
        <Hero t={t} />
        <Library books={mockBooks} />
        <Comparison t={t} />
        <DownloadSection t={t} books={mockBooks} />
      </main>
      <SiteFooter locale={locale} />
    </div>
  );
}
