import { type Locale, alternatesFor } from "@/i18n/config";

/**
 * canonical + hreflang etiketleri (React 19 bunları `<head>`e taşır).
 * Next'in `metadata.alternates` alanı kök yolda `?lang=` kısmını sildiği için elle basılır.
 */
export function SeoLinks({ locale, path }: { locale: Locale; path: string }) {
  const { canonical, languages } = alternatesFor(path, locale);
  return (
    <>
      <link rel="canonical" href={canonical} />
      {Object.entries(languages).map(([language, href]) => (
        <link key={language} rel="alternate" hrefLang={language} href={href} />
      ))}
    </>
  );
}
