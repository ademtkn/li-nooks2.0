import { CredentialsForm } from "@/components/auth/credentials-form";
import { SkyAuthPage } from "@/components/auth/sky-auth-page";
import { SchoolIcon } from "@/components/icons";
import { siteConfig } from "@/config/site";
import { getTranslator } from "@/i18n/dictionary";
import { type LocaleParams, pageMetadata, readLocale } from "@/lib/metadata";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, { title: "meta.deputy.title" });
export default async function DeputyLoginPage({ params }: LocaleParams) {
  const locale = await readLocale(params);
  const t = getTranslator(locale);
  return (
    <SkyAuthPage locale={locale} path="/login-deputy">
      <div className="p-8 sm:p-10 text-center">
        <div className="mx-auto mb-6 grid h-14 w-14 place-items-center rounded-2xl bg-ln-tint">
          <SchoolIcon className="h-7 w-7" />
        </div>
        <p className="mb-2 text-xs font-extrabold uppercase tracking-widest text-slate-600">
          {t("w525")}
        </p>
        <h1 className="text-3xl font-black">{t("w526")}</h1>
        <p className="mb-8 mt-3 text-sm leading-relaxed text-slate-600">{t("w527")}</p>
        <CredentialsForm variant="deputy" />
        <p className="mt-6 text-sm">
          {t("w531")}{" "}
          <a className="underline underline-offset-4" href={`mailto:${siteConfig.contactEmail}`}>
            {siteConfig.contactEmail}
          </a>
        </p>
      </div>
    </SkyAuthPage>
  );
}
