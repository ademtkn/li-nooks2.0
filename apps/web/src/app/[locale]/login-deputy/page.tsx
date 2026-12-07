import { CredentialsForm } from "@/components/auth/credentials-form";
import { SchoolIcon } from "@/components/icons";
import { LanguageSwitcher } from "@/components/language-switcher";
import { SeoLinks } from "@/components/seo-links";
import { siteConfig } from "@/config/site";
import { getTranslator } from "@/i18n/dictionary";
import { type LocaleParams, pageMetadata, readLocale } from "@/lib/metadata";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, { title: "meta.deputy.title" });

export default async function DeputyLoginPage({ params }: LocaleParams) {
  const locale = await readLocale(params);
  const t = getTranslator(locale);
  return (
    <div className="ln-light relative grid min-h-screen bg-white text-slate-900 lg:grid-cols-2">
      <SeoLinks locale={locale} path="/login-deputy" />
      <div className="flex flex-col p-6 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-bold">
            <SchoolIcon className="h-6 w-6" />
            {t("w525")}
          </p>
          <LanguageSwitcher
            locale={locale}
            path="/login-deputy"
            label={t("common.language")}
            tone="light"
            compact
            className="lg:absolute lg:right-4 lg:top-4"
          />
        </div>
        <main id="main" className="m-auto w-full max-w-xs py-10 text-center">
          <h1 className="text-3xl font-extrabold">{t("w526")}</h1>
          <p className="mb-6 mt-2 text-slate-600">{t("w527")}</p>
          <CredentialsForm variant="deputy" />
          <p className="mt-6">
            {t("w531")}{" "}
            <a className="underline" href={`mailto:${siteConfig.contactEmail}`}>
              {siteConfig.contactEmail}
            </a>
          </p>
        </main>
      </div>
      <div className="hidden bg-ln-blue lg:block" aria-hidden="true" />
    </div>
  );
}
