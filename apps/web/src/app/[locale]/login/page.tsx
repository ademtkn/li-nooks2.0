import { LoginCard } from "@/components/auth/login-card";
import { SkyAuthPage } from "@/components/auth/sky-auth-page";
import { StoreBadges } from "@/components/store-badges";
import { getTranslator } from "@/i18n/dictionary";
import { type LocaleParams, pageMetadata, readLocale } from "@/lib/metadata";

export const generateMetadata = ({ params }: LocaleParams) =>
  pageMetadata(params, { title: "meta.login.title" });

export default async function LoginPage({ params }: LocaleParams) {
  const locale = await readLocale(params);
  const t = getTranslator(locale);
  return (
    <SkyAuthPage locale={locale} path="/login">
      <LoginCard
        footer={
          <StoreBadges
            className="justify-center"
            labels={{ appStore: t("w993"), googlePlay: t("w994"), soon: t("common.soon") }}
          />
        }
      />
    </SkyAuthPage>
  );
}
