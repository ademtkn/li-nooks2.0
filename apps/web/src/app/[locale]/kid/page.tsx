import { AuthOptions } from "@/components/auth/auth-options";
import { CredentialsForm } from "@/components/auth/credentials-form";
import { ParentGate } from "@/components/auth/parent-gate";
import { SkyAuthPage } from "@/components/auth/sky-auth-page";
import { getTranslator } from "@/i18n/dictionary";
import { type LocaleParams, pageMetadata, readLocale } from "@/lib/metadata";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, { title: "meta.kid.title" });

/** Öğrenci girişi. Çocuk güvenliği: dış bağlantı, reklam, paylaşım yok. */
export default async function KidLoginPage({ params }: LocaleParams) {
  const locale = await readLocale(params);
  const t = getTranslator(locale);
  return (
    <SkyAuthPage locale={locale} path="/kid">
      <div className="px-6 pb-8 pt-10 text-center text-lg sm:px-9">
        <h1 className="text-3xl font-black tracking-[-0.02em]">{t("kid.title")}</h1>
        <p className="mb-6 mt-2 font-bold text-ln-navy/80">{t("kid.subtitle")}</p>
        <CredentialsForm variant="student" />
        <div className="mt-6 flex justify-center border-t border-ln-line pt-6">
          <ParentGate label={t("kid.forParents")}>
            <AuthOptions />
          </ParentGate>
        </div>
      </div>
    </SkyAuthPage>
  );
}
