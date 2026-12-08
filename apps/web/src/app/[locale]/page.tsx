import { Comparison } from "@/components/home/comparison";
import { DownloadSection } from "@/components/home/download-section";
import { Hero } from "@/components/home/hero";
import { LearningPath } from "@/components/home/learning-path";
import { Library } from "@/components/home/library";
import { LegacyHashLocale } from "@/components/legacy-hash-locale";
import { SeoLinks } from "@/components/seo-links";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Sky } from "@/components/sky";
import { landingBooks } from "@/config/landing-books";
import { getTranslator } from "@/i18n/dictionary";
import { type LocaleParams, pageMetadata, readLocale } from "@/lib/metadata";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, { title: "meta.home.title" });

export default async function HomePage({ params }: LocaleParams) {
  const locale = await readLocale(params);
  const t = getTranslator(locale);
  return (
    <div className="lk-page v2-marketing">
      <LegacyHashLocale locale={locale} />
      <SeoLinks locale={locale} path="/" />
      <Sky />
      <SiteHeader locale={locale} path="/" />
      <main id="main" className="relative z-10">
        <Hero t={t} />
        <LearningPath t={t} />
        <Library books={landingBooks} />
        <Comparison t={t} />
        <DownloadSection t={t} books={landingBooks} />
      </main>
      <SiteFooter locale={locale} />
    </div>
  );
}
